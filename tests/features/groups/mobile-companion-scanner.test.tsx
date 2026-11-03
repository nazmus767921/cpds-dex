import { describe, it, expect } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { MobileCompanionScanner } from "@/features/groups/components/mobile-companion-scanner";
import type { ScannerSession } from "@/server/scanner/scanner-session-store";

const baseSession: ScannerSession = {
  sessionId: "s-1",
  groupId: "g-1",
  groupName: "লিডার করিম",
  actorId: "u-1",
  actorRole: "admin",
  status: "active",
  pendingAnsarId: null,
  scannedCount: 3,
  lastEvent: null,
  recentEvents: [],
  expiresAt: Date.now() + 3600_000,
};

describe("MobileCompanionScanner UI States", () => {
  it("renders group header, scanned counter, and start camera CTA when active", () => {
    const html = renderToString(
      <MobileCompanionScanner token="tok-1" initialSession={baseSession} />
    );
    expect(html).toContain("লিডার করিম");
    expect(html).toContain("স্ক্যান শুরু করুন");
    expect(html).toContain("যুক্ত:");
    expect(html).toContain("3");
  });

  it("renders paused registration overlay with pending Ansar ID and skip button when paused_for_registration", () => {
    const pausedSession: ScannerSession = {
      ...baseSession,
      status: "paused_for_registration",
      pendingAnsarId: "ACFPD50352M",
    };
    const html = renderToString(
      <MobileCompanionScanner token="tok-1" initialSession={pausedSession} />
    );
    expect(html).toContain("স্ক্যানিং বিরতিতে আছে");
    expect(html).toContain("ACFPD50352M");
    expect(html).toContain("পিসির পর্দায় নতুন সদস্যের নাম ও তথ্য পূরণ করুন");
    expect(html).toContain("স্কিপ করে পরবর্তী কার্ড স্ক্যান করুন");
  });
});
