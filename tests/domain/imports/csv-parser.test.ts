import { describe, expect, it } from "vitest";
import { parseCsvString } from "@/domain/imports/csv-parser";

describe("domain/imports/csv-parser", () => {
  it("parses valid CSV with Bengali characters and preserves headers", async () => {
    const csv = `নাম,আইডি নং,মোবাইল নং
মোঃ রফিকুল ইসলাম,001234,01711223344
নাজমুল হক,001235,01822334455`;

    const result = await parseCsvString(csv);

    expect(result.headers).toEqual(["নাম", "আইডি নং", "মোবাইল নং"]);
    expect(result.totalRows).toBe(2);
    expect(result.rows[0]).toEqual({
      "নাম": "মোঃ রফিকুল ইসলাম",
      "আইডি নং": "001234",
      "মোবাইল নং": "01711223344",
    });
    // Critical verification: leading zeros are preserved as strings
    expect(result.rows[0]["আইডি নং"]).toBe("001234");
    expect(result.rows[0]["মোবাইল নং"]).toBe("01711223344");
  });

  it("handles UTF-8 BOM transparently", async () => {
    const bomCsv = "\uFEFFname,ansar_id,badge_no\nJohn,0099,১৬/২";
    const result = await parseCsvString(bomCsv);

    expect(result.headers).toEqual(["name", "ansar_id", "badge_no"]);
    expect(result.rows[0]).toEqual({
      name: "John",
      ansar_id: "0099",
      badge_no: "১৬/২",
    });
  });

  it("handles quoted cells containing commas and newlines", async () => {
    const csv = `name,address,badge_no
"Sakib, Nazmus","House 12, Road 4
Dhaka",16/2`;

    const result = await parseCsvString(csv);

    expect(result.totalRows).toBe(1);
    expect(result.rows[0].name).toBe("Sakib, Nazmus");
    expect(result.rows[0].address).toContain("House 12, Road 4\nDhaka");
    expect(result.rows[0].badge_no).toBe("16/2");
  });

  it("skips empty and whitespace-only lines", async () => {
    const csv = `name,id\n\nKamal,001\n   \nJamal,002\n\n`;
    const result = await parseCsvString(csv);

    expect(result.totalRows).toBe(2);
    expect(result.rows[0].name).toBe("Kamal");
    expect(result.rows[1].name).toBe("Jamal");
  });

  it("throws or returns empty array when input contains no data rows", async () => {
    const csv = `name,id\n`;
    const result = await parseCsvString(csv);

    expect(result.headers).toEqual(["name", "id"]);
    expect(result.totalRows).toBe(0);
    expect(result.rows).toEqual([]);
  });
});
