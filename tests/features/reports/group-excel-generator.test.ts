import { describe, expect, it } from "vitest";
import ExcelJS from "exceljs";
import {
  generateAllGroupsExcel,
  generateSingleGroupExcel,
} from "@/features/reports/generators/group-excel-generator";
import type {
  AllGroupsReportPayload,
  GroupReportPayload,
} from "@/domain/reports/types";

describe("Group Excel Generator (Phase 7)", () => {
  const samplePayload: GroupReportPayload = {
    groupId: "group-1",
    groupName: "Group Alpha",
    exportSlug: "2-nazmus_sakib",
    leader: {
      id: "leader-1",
      name: "Nazmus Sakib",
      badgeNo: "16/2",
    },
    assistantLeader: {
      id: "asst-1",
      name: "Hasan Ali",
      badgeNo: "16/50",
    },
    totalMembers: 2,
    issues: [],
    metadata: {
      eventName: "জলসায়ে ওরস পাক",
      divisionName: "ঢাকা",
      locationName: "মাঠ",
      reportDate: "০১/১১/২০২৬",
    },
    rows: [
      {
        serialNo: 1,
        serialNoBn: "১",
        personId: "asst-1",
        name: "Hasan Ali",
        badgeNo: "১৬/৫০",
        badgeTypeLabel: "লাল",
        ansarId: "ANS-50",
        codeNo: "C-50",
        phone: "01700000050",
        fatherName: "Father 50",
        motherName: "Mother 50",
        membershipRole: "assistant_group_leader",
        signature: null,
        reportDate: null,
        remarks: null,
      },
      {
        serialNo: 2,
        serialNoBn: "২",
        personId: "member-1",
        name: "Karim Ullah",
        badgeNo: "১৬/২",
        badgeTypeLabel: "লাল",
        ansarId: "ANS-02",
        codeNo: "C-02",
        phone: "01700000002",
        fatherName: "Father 02",
        motherName: "Mother 02",
        membershipRole: "regular_member",
        signature: null,
        reportDate: null,
        remarks: null,
      },
    ],
  };

  it("generates a single group Excel workbook with worksheet named after exportSlug", async () => {
    const buffer = await generateSingleGroupExcel(samplePayload);
    expect(buffer).toBeInstanceOf(Buffer);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

    expect(workbook.worksheets.length).toBe(1);
    const sheet = workbook.worksheets[0];
    expect(sheet.name).toBe("2-nazmus_sakib");

    // Title and headers exist
    expect(sheet.getCell("A2").value).toBe(
      "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
    );
    expect(sheet.getCell("A5").value).toBe("ক্র. নং");

    // First person row (rows 7 and 8): Hasan Ali (asst leader)
    expect(sheet.getCell("D7").value).toBe("Hasan Ali");
    expect(sheet.getCell("B7").value).toBe("১৬/৫০");
    expect(sheet.getCell("B8").value).toBe("লাল");

    // Second person row (rows 9 and 10): Karim Ullah
    expect(sheet.getCell("D9").value).toBe("Karim Ullah");

    // Leader is NOT present in any cell value
    const allCellValues: string[] = [];
    sheet.eachRow((row) => {
      row.eachCell((cell) => {
        if (cell.value) allCellValues.push(String(cell.value));
      });
    });
    expect(allCellValues.some((v) => v.includes("Nazmus Sakib"))).toBe(false);
  });

  it("generates a multi-tab consolidated workbook with one sheet per group", async () => {
    const group2Payload: GroupReportPayload = {
      ...samplePayload,
      groupId: "group-2",
      groupName: "Group Beta",
      exportSlug: "3-kamrul_islam",
      rows: [
        {
          serialNo: 1,
          serialNoBn: "১",
          personId: "asst-2",
          name: "Rafiqul Islam",
          badgeNo: "১৬/৬০",
          badgeTypeLabel: "লাল",
          ansarId: "ANS-60",
          codeNo: "C-60",
          phone: "01700000060",
          fatherName: "Father 60",
          motherName: "Mother 60",
          membershipRole: "assistant_group_leader",
          signature: null,
          reportDate: null,
          remarks: null,
        },
      ],
    };

    const allGroupsPayload: AllGroupsReportPayload = {
      groups: [samplePayload, group2Payload],
      totalGroups: 2,
      totalMembers: 3,
      metadata: samplePayload.metadata,
    };

    const buffer = await generateAllGroupsExcel(allGroupsPayload);
    expect(buffer).toBeInstanceOf(Buffer);

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer as unknown as ArrayBuffer);

    expect(workbook.worksheets.length).toBe(2);
    expect(workbook.worksheets[0].name).toBe("2-nazmus_sakib");
    expect(workbook.worksheets[1].name).toBe("3-kamrul_islam");

    expect(workbook.worksheets[1].getCell("D7").value).toBe("Rafiqul Islam");
  });
});
