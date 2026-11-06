import { describe, it, expect, vi } from "vitest";
import React from "react";
import { renderToString } from "react-dom/server";
import { AdminSubNav } from "@/components/admin/admin-sub-nav";
import { SystemSettingsClient } from "@/features/settings/components/system-settings-client";

vi.mock("next/navigation", () => ({
  usePathname: () => "/settings",
  useRouter: () => ({
    push: vi.fn(),
    refresh: vi.fn(),
  }),
}));

describe("System Settings Navigation & Page Integration", () => {
  it("AdminSubNav includes the 'সিস্টেম সেটিংস' tab pointing to /settings", () => {
    const html = renderToString(<AdminSubNav />);
    expect(html).toContain("সিস্টেম সেটিংস");
    expect(html).toContain('href="/settings"');
  });

  it("SystemSettingsClient renders prefix setting, batch sync button, and offline data controls", () => {
    const initialSettings = {
      eventName: "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬",
      divisionName: "খানায়ে তাবারক পরিবেশন মাঠ",
      reportDate: "2026-11-01",
      departmentBadgePrefix: "১৬/",
    };

    const html = renderToString(
      <SystemSettingsClient
        initialSettings={initialSettings}
        memberCountWithPrefix={42}
      />
    );

    expect(html).toContain("বিভাগীয় ব্যাজ প্রিফিক্স");
    expect(html).toContain('value="১৬/"');
    expect(html).toContain("বিদ্যমান ব্যাজ নম্বর সিঙ্ক");
    expect(html).toContain("৪২");
    expect(html).toContain("ব্যাকআপ ফাইল ডাউনলোড");
    expect(html).toContain("নতুন সাইকেল শুরু করুন");
    // Date selection calendar popover trigger
    expect(html).toContain("০১/১১/২০২৬");
    expect(html).toContain('id="reportDate"');
    expect(html).not.toContain('<input id="reportDate"');
  });
});
