import { describe, it, expect, vi, beforeEach } from "vitest";
import * as auth from "@/server/auth";
import {
  createGroupAction,
  createBulkGroupsAction,
  addMemberToGroupAction,
  addMembersToGroupAction,
  transferMemberAction,
  archiveGroupAction,
  reorderGroupMembersAction,
  reorderGroupsAction,
  searchEligibleMembersAction,
  searchEligibleLeadersAction,
} from "@/features/groups/actions/group-actions";
import type { AuthenticatedActor } from "@/server/authorization";

vi.mock("@/server/auth", () => ({
  getCurrentActor: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/features/groups/services/group-service", () => ({
  createGroup: vi.fn().mockResolvedValue({ id: "mock-group-1" }),
  createBulkGroups: vi.fn().mockResolvedValue({ createdCount: 2, groupIds: ["mock-group-1", "mock-group-2"] }),
  updateGroupLeader: vi.fn().mockResolvedValue({ id: "mock-group-1" }),
  updateGroupExportSlug: vi.fn().mockResolvedValue({ id: "mock-group-1" }),
  addMemberToGroup: vi.fn().mockResolvedValue({ id: "mock-membership-1" }),
  addMembersToGroup: vi.fn().mockResolvedValue({
    addedCount: 2,
    skippedDeputyCount: 0,
    memberships: [{ id: "mock-membership-1" }, { id: "mock-membership-2" }],
  }),
  setAssistantGroupLeader: vi.fn().mockResolvedValue(undefined),
  removeMemberFromGroup: vi.fn().mockResolvedValue(undefined),
  transferMember: vi.fn().mockResolvedValue(undefined),
  archiveGroup: vi.fn().mockResolvedValue(undefined),
  reorderGroupMembers: vi.fn().mockResolvedValue(undefined),
  reorderGroups: vi.fn().mockResolvedValue(undefined),
  listEligibleMembers: vi.fn().mockResolvedValue([{ id: "p1", fullName: "Test Person" }]),
  listEligibleLeaders: vi.fn().mockResolvedValue([{ id: "leader-1", fullName: "Leader Person" }]),
}));

describe("Group Server Actions RBAC and Validation", () => {
  const adminActor: AuthenticatedActor = {
    id: "admin-1",
    name: "Admin User",
    email: "admin@cpds.local",
    role: "admin",
    isActive: true,
  };

  const editorActor: AuthenticatedActor = {
    id: "editor-1",
    name: "Editor User",
    email: "editor@cpds.local",
    role: "editor",
    isActive: true,
  };

  const viewerActor: AuthenticatedActor = {
    id: "viewer-1",
    name: "Viewer User",
    email: "viewer@cpds.local",
    role: "viewer",
    isActive: true,
  };

  const validUuid1 = "123e4567-e89b-12d3-a456-426614174000";
  const validUuid2 = "987fcdeb-51a2-43d7-9876-543210987654";
  const validUuid3 = "550e8400-e29b-41d4-a716-446655440000";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("denies createGroupAction for unauthenticated user", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(null);

    const result = await createGroupAction({
      leaderPersonId: validUuid1,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("লগইন");
    }
  });

  it("denies createGroupAction for viewer (lacks groups:create permission)", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await createGroupAction({
      leaderPersonId: validUuid1,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("allows createGroupAction for editor and admin with valid data", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await createGroupAction({
      leaderPersonId: validUuid1,
      exportSlugOverride: "my-platoon",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data?.id).toBe("mock-group-1");
    }
  });

  it("rejects createGroupAction with invalid uuid format", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(adminActor);

    const result = await createGroupAction({
      leaderPersonId: "not-a-valid-uuid",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBeDefined();
    }
  });

  it("denies createBulkGroupsAction for viewer", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await createBulkGroupsAction({
      leaderPersonIds: [validUuid1, validUuid2],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("allows createBulkGroupsAction for admin with valid leader ids", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(adminActor);

    const result = await createBulkGroupsAction({
      leaderPersonIds: [validUuid1, validUuid2],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data?.count).toBe(2);
      expect(result.data?.groupIds).toEqual(["mock-group-1", "mock-group-2"]);
    }
  });

  it("rejects createBulkGroupsAction with empty leader ids array", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(adminActor);

    const result = await createBulkGroupsAction({
      leaderPersonIds: [],
    });

    expect(result.success).toBe(false);
  });

  it("denies addMemberToGroupAction for viewer", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await addMemberToGroupAction({
      groupId: validUuid1,
      personId: validUuid2,
      membershipRole: "regular_member",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("allows addMemberToGroupAction for editor", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await addMemberToGroupAction({
      groupId: validUuid1,
      personId: validUuid2,
      membershipRole: "assistant_group_leader",
    });

    expect(result.success).toBe(true);
  });

  it("denies transferMemberAction for viewer", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await transferMemberAction({
      sourceGroupId: validUuid1,
      targetGroupId: validUuid2,
      personId: validUuid3,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("allows archiveGroupAction for admin and editor", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(adminActor);

    const result = await archiveGroupAction({
      groupId: validUuid1,
    });

    expect(result.success).toBe(true);
  });

  it("denies addMembersToGroupAction for viewer", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await addMembersToGroupAction({
      groupId: validUuid1,
      personIds: [validUuid2, validUuid3],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("allows addMembersToGroupAction for editor with valid data", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await addMembersToGroupAction({
      groupId: validUuid1,
      personIds: [validUuid2, validUuid3],
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data?.count).toBe(2);
    }
  });

  it("denies reorderGroupMembersAction for viewer", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await reorderGroupMembersAction({
      groupId: validUuid1,
      orderedMemberIds: [validUuid2, validUuid3],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("rejects reorderGroupMembersAction with invalid UUID or empty member list", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await reorderGroupMembersAction({
      groupId: "invalid-uuid",
      orderedMemberIds: [],
    });

    expect(result.success).toBe(false);
  });

  it("allows reorderGroupMembersAction for editor with valid data", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await reorderGroupMembersAction({
      groupId: validUuid1,
      orderedMemberIds: [validUuid2, validUuid3],
    });

    expect(result.success).toBe(true);
  });

  it("denies searchEligibleMembersAction for unauthenticated actor", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(null);

    const result = await searchEligibleMembersAction({
      groupId: validUuid1,
      query: "test",
    });

    expect(result.success).toBe(false);
  });

  it("allows searchEligibleMembersAction for editor", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await searchEligibleMembersAction({
      groupId: validUuid1,
      query: "test",
      limit: 10,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(1);
    }
  });

  it("denies searchEligibleLeadersAction for unauthenticated actor", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(null);

    const result = await searchEligibleLeadersAction({
      query: "leader",
    });

    expect(result.success).toBe(false);
  });

  it("allows searchEligibleLeadersAction for viewer and returns matching leaders", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await searchEligibleLeadersAction({
      query: "leader",
      limit: 25,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toHaveLength(1);
      expect(result.data?.[0].fullName).toBe("Leader Person");
    }
  });

  it("denies reorderGroupsAction for viewer", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const result = await reorderGroupsAction({
      orderedGroupIds: [validUuid1, validUuid2],
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toContain("অনুমতি");
    }
  });

  it("rejects reorderGroupsAction with invalid UUID or empty group list", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await reorderGroupsAction({
      orderedGroupIds: [],
    });

    expect(result.success).toBe(false);
  });

  it("allows reorderGroupsAction for editor with valid group IDs", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const result = await reorderGroupsAction({
      orderedGroupIds: [validUuid1, validUuid2],
    });

    expect(result.success).toBe(true);
  });
});
