import { describe, it, expect } from "vitest";
import {
  updateCurrentReportEvent,
  formatReportEventForExport,
} from "@/features/reports/services/report-event-service";
import { formatIsoToBnDate } from "@/features/reports/schemas/report-export-schema";
import type { AuthenticatedActor } from "@/server/authorization";

describe("Report Event Settings Service & Date Helpers", () => {
  describe("formatIsoToBnDate", () => {
    it("converts YYYY-MM-DD to DD/MM/YYYY in Bengali digits", () => {
      expect(formatIsoToBnDate("2026-11-01")).toBe("০১/১১/২০২৬");
      expect(formatIsoToBnDate("2025-05-15")).toBe("১৫/০৫/২০২৫");
    });

    it("preserves slashes if already formatted", () => {
      expect(formatIsoToBnDate("01/11/2026")).toBe("০১/১১/২০২৬");
      expect(formatIsoToBnDate("০১/১১/২০২৬")).toBe("০১/১১/২০২৬");
    });
  });

  describe("formatReportEventForExport", () => {
    it("transforms CurrentReportEvent to export metadata with Bengali date", () => {
      const event = {
        reportTitle: "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা",
        eventName: "পরীক্ষামূলক অনুষ্ঠান",
        divisionName: "ঢাকা",
        locationName: "মাঠ",
        reportDate: "2026-11-01",
        departmentBadgePrefix: "১৬/",
        notes: "বিশেষ মন্তব্য",
      };

      const formatted = formatReportEventForExport(event);
      expect(formatted.reportTitle).toBe("বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা");
      expect(formatted.eventName).toBe("পরীক্ষামূলক অনুষ্ঠান");
      expect(formatted.divisionName).toBe("ঢাকা");
      expect(formatted.locationName).toBe("মাঠ");
      expect(formatted.reportDate).toBe("০১/১১/২০২৬");
      expect(formatted.notes).toBe("বিশেষ মন্তব্য");
    });
  });

  describe("Permission enforcement on updateCurrentReportEvent", () => {
    const viewerActor: AuthenticatedActor = {
      id: "viewer-1",
      name: "Viewer User",
      email: "viewer@example.com",
      role: "viewer",
      isActive: true,
    };

    it("rejects viewer from updating current report event", async () => {
      await expect(
        updateCurrentReportEvent(viewerActor, {
          eventName: "টেস্ট",
          divisionName: "টেস্ট",
          locationName: "টেস্ট",
          reportDate: "2026-11-01",
        })
      ).rejects.toThrow("এই কাজের জন্য আপনার অনুমতি নেই");
    });
  });
});
