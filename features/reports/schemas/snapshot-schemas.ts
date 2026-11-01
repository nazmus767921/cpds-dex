import { z } from "zod";

export const reportTypeSchema = z.enum(["combined", "group_single", "group_all"]);

export const createManualSnapshotSchema = z.object({
  reportType: reportTypeSchema,
  groupId: z.string().uuid().optional().nullable(),
  eventName: z.string().trim().min(1, "অনুষ্ঠানের নাম আবশ্যক"),
  divisionName: z.string().trim().min(1, "বিভাগের নাম আবশ্যক"),
  locationName: z.string().trim().min(1, "স্থানের নাম আবশ্যক"),
  reportDate: z.string().trim().min(1, "তারিখ আবশ্যক"),
  notes: z.string().trim().max(500, "নোট সর্বোচ্চ ৫০০ অক্ষরের হতে পারে").optional().nullable(),
});

export type CreateManualSnapshotInput = z.infer<typeof createManualSnapshotSchema>;

export const listReportRunsQuerySchema = z.object({
  reportType: reportTypeSchema.optional().nullable(),
  groupId: z.string().uuid().optional().nullable(),
  search: z.string().trim().optional().nullable(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(20),
});

export type ListReportRunsQuery = z.infer<typeof listReportRunsQuerySchema>;
