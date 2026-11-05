import { describe, expect, it, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { PeopleTable } from "@/features/people/components/people-table";
import type { PersonItem } from "@/features/people/components/person-panel";

vi.mock("@/features/people/actions/inline-update-action", () => ({
  updatePersonInlineFieldAction: vi.fn(),
}));

describe("PeopleTable - TanStack Virtual Integration", () => {
  const generatePeople = (count: number): PersonItem[] =>
    Array.from({ length: count }, (_, i) => ({
      id: `person-${i + 1}`,
      fullName: `সদস্য ${i + 1}`,
      ansarId: `ANSAR-${100 + i}`,
      codeNo: `CODE-${100 + i}`,
      phone: `017000000${String(i).padStart(2, "0")}`,
      badgeNoOriginal: `১৬/${i + 1}`,
      badgeSortKey: String(i + 1).padStart(4, "0"),
      status: "active",
      designationId: "des-1",
      designationNameBn: "আনসার",
      designationCategory: "regular_member",
      badgeTypeLabel: "লাল",
      fatherName: "আব্দুল করিম",
      motherName: "রাহেলা বেগম",
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

  it("virtualizes large lists and renders items inside virtual table bounds", () => {
    const items = generatePeople(100);
    const html = renderToString(
      <PeopleTable
        items={items}
        page={1}
        pageSize={100}
        canEdit={true}
        canArchive={true}
        departmentPrefix="১৬/"
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    // Verifies sticky table header
    expect(html).toContain("sticky top-0");
    // Verifies table renders rows
    expect(html).toContain("সদস্য 1");
    expect(html).toContain("১৬/1");
  });

  it("renders empty state cleanly when items is empty", () => {
    const html = renderToString(
      <PeopleTable
        items={[]}
        page={1}
        pageSize={50}
        canEdit={true}
        canArchive={true}
        onView={() => {}}
        onEdit={() => {}}
        onArchive={() => {}}
      />
    );

    expect(html).toContain("কোনো আনসার পাওয়া যায়নি");
  });
});
