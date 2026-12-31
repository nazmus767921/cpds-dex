import { z } from "zod";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";

export const createPersonSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "নাম কমপক্ষে ২ অক্ষরের হতে হবে")
    .max(100, "নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে"),
  ansarId: z
    .string()
    .trim()
    .transform((val) => formatAlphanumericCode(val))
    .refine((val) => val.length >= 1, "আনসার আইডি আবশ্যক")
    .refine((val) => val.length <= 50, "আনসার আইডি সর্বোচ্চ ৫০ অক্ষরের হতে পারে"),
  codeNo: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => normalizeAlphanumericCodeOrNull(val))
    .refine((val) => val === null || val.length <= 50, "কোড নং সর্বোচ্চ ৫০ অক্ষরের হতে পারে"),
  phone: z
    .string()
    .trim()
    .max(30, "মোবাইল নম্বর সর্বোচ্চ ৩০ অক্ষরের হতে পারে")
    .optional()
    .nullable()
    .transform((val) => (val && val.trim().length > 0 ? formatBangladeshiPhone(val) : null)),
  badgeNoOriginal: z
    .string()
    .trim()
    .max(50, "ব্যাজ নম্বর সর্বোচ্চ ৫০ অক্ষরের হতে পারে")
    .optional()
    .nullable()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  fatherName: z
    .string()
    .trim()
    .max(100, "পিতার নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে")
    .optional()
    .nullable()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  motherName: z
    .string()
    .trim()
    .max(100, "মাতার নাম সর্বোচ্চ ১০০ অক্ষরের হতে পারে")
    .optional()
    .nullable()
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  designationId: z
    .string()
    .uuid("অবৈধ পদবি আইডি")
    .optional()
    .nullable()
    .or(z.literal(""))
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
  groupId: z
    .string()
    .uuid("অবৈধ গ্রুপ আইডি")
    .optional()
    .nullable()
    .or(z.literal(""))
    .transform((val) => (val && val.trim().length > 0 ? val.trim() : null)),
});

export type CreatePersonInput = z.input<typeof createPersonSchema>;
export type CreatePersonOutput = z.output<typeof createPersonSchema>;

export const updatePersonSchema = createPersonSchema.extend({
  id: z.string().uuid("অবৈধ ব্যক্তি আইডি"),
});

export type UpdatePersonInput = z.input<typeof updatePersonSchema>;
export type UpdatePersonOutput = z.output<typeof updatePersonSchema>;

export const peopleFilterEnum = z.enum([
  "all",
  "unassigned",
  "no-badge",
  "duplicate-badge",
  "archived",
]);
export type PeopleFilterType = z.infer<typeof peopleFilterEnum>;

export const peoplePhoneFilterEnum = z.enum(["all", "with-phone", "no-phone"]);
export type PeoplePhoneFilterType = z.infer<typeof peoplePhoneFilterEnum>;

export const peopleSortByEnum = z.enum(["hierarchy", "badge", "name", "created_at"]);
export type PeopleSortByType = z.infer<typeof peopleSortByEnum>;

export const peopleSortOrderEnum = z.enum(["asc", "desc"]);
export type PeopleSortOrderType = z.infer<typeof peopleSortOrderEnum>;

export const peopleQuerySchema = z.object({
  search: z.string().trim().optional(),
  designationId: z.string().optional(),
  groupId: z.string().optional(),
  phoneFilter: peoplePhoneFilterEnum.optional().default("all"),
  status: z.enum(["active", "archived", "all"]).default("active"),
  filter: peopleFilterEnum.optional(),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(5000).default(50),
  sortBy: peopleSortByEnum.default("hierarchy"),
  sortOrder: peopleSortOrderEnum.default("asc"),
});

export type PeopleQueryParams = z.input<typeof peopleQuerySchema>;
