import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { PersonPanel, type PersonItem } from "@/features/people/components/person-panel";

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open ? <div data-slot="dialog">{children}</div> : null,
  DialogContent: ({ children, className }: any) => (
    <div data-slot="dialog-content" className={className}>
      {children}
    </div>
  ),
  DialogHeader: ({ children }: any) => (
    <div data-slot="dialog-header">{children}</div>
  ),
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));

vi.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: any) =>
    open ? <div data-slot="alert-dialog">{children}</div> : null,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h3>{children}</h3>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogAction: ({ children }: any) => <button>{children}</button>,
}));

vi.mock("@/features/people/actions/inline-update-action", () => ({
  updatePersonInlineFieldAction: vi.fn(),
}));

vi.mock("@/features/people/actions/people-actions", () => ({
  archivePersonAction: vi.fn(),
  restorePersonAction: vi.fn(),
  getDuplicateWarningsAction: vi.fn().mockResolvedValue({
    hasDuplicatePhone: false,
    hasDuplicateCodeNo: false,
    hasDuplicateBadgeNo: false,
  }),
  createPersonAction: vi.fn(),
  updatePersonAction: vi.fn(),
}));

vi.mock("@/features/groups/actions/group-actions", () => ({
  addMemberToGroupAction: vi.fn(),
  removeMemberFromGroupAction: vi.fn(),
  transferMemberAction: vi.fn(),
  setAssistantGroupLeaderAction: vi.fn(),
  demoteAssistantGroupLeaderAction: vi.fn(),
}));

describe("PersonPanel — Centered Spotlight Dossier Modal with Inline Edit", () => {
  const samplePerson: PersonItem = {
    id: "25dff09a-f474-44f9-8d7c-e6afe7344d63",
    fullName: "মোঃ রফিকুল ইসলাম",
    ansarId: "ANSAR-001",
    codeNo: null,
    phone: "01711-223 344",
    badgeNoOriginal: "১৬/২৫",
    badgeSortKey: "0025",
    status: "active",
    designationId: "des-gl",
    designationNameBn: "গ্রুপ লিডার",
    designationCategory: "group_leader",
    badgeTypeLabel: "কমলা",
    fatherName: "আব্দুল করিম",
    motherName: null,
    createdAt: new Date("2026-11-01T00:00:00Z"),
    updatedAt: new Date("2026-11-05T00:00:00Z"),
  };

  const sampleDesignations = [
    {
      id: "des-dh",
      nameBn: "উপ-প্রধান",
      category: "deputy_head",
      badgeTypeLabel: "সবুজ",
    },
    {
      id: "des-gl",
      nameBn: "গ্রুপ লিডার",
      category: "group_leader",
      badgeTypeLabel: "কমলা",
    },
  ];

  it("renders inside a centered Dialog modal (not a Sheet) with Dual-Cue badge and inline editable triggers", () => {
    const html = renderToString(
      <PersonPanel
        person={samplePerson}
        open={true}
        onOpenChange={() => {}}
        activeGroups={[{ id: "g1", leaderName: "কামাল", leaderBadge: "১৬/১" }]}
        designations={sampleDesignations}
        departmentPrefix="১৬/"
        canEdit={true}
        canArchive={true}
        onPersonUpdated={() => {}}
        currentIndex={1}
        totalItemsInList={10}
        onNavigatePrev={() => {}}
        onNavigateNext={() => {}}
      />
    );

    expect(html).toContain('data-slot="dialog"');
    expect(html).not.toContain('data-slot="sheet"');
    expect(html).toContain("মোঃ রফিকুল ইসলাম");
    expect(html).toContain("গ্রুপ লিডার (কমলা ব্যাজ)");
    expect(html).not.toContain("ব্যাজ ক্যাটাগরি (স্বয়ংক্রিয়)");
    expect(html).not.toContain("tel:");
    expect(html).not.toContain("পদবি কপি করুন");
    expect(html).toContain("rounded-sm border px-2 py-0.5 text-xs");
    expect(html).toContain("bg-[var(--badge-group-leader-dot)]");
    expect(html).toContain("১৬/২৫");
    expect(html).toContain("ANSAR-001");
    expect(html).toContain('data-dossier-editable-trigger="true"');
    // Stepper counter 2 / 10 in Bengali digits
    expect(html).toContain("২");
    expect(html).toContain("১০");
  });

  it("renders honest em-dashes (—) for missing fields instead of 'অনির্ধারিত'", () => {
    const html = renderToString(
      <PersonPanel
        person={samplePerson}
        open={true}
        onOpenChange={() => {}}
        activeGroups={[]}
        designations={sampleDesignations}
        departmentPrefix="১৬/"
        canEdit={true}
        canArchive={true}
        onPersonUpdated={() => {}}
      />
    );

    expect(html).toContain("—");
    expect(html).not.toContain("অনির্ধারিত");
  });

  it("disables inline editing when person is archived and shows restore action", () => {
    const html = renderToString(
      <PersonPanel
        person={{ ...samplePerson, status: "archived" }}
        open={true}
        onOpenChange={() => {}}
        activeGroups={[]}
        designations={sampleDesignations}
        departmentPrefix="১৬/"
        canEdit={true}
        canArchive={true}
        onPersonUpdated={() => {}}
      />
    );

    expect(html).toContain("আর্কাইভকৃত");
    expect(html).toContain("সক্রিয় করুন");
    expect(html).not.toContain('data-dossier-editable-trigger="true"');
  });
});
