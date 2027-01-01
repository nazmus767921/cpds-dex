"use server";

import { revalidatePath } from "next/cache";
import { CACHE_TAGS, invalidateCacheTags } from "@/server/cache/tags";
import { getCurrentActor } from "@/server/auth";
import { assertPermission } from "@/server/authorization";
import {
  createGroup,
  createBulkGroups,
  updateGroupLeader,
  updateGroupExportSlug,
  addMemberToGroup,
  addMembersToGroup,
  setAssistantGroupLeader,
  demoteAssistantGroupLeader,
  removeMemberFromGroup,
  bulkRemoveMembersFromGroups,
  transferMember,
  reorderGroupMembers,
  reorderGroups,
  listEligibleMembers,
  listEligibleLeaders,
  getGroupById,
  type GroupRosterMember,
} from "@/features/groups/services/group-service";
import {
  createGroupSchema,
  createBulkGroupsSchema,
  updateGroupLeaderSchema,
  updateGroupExportSlugSchema,
  addMemberToGroupSchema,
  addMembersToGroupSchema,
  setAssistantLeaderSchema,
  removeMemberSchema,
  bulkRemoveMembersSchema,
  transferMemberSchema,
  reorderGroupMembersSchema,
  reorderGroupsSchema,
  searchEligibleMembersSchema,
  searchEligibleLeadersSchema,
  type CreateGroupInput,
  type CreateBulkGroupsInput,
  type UpdateGroupLeaderInput,
  type UpdateGroupExportSlugInput,
  type AddMemberToGroupInput,
  type AddMembersToGroupInput,
  type SetAssistantLeaderInput,
  type RemoveMemberInput,
  type BulkRemoveMembersInput,
  type TransferMemberInput,
  type ReorderGroupMembersInput,
  type ReorderGroupsInput,
  type SearchEligibleMembersInput,
  type SearchEligibleLeadersInput,
} from "../schemas/group-schemas";

export type ActionResult<T = unknown> =
  | { success: true; data?: T }
  | { success: false; error: string };

function handleError(err: unknown): ActionResult<never> {
  if (err instanceof Error) {
    return { success: false, error: err.message };
  }
  return { success: false, error: "একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।" };
}

export async function createGroupAction(
  rawInput: CreateGroupInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:create");

    const parsed = createGroupSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const group = await createGroup(parsed.data, actor);
    invalidateCacheTags(CACHE_TAGS.groups, CACHE_TAGS.people, CACHE_TAGS.reports);
    revalidatePath("/groups");
    return { success: true, data: { id: group.id } };
  } catch (err) {
    return handleError(err);
  }
}

export async function createBulkGroupsAction(
  rawInput: CreateBulkGroupsInput
): Promise<ActionResult<{ count: number; groupIds: string[] }>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:create");

    const parsed = createBulkGroupsSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const result = await createBulkGroups(parsed.data, actor);
    invalidateCacheTags(CACHE_TAGS.groups, CACHE_TAGS.people, CACHE_TAGS.reports);
    revalidatePath("/groups");
    return {
      success: true,
      data: { count: result.createdCount, groupIds: result.groupIds },
    };
  } catch (err) {
    return handleError(err);
  }
}

export async function updateGroupLeaderAction(
  rawInput: UpdateGroupLeaderInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:update");

    const parsed = updateGroupLeaderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await updateGroupLeader(parsed.data.groupId, parsed.data.leaderPersonId, actor);
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function updateGroupExportSlugAction(
  rawInput: UpdateGroupExportSlugInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:update");

    const parsed = updateGroupExportSlugSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await updateGroupExportSlug(
      parsed.data.groupId,
      parsed.data.exportSlugOverride ?? null,
      actor
    );
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function addMemberToGroupAction(
  rawInput: AddMemberToGroupInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = addMemberToGroupSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const membership = await addMemberToGroup(
      parsed.data.groupId,
      parsed.data.personId,
      parsed.data.membershipRole,
      actor
    );
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/dashboard");
    revalidatePath("/groups");
    revalidatePath("/people");
    revalidatePath("/reports");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return { success: true, data: { id: membership.id } };
  } catch (err) {
    return handleError(err);
  }
}

export async function addMembersToGroupAction(
  rawInput: AddMembersToGroupInput
): Promise<
  ActionResult<{
    count: number;
    skippedDeputyCount?: number;
    membershipIds: string[];
  }>
> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = addMembersToGroupSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const result = await addMembersToGroup(
      parsed.data.groupId,
      parsed.data.personIds,
      actor
    );
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/dashboard");
    revalidatePath("/groups");
    revalidatePath("/people");
    revalidatePath("/reports");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return {
      success: true,
      data: {
        count: result.addedCount,
        skippedDeputyCount: result.skippedDeputyCount,
        membershipIds: result.memberships.map((m) => m.id),
      },
    };
  } catch (err) {
    return handleError(err);
  }
}

export async function setAssistantGroupLeaderAction(
  rawInput: SetAssistantLeaderInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = setAssistantLeaderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await setAssistantGroupLeader(parsed.data.groupId, parsed.data.personId, actor);
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function demoteAssistantGroupLeaderAction(
  rawInput: SetAssistantLeaderInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = setAssistantLeaderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await demoteAssistantGroupLeader(parsed.data.groupId, parsed.data.personId, actor);
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function removeMemberFromGroupAction(
  rawInput: RemoveMemberInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = removeMemberSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await removeMemberFromGroup(parsed.data.groupId, parsed.data.membershipId, actor);
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function bulkRemoveMembersFromGroupsAction(
  rawInput: BulkRemoveMembersInput
): Promise<
  ActionResult<{
    count: number;
    skippedLeaderCount: number;
    skippedUnassignedCount: number;
    affectedGroupIds: string[];
  }>
> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = bulkRemoveMembersSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const result = await bulkRemoveMembersFromGroups(parsed.data.personIds, actor);
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.people,
      CACHE_TAGS.reports,
      ...result.affectedGroupIds.map((id) => CACHE_TAGS.group(id))
    );
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath("/reports");
    for (const groupId of result.affectedGroupIds) {
      revalidatePath(`/groups/${groupId}`);
    }
    return { success: true, data: result };
  } catch (err) {
    return handleError(err);
  }
}

export async function transferMemberAction(
  rawInput: TransferMemberInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = transferMemberSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await transferMember(
      parsed.data.sourceGroupId,
      parsed.data.targetGroupId,
      parsed.data.personId,
      actor
    );
    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.sourceGroupId),
      CACHE_TAGS.group(parsed.data.targetGroupId),
      CACHE_TAGS.people,
      CACHE_TAGS.reports
    );
    revalidatePath("/people");
    revalidatePath("/groups");
    revalidatePath(`/groups/${parsed.data.sourceGroupId}`);
    revalidatePath(`/groups/${parsed.data.targetGroupId}`);
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function reorderGroupMembersAction(
  rawInput: ReorderGroupMembersInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = reorderGroupMembersSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await reorderGroupMembers(
      parsed.data.groupId,
      parsed.data.orderedMemberIds,
      actor
    );

    invalidateCacheTags(
      CACHE_TAGS.groups,
      CACHE_TAGS.group(parsed.data.groupId),
      CACHE_TAGS.reports
    );
    revalidatePath("/groups");
    revalidatePath("/issues");
    revalidatePath(`/groups/${parsed.data.groupId}`);
    revalidatePath("/reports");
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function reorderGroupsAction(
  rawInput: ReorderGroupsInput
): Promise<ActionResult> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:assign");

    const parsed = reorderGroupsSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    await reorderGroups(parsed.data.orderedGroupIds, actor);

    invalidateCacheTags(CACHE_TAGS.groups, CACHE_TAGS.reports);
    revalidatePath("/groups");
    revalidatePath("/reports");
    return { success: true };
  } catch (err) {
    return handleError(err);
  }
}

export async function searchEligibleMembersAction(
  rawInput: SearchEligibleMembersInput
): Promise<
  ActionResult<
    Array<{
      id: string;
      fullName: string;
      ansarId: string | null;
      phone: string | null;
      badgeNoOriginal: string | null;
    }>
  >
> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:view");

    const parsed = searchEligibleMembersSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const members = await listEligibleMembers(
      parsed.data.groupId,
      parsed.data.query,
      parsed.data.limit
    );

    return { success: true, data: members };
  } catch (err) {
    return handleError(err);
  }
}

/**
 * Loads updated group report preview rows dynamically.
 */
/**
 * Searches active people eligible to be group leaders (server-side search).
 */
export async function searchEligibleLeadersAction(
  rawInput?: SearchEligibleLeadersInput
): Promise<
  ActionResult<
    Array<{
      id: string;
      fullName: string;
      ansarId: string | null;
      phone: string | null;
      badgeNoOriginal: string | null;
    }>
  >
> {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:view");

    const parsed = searchEligibleLeadersSchema.safeParse(rawInput || {});
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "অবৈধ ইনপুট ডাটা।",
      };
    }

    const leaders = await listEligibleLeaders(
      parsed.data.query,
      parsed.data.limit
    );

    return { success: true, data: leaders };
  } catch (err) {
    return handleError(err);
  }
}

/**
 * Loads updated group report preview rows dynamically.
 */
export async function getGroupReportPreviewRowsAction(groupId: string) {
  try {
    const actor = await getCurrentActor();
    if (!actor) {
      return { success: false, error: "লগইন করা আবশ্যক।" };
    }
    assertPermission(actor, "groups:view");

    const group = await getGroupById(groupId);
    if (!group) {
      return { success: false, error: "গ্রুপটি পাওয়া যায়নি।" };
    }

    const { buildGroupReportPayload } = await import("@/domain/reports/group-engine");
    const payload = buildGroupReportPayload({
      id: group.id,
      name: group.leader.fullName,
      leader: {
        id: group.leader.id,
        name: group.leader.fullName,
        badgeNo: group.leader.badgeNoOriginal,
        phone: group.leader.phone,
        ansarId: group.leader.ansarId,
      },
      exportSlugOverride: group.exportSlugOverride,
      members: group.rosterMembers.map((m: GroupRosterMember) => ({
        id: m.id,
        personId: m.personId,
        name: m.name,
        badgeNo: m.badgeNo,
        ansarId: m.ansarId,
        codeNo: m.codeNo,
        phone: m.phone,
        fatherName: m.fatherName,
        motherName: m.motherName,
        membershipRole: m.membershipRole,
        sortOrder: m.sortOrder,
      })),
    });

    return {
      success: true,
      data: {
        rows: payload.rows,
        issues: payload.issues,
      },
    };
  } catch (err) {
    return handleError(err);
  }
}
