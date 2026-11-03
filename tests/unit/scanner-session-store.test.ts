import { describe, it, expect, beforeEach } from "vitest";
import {
  createScannerSession,
  verifyScannerToken,
  getScannerSessionByToken,
  markScannerConnected,
  recordScannerScanAdded,
  recordScannerScanNotFound,
  resumeScannerSession,
  closeScannerSession,
  subscribeScannerSession,
  __resetScannerSessionsForTest,
} from "@/server/scanner/scanner-session-store";

const mockActor = {
  id: "u-admin",
  name: "Admin",
  email: "admin@cpds.local",
  role: "admin" as const,
  isActive: true,
};

describe("Scanner Session Store & HMAC Token Verification", () => {
  beforeEach(() => {
    __resetScannerSessionsForTest();
  });

  it("creates a signed token and resolves the active session", () => {
    const { token, session } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });

    const verified = verifyScannerToken(token);
    expect(verified?.sessionId).toBe(session.sessionId);
    expect(verified?.groupId).toBe("g-1");
    expect(getScannerSessionByToken(token)?.status).toBe("waiting_for_phone");
  });

  it("rejects tampered or expired tokens", () => {
    const { token } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
      ttlMs: -1000,
    });
    expect(verifyScannerToken(token)).toBeNull();
    expect(verifyScannerToken(token + "tamper")).toBeNull();
  });

  it("transitions through connect -> scan_not_found (paused) -> resume -> close and notifies subscribers", () => {
    const { token, session } = createScannerSession({
      groupId: "g-1",
      groupName: "লিডার করিম",
      actor: mockActor,
    });

    const statuses: string[] = [];
    const unsubscribe = subscribeScannerSession(session.sessionId, (s) => {
      statuses.push(s.status);
    });

    markScannerConnected(token);
    recordScannerScanAdded(token, { ansarId: "ACFPD50352M", memberName: "মোঃ রহিম" });
    expect(getScannerSessionByToken(token)?.scannedCount).toBe(1);

    recordScannerScanNotFound(token, "ACFPD99999M");
    expect(getScannerSessionByToken(token)?.status).toBe("paused_for_registration");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBe("ACFPD99999M");

    resumeScannerSession(token, "registered");
    expect(getScannerSessionByToken(token)?.status).toBe("active");
    expect(getScannerSessionByToken(token)?.pendingAnsarId).toBeNull();

    closeScannerSession(token);
    expect(getScannerSessionByToken(token)).toBeNull();
    expect(statuses).toEqual([
      "active",
      "active",
      "paused_for_registration",
      "active",
      "closed",
    ]);
    unsubscribe();
  });
});
