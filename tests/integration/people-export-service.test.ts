import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { db } from "@/server/db";
import { people, user } from "@/server/db/schema";
import { inArray } from "drizzle-orm";
import { exportPeopleCsv } from "@/features/people/services/people-export-service";
import { createPerson } from "@/features/people/services/people-service";
import type { AuthenticatedActor } from "@/server/authorization";

describe("People CSV Export Service", () => {
  let adminActor: AuthenticatedActor;
  const createdPersonIds: string[] = [];

  beforeAll(async () => {
    const adminUserId = crypto.randomUUID();
    const [adminRow] = await db
      .insert(user)
      .values({
        id: adminUserId,
        name: "Export Test Admin",
        email: `export_admin_${Date.now()}@example.com`,
        role: "admin",
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    adminActor = {
      id: adminRow.id,
      role: "admin",
      email: adminRow.email,
      name: adminRow.name,
      isActive: true,
    };
  });

  afterEach(async () => {
    if (createdPersonIds.length > 0) {
      await db.delete(people).where(inArray(people.id, createdPersonIds));
      createdPersonIds.length = 0;
    }
  });

  it("exports people to CSV with exact 6 header columns and UTF-8 BOM", async () => {
    const person1 = await createPerson(
      {
        fullName: "মোঃ আবদুল করিম",
        ansarId: "EXP001A",
        codeNo: "BDGAZ001A",
        phone: "01790011221",
        fatherName: "রফিক উল্লাহ",
        motherName: "রোকেয়া বেগম",
        badgeNoOriginal: "১৬/১",
      },
      adminActor
    );
    createdPersonIds.push(person1.id);

    const person2 = await createPerson(
      {
        fullName: "হাসান মাহমুদ, খান",
        ansarId: "EXP002B",
        codeNo: "BDGAZ002B",
        phone: "01790011222",
        fatherName: "জালাল মাহমুদ",
        motherName: "সুফিয়া বেগম",
        badgeNoOriginal: "১৬/২",
      },
      adminActor
    );
    createdPersonIds.push(person2.id);

    const csv = await exportPeopleCsv({
      selectedIds: [person1.id, person2.id],
    });

    // Check BOM
    expect(csv.startsWith("\uFEFF")).toBe(true);

    const contentWithoutBom = csv.slice(1);
    const lines = contentWithoutBom.split(/\r\n|\n/);

    // Exact header check
    expect(lines[0]).toBe("নাম,আইডি নং,কোড নং,মোবাইল নং,পিতার নাম,মাতার নাম");

    // Must not include badge or designation headers
    expect(lines[0]).not.toContain("ব্যাজ");
    expect(lines[0]).not.toContain("পদবি");

    // Person 1 row
    expect(contentWithoutBom).toContain("মোঃ আবদুল করিম,EXP001A,BDGAZ001A,01790011221,রফিক উল্লাহ,রোকেয়া বেগম");

    // Person 2 row with escaped comma in name
    expect(contentWithoutBom).toContain('"হাসান মাহমুদ, খান",EXP002B,BDGAZ002B,01790011222,জালাল মাহমুদ,সুফিয়া বেগম');
  });

  it("filters exported people by search keyword", async () => {
    const p1 = await createPerson(
      {
        fullName: "তানভীর আহমেদ",
        ansarId: "UNQSRCH99",
        codeNo: "CODE99",
        phone: "01799000001",
      },
      adminActor
    );
    createdPersonIds.push(p1.id);

    const p2 = await createPerson(
      {
        fullName: "বোরহান উদ্দিন",
        ansarId: "UNQSRCH88",
        codeNo: "CODE88",
        phone: "01799000002",
      },
      adminActor
    );
    createdPersonIds.push(p2.id);

    const csv = await exportPeopleCsv({
      search: "UNQSRCH99",
    });

    expect(csv).toContain("UNQSRCH99");
    expect(csv).toContain("তানভীর আহমেদ");
    expect(csv).not.toContain("UNQSRCH88");
    expect(csv).not.toContain("বোরহান উদ্দিন");
  });
});
