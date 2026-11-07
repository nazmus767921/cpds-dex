import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { PersonSheetForm } from "@/features/people/components/person-sheet-form";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => (open ? <div data-slot="dialog">{children}</div> : null),
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/features/people/actions/people-actions", () => ({
  createPersonAction: vi.fn(),
  updatePersonAction: vi.fn(),
  getDuplicateWarningsAction: vi.fn().mockResolvedValue({
    hasDuplicateAnsarId: false,
    hasDuplicateBadgeNo: false,
  }),
}));

describe("PersonSheetForm — Continuous / Bulk Ansar Entry Mode", () => {
  it("renders the continuous entry switch when registering a new Ansar", () => {
    const html = renderToString(
      <PersonSheetForm
        person={null}
        designations={[]}
        open={true}
        onOpenChange={() => {}}
        onSuccess={() => {}}
        departmentPrefix="১৬/"
      />
    );

    // Verify presence of continuous bulk switch and its accessible label
    expect(html).toContain("সংরক্ষণের পর আরেকটি যোগ করুন");
    expect(html).toContain('id="continuous-entry-mode"');
    expect(html).toContain("যোগ করুন");
    expect(html).toContain("বাতিল");
  });

  it("does NOT render continuous entry switch when editing an existing Ansar", () => {
    const existingPerson = {
      id: "p123",
      fullName: "মোঃ জামাল উদ্দিন",
      ansarId: "ANSAR-999",
      codeNo: "1234",
      phone: "01700-000 000",
      badgeNoOriginal: "১৬/৫০",
      status: "active" as const,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const html = renderToString(
      <PersonSheetForm
        person={existingPerson as any}
        designations={[]}
        open={true}
        onOpenChange={() => {}}
        onSuccess={() => {}}
        departmentPrefix="১৬/"
      />
    );

    expect(html).not.toContain("সংরক্ষণের পর আরেকটি যোগ করুন");
    expect(html).not.toContain('id="continuous-entry-mode"');
    expect(html).toContain("আপডেট করুন");
  });
});
