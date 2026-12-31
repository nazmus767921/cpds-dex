import { z } from "zod";

export const createGroupSchema = z.object({
  leaderPersonId: z.string().uuid("একটি বৈধ লিডার নির্বাচন আবশ্যক।"),
  exportSlugOverride: z
    .string()
    .trim()
    .max(100, "স্লাগ সর্বোচ্চ ১০০ অক্ষরের মধ্যে হতে হবে।")
    .nullable()
    .optional(),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;

export const createBulkGroupsSchema = z.object({
  leaderPersonIds: z
    .array(z.string().uuid("অবৈধ লিডার আইডি।"))
    .min(1, "কমপক্ষে একজন লিডার নির্বাচন আবশ্যক।")
    .max(100, "একসাথে সর্বোচ্চ ১০০টি গ্রুপ তৈরি করা যাবে।"),
});

export type CreateBulkGroupsInput = z.infer<typeof createBulkGroupsSchema>;

export const updateGroupLeaderSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  leaderPersonId: z.string().uuid("একটি বৈধ লিডার নির্বাচন আবশ্যক।"),
});

export type UpdateGroupLeaderInput = z.infer<typeof updateGroupLeaderSchema>;

export const updateGroupExportSlugSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  exportSlugOverride: z
    .string()
    .trim()
    .max(100, "স্লাগ সর্বোচ্চ ১০০ অক্ষরের মধ্যে হতে হবে।")
    .nullable()
    .optional(),
});

export type UpdateGroupExportSlugInput = z.infer<
  typeof updateGroupExportSlugSchema
>;

export const addMemberToGroupSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  personId: z.string().uuid("একটি বৈধ সদস্য নির্বাচন আবশ্যক।"),
  membershipRole: z
    .enum(["assistant_group_leader", "regular_member"])
    .default("regular_member"),
});

export type AddMemberToGroupInput = z.infer<typeof addMemberToGroupSchema>;

export const addMembersToGroupSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  personIds: z
    .array(z.string().uuid("অবৈধ সদস্য আইডি।"))
    .min(1, "কমপক্ষে একজন সদস্য নির্বাচন করতে হবে।"),
});

export type AddMembersToGroupInput = z.infer<typeof addMembersToGroupSchema>;

export const setAssistantLeaderSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  personId: z.string().uuid("একটি বৈধ ব্যক্তি নির্বাচন আবশ্যক।"),
});

export type SetAssistantLeaderInput = z.infer<typeof setAssistantLeaderSchema>;

export const removeMemberSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  membershipId: z.string().uuid("অবৈধ সদস্যপদ আইডি।"),
});

export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;

export const bulkRemoveMembersSchema = z.object({
  personIds: z
    .array(z.string().uuid("অবৈধ সদস্য আইডি।"))
    .min(1, "কমপক্ষে একজন সদস্য নির্বাচন করতে হবে।"),
});

export type BulkRemoveMembersInput = z.infer<typeof bulkRemoveMembersSchema>;

export const transferMemberSchema = z.object({
  sourceGroupId: z.string().uuid("অবৈধ উৎস গ্রুপ আইডি।"),
  targetGroupId: z.string().uuid("অবৈধ গন্তব্য গ্রুপ আইডি।"),
  personId: z.string().uuid("অবৈধ সদস্য আইডি।"),
});

export type TransferMemberInput = z.infer<typeof transferMemberSchema>;

export const reorderGroupMembersSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  orderedMemberIds: z
    .array(z.string().uuid("অবৈধ সদস্য আইডি।"))
    .min(1, "কমপক্ষে একজন সদস্য আবশ্যক।"),
});

export type ReorderGroupMembersInput = z.infer<
  typeof reorderGroupMembersSchema
>;

export const reorderGroupsSchema = z.object({
  orderedGroupIds: z
    .array(z.string().uuid("অবৈধ গ্রুপ আইডি।"))
    .min(1, "কমপক্ষে একটি গ্রুপ আবশ্যক।"),
});

export type ReorderGroupsInput = z.infer<typeof reorderGroupsSchema>;

export const searchEligibleMembersSchema = z.object({
  groupId: z.string().uuid("অবৈধ গ্রুপ আইডি।"),
  query: z.string().optional(),
  limit: z.number().int().min(1).max(50).optional().default(10),
});

export type SearchEligibleMembersInput = z.input<
  typeof searchEligibleMembersSchema
>;

export const searchEligibleLeadersSchema = z.object({
  query: z.string().optional(),
  limit: z.number().int().min(1).max(100).optional().default(30),
});

export type SearchEligibleLeadersInput = z.input<
  typeof searchEligibleLeadersSchema
>;

