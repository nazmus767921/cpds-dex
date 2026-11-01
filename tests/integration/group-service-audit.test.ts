import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { db } from "@/server/db";
import { auditLogs, people, groups, groupMemberships, user } from "@/server/db/schema";
import { eq, and, desc } from "drizzle-orm";
import {
  createGroup,
  updateGroupLeader,
  updateGroupExportSlug,
  addMemberToGroup,
  setAssistantGroupLeader,
  transferMember,
  removeMemberFromGroup,
  archiveGroup,
} from "@/features/groups/services/group-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("group-service audit logging", () => {
  let adminActor: AuthenticatedActor;

  let leader1Id: string;
  let leader2Id: string;
  let leader3Id: string;
  let member1Id: string;
  let member2Id: string;
  let groupAId: string;
  let groupBId: string;

  beforeAll(async () => {
    // Fetch an existing admin user
    const [existingUser] = await db.select().from(user).limit(1);
    expect(existingUser).toBeDefined();

    adminActor = {
      id: existingUser.id,
      name: existingUser.name,
      email: existingUser.email,
      role: "admin",
      isActive: true,
    };

    // Seed temporary people for testing
    const [p1] = await db
      .insert(people)
      .values({
        fullName: "Audit Leader One",
        ansarId: "AUDIT-LDR-001",
        badgeNoOriginal: "101/1",
        status: "active",
      })
      .returning();
    leader1Id = p1.id;

    const [p2] = await db
      .insert(people)
      .values({
        fullName: "Audit Leader Two",
        ansarId: "AUDIT-LDR-002",
        badgeNoOriginal: "101/2",
        status: "active",
      })
      .returning();
    leader2Id = p2.id;

    const [p3] = await db
      .insert(people)
      .values({
        fullName: "Audit Leader Three",
        ansarId: "AUDIT-LDR-003",
        badgeNoOriginal: "101/3",
        status: "active",
      })
      .returning();
    leader3Id = p3.id;

    const [p4] = await db
      .insert(people)
      .values({
        fullName: "Audit Member One",
        ansarId: "AUDIT-MBR-001",
        badgeNoOriginal: "101/4",
        status: "active",
      })
      .returning();
    member1Id = p4.id;

    const [p5] = await db
      .insert(people)
      .values({
        fullName: "Audit Member Two",
        ansarId: "AUDIT-MBR-002",
        badgeNoOriginal: "101/5",
        status: "active",
      })
      .returning();
    member2Id = p5.id;
  });

  afterAll(async () => {
    // Clean up test data
    if (groupAId) {
      await db.delete(groupMemberships).where(eq(groupMemberships.groupId, groupAId));
      await db.delete(groups).where(eq(groups.id, groupAId));
    }
    if (groupBId) {
      await db.delete(groupMemberships).where(eq(groupMemberships.groupId, groupBId));
      await db.delete(groups).where(eq(groups.id, groupBId));
    }
    await db.delete(people).where(eq(people.ansarId, "AUDIT-LDR-001"));
    await db.delete(people).where(eq(people.ansarId, "AUDIT-LDR-002"));
    await db.delete(people).where(eq(people.ansarId, "AUDIT-LDR-003"));
    await db.delete(people).where(eq(people.ansarId, "AUDIT-MBR-001"));
    await db.delete(people).where(eq(people.ansarId, "AUDIT-MBR-002"));
  });

  it(
    "records audit logs for all group and membership mutations",
    async () => {
    // 1. Create group A
    const groupA = await createGroup(
      { leaderPersonId: leader1Id, exportSlugOverride: "audit-group-a" },
      adminActor
    );
    groupAId = groupA.id;

    const [createAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, groupAId),
          eq(auditLogs.action, "group.created")
        )
      );
    expect(createAudit).toBeDefined();
    expect(createAudit.actorUserId).toBe(adminActor.id);

    // 2. Update leader
    await updateGroupLeader(groupAId, leader2Id, adminActor);
    const [leaderAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, groupAId),
          eq(auditLogs.action, "group.leader_updated")
        )
      );
    expect(leaderAudit).toBeDefined();

    // 3. Update export slug
    await updateGroupExportSlug(groupAId, "audit-group-a-v2", adminActor);
    const [slugAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, groupAId),
          eq(auditLogs.action, "group.slug_updated")
        )
      );
    expect(slugAudit).toBeDefined();

    // 4. Add member
    const m1 = await addMemberToGroup(groupAId, member1Id, "regular_member", adminActor);
    const [addAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, m1.id),
          eq(auditLogs.action, "group_membership.added")
        )
      );
    expect(addAudit).toBeDefined();

    // 5. Set assistant leader
    await setAssistantGroupLeader(groupAId, member1Id, adminActor);
    const [asstAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, groupAId),
          eq(auditLogs.action, "group.assistant_leader_set")
        )
      );
    expect(asstAudit).toBeDefined();

    // 6. Create group B & transfer member
    const groupB = await createGroup({ leaderPersonId: leader3Id }, adminActor);
    groupBId = groupB.id;

    await transferMember(groupAId, groupBId, member1Id, adminActor);
    const [transferAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, m1.id),
          eq(auditLogs.action, "group_membership.transferred")
        )
      );
    expect(transferAudit).toBeDefined();

    // 7. Add & remove member2 from group B
    const m2 = await addMemberToGroup(groupBId, member2Id, "regular_member", adminActor);
    await removeMemberFromGroup(groupBId, m2.id, adminActor);
    const [removeAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, m2.id),
          eq(auditLogs.action, "group_membership.removed")
        )
      );
    expect(removeAudit).toBeDefined();

    // 8. Archive group A
    await archiveGroup(groupAId, adminActor);
    const [archiveAudit] = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityId, groupAId),
          eq(auditLogs.action, "group.archived")
        )
      );
    expect(archiveAudit).toBeDefined();
  }, 20000);
});
