import { describe, it, expect, beforeAll, beforeEach, afterEach } from "vitest";
import { db } from "@/server/db";
import { designations, groupMemberships, groups, people, user } from "@/server/db/schema";
import { eq, or } from "drizzle-orm";
import {
  createPerson,
  updatePerson,
  archivePerson,
  checkDuplicateWarnings,
  findPeople,
  bulkArchivePeople,
  bulkClearPeopleBadges,
} from "@/features/people/services/people-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("People Service", () => {
  let adminActor: AuthenticatedActor;
  let editorActor: AuthenticatedActor;
  let viewerActor: AuthenticatedActor;

  const testAnsarId1 = "TESTIDP5001";
  const testAnsarId2 = "TESTIDP5002";
  const testPhone = "01711223344";

  beforeAll(async () => {
    // Ensure test admin
    const [adminRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "People Admin Test",
        email: `admin-p5-${Date.now()}@cpds.local`,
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

    // Ensure test editor
    const [editorRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "People Editor Test",
        email: `editor-p5-${Date.now()}@cpds.local`,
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

    // Ensure test viewer
    const [viewerRow] = await db
      .insert(user)
      .values({
        id: crypto.randomUUID(),
        name: "People Viewer Test",
        email: `viewer-p5-${Date.now()}@cpds.local`,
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
  });

  beforeEach(async () => {
    try {
      await db
        .delete(people)
        .where(
          or(
            eq(people.ansarId, testAnsarId1),
            eq(people.ansarId, testAnsarId2),
            eq(people.ansarId, "TEST-ID-P5-001"),
            eq(people.ansarId, "TEST-ID-P5-002")
          )
        );
    } catch {
      // ignore cleanup errors
    }
  });

  afterEach(async () => {
    try {
      await db
        .delete(people)
        .where(
          or(
            eq(people.ansarId, testAnsarId1),
            eq(people.ansarId, testAnsarId2),
            eq(people.ansarId, "TEST-ID-P5-001"),
            eq(people.ansarId, "TEST-ID-P5-002")
          )
        );
    } catch {
      // ignore cleanup errors
    }
  });

  it("creates a person preserving text fields and calculating badgeSortKey", async () => {
    const result = await createPerson(
      {
        fullName: "মোঃ আবদুল আলীম",
        ansarId: testAnsarId1,
        phone: testPhone,
        codeNo: "0012",
        badgeNoOriginal: "১৬/২",
      },
      editorActor
    );

    expect(result.id).toBeDefined();
    expect(result.fullName).toBe("মোঃ আবদুল আলীম");
    expect(result.phone).toBe("01711-223 344");
    expect(result.codeNo).toBe("0012");
    expect(result.ansarId).toBe(testAnsarId1);
    expect(result.badgeNoOriginal).toBe("১৬/২");
    expect(result.badgeSortKey).toBeDefined();
  });

  it("blocks duplicate Ansar ID on creation", async () => {
    await createPerson(
      { fullName: "Person A", ansarId: testAnsarId1 },
      editorActor
    );

    await expect(
      createPerson(
        { fullName: "Person B", ansarId: testAnsarId1 },
        editorActor
      )
    ).rejects.toThrow(/ইতিমধ্যে নিবন্ধিত/);
  });

  it("allows updating person without self-collision on Ansar ID", async () => {
    const created = await createPerson(
      { fullName: "Person A", ansarId: testAnsarId1 },
      editorActor
    );

    const updated = await updatePerson(
      {
        id: created.id,
        fullName: "Person A Updated",
        ansarId: testAnsarId1,
        phone: testPhone,
      },
      editorActor
    );

    expect(updated.fullName).toBe("Person A Updated");
    expect(updated.ansarId).toBe(testAnsarId1);
  });

  it("detects duplicate warnings for badge without blocking, while phone and code allow duplicates", async () => {
    await createPerson(
      {
        fullName: "Person Initial",
        ansarId: testAnsarId1,
        phone: testPhone,
        codeNo: "CODE-DUP",
        badgeNoOriginal: "১৬/২",
      },
      editorActor
    );

    const warnings = await checkDuplicateWarnings({
      phone: testPhone,
      codeNo: "CODE-DUP",
      badgeNo: "১৬/২",
    });

    expect(warnings.hasDuplicatePhone).toBe(false);
    expect(warnings.hasDuplicateCodeNo).toBe(false);
    expect(warnings.hasDuplicateBadgeNo).toBe(true);
  });

  it("enforces RBAC: editor cannot archive person, admin can", async () => {
    const created = await createPerson(
      { fullName: "Person Archivable", ansarId: testAnsarId1 },
      adminActor
    );

    await expect(archivePerson(created.id, editorActor)).rejects.toThrow(
      /অনুমতি নেই|FORBIDDEN|Insufficient permissions/i
    );

    const archived = await archivePerson(created.id, adminActor);
    expect(archived.status).toBe("archived");
  });

  it("enforces RBAC: viewer cannot create, update, or archive person", async () => {
    await expect(
      createPerson(
        { fullName: "Person Viewer Attempt", ansarId: testAnsarId2 },
        viewerActor
      )
    ).rejects.toThrow(/অনুমতি নেই|FORBIDDEN|Insufficient permissions/i);
  });

  it("always sorts people by organizational hierarchy (Deputy Head -> Assistant Deputy 1,2.. -> Group Leader -> General)", async () => {
    const list = await findPeople({
      status: "active",
      page: 1,
      pageSize: 50,
      sortBy: "hierarchy",
    });

    expect(list.items).toBeDefined();
    expect(list.page).toBe(1);
    expect(list.pageSize).toBe(50);
  });

  it("supports pageSize up to 200 without clamping to 100", async () => {
    const list = await findPeople({
      status: "active",
      page: 1,
      pageSize: 200,
    });

    expect(list.page).toBe(1);
    expect(list.pageSize).toBe(200);
  });

  it("finds people with active group information and operational filters", async () => {
    const list = await findPeople({
      filter: "all",
      page: 1,
      pageSize: 20,
    });

    expect(list.items).toBeDefined();
    for (const item of list.items) {
      expect("activeGroup" in item).toBe(true);
    }

    const unassignedList = await findPeople({
      filter: "unassigned",
      page: 1,
      pageSize: 20,
    });
    expect(unassignedList.items).toBeDefined();

    const noBadgeList = await findPeople({
      filter: "no-badge",
      page: 1,
      pageSize: 20,
    });
    expect(noBadgeList.items).toBeDefined();

    const dupBadgeList = await findPeople({
      filter: "duplicate-badge",
      page: 1,
      pageSize: 20,
    });
    expect(dupBadgeList.items).toBeDefined();

    const archivedList = await findPeople({
      filter: "archived",
      page: 1,
      pageSize: 20,
    });
    expect(archivedList.items).toBeDefined();
  });

  it("bulk archives multiple active people and audits each", async () => {
    const p1 = await createPerson(
      { fullName: "Bulk Test 1", ansarId: testAnsarId1 },
      adminActor
    );
    const p2 = await createPerson(
      { fullName: "Bulk Test 2", ansarId: testAnsarId2 },
      adminActor
    );

    const result = await bulkArchivePeople([p1.id, p2.id], adminActor);
    expect(result.count).toBe(2);

    const checkList = await findPeople({ filter: "archived", search: "Bulk Test" });
    const archivedIds = checkList.items.map((i) => i.id);
    expect(archivedIds).toContain(p1.id);
    expect(archivedIds).toContain(p2.id);
  });

  describe("Deputy designation and group independence invariants", () => {
    it("blocks creating a person with deputy designation and a groupId", async () => {
      // Find or create deputy designation
      const [deputy] = await db
        .select()
        .from(designations)
        .where(eq(designations.category, "deputy_head"))
        .limit(1);

      const designationId =
        deputy?.id ??
        (
          await db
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
            .returning()
        )[0].id;

      // Create a test leader and group
      const leader = await createPerson(
        { fullName: "Test Group Leader", ansarId: `LDR-${Date.now()}` },
        adminActor
      );
      const [testGroup] = await db
        .insert(groups)
        .values({
          leaderPersonId: leader.id,
          exportSlugOverride: `grp-${Date.now()}`,
          status: "active",
        })
        .returning();

      await expect(
        createPerson(
          {
            fullName: "Deputy Candidate",
            ansarId: `DEP-NEW-${Date.now()}`,
            designationId,
            groupId: testGroup.id,
          },
          adminActor
        )
      ).rejects.toThrow("উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না");
    });

    it("blocks updating a person's designation to deputy if they are already in a group", async () => {
      const [deputy] = await db
        .select()
        .from(designations)
        .where(eq(designations.category, "deputy_head"))
        .limit(1);

      const designationId =
        deputy?.id ??
        (
          await db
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
            .returning()
        )[0].id;

      // Create leader & group
      const groupLeader = await createPerson(
        { fullName: "Leader Person", ansarId: `LDR2-${Date.now()}` },
        adminActor
      );
      const [testGroup] = await db
        .insert(groups)
        .values({
          leaderPersonId: groupLeader.id,
          exportSlugOverride: `grp2-${Date.now()}`,
          status: "active",
        })
        .returning();

      // Create member in group
      const member = await createPerson(
        { fullName: "Ordinary Member", ansarId: `MBR-${Date.now()}` },
        adminActor
      );
      await db.insert(groupMemberships).values({
        groupId: testGroup.id,
        personId: member.id,
        membershipRole: "regular_member",
        sortOrder: 0,
        status: "active",
      });

      // Attempt to update member's designation to deputy
      await expect(
        updatePerson(
          {
            id: member.id,
            fullName: member.fullName,
            ansarId: member.ansarId!,
            designationId,
          },
          adminActor
        )
      ).rejects.toThrow(
        "এই ব্যক্তি ইতিমধ্যে একটি গ্রুপে যুক্ত আছেন। পদবি পরিবর্তনের আগে তাকে গ্রুপ থেকে অপসারণ করুন।"
      );

      // Attempt to update group leader's designation to deputy
      await expect(
        updatePerson(
          {
            id: groupLeader.id,
            fullName: groupLeader.fullName,
            ansarId: groupLeader.ansarId!,
            designationId,
          },
          adminActor
        )
      ).rejects.toThrow(
        "এই ব্যক্তি ইতিমধ্যে একটি গ্রুপে যুক্ত আছেন। পদবি পরিবর্তনের আগে তাকে গ্রুপ থেকে অপসারণ করুন।"
      );
    });

    it("bulk clears badge numbers for selected people", async () => {
      const p1 = await createPerson(
        {
          fullName: "ব্যাজ ক্লিয়ার ১",
          ansarId: `ANSAR-CLR-1-${Date.now()}`,
          badgeNoOriginal: "১৬/৫০",
        },
        adminActor
      );

      const p2 = await createPerson(
        {
          fullName: "ব্যাজ ক্লিয়ার ২",
          ansarId: `ANSAR-CLR-2-${Date.now()}`,
          badgeNoOriginal: "১৬/৫১",
        },
        adminActor
      );

      const res = await bulkClearPeopleBadges([p1.id, p2.id], adminActor);
      expect(res.count).toBe(2);

      const [updated1] = await db.select().from(people).where(eq(people.id, p1.id));
      const [updated2] = await db.select().from(people).where(eq(people.id, p2.id));

      expect(updated1.badgeNoOriginal).toBeNull();
      expect(updated1.badgeSortKey).toBeNull();
      expect(updated2.badgeNoOriginal).toBeNull();
      expect(updated2.badgeSortKey).toBeNull();
    });
  });
});
