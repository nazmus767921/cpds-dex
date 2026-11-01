import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/reports/history",
  useSearchParams: () => new URLSearchParams(),
}));

import { ReportHistoryTable } from "@/features/reports/components/report-history-table";
import { SnapshotDetailView } from "@/features/reports/components/snapshot-detail-view";
import type { ReportRunListItem, ReportRunDetail } from "@/features/reports/services/snapshot-service";

describe("report history workbenches", () => {
  const sampleRun: ReportRunListItem = {
    id: "run-uuid-1",
    reportType: "combined",
    groupId: null,
    groupExportSlug: null,
    eventName: "বার্ষিক ব্যাজ বিতরণ ২০২৬",
    divisionName: "ঢাকা",
    locationName: "কেন্দ্রীয় কার্যালয়",
    reportDate: "২০২৬-১১-০১",
    notes: "চূড়ান্ত সংস্করণ",
    rowCount: 48,
    status: "completed",
    pdfStorageKey: "storage/reports/run-uuid-1.pdf",
    xlsxStorageKey: "storage/reports/run-uuid-1.xlsx",
    zipStorageKey: null,
    createdById: "user-1",
    creatorName: "অ্যাডমিন ইউজার",
    creatorEmail: "admin@cpds.local",
    createdAt: new Date("2026-11-01T08:00:00Z"),
  };

  const sampleDetail: ReportRunDetail = {
    ...sampleRun,
    snapshot: {
      id: "snapshot-1",
      exportIdentifier: "combined",
      createdAt: new Date("2026-11-01T08:00:00Z"),
      snapshotData: {
        metadata: {
          eventName: "বার্ষিক ব্যাজ বিতরণ ২০২৬",
          divisionName: "ঢাকা",
          locationName: "কেন্দ্রীয় কার্যালয়",
          reportDate: "২০২৬-১১-০১",
        },
        readiness: {
          totalActivePersonnel: 48,
          totalIncludedRows: 1,
          unassignedCount: 0,
          tierCounts: { deputyHead: 1, assistantDeputyHeads: 0, groupLeaders: 0, members: 0 },
          issues: [],
        },
        rows: [
          {
            serialNo: 1,
            serialNoBn: "১",
            name: "মো: কামরুল হাসান",
            ansarId: "ANSAR-001",
            codeNo: "CODE-1",
            phone: "01711111111",
            badgeNoOriginal: "১৬/১",
            fatherName: "পিতা ১",
            motherName: "মাতা ১",
            designationName: "উপ-প্রধান",
            badgeTypeLabel: "সবুজ",
            tier: "deputyHead",
          },
        ],
      },
    },
  };

  it("renders report history table with event name and status", () => {
    const html = renderToString(
      React.createElement(ReportHistoryTable, {
        runs: [sampleRun],
        total: 1,
        currentPage: 1,
      })
    );

    expect(html).toContain("বার্ষিক ব্যাজ বিতরণ ২০২৬");
    expect(html).toContain("সম্মিলিত");
    expect(html).toContain("চূড়ান্ত সংস্করণ");
  });

  it("renders snapshot detail view with frozen roster and action buttons", () => {
    const html = renderToString(
      React.createElement(SnapshotDetailView, {
        detail: sampleDetail,
        canExport: true,
      })
    );

    expect(html).toContain("বার্ষিক ব্যাজ বিতরণ ২০২৬");
    expect(html).toContain("মো: কামরুল হাসান");
    expect(html).toContain("১৬/১");
    expect(html).toContain("সবুজ");
    expect(html).toContain("PDF ডাউনলোড");
    expect(html).toContain("Excel ডাউনলোড");
  });
});
