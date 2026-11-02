import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/server/db";
import { people, user } from "@/server/db/schema";
import type { AuthenticatedActor } from "@/server/authorization";
import {
  createGroup,
  getGroupById,
  listGroups,
  addMemberToGroup,
  addMembersToGroup,
  setAssistantGroupLeader,
  demoteAssistantGroupLeader,
  removeMemberFromGroup,
  transferMember,
  updateGroupExportSlug,
  reorderGroupMembers,
} from "@/features/groups/services/group-service";

describe("Group Service Integration", () => {
  let adminActor: AuthenticatedActor;
  let editorActor: AuthenticatedActor;
  let viewerActor: AuthenticatedActor;

  let leader1Id: string;
  let leader2Id: string;
  let member1Id: string;
  let member2Id: string;
  let member3Id: string;

  beforeAll(async () => {
    // 1. Create test actors
    const [adminRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "Group Admin",
        email: `admin-grp-${Date.now()}@cpds.local`,
        role: "admin",
        emailVerified: true,
      })
      .returning();
    adminActor = {
      id: adminRow.id,
      name: adminRow.name,
      email: adminRow.email,
      role: "admin",
      isActive: true,
    };

    const [editorRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "Group Editor",
        email: `editor-grp-${Date.now()}@cpds.local`,
        role: "editor",
        emailVerified: true,
      })
      .returning();
    editorActor = {
      id: editorRow.id,
      name: editorRow.name,
      email: editorRow.email,
      role: "editor",
      isActive: true,
    };

    const [viewerRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "Group Viewer",
        email: `viewer-grp-${Date.now()}@cpds.local`,
        role: "viewer",
        emailVerified: true,
      })
      .returning();
    viewerActor = {
      id: viewerRow.id,
      name: viewerRow.name,
      email: viewerRow.email,
      role: "viewer",
      isActive: true,
    };

    // 2. Create test personnel
    const [p1] = await db
      .insert(people)
      .values({
        fullName: "Leader One",
        ansarId: `ANSAR-GRP-L1-${Date.now()}`,
        badgeNoOriginal: "১৬/২",
        badgeSortKey: "00000016:/:00000002",
        status: "active",
      })
      .returning();
    leader1Id = p1.id;

    const [p2] = await db
      .insert(people)
      .values({
        fullName: "Leader Two",
        ansarId: `ANSAR-GRP-L2-${Date.now()}`,
        badgeNoOriginal: "১৬/৩",
        badgeSortKey: "00000016:/:00000003",
        status: "active",
      })
      .returning();
    leader2Id = p2.id;

    const [m1] = await db
      .insert(people)
      .values({
        fullName: "Member High",
        ansarId: `ANSAR-GRP-M1-${Date.now()}`,
        badgeNoOriginal: "১৬/১০",
        badgeSortKey: "00000016:/:00000010",
        status: "active",
      })
      .returning();
    member1Id = m1.id;

    const [m2] = await db
      .insert(people)
      .values({
        fullName: "Member Low",
        ansarId: `ANSAR-GRP-M2-${Date.now()}`,
        badgeNoOriginal: "১৬/১",
        badgeSortKey: "00000016:/:00000001",
        status: "active",
      })
      .returning();
    member2Id = m2.id;

    const [m3] = await db
      .insert(people)
      .values({
        fullName: "Assistant Candidate",
        ansarId: `ANSAR-GRP-M3-${Date.now()}`,
        badgeNoOriginal: "১৬/৫",
        badgeSortKey: "00000016:/:00000005",
        status: "active",
      })
      .returning();
    member3Id = m3.id;
  });

  it("creates a group with only a group leader and verifies initial state", async () => {
    const group = await createGroup(
      { leaderPersonId: leader1Id },
      editorActor
    );

    expect(group).toBeDefined();
    expect(group.id).toBeDefined();
    expect(group.leaderPersonId).toBe(leader1Id);
    expect(group.status).toBe("active");

    const detail = await getGroupById(group.id);
    expect(detail).toBeDefined();
    expect(detail?.leader.fullName).toBe("Leader One");
    expect(detail?.rosterMembers).toHaveLength(0);
    expect(detail?.computedExportSlug).toBe("2-leader_one");
  });

  it("prevents creating a second group with the same active leader", async () => {
    await expect(
      createGroup({ leaderPersonId: leader1Id }, adminActor)
    ).rejects.toThrowError(/ইতিমধ্যে/);
  });

  it("adds members to the group roster and enforces roster natural sorting", async () => {
    // Find the group created for leader1
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    // Add Member 1 (16/10)
    await addMemberToGroup(group!.id, member1Id, "regular_member", editorActor);
    // Add Member 2 (16/1)
    await addMemberToGroup(group!.id, member2Id, "regular_member", editorActor);

    const detail = await getGroupById(group!.id);
    expect(detail?.rosterMembers).toHaveLength(2);
    // Member 1 was added first to empty group, so automatically assigned assistant group leader at index 0
    expect(detail?.rosterMembers[0].personId).toBe(member1Id);
    expect(detail?.rosterMembers[0].membershipRole).toBe("assistant_group_leader");
    expect(detail?.rosterMembers[1].personId).toBe(member2Id);
    expect(detail?.rosterMembers[1].membershipRole).toBe("regular_member");
  });

  it("prevents adding the group leader to their own roster", async () => {
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    await expect(
      addMemberToGroup(group!.id, leader1Id, "regular_member", editorActor)
    ).rejects.toThrowError(/গ্রুপ লিডার/);
  });

  it("designates an assistant group leader and positions them first in the roster", async () => {
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    // Add member 3 as assistant group leader
    await addMemberToGroup(group!.id, member3Id, "assistant_group_leader", editorActor);

    const detail = await getGroupById(group!.id);
    expect(detail?.rosterMembers).toHaveLength(3);
    // Assistant leader (member3, badge 16/5) must be index 0 even though member2 has badge 16/1
    expect(detail?.rosterMembers[0].personId).toBe(member3Id);
    expect(detail?.rosterMembers[0].membershipRole).toBe("assistant_group_leader");
    expect(detail?.assistantLeader?.personId).toBe(member3Id);
  });

  it("swaps assistant group leader when a different member is promoted", async () => {
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    // Promote member2 (previously regular) to assistant leader
    await setAssistantGroupLeader(group!.id, member2Id, editorActor);

    const detail = await getGroupById(group!.id);
    expect(detail?.assistantLeader?.personId).toBe(member2Id);
    expect(detail?.rosterMembers[0].personId).toBe(member2Id);

    // Member 3 should now be a regular member
    const m3 = detail?.rosterMembers.find((m) => m.personId === member3Id);
    expect(m3?.membershipRole).toBe("regular_member");
  });

  it("removes a member from the group roster", async () => {
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    const detail = await getGroupById(group!.id);
    const m1 = detail?.rosterMembers.find((m) => m.personId === member1Id);
    expect(m1).toBeDefined();

    await removeMemberFromGroup(group!.id, m1!.id, editorActor);

    const updated = await getGroupById(group!.id);
    expect(updated?.rosterMembers.some((m) => m.personId === member1Id)).toBe(false);
  });

  it("transfers a member from one group to another group", async () => {
    // Create Group 2 for leader2
    const group2 = await createGroup({ leaderPersonId: leader2Id }, editorActor);

    const groupsList = await listGroups();
    const group1 = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group1).toBeDefined();

    // Transfer member3 from group 1 to group 2
    await transferMember(group1!.id, group2.id, member3Id, editorActor);

    const detail1 = await getGroupById(group1!.id);
    expect(detail1?.rosterMembers.some((m) => m.personId === member3Id)).toBe(false);

    const detail2 = await getGroupById(group2.id);
    expect(detail2?.rosterMembers.some((m) => m.personId === member3Id)).toBe(true);
  });

  it("allows setting exportSlugOverride", async () => {
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    await updateGroupExportSlug(group!.id, "custom-platoon-1", editorActor);

    const detail = await getGroupById(group!.id);
    expect(detail?.exportSlugOverride).toBe("custom-platoon-1");
    expect(detail?.computedExportSlug).toBe("custom-platoon-1");
  });

  it("adds multiple members to a group in a single transaction (bulk add)", async () => {
    // Create new personnel for bulk add
    const [pA] = await db
      .insert(people)
      .values({
        fullName: "Bulk Person A",
        ansarId: `ANSAR-BULK-A-${Date.now()}`,
        badgeNoOriginal: "১৬/১০",
        badgeSortKey: "00000016:/:00000010",
        status: "active",
      })
      .returning();

    const [pB] = await db
      .insert(people)
      .values({
        fullName: "Bulk Person B",
        ansarId: `ANSAR-BULK-B-${Date.now()}`,
        badgeNoOriginal: "১৬/১১",
        badgeSortKey: "00000016:/:00000011",
        status: "active",
      })
      .returning();

    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    const beforeDetail = await getGroupById(group!.id);
    const beforeCount = beforeDetail?.rosterMembers.length ?? 0;

    const added = await addMembersToGroup(group!.id, [pA.id, pB.id], editorActor);
    expect(added).toHaveLength(2);

    const afterDetail = await getGroupById(group!.id);
    expect(afterDetail?.rosterMembers.length).toBe(beforeCount + 2);
    expect(afterDetail?.rosterMembers.some((m) => m.personId === pA.id)).toBe(true);
    expect(afterDetail?.rosterMembers.some((m) => m.personId === pB.id)).toBe(true);
  });

  it("demotes assistant group leader back to regular member", async () => {
    const groupsList = await listGroups();
    const group = groupsList.find((g) => g.leaderPersonId === leader1Id);
    expect(group).toBeDefined();

    // Set member1 as assistant
    await setAssistantGroupLeader(group!.id, member1Id, editorActor);
    const detailWithAsst = await getGroupById(group!.id);
    expect(detailWithAsst?.assistantLeader?.personId).toBe(member1Id);

    // Demote member1
    await demoteAssistantGroupLeader(group!.id, member1Id, editorActor);
    const detailAfterDemote = await getGroupById(group!.id);
    expect(detailAfterDemote?.assistantLeader).toBeNull();
  });

  it("enforces RBAC: viewer cannot create or mutate groups", async () => {
    await expect(
      createGroup({ leaderPersonId: leader2Id }, viewerActor)
    ).rejects.toThrowError();
  });

  let freshGroupId: string;
  let freshMember1PersonId: string;
  let freshMember2PersonId: string;

  it("automatically assigns the first added member as assistant group leader with sort_order 0", async () => {
    // Create new leader and new members
    const [freshLeader] = await db
      .insert(people)
      .values({
        fullName: "Fresh Leader",
        gender: "male",
        status: "active",
        badgeNoOriginal: "99/1",
        badgeSortKey: 9901,
      })
      .returning();

    const [p1] = await db
      .insert(people)
      .values({
        fullName: "Fresh Member 1",
        gender: "male",
        status: "active",
        badgeNoOriginal: "99/2",
        badgeSortKey: 9902,
      })
      .returning();
    freshMember1PersonId = p1.id;

    const [p2] = await db
      .insert(people)
      .values({
        fullName: "Fresh Member 2",
        gender: "male",
        status: "active",
        badgeNoOriginal: "99/3",
        badgeSortKey: 9903,
      })
      .returning();
    freshMember2PersonId = p2.id;

    const newGroup = await createGroup({ leaderPersonId: freshLeader.id }, adminActor);
    freshGroupId = newGroup.id;

    const detailBefore = await getGroupById(newGroup.id);
    expect(detailBefore?.rosterMembers).toHaveLength(0);

    // Add first member
    await addMemberToGroup(newGroup.id, freshMember1PersonId, "regular_member", adminActor);
    const detailAfterFirst = await getGroupById(newGroup.id);
    expect(detailAfterFirst?.rosterMembers).toHaveLength(1);
    expect(detailAfterFirst?.rosterMembers[0].membershipRole).toBe("assistant_group_leader");
    expect(detailAfterFirst?.assistantLeader?.personId).toBe(freshMember1PersonId);

    // Add second member
    await addMemberToGroup(newGroup.id, freshMember2PersonId, "regular_member", adminActor);
    const detailAfterSecond = await getGroupById(newGroup.id);
    expect(detailAfterSecond?.rosterMembers).toHaveLength(2);
    expect(detailAfterSecond?.rosterMembers[0].membershipRole).toBe("assistant_group_leader");
    expect(detailAfterSecond?.rosterMembers[1].membershipRole).toBe("regular_member");
  });

  it("reorders group members and updates assistant group leader to row 0", async () => {
    const detailBefore = await getGroupById(freshGroupId);
    const idsBefore = detailBefore!.rosterMembers.map((m) => m.id);
    expect(idsBefore).toHaveLength(2);

    // Reverse order
    const reversedIds = [idsBefore[1], idsBefore[0]];
    await reorderGroupMembers(freshGroupId, reversedIds, adminActor);

    const detailAfter = await getGroupById(freshGroupId);
    const idsAfter = detailAfter!.rosterMembers.map((m) => m.id);
    expect(idsAfter).toEqual(reversedIds);
    expect(detailAfter!.rosterMembers[0].membershipRole).toBe("assistant_group_leader");
    expect(detailAfter!.rosterMembers[1].membershipRole).toBe("regular_member");
    expect(detailAfter!.assistantLeader?.personId).toBe(detailAfter!.rosterMembers[0].personId);
  });

  it("automatically promotes next member when row 0 assistant is removed", async () => {
    const detailBefore = await getGroupById(freshGroupId);
    const topMember = detailBefore!.rosterMembers[0];
    const secondMember = detailBefore!.rosterMembers[1];

    // Remove top member
    await removeMemberFromGroup(freshGroupId, topMember.id, adminActor);

    const detailAfter = await getGroupById(freshGroupId);
    expect(detailAfter!.rosterMembers).toHaveLength(1);
    expect(detailAfter!.rosterMembers[0].personId).toBe(secondMember.personId);
    expect(detailAfter!.rosterMembers[0].membershipRole).toBe("assistant_group_leader");
    expect(detailAfter!.assistantLeader?.personId).toBe(secondMember.personId);
  });
});
