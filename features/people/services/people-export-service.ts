import { db } from "@/server/db";
import { designations, groupMemberships, groups, people } from "@/server/db/schema";
import {
  and,
  asc,
  desc,
  eq,
  ilike,
  inArray,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import type { PeopleMissingFieldType } from "../schemas/people-schemas";
import { buildMissingFieldsCondition } from "./people-service";

export interface ExportPeopleCsvParams {
  search?: string;
  filter?: "all" | "unassigned" | "no-badge" | "duplicate-badge" | "archived";
  designationId?: string;
  groupId?: string;
  phoneFilter?: "all" | "with-phone" | "no-phone";
  missing?: PeopleMissingFieldType[];
  selectedIds?: string[];
  sortBy?: "hierarchy" | "badge" | "name" | "created_at";
  sortOrder?: "asc" | "desc";
}

function escapeCsvCell(value: string | null | undefined): string {
  if (!value) return "";
  const str = String(value).trim();
  if (
    str.includes(",") ||
    str.includes('"') ||
    str.includes("\n") ||
    str.includes("\r")
  ) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportPeopleCsv(params: ExportPeopleCsvParams): Promise<string> {
  const conditions = [];

  if (params.selectedIds && params.selectedIds.length > 0) {
    conditions.push(inArray(people.id, params.selectedIds));
  } else {
    if (params.filter === "archived") {
      conditions.push(eq(people.status, "archived"));
    } else if (params.filter === "unassigned") {
      conditions.push(
        sql`${people.status} = 'active'
          AND (${designations.category} IS NULL OR ${designations.category} NOT IN ('deputy_head', 'assistant_deputy_head'))
          AND NOT EXISTS (
            SELECT 1 FROM groups g
            WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
          )
          AND NOT EXISTS (
            SELECT 1 FROM group_memberships gm
            JOIN groups g ON gm.group_id = g.id
            WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
          )`
      );
    } else if (params.filter === "no-badge") {
      conditions.push(
        sql`${people.status} = 'active' AND (${people.badgeNoOriginal} IS NULL OR TRIM(${people.badgeNoOriginal}) = '')`
      );
    } else if (params.filter === "duplicate-badge") {
      conditions.push(
        sql`${people.status} = 'active'
          AND ${people.badgeSortKey} IS NOT NULL
          AND ${people.badgeSortKey} != '~'
          AND ${people.badgeSortKey} IN (
            SELECT p2.badge_sort_key
            FROM people p2
            WHERE p2.status = 'active'
              AND p2.badge_sort_key IS NOT NULL
              AND p2.badge_sort_key != '~'
            GROUP BY p2.badge_sort_key
            HAVING COUNT(*) > 1
          )`
      );
    } else {
      conditions.push(eq(people.status, "active"));
    }

    if (params.designationId && params.designationId !== "all") {
      if (params.designationId === "none") {
        conditions.push(isNull(people.designationId));
      } else {
        conditions.push(eq(people.designationId, params.designationId));
      }
    }

    if (params.groupId && params.groupId !== "all") {
      if (params.groupId === "assigned") {
        conditions.push(
          sql`(
            EXISTS (
              SELECT 1 FROM groups g
              WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
            )
            OR EXISTS (
              SELECT 1 FROM group_memberships gm
              JOIN groups g ON gm.group_id = g.id
              WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
            )
          )`
        );
      } else if (params.groupId === "unassigned") {
        conditions.push(
          sql`NOT EXISTS (
              SELECT 1 FROM groups g
              WHERE g.leader_person_id = ${people.id} AND g.status = 'active'
            )
            AND NOT EXISTS (
              SELECT 1 FROM group_memberships gm
              JOIN groups g ON gm.group_id = g.id
              WHERE gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
            )`
        );
      } else {
        conditions.push(
          sql`(
            EXISTS (
              SELECT 1 FROM groups g
              WHERE g.id = ${params.groupId} AND g.leader_person_id = ${people.id} AND g.status = 'active'
            )
            OR EXISTS (
              SELECT 1 FROM group_memberships gm
              JOIN groups g ON gm.group_id = g.id
              WHERE gm.group_id = ${params.groupId} AND gm.person_id = ${people.id} AND gm.status = 'active' AND g.status = 'active'
            )
          )`
        );
      }
    }

    if (params.phoneFilter === "with-phone") {
      conditions.push(
        sql`${people.phone} IS NOT NULL AND TRIM(${people.phone}) != ''`
      );
    } else if (params.phoneFilter === "no-phone") {
      conditions.push(
        sql`(${people.phone} IS NULL OR TRIM(${people.phone}) = '')`
      );
    }

    const missingCondition = buildMissingFieldsCondition(params.missing);
    if (missingCondition) {
      conditions.push(missingCondition);
    }

    if (params.search && params.search.trim().length > 0) {
      const term = `%${params.search.trim()}%`;
      conditions.push(
        or(
          ilike(people.fullName, term),
          ilike(people.ansarId, term),
          ilike(people.phone, term),
          ilike(people.badgeNoOriginal, term),
          ilike(people.codeNo, term)
        )
      );
    }
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const isAsc = params.sortOrder === "asc";
  let orderByClauses;

  if (params.sortBy === "badge") {
    orderByClauses = [
      isAsc ? asc(people.badgeSortKey) : desc(people.badgeSortKey),
      asc(people.fullName),
      asc(people.id),
    ];
  } else if (params.sortBy === "name") {
    orderByClauses = [
      isAsc ? asc(people.fullName) : desc(people.fullName),
      asc(people.badgeSortKey),
      asc(people.id),
    ];
  } else if (params.sortBy === "created_at") {
    orderByClauses = [
      isAsc ? asc(people.createdAt) : desc(people.createdAt),
      asc(people.id),
    ];
  } else {
    const hierarchyTierSql = sql`
      CASE 
        WHEN ${designations.category} = 'deputy_head' THEN 1
        WHEN ${designations.category} = 'assistant_deputy_head' THEN 2
        WHEN ${designations.category} = 'group_leader' THEN 3
        ELSE 4
      END
    `;
    orderByClauses = [
      asc(hierarchyTierSql),
      asc(designations.positionOrder),
      asc(people.badgeSortKey),
      asc(people.fullName),
      asc(people.id),
    ];
  }

  const items = await db
    .select({
      fullName: people.fullName,
      ansarId: people.ansarId,
      codeNo: people.codeNo,
      phone: people.phone,
      fatherName: people.fatherName,
      motherName: people.motherName,
    })
    .from(people)
    .leftJoin(designations, eq(people.designationId, designations.id))
    .where(whereClause)
    .orderBy(...orderByClauses);

  const header = "নাম,আইডি নং,কোড নং,মোবাইল নং,পিতার নাম,মাতার নাম";
  const rows = items.map((p) =>
    [
      escapeCsvCell(p.fullName),
      escapeCsvCell(p.ansarId),
      escapeCsvCell(p.codeNo),
      escapeCsvCell(p.phone ? p.phone.replace(/[\s-]/g, "") : ""),
      escapeCsvCell(p.fatherName),
      escapeCsvCell(p.motherName),
    ].join(",")
  );

  return "\uFEFF" + [header, ...rows].join("\r\n");
}
