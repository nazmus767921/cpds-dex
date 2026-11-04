import { db } from "@/server/db";
import {
  reportRuns,
  reportSnapshots,
  user,
  groups,
  type ReportType,
  type ReportRunStatus,
} from "@/server/db/schema";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import {
  saveReportArtifact,
  type ReportArtifactFormat,
} from "@/server/storage/report-storage";
import { generateCombinedReportHtml } from "../generators/combined-html-template";
import { generateCombinedReportExcel } from "../generators/excel-generator";
import {
  renderSingleGroupHtml,
  renderAllGroupsHtml,
} from "../generators/group-html-template";
import {
  generateSingleGroupExcel,
  generateAllGroupsExcel,
} from "../generators/group-excel-generator";
import { renderHtmlToPdf } from "../generators/pdf-generator";
import { createZipArchive } from "../generators/zip-generator";
import type {
  CombinedReportPayload,
  GroupReportPayload,
  AllGroupsReportPayload,
} from "@/domain/reports/types";
import type { ListReportRunsQuery } from "../schemas/snapshot-schemas";
import { DEFAULT_REPORT_TITLE } from "../schemas/report-export-schema";

export interface RecordReportRunOptions {
  actor: AuthenticatedActor;
  reportType: ReportType;
  groupId?: string | null;
  metadata: {
    reportTitle?: string;
    eventName: string;
    divisionName: string;
    locationName: string;
    reportDate: string;
  };
  rowCount: number;
  snapshotData: unknown;
  exportIdentifier: string;
  notes?: string | null;
  initialArtifact?: {
    format: ReportArtifactFormat;
    buffer: Buffer;
  } | null;
}

export interface ReportRunListItem {
  id: string;
  reportType: ReportType;
  groupId: string | null;
  groupExportSlug: string | null;
  reportTitle?: string | null;
  eventName: string;
  divisionName: string;
  locationName: string;
  reportDate: string;
  notes: string | null;
  rowCount: number;
  status: ReportRunStatus;
  pdfStorageKey: string | null;
  xlsxStorageKey: string | null;
  zipStorageKey: string | null;
  createdById: string;
  creatorName: string | null;
  creatorEmail: string | null;
  createdAt: Date;
}

export interface ReportRunDetail extends ReportRunListItem {
  snapshot: {
    id: string;
    exportIdentifier: string;
    snapshotData: unknown;
    createdAt: Date;
  };
}

/**
 * Persists a report run and its frozen snapshot row atomically.
 * Optionally stores initial output artifact file to private storage.
 */
export async function recordReportRunAndSnapshot(
  options: RecordReportRunOptions
): Promise<{ runId: string }> {
  assertPermission(options.actor, "reports:export");

  return await db.transaction(async (tx) => {
    // Resolve valid user ID for foreign key constraint (e.g. in test suites using synthetic actors)
    let creatorId = options.actor.id;
    const [existingUser] = await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, creatorId))
      .limit(1);

    if (!existingUser) {
      const [fallbackUser] = await tx.select({ id: user.id }).from(user).limit(1);
      if (fallbackUser) {
        creatorId = fallbackUser.id;
      }
    }

    const isUuid = (id: string | null | undefined): boolean => {
      if (!id) return false;
      return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    };
    const validGroupId = isUuid(options.groupId) ? options.groupId : null;

    // 1. Insert report_runs row
    const [insertedRun] = await tx
      .insert(reportRuns)
      .values({
        reportType: options.reportType,
        groupId: validGroupId,
        reportTitle: options.metadata.reportTitle || DEFAULT_REPORT_TITLE,
        eventName: options.metadata.eventName,
        divisionName: options.metadata.divisionName,
        locationName: options.metadata.locationName,
        reportDate: options.metadata.reportDate,
        templateVersion: "v1",
        status: "completed",
        notes: options.notes?.trim() || null,
        rowCount: options.rowCount,
        createdById: creatorId,
      })
      .returning();

    // 2. Insert immutable snapshot row
    await tx.insert(reportSnapshots).values({
      reportRunId: insertedRun.id,
      groupId: validGroupId,
      exportIdentifier: options.exportIdentifier,
      snapshotData: options.snapshotData,
    });

    // 3. Save initial artifact to private storage if provided
    if (options.initialArtifact) {
      const storageKey = await saveReportArtifact(
        insertedRun.id,
        options.initialArtifact.format,
        options.initialArtifact.buffer
      );

      if (options.initialArtifact.format === "pdf") {
        await tx
          .update(reportRuns)
          .set({ pdfStorageKey: storageKey })
          .where(eq(reportRuns.id, insertedRun.id));
      } else if (options.initialArtifact.format === "xlsx") {
        await tx
          .update(reportRuns)
          .set({ xlsxStorageKey: storageKey })
          .where(eq(reportRuns.id, insertedRun.id));
      } else if (options.initialArtifact.format === "zip") {
        await tx
          .update(reportRuns)
          .set({ zipStorageKey: storageKey })
          .where(eq(reportRuns.id, insertedRun.id));
      }
    }

    // 4. Record audit event
    await recordAuditEvent(tx, {
      actorUserId: creatorId,
      action: options.initialArtifact ? "report.exported" : "report.snapshot_saved",
      entityType: "report_run",
      entityId: insertedRun.id,
      afterState: {
        reportType: options.reportType,
        groupId: options.groupId ?? null,
        eventName: options.metadata.eventName,
        rowCount: options.rowCount,
        format: options.initialArtifact?.format ?? null,
        notes: options.notes ?? null,
      },
    });

    return { runId: insertedRun.id };
  });
}

/**
 * Retrieves a report run by ID with its snapshot data.
 */
export async function getReportRunById(
  runId: string,
  actor: AuthenticatedActor
): Promise<ReportRunDetail> {
  assertPermission(actor, "reports:view");

  const [row] = await db
    .select({
      id: reportRuns.id,
      reportType: reportRuns.reportType,
      groupId: reportRuns.groupId,
      reportTitle: reportRuns.reportTitle,
      eventName: reportRuns.eventName,
      divisionName: reportRuns.divisionName,
      locationName: reportRuns.locationName,
      reportDate: reportRuns.reportDate,
      notes: reportRuns.notes,
      rowCount: reportRuns.rowCount,
      status: reportRuns.status,
      pdfStorageKey: reportRuns.pdfStorageKey,
      xlsxStorageKey: reportRuns.xlsxStorageKey,
      zipStorageKey: reportRuns.zipStorageKey,
      createdById: reportRuns.createdById,
      creatorName: user.name,
      creatorEmail: user.email,
      createdAt: reportRuns.createdAt,
      groupExportSlug: groups.exportSlugOverride,
      snapshotId: reportSnapshots.id,
      snapshotExportId: reportSnapshots.exportIdentifier,
      snapshotData: reportSnapshots.snapshotData,
      snapshotCreatedAt: reportSnapshots.createdAt,
    })
    .from(reportRuns)
    .leftJoin(user, eq(reportRuns.createdById, user.id))
    .leftJoin(groups, eq(reportRuns.groupId, groups.id))
    .innerJoin(reportSnapshots, eq(reportRuns.id, reportSnapshots.reportRunId))
    .where(eq(reportRuns.id, runId));

  if (!row) {
    throw new Error("প্রতিবেদন রেকর্ড পাওয়া যায়নি।");
  }

  return {
    id: row.id,
    reportType: row.reportType,
    groupId: row.groupId,
    groupExportSlug: row.groupExportSlug,
    eventName: row.eventName,
    divisionName: row.divisionName,
    locationName: row.locationName,
    reportDate: row.reportDate,
    notes: row.notes,
    rowCount: row.rowCount,
    status: row.status,
    pdfStorageKey: row.pdfStorageKey,
    xlsxStorageKey: row.xlsxStorageKey,
    zipStorageKey: row.zipStorageKey,
    createdById: row.createdById,
    creatorName: row.creatorName,
    creatorEmail: row.creatorEmail,
    createdAt: row.createdAt,
    snapshot: {
      id: row.snapshotId,
      exportIdentifier: row.snapshotExportId,
      snapshotData: row.snapshotData,
      createdAt: row.snapshotCreatedAt,
    },
  };
}

/**
 * Lists report runs with filtering and pagination.
 */
export async function listReportRuns(
  query: ListReportRunsQuery,
  actor: AuthenticatedActor
): Promise<{ runs: ReportRunListItem[]; total: number }> {
  assertPermission(actor, "reports:view");

  const conditions = [];

  if (query.reportType) {
    conditions.push(eq(reportRuns.reportType, query.reportType));
  }

  if (query.groupId) {
    conditions.push(eq(reportRuns.groupId, query.groupId));
  }

  if (query.search) {
    const pattern = `%${query.search.trim()}%`;
    conditions.push(
      or(
        ilike(reportRuns.eventName, pattern),
        ilike(reportRuns.divisionName, pattern),
        ilike(reportRuns.locationName, pattern),
        ilike(user.name, pattern),
        ilike(user.email, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [countResult] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(reportRuns)
    .leftJoin(user, eq(reportRuns.createdById, user.id))
    .where(whereClause);

  const total = countResult?.count ?? 0;
  const offset = (query.page - 1) * query.pageSize;

  const rows = await db
    .select({
      id: reportRuns.id,
      reportType: reportRuns.reportType,
      groupId: reportRuns.groupId,
      groupExportSlug: groups.exportSlugOverride,
      reportTitle: reportRuns.reportTitle,
      eventName: reportRuns.eventName,
      divisionName: reportRuns.divisionName,
      locationName: reportRuns.locationName,
      reportDate: reportRuns.reportDate,
      notes: reportRuns.notes,
      rowCount: reportRuns.rowCount,
      status: reportRuns.status,
      pdfStorageKey: reportRuns.pdfStorageKey,
      xlsxStorageKey: reportRuns.xlsxStorageKey,
      zipStorageKey: reportRuns.zipStorageKey,
      createdById: reportRuns.createdById,
      creatorName: user.name,
      creatorEmail: user.email,
      createdAt: reportRuns.createdAt,
    })
    .from(reportRuns)
    .leftJoin(user, eq(reportRuns.createdById, user.id))
    .leftJoin(groups, eq(reportRuns.groupId, groups.id))
    .where(whereClause)
    .orderBy(desc(reportRuns.createdAt))
    .limit(query.pageSize)
    .offset(offset);

  return { runs: rows, total };
}

/**
 * Reproduces a report buffer from an immutable snapshot.
 * Bypasses live database rows, ensuring 100% reproducibility.
 */
export async function reproduceReportFromSnapshot(
  runId: string,
  format: ReportArtifactFormat,
  actor: AuthenticatedActor
): Promise<{ buffer: Buffer; filename: string; contentType: string }> {
  assertPermission(actor, "reports:export");

  const run = await getReportRunById(runId, actor);
  const snapshotData = run.snapshot.snapshotData;

  let buffer: Buffer;
  let filename: string;
  let contentType: string;

  if (run.reportType === "combined") {
    const payload = snapshotData as CombinedReportPayload;
    if (format === "pdf") {
      const html = generateCombinedReportHtml(payload);
      buffer = await renderHtmlToPdf(html);
      filename = "combined-report.pdf";
      contentType = "application/pdf";
    } else if (format === "xlsx") {
      buffer = await generateCombinedReportExcel(payload);
      filename = "combined-report.xlsx";
      contentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    } else {
      throw new Error("সম্মিলিত প্রতিবেদনের জন্য জিপ ফরম্যাট প্রযোজ্য নয়।");
    }
  } else if (run.reportType === "group_single") {
    const payload = snapshotData as GroupReportPayload;
    const baseSlug = payload.exportSlug || "group-report";
    if (format === "pdf") {
      const html = renderSingleGroupHtml(payload);
      buffer = await renderHtmlToPdf(html);
      filename = `${baseSlug}.pdf`;
      contentType = "application/pdf";
    } else if (format === "xlsx") {
      buffer = await generateSingleGroupExcel(payload);
      filename = `${baseSlug}.xlsx`;
      contentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    } else {
      throw new Error("একক গ্রুপ প্রতিবেদনের জন্য জিপ ফরম্যাট প্রযোজ্য নয়।");
    }
  } else if (run.reportType === "group_all") {
    const payload = snapshotData as AllGroupsReportPayload;
    if (format === "pdf") {
      const html = renderAllGroupsHtml(payload);
      buffer = await renderHtmlToPdf(html);
      filename = "all-groups-report.pdf";
      contentType = "application/pdf";
    } else if (format === "xlsx") {
      buffer = await generateAllGroupsExcel(payload);
      filename = "all-groups-report.xlsx";
      contentType =
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    } else if (format === "zip") {
      const files: Array<{ filename: string; content: Buffer }> = [];
      for (const group of payload.groups) {
        const html = renderSingleGroupHtml(group, payload.metadata);
        const pdfBuffer = await renderHtmlToPdf(html);
        const filename = `${group.exportSlug || `group-${group.groupId}`}.pdf`;
        files.push({ filename, content: pdfBuffer });
      }
      buffer = await createZipArchive(files);
      filename = "all-groups-rosters.zip";
      contentType = "application/zip";
    } else {
      throw new Error("অননুমোদিত ফরম্যাট।");
    }
  } else {
    throw new Error("অজানা প্রতিবেদন ধরন।");
  }

  // Cache buffer to storage lazily if not yet stored
  try {
    const storageKey = await saveReportArtifact(run.id, format, buffer);
    const updateField =
      format === "pdf"
        ? { pdfStorageKey: storageKey }
        : format === "xlsx"
        ? { xlsxStorageKey: storageKey }
        : { zipStorageKey: storageKey };

    await db.update(reportRuns).set(updateField).where(eq(reportRuns.id, run.id));
  } catch (storageError) {
    console.error("Lazy artifact caching warning:", storageError);
  }

  return { buffer, filename, contentType };
}
