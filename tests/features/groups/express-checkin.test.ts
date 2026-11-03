import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  generateSmartBadgeSequence,
  parsePastedBadgeList,
} from "@/features/groups/services/express-checkin-service";
import {
  expressAddMemberAction,
  quickCreateAndAssignMemberAction,
  bulkAssignBadgesAction,
  clearGroupBadgesAction,
} from "@/features/groups/actions/express-checkin-actions";
import type { AuthenticatedActor } from "@/server/authorization";

vi.mock("@/server/auth", () => ({
  getCurrentActor: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/features/groups/services/group-service", () => ({
  addMemberToGroup: vi.fn().mockResolvedValue({ id: "mock-membership-1" }),
}));

vi.mock("@/features/people/services/people-service", () => ({
  createPerson: vi.fn().mockResolvedValue({
    id: "new-p1",
    fullName: "নতুন সদস্য",
    ansarId: "ANSAR999",
  }),
}));

const mockSelectLimit = vi.fn();
const mockWhere = vi.fn().mockReturnValue({ limit: mockSelectLimit });
const mockFrom = vi.fn().mockReturnValue({ where: mockWhere });
const mockSelect = vi.fn().mockReturnValue({ from: mockFrom });
const mockReturning = vi.fn().mockResolvedValue([{ id: "audit-1" }]);
const mockInsertValues = vi.fn().mockReturnValue({ returning: mockReturning });
const mockInsert = vi.fn().mockReturnValue({ values: mockInsertValues });
const mockUpdateSet = vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
const mockUpdate = vi.fn().mockReturnValue({ set: mockUpdateSet });
const mockTransaction = vi.fn().mockImplementation(async (cb) => cb({ update: mockUpdate, insert: mockInsert }));

vi.mock("@/server/db", () => ({
  db: {
    select: () => mockSelect(),
    transaction: (cb: any) => mockTransaction(cb),
  },
}));

describe("Smart Badge Allocation Domain Logic", () => {
  it("generates sequential badges given prefix, start and count", () => {
    const badges = generateSmartBadgeSequence({
      prefix: "16/",
      startNumber: 1,
      count: 5,
      skipNumbers: [],
      occupiedBadges: new Set(),
    });
    expect(badges).toEqual(["16/1", "16/2", "16/3", "16/4", "16/5"]);
  });

  it("skips numbers in the explicit skipNumbers list", () => {
    const badges = generateSmartBadgeSequence({
      prefix: "16/",
      startNumber: 1,
      count: 4,
      skipNumbers: [2, 4],
      occupiedBadges: new Set(),
    });
    expect(badges).toEqual(["16/1", "16/3", "16/5", "16/6"]);
  });

  it("automatically skips badges that are already occupied across the system", () => {
    const occupied = new Set(["16/1", "16/2", "16/5"]);
    const badges = generateSmartBadgeSequence({
      prefix: "16/",
      startNumber: 1,
      count: 4,
      skipNumbers: [],
      occupiedBadges: occupied,
    });
    expect(badges).toEqual(["16/3", "16/4", "16/6", "16/7"]);
  });

  it("handles Bengali digits in prefix, startNumber and occupied sets", () => {
    const occupied = new Set(["১৬/১", "১৬/২"]);
    const badges = generateSmartBadgeSequence({
      prefix: "১৬/",
      startNumber: 1,
      count: 3,
      skipNumbers: [4],
      occupiedBadges: occupied,
    });
    expect(badges).toEqual(["১৬/৩", "১৬/৫", "১৬/৬"]);
  });

  it("parses messy pasted badge text and filters out duplicates and occupied badges", () => {
    const pastedText = "16/1, 16/2\n16/3   16/4, 16/2\n\n16/5";
    const occupied = new Set(["16/2"]);
    const parsed = parsePastedBadgeList(pastedText, occupied);
    expect(parsed).toEqual(["16/1", "16/3", "16/4", "16/5"]);
  });
});

describe("Express Check-In Server Actions", () => {
  const adminActor: AuthenticatedActor = {
    id: "admin-1",
    name: "Admin User",
    email: "admin@cpds.local",
    role: "admin",
    isActive: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fails if unauthenticated", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    vi.mocked(getCurrentActor).mockResolvedValue(null);

    const res = await expressAddMemberAction({
      groupId: "g1",
      ansarId: "ANSAR100",
    });
    expect(res.success).toBe(false);
  });

  it("returns notFound when Ansar ID is not in people database", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    vi.mocked(getCurrentActor).mockResolvedValue(adminActor);
    mockSelectLimit.mockResolvedValue([]);

    const res = await expressAddMemberAction({
      groupId: "g1",
      ansarId: "MISSING_ID",
    });
    expect(res.success).toBe(false);
    if (!res.success) {
      expect(res.notFound).toBe(true);
    }
  });

  it("adds member successfully when Ansar ID exists", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    vi.mocked(getCurrentActor).mockResolvedValue(adminActor);
    mockSelectLimit.mockResolvedValue([
      { id: "p1", fullName: "সাকিব", ansarId: "ANSAR100", status: "active" },
    ]);

    const res = await expressAddMemberAction({
      groupId: "g1",
      ansarId: "ANSAR100",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.fullName).toBe("সাকিব");
    }
  });

  it("quick creates member with full 6 fields and assigns to group", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    vi.mocked(getCurrentActor).mockResolvedValue(adminActor);

    const res = await quickCreateAndAssignMemberAction({
      groupId: "g1",
      fullName: "নতুন সদস্য",
      ansarId: "ANSAR999",
      codeNo: "CODE12",
      phone: "01712345678",
      fatherName: "আব্দুল করিম",
      motherName: "রাহেলা খাতুন",
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.fullName).toBe("নতুন সদস্য");
    }
  });

  it("bulk assigns badges transactionally", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    vi.mocked(getCurrentActor).mockResolvedValue(adminActor);

    const res = await bulkAssignBadgesAction({
      groupId: "g1",
      assignments: [
        { personId: "p1", badgeNo: "16/1" },
        { personId: "p2", badgeNo: "16/2" },
      ],
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.count).toBe(2);
    }
  });

  it("clears group badges transactionally", async () => {
    const { getCurrentActor } = await import("@/server/auth");
    vi.mocked(getCurrentActor).mockResolvedValue(adminActor);

    mockWhere
      .mockResolvedValueOnce([{ id: "g1", leaderPersonId: "leader-1" }])
      .mockResolvedValueOnce([
        { personId: "p1", membershipRole: "member" },
        { personId: "p2", membershipRole: "member" },
      ])
      .mockResolvedValueOnce([
        { id: "p1", badgeNoOriginal: "16/1" },
        { id: "p2", badgeNoOriginal: "16/2" },
      ]);

    const res = await clearGroupBadgesAction({
      groupId: "g1",
      includeLeader: false,
    });

    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.count).toBe(2);
    }
  });
});
