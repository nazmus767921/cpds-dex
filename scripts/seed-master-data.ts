import fs from "node:fs";
import path from "node:path";
import { parse } from "csv-parse/sync";
import pg from "pg";
import { env } from "../lib/env/index.ts";
import { computeBadgeSortKey } from "../domain/people/badge-sorter.ts";
import { formatBangladeshiPhone } from "../domain/people/phone.ts";

const { Pool } = pg;

interface CsvPersonRecord {
  slNo: string;
  badgeNo: string;
  badgeType: string;
  ansarId: string;
  name: string;
  motherName: string;
  fatherName: string;
  codeNo: string;
  phone: string;
}

async function seedMasterData() {
  const pool = new Pool({
    connectionString: env.DATABASE_URL_POOLED ?? env.DATABASE_URL,
  });

  const client = await pool.connect();

  console.log("🌱 Starting master data seeding from scripts/seed-data.csv...");

  try {
    const csvPath = path.resolve(process.cwd(), "scripts", "seed-data.csv");
    if (!fs.existsSync(csvPath)) {
      throw new Error(`Seed file not found at ${csvPath}`);
    }

    const rawContent = fs.readFileSync(csvPath, "utf-8");
    const records: string[][] = parse(rawContent, {
      relaxColumnCount: true,
      skip_empty_lines: true,
      trim: true,
      cast: false,
    });

    // 1. Fetch system admin user ID
    const adminEmail = (env.INITIAL_ADMIN_EMAIL ?? "admin@cpds.local").trim().toLowerCase();
    const adminRes = await client.query(
      `SELECT id FROM "user" WHERE LOWER("email") = $1 LIMIT 1`,
      [adminEmail]
    );

    if (adminRes.rows.length === 0) {
      throw new Error(
        `System Admin (${adminEmail}) not found. Please run 'pnpm run db:bootstrap-admin' first.`
      );
    }
    const adminUserId = adminRes.rows[0].id;
    console.log(`👤 System Admin User ID: ${adminUserId} (${adminEmail})`);

    // 2. Fetch designations map: code -> id
    const desigRes = await client.query(`SELECT id, code, name_bn FROM "designations"`);
    const designationMap = new Map<string, string>();
    for (const d of desigRes.rows) {
      designationMap.set(d.code, d.id);
    }
    console.log("📋 Available designations:", [...designationMap.keys()]);

    const deputyHeadId = designationMap.get("deputy_head");
    const asstDeputy1Id = designationMap.get("assistant_deputy_head_1");
    const asstDeputy2Id = designationMap.get("assistant_deputy_head_2");
    const groupLeaderId = designationMap.get("group_leader");

    // 3. Parse 2-row CSV layout
    const parsedPeople: CsvPersonRecord[] = [];
    let emptySlots = 0;

    for (let i = 5; i < records.length; i += 2) {
      const row1 = records[i] || [];
      const row2 = records[i + 1] || [];

      const slNo = row1[0]?.trim() || "";
      const badgeNo = row1[1]?.trim() || "";
      const ansarId = row1[2]?.trim() || "";
      const name = row1[3]?.trim() || "";
      const motherName = row1[4]?.trim() || "";

      const badgeType = row2[1]?.trim() || "";
      const codeNo = row2[2]?.trim() || "";
      const phone = row2[3]?.trim() || "";
      const fatherName = row2[4]?.trim() || "";

      if (!name && !ansarId) {
        emptySlots++;
        continue;
      }

      parsedPeople.push({
        slNo,
        badgeNo,
        badgeType,
        ansarId,
        name,
        motherName,
        fatherName,
        codeNo,
        phone,
      });
    }

    console.log(`📄 Parsed ${parsedPeople.length} valid personnel records (skipped ${emptySlots} empty placeholders).`);

    // Check for Ansar ID duplicates and make them unique if needed
    const seenAnsarIds = new Set<string>();
    const dupesAdjusted: string[] = [];

    const peopleToInsert = parsedPeople.map((p, idx) => {
      let finalAnsarId = p.ansarId;
      if (finalAnsarId) {
        if (seenAnsarIds.has(finalAnsarId)) {
          finalAnsarId = `${p.ansarId}-${p.slNo || idx + 1}`;
          dupesAdjusted.push(`Row ${p.slNo} (${p.name}): ${p.ansarId} -> ${finalAnsarId}`);
        } else {
          seenAnsarIds.add(finalAnsarId);
        }
      }

      // Assign designation based on badgeType and index
      let designationId: string | null = null;
      if (p.badgeType === "সবুজ" && p.badgeNo === "১৬") {
        designationId = deputyHeadId ?? null;
      } else if (p.badgeType === "হলুদ" && (p.badgeNo === "১৬-১" || p.slNo === "2")) {
        designationId = asstDeputy1Id ?? null;
      } else if (p.badgeType === "হলুদ" && (p.badgeNo === "১৬-২" || p.slNo === "3")) {
        designationId = asstDeputy2Id ?? null;
      } else if (p.badgeType === "কমলা") {
        designationId = groupLeaderId ?? null;
      }

      const badgeSortKey = p.badgeNo ? computeBadgeSortKey(p.badgeNo) : null;
      const formattedPhone = p.phone ? formatBangladeshiPhone(p.phone) : null;

      return {
        ...p,
        ansarId: finalAnsarId ? finalAnsarId.toUpperCase() : null,
        codeNo: p.codeNo ? p.codeNo.toUpperCase() : null,
        phone: formattedPhone || null,
        designationId,
        badgeSortKey,
      };
    });

    if (dupesAdjusted.length > 0) {
      console.log("⚠️ Handled duplicate Ansar IDs to preserve uniqueness constraint:");
      dupesAdjusted.forEach((d) => console.log(`   - ${d}`));
    }

    // Begin database transaction
    await client.query("BEGIN");

    console.log("🧹 Clearing previous people and groups before seeding...");
    await client.query(`
      TRUNCATE TABLE
        "report_snapshots",
        "report_runs",
        "group_memberships",
        "groups",
        "import_rows",
        "import_batches",
        "people"
      CASCADE;
    `);

    // Insert people
    console.log("💾 Inserting personnel into database...");
    const insertedPeople: { id: string; badgeNo: string; name: string; designationId: string | null }[] = [];

    for (const p of peopleToInsert) {
      const res = await client.query(
        `
        INSERT INTO "people" (
          full_name,
          ansar_id,
          code_no,
          phone,
          badge_no_original,
          badge_sort_key,
          father_name,
          mother_name,
          designation_id,
          status,
          created_by_id,
          updated_by_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'active', $10, $10)
        RETURNING id, badge_no_original, full_name, designation_id;
      `,
        [
          p.name,
          p.ansarId,
          p.codeNo || null,
          p.phone || null,
          p.badgeNo || null,
          p.badgeSortKey,
          p.fatherName || null,
          p.motherName || null,
          p.designationId,
          adminUserId,
        ]
      );

      insertedPeople.push({
        id: res.rows[0].id,
        badgeNo: res.rows[0].badge_no_original,
        name: res.rows[0].full_name,
        designationId: res.rows[0].designation_id,
      });
    }

    console.log(`✅ Inserted ${insertedPeople.length} personnel records.`);

    // 4. Create groups for all Group Leaders (কমলা)
    console.log("🏢 Creating groups for Group Leaders...");
    const leaders = insertedPeople.filter((p) => p.designationId === groupLeaderId);
    let createdGroupsCount = 0;

    for (const leader of leaders) {
      await client.query(
        `
        INSERT INTO "groups" (
          leader_person_id,
          export_slug_override,
          status,
          created_by_id,
          updated_by_id
        ) VALUES ($1, NULL, 'active', $2, $2);
      `,
        [leader.id, adminUserId]
      );
      createdGroupsCount++;
    }

    console.log(`✅ Created ${createdGroupsCount} active groups.`);

    // 5. Record audit log
    await client.query(
      `
      INSERT INTO "audit_logs" (
        actor_user_id,
        action,
        entity_type,
        entity_id,
        after_state
      ) VALUES ($1, 'system.seed_master_data', 'system', $1, $2);
    `,
      [
        adminUserId,
        JSON.stringify({
          seededPeopleCount: insertedPeople.length,
          seededGroupsCount: createdGroupsCount,
          timestamp: new Date().toISOString(),
        }),
      ]
    );

    await client.query("COMMIT");
    console.log("🎉 Seeding committed successfully!");

    // Display summary
    console.log("\n📊 Verification Table Summary:");
    const summaryRes = await client.query(`
      SELECT
        (SELECT count(*) FROM "people")::int AS total_people,
        (SELECT count(*) FROM "people" WHERE designation_id = $1)::int AS deputy_head,
        (SELECT count(*) FROM "people" WHERE designation_id = $2)::int AS asst_deputy_1,
        (SELECT count(*) FROM "people" WHERE designation_id = $3)::int AS asst_deputy_2,
        (SELECT count(*) FROM "people" WHERE designation_id = $4)::int AS group_leaders,
        (SELECT count(*) FROM "people" WHERE designation_id IS NULL)::int AS regular_members,
        (SELECT count(*) FROM "groups")::int AS total_groups
    `, [deputyHeadId, asstDeputy1Id, asstDeputy2Id, groupLeaderId]);

    console.table(summaryRes.rows[0]);
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Seeding failed, rolled back:", error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

seedMasterData().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
