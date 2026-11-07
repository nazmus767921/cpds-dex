import { describe, it, expect, beforeAll } from "vitest";
import { db } from "@/server/db";
import { and, eq } from "drizzle-orm";
import { designations, groupMemberships, groups, people, user } from "@/server/db/schema";
import type { AuthenticatedActor } from "@/server/authorization";
import {
  createGroup,
  listGroups,
  updateGroupLeader,
  reconcileGroupLeaderGroups,
  addMemberToGroup,
} from "@/features/groups/services/group-service";
import {
  createPerson,
  updatePerson,
  archivePerson,
} from "@/features/people/services/people-service";

describe("Group Leader Auto-Sync & Two-Way Lifecycle Integration", () => {
  let adminActor: AuthenticatedActor;
  let groupLeaderDesId: string;

  beforeAll(async () => {
    const [adminRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "AutoSync Admin",
        email: `autosync-${Date.now()}@cpds.local`,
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

    const [glDes] = await db
      .select({ id: designations.id })
      .from(designations)
      .where(eq(designations.category, "group_leader"))
      .limit(1);

    expect(glDes).toBeDefined();
    groupLeaderDesId = glDes.id;
  });

  it("automatically creates an active group when a person is created with group_leader designation", async () => {
    const suffix = Date.now().toString().slice(-6);
    const newLeader = await createPerson(
      {
        fullName: `Leader Auto ${suffix}`,
        ansarId: `ANS-AUTO-${suffix}`,
        badgeNoOriginal: "১০০",
        designationId: groupLeaderDesId,
      },
      adminActor
    );

    // Verify an active group was automatically created for this leader
    const [createdGroup] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.leaderPersonId, newLeader.id), eq(groups.status, "active")));

    expect(createdGroup).toBeDefined();
    expect(createdGroup.leaderPersonId).toBe(newLeader.id);
    expect(createdGroup.status).toBe("active");
  });

  it("reconciles unassigned group leaders and sorts them by badgeSortKey", async () => {
    const suffix = Date.now().toString().slice(-6);

    // Insert 2 people with group_leader designation directly into DB without group
    const [leaderA] = await db
      .insert(people)
      .values({
        fullName: `Leader B20 ${suffix}`,
        ansarId: `ANS-B20-${suffix}`,
        badgeNoOriginal: "২০",
        badgeSortKey: "0000000020",
        designationId: groupLeaderDesId,
        status: "active",
        createdById: adminActor.id,
        updatedById: adminActor.id,
      })
      .returning();

    const [leaderB] = await db
      .insert(people)
      .values({
        fullName: `Leader B05 ${suffix}`,
        ansarId: `ANS-B05-${suffix}`,
        badgeNoOriginal: "৫",
        badgeSortKey: "0000000005",
        designationId: groupLeaderDesId,
        status: "active",
        createdById: adminActor.id,
        updatedById: adminActor.id,
      })
      .returning();

    // Call reconcileGroupLeaderGroups without actor (simulating listGroups() call in Server Component)
    const res = await reconcileGroupLeaderGroups();
    expect(res.createdCount).toBeGreaterThanOrEqual(2);

    const [groupB05] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.leaderPersonId, leaderB.id), eq(groups.status, "active")));

    const [groupB20] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.leaderPersonId, leaderA.id), eq(groups.status, "active")));

    expect(groupB05).toBeDefined();
    expect(groupB20).toBeDefined();
    // Leader with badge ৫ should have lower sortOrder than badge ২০
    expect(groupB05.sortOrder).toBeLessThan(groupB20.sortOrder);
  });

  it("performs two-way sync: creating group sets leader designation, and replacing leader clears old leader designation", async () => {
    const suffix = Date.now().toString().slice(-6);

    const candidate1 = await createPerson(
      {
        fullName: `Candidate 1 ${suffix}`,
        ansarId: `ANS-C1-${suffix}`,
        badgeNoOriginal: "৫০",
        designationId: null,
      },
      adminActor
    );

    const candidate2 = await createPerson(
      {
        fullName: `Candidate 2 ${suffix}`,
        ansarId: `ANS-C2-${suffix}`,
        badgeNoOriginal: "৫১",
        designationId: null,
      },
      adminActor
    );

    // Create group manually with candidate1
    const group = await createGroup({ leaderPersonId: candidate1.id }, adminActor);
    expect(group).toBeDefined();

    // Verify candidate1 now has group_leader designation
    const [c1After] = await db
      .select({ designationId: people.designationId })
      .from(people)
      .where(eq(people.id, candidate1.id));
    expect(c1After.designationId).toBe(groupLeaderDesId);

    // Update group leader to candidate2
    await updateGroupLeader(group.id, candidate2.id, adminActor);

    // Verify candidate2 now has group_leader designation
    const [c2After] = await db
      .select({ designationId: people.designationId })
      .from(people)
      .where(eq(people.id, candidate2.id));
    expect(c2After.designationId).toBe(groupLeaderDesId);

    // Verify candidate1's designation reverted to null
    const [c1Reverted] = await db
      .select({ designationId: people.designationId })
      .from(people)
      .where(eq(people.id, candidate1.id));
    expect(c1Reverted.designationId).toBeNull();
  });

  it("blocks de-designation when leader has active members, and auto-archives empty group", async () => {
    const suffix = Date.now().toString().slice(-6);

    const leader = await createPerson(
      {
        fullName: `Protected Leader ${suffix}`,
        ansarId: `ANS-PROT-${suffix}`,
        badgeNoOriginal: "৭৫",
        designationId: groupLeaderDesId,
      },
      adminActor
    );

    const member = await createPerson(
      {
        fullName: `Member ${suffix}`,
        ansarId: `ANS-MEM-${suffix}`,
        badgeNoOriginal: "৭৬",
        designationId: null,
      },
      adminActor
    );

    const [activeGroup] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.leaderPersonId, leader.id), eq(groups.status, "active")));

    // Add member to the group
    await addMemberToGroup(activeGroup.id, member.id, "regular_member", adminActor);

    // Attempting to remove group_leader designation must fail because group has members
    await expect(
      updatePerson(
        {
          id: leader.id,
          fullName: leader.fullName,
          ansarId: leader.ansarId!,
          badgeNoOriginal: leader.badgeNoOriginal,
          designationId: null,
        },
        adminActor
      )
    ).rejects.toThrow("গ্রুপে সক্রিয় সদস্য রয়েছে");

    // Remove the member
    await db
      .update(groupMemberships)
      .set({ status: "inactive" })
      .where(eq(groupMemberships.personId, member.id));

    // Now removing designation should succeed and auto-archive the empty group
    await updatePerson(
      {
        id: leader.id,
        fullName: leader.fullName,
        ansarId: leader.ansarId!,
        badgeNoOriginal: leader.badgeNoOriginal,
        designationId: null,
      },
      adminActor
    );

    const [archivedGroup] = await db
      .select()
      .from(groups)
      .where(eq(groups.id, activeGroup.id));
    expect(archivedGroup.status).toBe("archived");
  });

  it("reactivates an archived group and restores its inactive memberships when leader has group_leader designation", async () => {
    const suffix = Date.now().toString().slice(-6);

    const leader = await createPerson(
      {
        fullName: `Reactivate Leader ${suffix}`,
        ansarId: `ANS-RL-${suffix}`,
        badgeNoOriginal: "৮৮",
        designationId: groupLeaderDesId,
      },
      adminActor
    );

    const [activeGroup] = await db
      .select()
      .from(groups)
      .where(and(eq(groups.leaderPersonId, leader.id), eq(groups.status, "active")));

    const member = await createPerson(
      {
        fullName: `Member RL ${suffix}`,
        ansarId: `ANS-MRL-${suffix}`,
      },
      adminActor
    );

    await addMemberToGroup(activeGroup.id, member.id, "regular_member", adminActor);

    // Manually archive the group and inactivate memberships (simulating previously archived group)
    await db
      .update(groups)
      .set({ status: "archived" })
      .where(eq(groups.id, activeGroup.id));

    await db
      .update(groupMemberships)
      .set({ status: "inactive" })
      .where(eq(groupMemberships.groupId, activeGroup.id));

    // Reconcile runs
    await reconcileGroupLeaderGroups(adminActor);

    // Verify the existing group was reactivated rather than duplicated
    const matchingGroups = await db
      .select()
      .from(groups)
      .where(eq(groups.leaderPersonId, leader.id));

    expect(matchingGroups.length).toBe(1);
    expect(matchingGroups[0].id).toBe(activeGroup.id);
    expect(matchingGroups[0].status).toBe("active");

    // Verify memberships were also reactivated
    const [membership] = await db
      .select()
      .from(groupMemberships)
      .where(
        and(
          eq(groupMemberships.groupId, activeGroup.id),
          eq(groupMemberships.personId, member.id)
        )
      );
    expect(membership.status).toBe("active");
  });
});
