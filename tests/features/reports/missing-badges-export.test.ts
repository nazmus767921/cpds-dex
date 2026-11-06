import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, POST } from "@/app/api/reports/badges/missing/xlsx/route";
import * as authModule from "@/server/authorization";
import { db } from "@/server/db";
import { NextRequest } from "next/server";

vi.mock("@/server/authorization", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/authorization")>();
  return {
    ...actual,
    requirePermission: vi.fn(),
  };
});

const mockWhere = vi.fn();
vi.mock("@/server/db", () => ({
  db: {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: mockWhere,
      })),
    })),
  },
}));

describe("Missing Badges Excel Export API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects unauthenticated request with 401", async () => {
    vi.mocked(authModule.requirePermission).mockRejectedValueOnce(
      new authModule.AppAuthError("UNAUTHENTICATED")
    );

    const req = new NextRequest("http://localhost:3000/api/reports/badges/missing/xlsx");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("exports valid Excel spreadsheet with 200 on authorized request", async () => {
    vi.mocked(authModule.requirePermission).mockResolvedValueOnce({
      id: "user-1",
      role: "viewer" as const,
      name: "Viewer User",
      email: "viewer@example.com",
      isActive: true,
    });

    mockWhere.mockResolvedValueOnce([
      { badgeNoOriginal: "১৬/১" },
      { badgeNoOriginal: "১৬/২" },
      { badgeNoOriginal: "১৬/৫" },
    ]);

    const req = new NextRequest("http://localhost:3000/api/reports/badges/missing/xlsx?prefix=১৬/");
    const res = await GET(req);

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("spreadsheetml.sheet");
    expect(res.headers.get("content-disposition")).toContain("missing-badges");
  });
});
