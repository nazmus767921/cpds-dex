import { z } from "zod";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

export function getTodayIsoDate(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatIsoToBnDate(dateStr: string): string {
  if (!dateStr) return "";
  if (dateStr.includes("/")) {
    return enToBnDigits(dateStr);
  }
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [y, m, d] = parts;
    return enToBnDigits(`${d}/${m}/${y}`);
  }
  return enToBnDigits(dateStr);
}

export const DEFAULT_REPORT_TITLE = "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা";
export const DEFAULT_REPORT_FOOTER = "উপ-প্রধান/সহকারী উপ-প্রধান";

export const reportExportSchema = z.object({
  reportTitle: z.string().trim().min(1, "মূল শিরোনাম আবশ্যক").default(DEFAULT_REPORT_TITLE),
  eventName: z.string().trim().min(1, "অনুষ্ঠানের নাম আবশ্যক"),
  divisionName: z.string().trim().min(1, "বিভাগের নাম আবশ্যক"),
  reportDate: z.string().trim().min(1, "তারিখ আবশ্যক"),
  departmentBadgePrefix: z.string().trim().min(1, "বিভাগের ব্যাজ প্রিফিক্স আবশ্যক").default("১৬/"),
  reportFooter: z.string().trim().default(DEFAULT_REPORT_FOOTER),
  footerOnAllPages: z.boolean().default(true),
  notes: z.string().trim().optional().nullable(),
});

export type ReportExportInput = z.input<typeof reportExportSchema>;

export const reportEventSettingsSchema = z.object({
  reportTitle: z.string().trim().min(1, "মূল শিরোনাম আবশ্যক").default(DEFAULT_REPORT_TITLE),
  eventName: z.string().trim().min(1, "অনুষ্ঠানের নাম আবশ্যক"),
  divisionName: z.string().trim().min(1, "বিভাগের নাম আবশ্যক"),
  reportDate: z.string().trim().min(1, "তারিখ আবশ্যক"),
  departmentBadgePrefix: z.string().trim().min(1, "বিভাগের ব্যাজ প্রিফিক্স আবশ্যক").default("১৬/"),
  reportFooter: z.string().trim().default(DEFAULT_REPORT_FOOTER),
  footerOnAllPages: z.boolean().default(true),
  notes: z.string().trim().optional().nullable(),
});

export type ReportEventSettingsInput = z.input<typeof reportEventSettingsSchema>;

export const defaultReportMetadata = {
  reportTitle: DEFAULT_REPORT_TITLE,
  eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
  divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
  reportDate: getTodayIsoDate(),
  departmentBadgePrefix: "১৬/",
  reportFooter: DEFAULT_REPORT_FOOTER,
  footerOnAllPages: true,
} satisfies ReportExportInput;

export interface CurrentReportEvent {
  reportTitle?: string;
  eventName: string;
  divisionName: string;
  reportDate: string;
  departmentBadgePrefix: string;
  reportFooter?: string;
  footerOnAllPages?: boolean;
  notes?: string | null;
  updatedById?: string | null;
  updatedAt?: Date | null;
}

export function formatReportEventForExport(event: CurrentReportEvent) {
  return {
    reportTitle: event.reportTitle ?? DEFAULT_REPORT_TITLE,
    eventName: event.eventName,
    divisionName: event.divisionName,
    reportDate: formatIsoToBnDate(event.reportDate),
    departmentBadgePrefix: event.departmentBadgePrefix ?? "১৬/",
    reportFooter: event.reportFooter !== undefined ? event.reportFooter : DEFAULT_REPORT_FOOTER,
    footerOnAllPages: event.footerOnAllPages !== undefined ? event.footerOnAllPages : true,
    notes: event.notes ?? undefined,
  };
}
