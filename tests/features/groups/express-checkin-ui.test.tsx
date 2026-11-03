import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { ExpressCheckinBar } from "@/features/groups/components/express-checkin-bar";
import { QuickCreateMemberDialog } from "@/features/groups/components/quick-create-member-dialog";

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

describe("Express Check-In UI Components", () => {
  it("renders ExpressCheckinBar with search input and mobile scanner button when canManage is true", () => {
    const html = renderToString(<ExpressCheckinBar groupId="g1" canManage={true} />);
    expect(html).toContain("আনসার আইডি লিখুন বা স্ক্যান করে Enter চাপুন...");
    expect(html).toContain("গ্রুপে যুক্ত করুন");
    expect(html).toContain("মোবাইল স্ক্যানার");
    expect(html).toContain("নতুন সদস্য");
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

    expect(html).toContain("নতুন আনসার সদস্য নিবন্ধন");
    expect(html).toContain("পূর্ণ নাম");
    expect(html).toContain("আনসার আইডি নং");
    expect(html).toContain("কার্ড নং / কোড নং");
    expect(html).toContain("মোবাইল নম্বর");
    expect(html).toContain("পিতার নাম");
    expect(html).toContain("মাতার নাম");
  });
});
