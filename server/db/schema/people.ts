import { index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth";
import { designations } from "./designations";

export type RecordStatus = "active" | "archived";

export const people = pgTable(
  "people",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: text("full_name").notNull(),
    ansarId: text("ansar_id"),
    codeNo: text("code_no"),
    phone: text("phone"),
    badgeNoOriginal: text("badge_no_original"),
    badgeSortKey: text("badge_sort_key"),
    fatherName: text("father_name"),
    motherName: text("mother_name"),
    designationId: uuid("designation_id").references(() => designations.id, {
      onDelete: "set null",
    }),
    status: text("status").$type<RecordStatus>().notNull().default("active"),
    createdById: text("created_by_id").references(() => user.id, {
      onDelete: "set null",
    }),
    updatedById: text("updated_by_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("people_ansar_id_unique")
      .on(table.ansarId)
      .where(sql`${table.ansarId} IS NOT NULL AND ${table.ansarId} != ''`),
    index("people_ansar_id_idx").on(table.ansarId),
    index("people_phone_idx").on(table.phone),
    index("people_code_no_idx").on(table.codeNo),
    index("people_badge_sort_key_idx").on(table.badgeSortKey),
    index("people_designation_id_idx").on(table.designationId),
    index("people_status_idx").on(table.status),
    index("people_status_badge_sort_key_idx").on(table.status, table.badgeSortKey),
    index("people_status_designation_id_idx").on(table.status, table.designationId),
    index("people_full_name_idx").on(table.fullName),
  ]
);
