import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/server/db";
import { reportEventSettings } from "@/server/db/schema";
import {
  assertPermission,
  type AuthenticatedActor,
} from "@/server/authorization";
import { recordAuditEvent } from "@/features/audit/services/audit-service";
import {
  defaultReportMetadata,
  formatIsoToBnDate,
  formatReportEventForExport,
  reportEventSettingsSchema,
  type CurrentReportEvent,
  type ReportEventSettingsInput,
} from "../schemas/report-export-schema";

export {
  formatReportEventForExport,
  formatIsoToBnDate,
  type CurrentReportEvent,
};

export const getCurrentReportEvent = cache(async function getCurrentReportEvent(
  actor?: AuthenticatedActor
): Promise<CurrentReportEvent> {
  if (actor) {
    assertPermission(actor, "reports:view");
  }

  const [existing] = await db
    .select()
    .from(reportEventSettings)
    .where(eq(reportEventSettings.id, "current"))
    .limit(1);

  if (!existing) {
    return {
      reportTitle: defaultReportMetadata.reportTitle,
      eventName: defaultReportMetadata.eventName,
      divisionName: defaultReportMetadata.divisionName,
      reportDate: defaultReportMetadata.reportDate,
      departmentBadgePrefix: defaultReportMetadata.departmentBadgePrefix ?? "১৬/",
      reportFooter: defaultReportMetadata.reportFooter ?? "উপ-প্রধান/সহকারী উপ-প্রধান",
      footerOnAllPages: defaultReportMetadata.footerOnAllPages ?? true,
      notes: null,
      updatedById: null,
      updatedAt: null,
    };
  }

  return {
    reportTitle: existing.reportTitle ?? defaultReportMetadata.reportTitle,
    eventName: existing.eventName,
    divisionName: existing.divisionName,
    reportDate: existing.reportDate,
    departmentBadgePrefix: existing.departmentBadgePrefix ?? "১৬/",
    reportFooter: existing.reportFooter ?? defaultReportMetadata.reportFooter,
    footerOnAllPages: existing.footerOnAllPages ?? true,
    notes: existing.notes,
    updatedById: existing.updatedById,
    updatedAt: existing.updatedAt,
  };
});

export async function updateCurrentReportEvent(
  actor: AuthenticatedActor,
  input: ReportEventSettingsInput
): Promise<CurrentReportEvent> {
  assertPermission(actor, "reports:configure");

  const validated = reportEventSettingsSchema.parse(input);

  const [existing] = await db
    .select()
    .from(reportEventSettings)
    .where(eq(reportEventSettings.id, "current"))
    .limit(1);

  const beforeState = existing
    ? {
        reportTitle: existing.reportTitle ?? defaultReportMetadata.reportTitle,
        eventName: existing.eventName,
        divisionName: existing.divisionName,
        reportDate: existing.reportDate,
        departmentBadgePrefix: existing.departmentBadgePrefix ?? "১৬/",
        reportFooter: existing.reportFooter ?? defaultReportMetadata.reportFooter,
        footerOnAllPages: existing.footerOnAllPages ?? true,
        notes: existing.notes,
      }
    : null;

  const afterState = {
    reportTitle: validated.reportTitle,
    eventName: validated.eventName,
    divisionName: validated.divisionName,
    reportDate: validated.reportDate,
    departmentBadgePrefix: validated.departmentBadgePrefix,
    reportFooter: validated.reportFooter,
    footerOnAllPages: validated.footerOnAllPages,
    notes: validated.notes ?? null,
  };

  const now = new Date();

  await db
    .insert(reportEventSettings)
    .values({
      id: "current",
      reportTitle: validated.reportTitle,
      eventName: validated.eventName,
      divisionName: validated.divisionName,
      reportDate: validated.reportDate,
      departmentBadgePrefix: validated.departmentBadgePrefix,
      reportFooter: validated.reportFooter,
      footerOnAllPages: validated.footerOnAllPages,
      notes: validated.notes ?? null,
      updatedById: actor.id,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: reportEventSettings.id,
      set: {
        reportTitle: validated.reportTitle,
        eventName: validated.eventName,
        divisionName: validated.divisionName,
        reportDate: validated.reportDate,
        departmentBadgePrefix: validated.departmentBadgePrefix,
        reportFooter: validated.reportFooter,
        footerOnAllPages: validated.footerOnAllPages,
        notes: validated.notes ?? null,
        updatedById: actor.id,
        updatedAt: now,
      },
    });

  await recordAuditEvent(db, {
    actorUserId: actor.id,
    action: "report_event.updated",
    entityType: "report_event_settings",
    entityId: "current",
    beforeState,
    afterState,
  });

  return {
    ...afterState,
    updatedById: actor.id,
    updatedAt: now,
  };
}
