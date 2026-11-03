import { describe, it, expect } from "vitest";
import React from "react";
import ReactDOMServer from "react-dom/server";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

describe("Select component label resolution", () => {
  it("renders the selected item's label instead of its value when selected", () => {
    const html = ReactDOMServer.renderToString(
      <Select value="50">
        <SelectTrigger>
          <SelectValue placeholder="সিলেক্ট করুন" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="25">২৫</SelectItem>
          <SelectItem value="50">৫০</SelectItem>
          <SelectItem value="100">১০০</SelectItem>
        </SelectContent>
      </Select>
    );

    expect(html).toContain("৫০");
    expect(html).toContain('value="50"');
    // The select-value display text must be "৫০"
    expect(html).toContain('<span data-slot="select-value" class="flex flex-1 text-left">৫০</span>');
  });

  it("renders designation label instead of designation UUID in SelectTrigger", () => {
    const desigId = "d7c8025e-4c74-4b53-9a3d-42c2e0bb1234";
    const html = ReactDOMServer.renderToString(
      <Select value={desigId}>
        <SelectTrigger>
          <SelectValue placeholder="সকল পদবি" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">সকল পদবি</SelectItem>
          <SelectItem value="none">সাধারণ সদস্য (পদবি নেই)</SelectItem>
          <SelectItem value={desigId}>কোম্পানি কমান্ডার</SelectItem>
        </SelectContent>
      </Select>
    );

    expect(html).toContain('<span data-slot="select-value" class="flex flex-1 text-left">কোম্পানি কমান্ডার</span>');
    expect(html).not.toContain(desigId + "</span>");
  });

  it("renders placeholder when value is empty or not selected", () => {
    const html = ReactDOMServer.renderToString(
      <Select value="">
        <SelectTrigger>
          <SelectValue placeholder="গ্রুপ নির্বাচন করুন..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="grp-1">গ্রুপ ১</SelectItem>
          <SelectItem value="grp-2">গ্রুপ ২</SelectItem>
        </SelectContent>
      </Select>
    );

    expect(html).toContain("গ্রুপ নির্বাচন করুন...");
  });

  it("handles complex label children such as leader name and badge number", () => {
    const leaderName = "আব্দুর রহিম";
    const badgeNo = "১২৩৪৫";
    const groupId = "grp-abc";
    const html = ReactDOMServer.renderToString(
      <Select value={groupId}>
        <SelectTrigger>
          <SelectValue placeholder="গ্রুপ বাছুন" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={groupId}>
            লিডার: {leaderName} ({badgeNo})
          </SelectItem>
        </SelectContent>
      </Select>
    );

    expect(html).toContain('<span data-slot="select-value" class="flex flex-1 text-left">লিডার: আব্দুর রহিম (১২৩৪৫)</span>');
  });

  it("defaults alignItemWithTrigger to false and align to start on SelectPositioner", () => {
    const portal = SelectContent({ children: null }) as React.ReactElement<{ children: React.ReactElement<{ alignItemWithTrigger: boolean; align: string; side: string }> }>;
    const positioner = React.Children.only(portal.props.children);
    expect(positioner.props.alignItemWithTrigger).toBe(false);
    expect(positioner.props.align).toBe("start");
    expect(positioner.props.side).toBe("bottom");
  });
});
