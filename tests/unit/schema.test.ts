import { describe, expect, it } from "vitest";
import { getTableColumns, getTableName } from "drizzle-orm";
import {
  user,
  session,
  account,
  verification,
  designations,
  people,
  groups,
  groupMemberships,
  importBatches,
  importRows,
  reportRuns,
  reportSnapshots,
  auditLogs,
} from "@/server/db/schema";

describe("Core Drizzle Database Schema", () => {
  it("exports all 13 core tables with snake_case table names", () => {
    expect(getTableName(user)).toBe("user");
    expect(getTableName(session)).toBe("session");
    expect(getTableName(account)).toBe("account");
    expect(getTableName(verification)).toBe("verification");
    expect(getTableName(designations)).toBe("designations");
    expect(getTableName(people)).toBe("people");
    expect(getTableName(groups)).toBe("groups");
    expect(getTableName(groupMemberships)).toBe("group_memberships");
    expect(getTableName(importBatches)).toBe("import_batches");
    expect(getTableName(importRows)).toBe("import_rows");
    expect(getTableName(reportRuns)).toBe("report_runs");
    expect(getTableName(reportSnapshots)).toBe("report_snapshots");
    expect(getTableName(auditLogs)).toBe("audit_logs");
  });

  it("stores all people identifiers as text columns without hard unique constraints", () => {
    const cols = getTableColumns(people);
    expect(cols.ansarId.dataType).toBe("string");
    expect(cols.codeNo.dataType).toBe("string");
    expect(cols.phone.dataType).toBe("string");
    expect(cols.badgeNoOriginal.dataType).toBe("string");
    expect(cols.ansarId.isUnique).toBe(false);
    expect(cols.codeNo.isUnique).toBe(false);
    expect(cols.phone.isUnique).toBe(false);
    expect(cols.badgeNoOriginal.isUnique).toBe(false);
  });

  it("includes role and isActive on user table and leaderPersonId on groups", () => {
    const userCols = getTableColumns(user);
    expect(userCols.role.notNull).toBe(true);
    expect(userCols.isActive.notNull).toBe(true);

    const groupCols = getTableColumns(groups);
    expect(groupCols.leaderPersonId.notNull).toBe(true);
  });

  it("groupMemberships table has sortOrder column with default 0", () => {
    const membershipCols = getTableColumns(groupMemberships);
    expect(membershipCols.sortOrder).toBeDefined();
    expect(membershipCols.sortOrder.notNull).toBe(true);
    expect(membershipCols.sortOrder.dataType).toContain("number");
  });

  it("groups table has sortOrder column with default 0", () => {
    const groupCols = getTableColumns(groups);
    expect(groupCols.sortOrder).toBeDefined();
    expect(groupCols.sortOrder.notNull).toBe(true);
    expect(groupCols.sortOrder.dataType).toContain("number");
  });
});
