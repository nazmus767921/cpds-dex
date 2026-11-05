import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { MissingBadgeExportConfirmDialog } from "@/features/reports/components/missing-badge-export-confirm-dialog";
import { GroupDownloadMenu } from "@/features/groups/components/group-download-menu";
import type { GroupReportRow } from "@/domain/reports/types";

vi.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) => (open ? <div>{children}</div> : null),
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogDescription: ({ children }: any) => <div>{children}</div>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogAction: ({ children }: any) => <button>{children}</button>,
}));

vi.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuGroup: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children }: any) => <div>{children}</div>,
  DropdownMenuSeparator: () => <hr />,
}));

describe("Missing Badge Export Guard & Dialogs", () => {
  it("renders MissingBadgeExportConfirmDialog with count and Bengali warnings", () => {
    const html = renderToString(
      <MissingBadgeExportConfirmDialog
        open={true}
        onOpenChange={() => {}}
        missingCount={3}
        onConfirm={() => {}}
      />
    );

    expect(html).toContain("ব্যাজ নম্বর অনুপস্থিত রয়েছে");
    expect(html).toContain("৩");
    expect(html).toContain("জন আনসারের ব্যাজ নম্বর এখনও পূরণ করা হয়নি");
    expect(html).toContain("হ্যাঁ, ডাউনলোড করুন");
  });

  it("renders GroupDownloadMenu with download trigger", () => {
    const rowsWithMissing: GroupReportRow[] = [
      {
        serialNo: 1,
        serialNoBn: "১",
        id: "m1",
        membershipId: "m1",
        personId: "p1",
        name: "সাকিব",
        badgeNo: null,
        badgeTypeLabel: "লাল",
        ansarId: "ANS1",
        codeNo: null,
        phone: null,
        fatherName: null,
        motherName: null,
        membershipRole: "assistant_group_leader",
        signature: null,
        reportDate: null,
        remarks: null,
      },
    ];

    const html = renderToString(
      <GroupDownloadMenu
        groupId="g1"
        exportSlug="16-1-test"
        previewRows={rowsWithMissing}
      />
    );

    expect(html).toContain("ডাউনলোড");
  });
});
