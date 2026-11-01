import { z } from "zod";

export const reportExportSchema = z.object({
  eventName: z.string().trim().min(1, "অনুষ্ঠানের নাম আবশ্যক"),
  divisionName: z.string().trim().min(1, "বিভাগের নাম আবশ্যক"),
  locationName: z.string().trim().default("পাক দরবার শরীফ"),
  reportDate: z.string().trim().min(1, "তারিখ আবশ্যক"),
  notes: z.string().trim().optional(),
});

export type ReportExportInput = z.infer<typeof reportExportSchema>;

export const defaultReportMetadata: ReportExportInput = {
  eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
  divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
  locationName: "পাক দরবার শরীফ",
  reportDate: "০১/১১/২০২৬",
};
