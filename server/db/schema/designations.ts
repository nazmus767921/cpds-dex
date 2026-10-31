import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export type DesignationCategory =
  | "deputy_head"
  | "assistant_deputy_head"
  | "group_leader"
  | "assistant_group_leader";

export type BadgeTypeLabel = "সবুজ" | "হলুদ" | "কমলা" | "লাল";

export const designations = pgTable(
  "designations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull().unique(),
    nameBn: text("name_bn").notNull(),
    category: text("category").$type<DesignationCategory>().notNull(),
    badgeTypeLabel: text("badge_type_label").$type<BadgeTypeLabel>().notNull(),
    reportPriority: integer("report_priority").notNull(),
    positionOrder: integer("position_order"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("designations_priority_idx").on(
      table.reportPriority,
      table.positionOrder
    ),
    index("designations_category_idx").on(table.category),
  ]
);
