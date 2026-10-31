import { z } from "zod";
import { ROLES } from "@/domain/authorization";

export const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "নাম অন্তত ২ অক্ষরের হতে হবে (Name must be at least 2 characters)"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("সঠিক ইমেইল ঠিকানা প্রদান করুন (Valid email is required)"),
  password: z
    .string()
    .min(8, "পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে (Minimum 8 characters)")
    .max(128),
  role: z.enum(ROLES),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const updateUserRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.enum(ROLES),
});

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;

export const setUserActiveStatusSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean(),
});

export type SetUserActiveStatusInput = z.infer<
  typeof setUserActiveStatusSchema
>;
