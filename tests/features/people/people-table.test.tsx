import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { PeopleTable } from "@/features/people/components/people-table";
import type { PersonItem } from "@/features/people/components/person-panel";

vi.mock("@/features/people/actions/inline-update-action", () => ({
  updatePersonInlineFieldAction: vi.fn(),
}));

describe("PeopleTable - Inline Cell Badge Edit", () => {
  const samplePerson: PersonItem = {
    id: "person-1",
    fullName: "মোঃ রফিকুল ইসলাম",
    ansarId: "ANSAR-001",
    codeNo: "CODE-001",
    phone: "01711111111",
    badgeNoOriginal: "১৬/২৫",
    badgeSortKey: "0025",
    status: "active",
    designationId: "des-1",
    designationNameBn: "আনসার",
    designationCategory: "regular_member",
    badgeTypeLabel: "লাল",
    fatherName: "আব্দুল করিম",
    motherName: "রাহেলা বেগম",
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("renders badge type column showing strictly the badge color name with semantic color styling", () => {
    const html = renderToString(
      <PeopleTable
        items={[samplePerson]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("ব্যাজ ধরন");
    expect(html).toContain("লাল");
  });

  it("renders group column with unassigned label or leader details and direct clear action", () => {
    const unassignedHtml = renderToString(
      <PeopleTable
        items={[samplePerson]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );
    expect(unassignedHtml).toContain("গ্রুপ নেই");

    const assignedPerson: PersonItem = {
      ...samplePerson,
      activeGroup: {
        groupId: "group-1",
        leaderName: "কবীর হোসেন",
        leaderBadge: "১৬/১০",
        role: "regular_member",
        isLeader: false,
        membershipId: "mem-1",
      },
    };
    const assignedHtml = renderToString(
      <PeopleTable
        items={[assignedPerson]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );
    expect(assignedHtml).toContain("কবীর হোসেন");
    expect(assignedHtml).toContain("১৬/১০");
    expect(assignedHtml).toContain("গ্রুপ থেকে অপসারণ করুন");
  });

  it("renders badge column with inline editable cell when canEdit is true", () => {
    const html = renderToString(
      <PeopleTable
        items={[samplePerson]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("ব্যাজ নং");
    expect(html).toContain("১৬/২৫");
    expect(html).toContain("data-inline-editable");
  });

  it("renders read-only badge cell when canEdit is false", () => {
    const html = renderToString(
      <PeopleTable
        items={[samplePerson]}
        page={1}
        pageSize={50}
        canEdit={false}
        canArchive={false}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("১৬/২৫");
    expect(html).not.toContain("data-inline-editable");
  });

  it("renders placeholder when person has no badge", () => {
    const html = renderToString(
      <PeopleTable
        items={[{ ...samplePerson, badgeNoOriginal: null }]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("—");
  });

  it("disables inline editing for archived persons", () => {
    const html = renderToString(
      <PeopleTable
        items={[{ ...samplePerson, status: "archived" }]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("১৬/২৫");
    expect(html).not.toContain("data-inline-editable");
  });

  it("renders EmptyState without error when items array is empty", () => {
    const html = renderToString(
      <PeopleTable
        items={[]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("কোনো আনসার পাওয়া যায়নি");
  });

  it("renders keyboard-accessible Spotlight Dossier inspect button and dual-cue role+color label", () => {
    const html = renderToString(
      <PeopleTable
        items={[samplePerson]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("আনসার · লাল");
    expect(html).toContain("মোঃ রফিকুল ইসলাম এর বিস্তারিত ডসিয়ার দেখুন");
  });
});
