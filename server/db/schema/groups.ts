import { index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { people, type RecordStatus } from "./people";

export type GroupMembershipRole = "assistant_group_leader" | "regular_member";
export type GroupMembershipStatus = "active" | "inactive";

export const groups = pgTable(
  "groups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    leaderPersonId: uuid("leader_person_id")
      .notNull()
      .references(() => people.id, { onDelete: "restrict" }),
    exportSlugOverride: text("export_slug_override"),
    sortOrder: integer("sort_order").notNull().default(0),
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
    index("groups_leader_person_id_idx").on(table.leaderPersonId),
    index("groups_status_idx").on(table.status),
    index("groups_sort_order_idx").on(table.sortOrder),
    index("groups_status_sort_order_idx").on(table.status, table.sortOrder, table.createdAt),
  ]
);

export const groupMemberships = pgTable(
  "group_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id, { onDelete: "cascade" }),
    personId: uuid("person_id")
      .notNull()
      .references(() => people.id, { onDelete: "restrict" }),
    membershipRole: text("membership_role")
      .$type<GroupMembershipRole>()
      .notNull()
      .default("regular_member"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status")
      .$type<GroupMembershipStatus>()
      .notNull()
      .default("active"),
    joinedAt: timestamp("joined_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    leftAt: timestamp("left_at", { withTimezone: true }),
    createdById: text("created_by_id").references(() => user.id, {
      onDelete: "set null",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("group_memberships_group_id_idx").on(table.groupId, table.status),
    index("group_memberships_person_id_idx").on(table.personId, table.status),
    index("group_memberships_group_status_sort_idx").on(table.groupId, table.status, table.sortOrder),
  ]
);
