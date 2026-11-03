import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { PersonSheetForm } from "@/features/people/components/person-sheet-form";
import { SmartBadgeAssignDialog } from "@/features/groups/components/smart-badge-assign-dialog";

vi.mock("@/components/ui/sheet", () => ({
  Sheet: ({ children, open }: any) => (open ? <div data-slot="sheet">{children}</div> : null),
  SheetContent: ({ children }: any) => <div data-slot="sheet-content">{children}</div>,
  SheetHeader: ({ children }: any) => <div>{children}</div>,
  SheetTitle: ({ children }: any) => <h2>{children}</h2>,
  SheetDescription: ({ children }: any) => <p>{children}</p>,
}));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => (open ? <div data-slot="dialog">{children}</div> : null),
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/features/groups/actions/express-checkin-actions", () => ({
  bulkAssignBadgesAction: vi.fn(),
  getActiveOccupiedBadgesAction: vi.fn().mockResolvedValue([]),
}));

describe("PersonSheetForm Badge Prefix Integration", () => {
  it("renders PrefixedBadgeInput with configured department prefix", () => {
    const html = renderToString(
      <PersonSheetForm
        person={{
          id: "p1",
          fullName: "মোঃ রফিকুল ইসলাম",
          ansarId: "ANSAR-01",
          badgeNoOriginal: "১৬/২৫",
          status: "active",
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any}
        designations={[]}
        open={true}
        onOpenChange={() => {}}
        onSuccess={() => {}}
        departmentPrefix="১৬/"
      />
    );

    // Verify prefix addon and suffix in HTML
    expect(html).toContain("১৬/");
    expect(html).toContain('value="২৫"');
  });

  it("renders with custom department prefix if configured as ১৭/", () => {
    const html = renderToString(
      <PersonSheetForm
        person={{
          id: "p1",
          fullName: "মোঃ রফিকুল ইসলাম",
          ansarId: "ANSAR-01",
          badgeNoOriginal: "১৭/৮",
          status: "active",
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any}
        designations={[]}
        open={true}
        onOpenChange={() => {}}
        onSuccess={() => {}}
        departmentPrefix="১৭/"
      />
    );

    expect(html).toContain("১৭/");
    expect(html).toContain('value="৮"');
  });
});

describe("SmartBadgeAssignDialog Prefix Integration", () => {
  it("uses provided defaultPrefix when members have no badges", () => {
    const html = renderToString(
      <SmartBadgeAssignDialog
        groupId="g1"
        rows={[
          {
            serialNo: 1,
            serialNoBn: "১",
            personId: "p1",
            slNo: "১",
            badgeNo: null,
            name: "সদস্য ১",
            designation: "সদস্য",
            badgeTypeLabel: "লাল",
            phone: "01711111111",
            ansarId: "ANSAR-001",
            codeNo: "CODE-001",
            fatherName: "বাবা",
            motherName: "মা",
            isLeader: false,
            isAssistantLeader: false,
            notes: null,
          },
        ]}
        open={true}
        onOpenChange={() => {}}
        defaultPrefix="১৯/"
      />
    );

    expect(html).toContain('value="১৯/"');
  });
});
