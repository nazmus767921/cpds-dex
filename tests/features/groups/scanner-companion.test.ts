import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  createScannerSession,
  getScannerSessionByToken,
  markScannerConnected,
  __resetScannerSessionsForTest,
} from "@/server/scanner/scanner-session-store";
import { processCompanionScan } from "@/features/groups/actions/scanner-session-actions";

const mockExpressAdd = vi.fn();
vi.mock("@/features/groups/actions/express-checkin-actions", () => ({
  expressAddMemberForActor: (...args: any[]) => mockExpressAdd(...args),
}));

vi.mock("@/server/db", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/db")>();
  return {
    ...actual,
    db: {
      ...actual.db,
      select: () => ({
        from: () => ({
          where: () => ({
            limit: vi.fn().mockResolvedValue([
              {
                id: "u-admin",
                name: "Admin",
                email: "admin@cpds.local",
                role: "admin",
                isActive: true,
              },
            ]),
          }),
        }),
      }),
    },
  };
});

const mockActor = {
  id: "u-admin",
  name: "Admin",
  email: "admin@cpds.local",
  role: "admin" as const,
  isActive: true,
};

describe("Companion Scan Processing & Pause-on-Missing-Member", () => {
  beforeEach(() => {
    __resetScannerSessionsForTest();
    vi.clearAllMocks();
  });

  it("normalizes scanned 1D barcode, adds known member, and increments scannedCount", async () => {
    const { token } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });
    markScannerConnected(token);

    mockExpressAdd.mockResolvedValueOnce({
      success: true,
      data: { id: "p-1", fullName: "মোঃ সোহেল রানা", ansarId: "ACFPD50352M" },
    });

    const res = await processCompanionScan(token, "  acfpd50352m \n");
    expect(res.httpStatus).toBe(200);
    expect(res.body.status).toBe("added");
    expect(res.body.member?.fullName).toBe("মোঃ সোহেল রানা");
    expect(mockExpressAdd).toHaveBeenCalledWith({
      groupId: "g-1",
      ansarId: "ACFPD50352M",
      actor: expect.objectContaining({ id: "u-admin" }),
    });
    expect(getScannerSessionByToken(token)?.scannedCount).toBe(1);
  });

  it("pauses scanner session when barcode is notFound and blocks subsequent scans until resumed", async () => {
    const { token } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });
    markScannerConnected(token);

    mockExpressAdd.mockResolvedValueOnce({
      success: false,
      notFound: true,
      searchedId: "ACFPD99999M",
      error: "পাওয়া যায়নি",
    });

    const firstScan = await processCompanionScan(token, "ACFPD99999M");
    expect(firstScan.httpStatus).toBe(200);
    expect(firstScan.body.status).toBe("not_found");
    expect(getScannerSessionByToken(token)?.status).toBe("paused_for_registration");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBe("ACFPD99999M");

    // Second scan while paused must be rejected with 409
    const blockedScan = await processCompanionScan(token, "ACFPD11111M");
    expect(blockedScan.httpStatus).toBe(409);
    expect(blockedScan.body.status).toBe("paused");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBe("ACFPD99999M");
  });
});
