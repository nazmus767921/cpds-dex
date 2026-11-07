import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type {
  CombinedReportPayload,
  CombinedReportRow,
  ReportMetadata,
  BadgeTypeColor,
} from "@/domain/reports/types";
import {
  DEFAULT_REPORT_TITLE,
  DEFAULT_REPORT_FOOTER,
  type CurrentReportEvent,
} from "@/features/reports/schemas/report-export-schema";

export function getBlankFormatFilename(
  eventName: string | undefined,
  ext: "pdf" | "xlsx"
): string {
  const safeName = (eventName || "")
    .trim()
    .replace(/[/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, "-");
  return safeName
    ? `${safeName}-blank-format.${ext}`
    : `combined-roster-blank-format.${ext}`;
}

export function createBlankCombinedReportPayload(
  event: Partial<CurrentReportEvent> | undefined
): CombinedReportPayload {
  const metadata: ReportMetadata = {
    reportTitle: event?.reportTitle || DEFAULT_REPORT_TITLE,
    eventName: event?.eventName || "",
    divisionName: event?.divisionName || "",
    reportDate: event?.reportDate || new Date().toISOString().slice(0, 10),
    departmentBadgePrefix: event?.departmentBadgePrefix || "১৬/",
    reportFooter: event?.reportFooter !== undefined ? event.reportFooter : DEFAULT_REPORT_FOOTER,
    footerOnAllPages: event?.footerOnAllPages !== undefined ? event.footerOnAllPages : true,
    generatedAt: new Date().toISOString(),
  };

  const rows: CombinedReportRow[] = Array.from({ length: 18 }, (_, index) => {
    const serial = index + 1;
    return {
      serialNo: serial,
      serialNoBn: enToBnDigits(serial),
      badgeNoOriginal: "",
      badgeTypeLabel: "" as unknown as BadgeTypeColor,
      tier: "group_member",
      personId: `blank-${serial}`,
      name: "",
      ansarId: "",
      codeNo: "",
      phone: "",
      fatherName: "",
      motherName: "",
      designationNameBn: "",
      signature: null,
      reportDate: null,
      remarks: null,
    };
  });

  return {
    metadata,
    rows,
    readiness: {
      isReady: true,
      canExport: true,
      issues: [],
      tierCounts: {
        deputyHead: 0,
        assistantDeputyHead: 0,
        groupLeader: 0,
        groupMember: 0,
      },
      totalIncludedRows: 18,
      totalActivePersonnel: 0,
      totalUnassignedPersonnel: 0,
    },
  };
}
