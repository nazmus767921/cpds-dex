import { describe, it, expect, vi } from "vitest";
import { bulkClearPeopleBadgesAction } from "@/features/people/actions/people-actions";
import { bulkClearPeopleBadges } from "@/features/people/services/people-service";

vi.mock("@/server/auth", () => ({
  getCurrentActor: vi.fn().mockResolvedValue({
    id: "admin-1",
    name: "Admin User",
    email: "admin@cpds.local",
    role: "admin",
    isActive: true,
  }),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

const mockWhere = vi.fn();
const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
const mockSelect = vi.fn().mockReturnValue({ from: mockFrom });
const mockUpdateSet = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
const mockUpdate = vi.fn().mockReturnValue({ set: mockUpdateSet });
const mockInsertValues = vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue([{ id: "audit-1" }]) });
const mockInsert = vi.fn().mockReturnValue({ values: mockInsertValues });
const mockTransaction = vi.fn().mockImplementation(async (cb) => cb({
  select: mockSelect,
  update: mockUpdate,
  insert: mockInsert,
}));

vi.mock("@/server/db", () => ({
  db: {
    select: () => mockSelect(),
    transaction: (cb: any) => mockTransaction(cb),
  },
}));

describe("People Badge Actions", () => {
  it("bulkClearPeopleBadgesAction clears badges for provided person IDs", async () => {
    mockWhere.mockResolvedValueOnce([
      { id: "p1", badgeNoOriginal: "১৬/১" },
      { id: "p2", badgeNoOriginal: "১৬/২" },
    ]);

    const res = await bulkClearPeopleBadgesAction(["p1", "p2"]);
    expect(res.success).toBe(true);
    expect(res.count).toBe(2);
  });

  it("returns count 0 if no matching people have badges", async () => {
    mockWhere.mockResolvedValueOnce([]);

    const res = await bulkClearPeopleBadgesAction(["p3"]);
    expect(res.success).toBe(true);
    expect(res.count).toBe(0);
  });
});
