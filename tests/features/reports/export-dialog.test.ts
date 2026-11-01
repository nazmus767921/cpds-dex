import { describe, it, expect } from "vitest";
import {
  defaultReportMetadata,
  getTodayIsoDate,
} from "@/features/reports/schemas/report-export-schema";

describe("ExportReportDialog Logic & Schemas", () => {
  it("provides valid default metadata values matching Bengali reference", () => {
    expect(defaultReportMetadata.eventName).toBe(
      "জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬"
    );
    expect(defaultReportMetadata.divisionName).toBe(
      "খানায়ে তাবারক পরিবেশন মাঠ"
    );
    expect(defaultReportMetadata.locationName).toBe("পাক দরবার শরীফ");
    expect(defaultReportMetadata.reportDate).toBe(getTodayIsoDate());
  });
});
