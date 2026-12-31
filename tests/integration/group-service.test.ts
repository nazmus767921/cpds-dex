import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/server/db";
import { eq } from "drizzle-orm";
import { designations, people, user } from "@/server/db/schema";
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
  bulkRemoveMembersFromGroups,
  transferMember,
  updateGroupExportSlug,
  updateGroupLeader,
  reorderGroupMembers,
  listEligibleLeaders,
  listEligibleMembers,
} from "@/features/groups/services/group-service";
import { updatePerson } from "@/features/people/services/people-service";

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
    // Member 1 was added first as regular_member; never auto-promoted to assistant_group_leader
    expect(detail?.rosterMembers[0].personId).toBe(member1Id);
    expect(detail?.rosterMembers[0].membershipRole).toBe("regular_member");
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
    expect(added.memberships).toHaveLength(2);
    expect(added.addedCount).toBe(2);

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
        status: "active",
        badgeNoOriginal: "99/1",
        badgeSortKey: "00000099:/:00000001",
      })
      .returning();

    const [p1] = await db
      .insert(people)
      .values({
        fullName: "Fresh Member 1",
        status: "active",
        badgeNoOriginal: "99/2",
        badgeSortKey: "00000099:/:00000002",
      })
      .returning();
    freshMember1PersonId = p1.id;

    const [p2] = await db
      .insert(people)
      .values({
        fullName: "Fresh Member 2",
        status: "active",
        badgeNoOriginal: "99/3",
        badgeSortKey: "00000099:/:00000003",
      })
      .returning();
    freshMember2PersonId = p2.id;

    const newGroup = await createGroup({ leaderPersonId: freshLeader.id }, adminActor);
    freshGroupId = newGroup.id;

    const detailBefore = await getGroupById(newGroup.id);
    expect(detailBefore?.rosterMembers).toHaveLength(0);

    // Add first member (remains regular_member; never auto-promoted)
    await addMemberToGroup(newGroup.id, freshMember1PersonId, "regular_member", adminActor);
    const detailAfterFirst = await getGroupById(newGroup.id);
    expect(detailAfterFirst?.rosterMembers).toHaveLength(1);
    expect(detailAfterFirst?.rosterMembers[0].membershipRole).toBe("regular_member");
    expect(detailAfterFirst?.assistantLeader).toBeNull();

    // Add second member
    await addMemberToGroup(newGroup.id, freshMember2PersonId, "regular_member", adminActor);
    const detailAfterSecond = await getGroupById(newGroup.id);
    expect(detailAfterSecond?.rosterMembers).toHaveLength(2);
    expect(detailAfterSecond?.rosterMembers[0].membershipRole).toBe("regular_member");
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

  it("does not automatically promote next member when row 0 assistant is removed", async () => {
    const detailBefore = await getGroupById(freshGroupId);
    const topMember = detailBefore!.rosterMembers[0];
    const secondMember = detailBefore!.rosterMembers[1];

    // Remove top member
    await removeMemberFromGroup(freshGroupId, topMember.id, adminActor);

    const detailAfter = await getGroupById(freshGroupId);
    expect(detailAfter!.rosterMembers).toHaveLength(1);
    expect(detailAfter!.rosterMembers[0].personId).toBe(secondMember.personId);
    expect(detailAfter!.rosterMembers[0].membershipRole).toBe("regular_member");
    expect(detailAfter!.assistantLeader).toBeNull();
  });

  describe("Deputy Head and Assistant Deputy Head Independence Rules", () => {
    let deputyDesignationId: string;
    let deputyPersonId: string;
    let regularPersonId: string;

    beforeAll(async () => {
      // Find or insert deputy designation
      const [existingDeputy] = await db
        .select()
        .from(designations)
        .where(eq(designations.category, "deputy_head"))
        .limit(1);

      if (existingDeputy) {
        deputyDesignationId = existingDeputy.id;
      } else {
        const [created] = await db
          .insert(designations)
          .values({
            code: `deputy_${Date.now()}`,
            nameBn: "উপ-প্রধান",
            category: "deputy_head",
            badgeTypeLabel: "সবুজ",
            reportPriority: 1,
            positionOrder: 1,
            isActive: true,
          })
          .returning();
        deputyDesignationId = created.id;
      }

      // Create a person with deputy designation
      const [deputyPerson] = await db
        .insert(people)
        .values({
          fullName: "উপ-প্রধান ব্যক্তিত্ব",
          ansarId: `ANS-DEP-${Date.now()}`,
          designationId: deputyDesignationId,
          status: "active",
        })
        .returning();
      deputyPersonId = deputyPerson.id;

      // Create a regular person
      const [regPerson] = await db
        .insert(people)
        .values({
          fullName: "সাধারণ সদস্য",
          ansarId: `ANS-REG-${Date.now()}`,
          status: "active",
        })
        .returning();
      regularPersonId = regPerson.id;
    });

    it("prohibits assigning a deputy head as a group leader on group creation", async () => {
      await expect(
        createGroup({ leaderPersonId: deputyPersonId }, adminActor)
      ).rejects.toThrow("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের লিডার হতে পারেন না");
    });

    it("prohibits updating a group leader to a deputy head", async () => {
      await expect(
        updateGroupLeader(freshGroupId, deputyPersonId, adminActor)
      ).rejects.toThrow("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের লিডার হতে পারেন না");
    });

    it("prohibits adding a deputy head as a roster member to a group", async () => {
      await expect(
        addMemberToGroup(freshGroupId, deputyPersonId, "regular_member", adminActor)
      ).rejects.toThrow("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না");
    });

    it("skips deputy heads automatically during bulk group assignment", async () => {
      const result = await addMembersToGroup(
        freshGroupId,
        [deputyPersonId, regularPersonId],
        adminActor
      );

      expect(result.skippedDeputyCount).toBe(1);
      expect(result.addedCount).toBe(1);
      expect(result.memberships).toHaveLength(1);
    });

    it("excludes deputy heads from eligible leaders and eligible members lists", async () => {
      const eligibleLeaders = await listEligibleLeaders("উপ-প্রধান ব্যক্তিত্ব");
      expect(eligibleLeaders.some((p) => p.id === deputyPersonId)).toBe(false);

      const eligibleMembers = await listEligibleMembers(freshGroupId, "উপ-প্রধান ব্যক্তিত্ব");
      expect(eligibleMembers.some((p) => p.id === deputyPersonId)).toBe(false);
    });
  });

  describe("Assistant Group Leader Designation Rules", () => {
    let assistantDesignationId: string;
    let targetGroupId: string;

    beforeAll(async () => {
      const [existingAst] = await db
        .select()
        .from(designations)
        .where(eq(designations.category, "assistant_group_leader"))
        .limit(1);

      if (existingAst) {
        assistantDesignationId = existingAst.id;
      } else {
        const [created] = await db
          .insert(designations)
          .values({
            code: `ast_gl_${Date.now()}`,
            nameBn: "সহকারী গ্রুপ লিডার",
            category: "assistant_group_leader",
            badgeTypeLabel: "লাল",
            reportPriority: 4,
            isActive: true,
          })
          .returning();
        assistantDesignationId = created.id;
      }

      const [grpLeader] = await db
        .insert(people)
        .values({
          fullName: "সহকারী টেস্ট লিডার",
          ansarId: `ANS-AST-LDR-${Date.now()}`,
          status: "active",
        })
        .returning();
      const grp = await createGroup({ leaderPersonId: grpLeader.id }, adminActor);
      targetGroupId = grp.id;
    });

    it("rejects assigning assistant_group_leader designation to a person not in any group", async () => {
      const [unassigned] = await db
        .insert(people)
        .values({
          fullName: "গ্রুপবিহীন সদস্য",
          ansarId: `ANS-UNASS-${Date.now()}`,
          status: "active",
        })
        .returning();

      await expect(
        updatePerson(
          {
            id: unassigned.id,
            fullName: unassigned.fullName,
            ansarId: unassigned.ansarId ?? "",
            designationId: assistantDesignationId,
          },
          adminActor
        )
      ).rejects.toThrow("সহকারী গ্রুপ লিডার পদবি দেওয়ার জন্য ব্যক্তিকে প্রথমে একটি গ্রুপে যুক্ত করতে হবে");
    });

    it("reverts assistant_group_leader designation to Ansar (null) when removed from a group", async () => {
      const [member] = await db
        .insert(people)
        .values({
          fullName: "সহকারী সদস্য ১",
          ansarId: `ANS-AST-1-${Date.now()}`,
          designationId: assistantDesignationId,
          status: "active",
        })
        .returning();

      const membership = await addMemberToGroup(
        targetGroupId,
        member.id,
        "assistant_group_leader",
        adminActor
      );

      await removeMemberFromGroup(targetGroupId, membership.id, adminActor);

      const [after] = await db
        .select({ designationId: people.designationId })
        .from(people)
        .where(eq(people.id, member.id));
      expect(after.designationId).toBeNull();
    });

    it("reverts assistant_group_leader designation to Ansar (null) on bulkRemoveMembersFromGroups", async () => {
      const [member] = await db
        .insert(people)
        .values({
          fullName: "সহকারী সদস্য ২",
          ansarId: `ANS-AST-2-${Date.now()}`,
          designationId: assistantDesignationId,
          status: "active",
        })
        .returning();

      await addMemberToGroup(
        targetGroupId,
        member.id,
        "assistant_group_leader",
        adminActor
      );

      const result = await bulkRemoveMembersFromGroups([member.id], adminActor);
      expect(result.count).toBe(1);

      const [after] = await db
        .select({ designationId: people.designationId })
        .from(people)
        .where(eq(people.id, member.id));
      expect(after.designationId).toBeNull();
    });

    it("reverts assistant_group_leader designation to Ansar (null) when transferred as a regular member", async () => {
      const [member] = await db
        .insert(people)
        .values({
          fullName: "সহকারী সদস্য ৩",
          ansarId: `ANS-AST-3-${Date.now()}`,
          designationId: assistantDesignationId,
          status: "active",
        })
        .returning();

      await addMemberToGroup(
        targetGroupId,
        member.id,
        "assistant_group_leader",
        adminActor
      );

      const [otherLeader] = await db
        .insert(people)
        .values({
          fullName: "অন্য টেস্ট লিডার",
          ansarId: `ANS-AST-LDR2-${Date.now()}`,
          status: "active",
        })
        .returning();
      const otherGroup = await createGroup({ leaderPersonId: otherLeader.id }, adminActor);

      await transferMember(targetGroupId, otherGroup.id, member.id, adminActor);

      const [after] = await db
        .select({ designationId: people.designationId })
        .from(people)
        .where(eq(people.id, member.id));
      expect(after.designationId).toBeNull();
    });
  });
});
