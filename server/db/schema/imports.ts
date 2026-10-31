import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { people } from "./people";

export type ImportBatchStatus =
  | "staged"
  | "validated"
  | "committed"
  | "failed"
  | "cancelled";

export type ImportRowValidationState =
  | "pending"
  | "valid"
  | "warning"
  | "invalid"
  | "duplicate";

export type ImportRowResolutionAction = "insert" | "skip";

export const importBatches = pgTable(
  "import_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceFilename: text("source_filename").notNull(),
    fileHash: text("file_hash"),
    uploadedById: text("uploaded_by_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    status: text("status")
      .$type<ImportBatchStatus>()
      .notNull()
      .default("staged"),
    columnMapping: jsonb("column_mapping"),
    totalRows: integer("total_rows").notNull().default(0),
    validRows: integer("valid_rows").notNull().default(0),
    warningRows: integer("warning_rows").notNull().default(0),
    invalidRows: integer("invalid_rows").notNull().default(0),
    duplicateRows: integer("duplicate_rows").notNull().default(0),
    committedRows: integer("committed_rows").notNull().default(0),
    summaryPayload: jsonb("summary_payload"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    committedAt: timestamp("committed_at", { withTimezone: true }),
  },
  (table) => [
    index("import_batches_uploaded_by_idx").on(table.uploadedById),
    index("import_batches_status_idx").on(table.status),
  ]
);

export const importRows = pgTable(
  "import_rows",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    batchId: uuid("batch_id")
      .notNull()
      .references(() => importBatches.id, { onDelete: "cascade" }),
    rowNumber: integer("row_number").notNull(),
    rawPayload: jsonb("raw_payload").notNull(),
    mappedPayload: jsonb("mapped_payload"),
    validationState: text("validation_state")
      .$type<ImportRowValidationState>()
      .notNull()
      .default("pending"),
    issues: jsonb("issues").notNull().default([]),
    resolutionAction: text("resolution_action")
      .$type<ImportRowResolutionAction>()
      .notNull()
      .default("insert"),
    committedPersonId: uuid("committed_person_id").references(() => people.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("import_rows_batch_id_idx").on(table.batchId, table.rowNumber),
  ]
);
