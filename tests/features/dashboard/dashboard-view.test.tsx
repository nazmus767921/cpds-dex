import { describe, expect, it, vi } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";
import { DashboardView } from "@/features/dashboard/components/dashboard-view";
import { I18nContext, bn, en } from "@/lib/i18n";
import type { I18nTranslate } from "@/lib/i18n";

// Mock next/navigation
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

const mockProps = {
  reportEvent: {
    eventName: "বার্ষিক ওরস মোবারক ২০২৬",
    divisionName: "ঢাকা বিভাগ",
    reportDate: "2026-11-06",
  },
  totalActivePersonnel: 45,
  deputyHeadCount: 1,
  assistantDeputyHeadCount: 2,
  totalGroups: 4,
  totalMembers: 42,
  groupedIssues: [
    {
      code: "UNASSIGNED_ACTIVE_PERSONNEL",
      count: 2,
      summaryBn: "২ জন কোনো গ্রুপে নেই",
      href: "/people?filter=unassigned",
      actionTextBn: "গ্রুপে দিন →",
      severity: "warning" as const,
    },
  ],
  step1Done: true,
  step2Done: true,
  step3Done: true,
  step4Done: false,
  step5Done: false,
  stepsCompletedCount: 3,
  progressPercent: 60,
  permissions: {
    canCreatePeople: true,
    canCreateGroup: true,
    canImport: true,
    canExportReport: true,
  },
};

function createMockI18n(locale: "bn" | "en") {
  const dict = locale === "en" ? en : bn;
  const fn = (key: string, fallback?: string) => fallback ?? key;
  const t = Object.assign(fn, dict) as unknown as I18nTranslate;
  return {
    locale,
    setLocale: vi.fn(),
    t,
  };
}

describe("DashboardView Locale Rendering", () => {
  it("renders correctly in Bengali mode", () => {
    const html = ReactDOMServer.renderToString(
      <I18nContext.Provider value={createMockI18n("bn")}>
        <DashboardView {...mockProps} />
      </I18nContext.Provider>
    );

    expect(html).toContain("বিভাগ:");
    expect(html).toContain("সক্রিয় আনসার");
    expect(html).toContain("গঠিত গ্রুপ");
    expect(html).toContain("রিপোর্ট প্রস্তুতি চেকলিস্ট");
    expect(html).toContain("নতুন আনসার");
    expect(html).toContain("নতুন গ্রুপ");
    expect(html).toContain("রিপোর্ট সেন্টার");
    expect(html).toContain("২ জন কোনো গ্রুপে নেই");
  });

  it("renders correctly in English mode without page reload", () => {
    const html = ReactDOMServer.renderToString(
      <I18nContext.Provider value={createMockI18n("en")}>
        <DashboardView {...mockProps} />
      </I18nContext.Provider>
    );

    expect(html).toContain("Division:");
    expect(html).toContain("Active Personnel");
    expect(html).toContain("Formed Groups");
    expect(html).toContain("Report Readiness Checklist");
    expect(html).toContain("New Personnel");
    expect(html).toContain("New Group");
    expect(html).toContain("Report Centre");
    expect(html).toContain("2 personnel not assigned to any group");
    expect(html).toContain("Report Readiness Progress");
  });
});
