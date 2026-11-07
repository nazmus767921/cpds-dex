import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { groups } from "./groups";

export type ReportType = "combined" | "group_single" | "group_all";
export type ReportRunStatus = "pending" | "completed" | "failed";

export const reportRuns = pgTable(
  "report_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportType: text("report_type").$type<ReportType>().notNull(),
    groupId: uuid("group_id").references(() => groups.id, {
      onDelete: "set null",
    }),
    reportTitle: text("report_title"),
    eventName: text("event_name").notNull(),
    divisionName: text("division_name").notNull(),
    reportDate: text("report_date").notNull(),
    templateVersion: text("template_version").notNull().default("v1"),
    status: text("status")
      .$type<ReportRunStatus>()
      .notNull()
      .default("completed"),
    pdfStorageKey: text("pdf_storage_key"),
    xlsxStorageKey: text("xlsx_storage_key"),
    zipStorageKey: text("zip_storage_key"),
    notes: text("notes"),
    rowCount: integer("row_count").notNull().default(0),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("report_runs_created_at_idx").on(table.createdAt),
    index("report_runs_type_created_idx").on(table.reportType, table.createdAt),
    index("report_runs_group_id_idx").on(table.groupId),
  ]
);

export const reportSnapshots = pgTable(
  "report_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reportRunId: uuid("report_run_id")
      .notNull()
      .references(() => reportRuns.id, { onDelete: "cascade" }),
    groupId: uuid("group_id").references(() => groups.id, {
      onDelete: "set null",
    }),
    exportIdentifier: text("export_identifier").notNull(),
    snapshotData: jsonb("snapshot_data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("report_snapshots_run_id_idx").on(table.reportRunId)]
);

export const reportEventSettings = pgTable("report_event_settings", {
  id: text("id").primaryKey().default("current"),
  reportTitle: text("report_title")
    .notNull()
    .default("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"),
  eventName: text("event_name").notNull(),
  divisionName: text("division_name").notNull(),
  reportDate: text("report_date").notNull(),
  departmentBadgePrefix: text("department_badge_prefix").notNull().default("১৬/"),
  reportFooter: text("report_footer").notNull().default("উপ-প্রধান/সহকারী উপ-প্রধান"),
  footerOnAllPages: boolean("footer_on_all_pages").notNull().default(true),
  notes: text("notes"),
  updatedById: text("updated_by_id").references(() => user.id, {
    onDelete: "set null",
  }),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
