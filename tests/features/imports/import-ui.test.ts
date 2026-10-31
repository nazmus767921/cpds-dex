import { describe, it, expect } from "vitest";
import { detectColumnMapping } from "@/domain/imports/column-mapper";

describe("Import Wizard UI integration contracts", () => {
  it("provides valid default state transitions for wizard steps", () => {
    const rawHeaders = ["নাম", "আইডি নং", "মোবাইল নং"];
    const mappingResult = detectColumnMapping(rawHeaders);

    expect(mappingResult.mapping.name).toBe("নাম");
    expect(mappingResult.mapping.ansar_id).toBe("আইডি নং");
    expect(mappingResult.missingRequiredFields).toHaveLength(0);
  });
});
