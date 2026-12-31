import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { ExpressCheckinBar } from "@/features/groups/components/express-checkin-bar";
import { QuickCreateMemberDialog } from "@/features/groups/components/quick-create-member-dialog";
import { ExpressCheckinConflictDialog } from "@/features/groups/components/express-checkin-conflict-dialog";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => (open ? <div>{children}</div> : null),
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));

vi.mock("@/features/groups/actions/express-checkin-actions", () => ({
  expressAddMemberAction: vi.fn(),
  quickCreateAndAssignMemberAction: vi.fn(),
}));

vi.mock("@/features/groups/actions/group-actions", () => ({
  transferMemberAction: vi.fn(),
  removeMemberFromGroupAction: vi.fn(),
}));

describe("Express Check-In UI Components", () => {
  it("renders ExpressCheckinBar with rapid Ansar ID input and quick-create button when canManage is true", () => {
    const html = renderToString(<ExpressCheckinBar groupId="g1" canManage={true} />);
    expect(html).toContain("আনসার আইডি লিখে Enter চাপুন...");
    expect(html).toContain("গ্রুপে যুক্ত করুন");
    expect(html).toContain("নতুন আনসার");
    expect(html).not.toContain("মোবাইল স্ক্যানার");
  });

  it("does not render ExpressCheckinBar when canManage is false", () => {
    const html = renderToString(<ExpressCheckinBar groupId="g1" canManage={false} />);
    expect(html).toBe("");
  });

  it("renders QuickCreateMemberDialog with all 6 required fields when open is true", () => {
    const html = renderToString(
      <QuickCreateMemberDialog
        groupId="g1"
        open={true}
        onOpenChange={() => {}}
        initialAnsarId="ARFD999"
      />
    );

    expect(html).toContain("নতুন আনসার নিবন্ধন");
    expect(html).toContain("নাম");
    expect(html).toContain("আনসার আইডি");
    expect(html).toContain("কোড নং");
    expect(html).toContain("মোবাইল নম্বর");
    expect(html).toContain("পিতার নাম");
    expect(html).toContain("মাতার নাম");
  });

  it("renders ExpressCheckinConflictDialog for already_in_other_group with assistant leader warning", () => {
    const html = renderToString(
      <ExpressCheckinConflictDialog
        currentGroupId="g-current"
        open={true}
        onOpenChange={() => {}}
        conflict={{
          type: "already_in_other_group",
          person: {
            id: "p1",
            fullName: "রফিকুল ইসলাম",
            ansarId: "ANSAR200",
            badgeNo: "১৬/২৫",
            phone: "01711111111",
            designationNameBn: "সাধারণ সদস্য",
            designationBadgeLabel: "হলুদ",
            designationCategory: "member",
          },
          existingGroup: {
            groupId: "g-other",
            membershipId: "m1",
            membershipRole: "assistant_group_leader",
            leaderName: "করিম মিয়া",
            leaderBadge: "১৬/৫",
          },
        }}
      />
    );

    expect(html).toContain("এই আনসার অন্য গ্রুপে যুক্ত আছেন");
    expect(html).toContain("রফিকুল ইসলাম");
    expect(html).toContain("ANSAR200");
    expect(html).toContain("১৬/২৫");
    expect(html).toContain("01711111111");
    expect(html).toContain("করিম মিয়া");
    expect(html).toContain("সহকারী গ্রুপ প্রধান");
    expect(html).toContain("সহকারী গ্রুপ প্রধানের পদ শূন্য থাকবে");
    expect(html).toContain("বর্তমান গ্রুপে স্থানান্তর করুন");
  });

  it("renders ExpressCheckinConflictDialog for already_in_current_group with remove CTA", () => {
    const html = renderToString(
      <ExpressCheckinConflictDialog
        currentGroupId="g-current"
        open={true}
        onOpenChange={() => {}}
        conflict={{
          type: "already_in_current_group",
          person: {
            id: "p2",
            fullName: "জামাল উদ্দিন",
            ansarId: "ANSAR201",
            badgeNo: "১৬/৩০",
            phone: null,
            designationNameBn: "সাধারণ সদস্য",
            designationBadgeLabel: null,
            designationCategory: "member",
          },
          existingGroup: {
            groupId: "g-current",
            membershipId: "m2",
            membershipRole: "regular_member",
          },
        }}
      />
    );

    expect(html).toContain("এই আনসার ইতিমধ্যে এই গ্রুপে যুক্ত আছেন");
    expect(html).toContain("জামাল উদ্দিন");
    expect(html).toContain("গ্রুপ থেকে অপসারণ করুন");
  });

  it("renders ExpressCheckinConflictDialog for group_leader with view group link", () => {
    const html = renderToString(
      <ExpressCheckinConflictDialog
        currentGroupId="g-current"
        open={true}
        onOpenChange={() => {}}
        conflict={{
          type: "group_leader",
          person: {
            id: "l1",
            fullName: "সালাম সাহেব",
            ansarId: "ANSAR300",
            badgeNo: "১৬/২",
            phone: "01811111111",
            designationNameBn: "গ্রুপ প্রধান",
            designationBadgeLabel: "হলুদ",
            designationCategory: "group_leader",
          },
          existingGroup: {
            groupId: "g-led",
            isCurrentGroup: false,
          },
        }}
      />
    );

    expect(html).toContain("এই আনসার অন্য একটি গ্রুপের প্রধান");
    expect(html).toContain("গ্রুপটি দেখুন");
    expect(html).toContain("/groups/g-led");
  });

  it("renders ExpressCheckinConflictDialog for restricted_designation", () => {
    const html = renderToString(
      <ExpressCheckinConflictDialog
        currentGroupId="g-current"
        open={true}
        onOpenChange={() => {}}
        conflict={{
          type: "restricted_designation",
          person: {
            id: "d1",
            fullName: "হাসান মাহমুদ",
            ansarId: "ANSAR400",
            badgeNo: "১৬/১",
            phone: "01911111111",
            designationNameBn: "উপ-প্রধান",
            designationBadgeLabel: "সবুজ",
            designationCategory: "deputy_head",
          },
        }}
      />
    );

    expect(html).toContain("পদবিজনিত কারণে গ্রুপে যুক্ত করা যাবে না");
    expect(html).toContain("উপ-প্রধান (সবুজ)");
  });
});
