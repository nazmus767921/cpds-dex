import { describe, it, expect, vi, beforeEach } from "vitest";
import { printReportFile } from "@/features/reports/lib/print-report";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    loading: vi.fn().mockReturnValue("toast-id"),
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe("printReportFile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("handles successful PDF fetch and iframe print trigger", async () => {
    const fakeBlob = new Blob(["%PDF-1.4 test"], { type: "application/pdf" });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(fakeBlob),
    }) as any;

    globalThis.window = {
      URL: {
        createObjectURL: vi.fn().mockReturnValue("blob:http://localhost/test-uuid"),
        revokeObjectURL: vi.fn(),
      },
      open: vi.fn(),
    } as any;

    const mockPrint = vi.fn();
    const mockFocus = vi.fn();
    const mockIframe = {
      style: {},
      src: "",
      remove: vi.fn(),
      onload: null as any,
      contentWindow: {
        focus: mockFocus,
        print: mockPrint,
      },
    };

    const mockBody = {
      appendChild: vi.fn((el: any) => {
        if (el.onload) {
          setTimeout(() => el.onload(), 0);
        }
        return el;
      }),
    };

    globalThis.document = {
      body: mockBody,
      createElement: vi.fn((tag: string) => {
        if (tag === "iframe") {
          return mockIframe;
        }
        return {};
      }),
    } as any;

    const result = await printReportFile("/api/reports/groups/g1/pdf", {}, "PDF");

    expect(result).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledWith("/api/reports/groups/g1/pdf", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    expect(toast.loading).toHaveBeenCalled();
    expect(toast.success).toHaveBeenCalledWith(
      "প্রিন্ট ডায়ালগ খোলা হয়েছে",
      expect.anything()
    );
  });

  it("falls back to new tab when iframe printing fails", async () => {
    const fakeBlob = new Blob(["%PDF-1.4 test"], { type: "application/pdf" });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(fakeBlob),
    }) as any;

    const mockOpen = vi.fn();
    globalThis.window = {
      URL: {
        createObjectURL: vi.fn().mockReturnValue("blob:http://localhost/test-uuid"),
        revokeObjectURL: vi.fn(),
      },
      open: mockOpen,
    } as any;

    const mockIframe = {
      style: {},
      src: "",
      remove: vi.fn(),
      onload: null as any,
      contentWindow: {
        focus: vi.fn(),
        print: vi.fn().mockImplementation(() => {
          throw new Error("Printing disabled or unsupported");
        }),
      },
    };

    const mockBody = {
      appendChild: vi.fn((el: any) => {
        if (el.onload) {
          setTimeout(() => el.onload(), 0);
        }
        return el;
      }),
    };

    globalThis.document = {
      body: mockBody,
      createElement: vi.fn((tag: string) => {
        if (tag === "iframe") {
          return mockIframe;
        }
        return {};
      }),
    } as any;

    const result = await printReportFile("/api/reports/groups/g1/pdf", {}, "PDF");

    expect(result).toBe(true);
    expect(mockOpen).toHaveBeenCalledWith("blob:http://localhost/test-uuid", "_blank");
    expect(toast.success).toHaveBeenCalledWith(
      "প্রিন্ট করতে নতুন ট্যাবে PDF খোলা হয়েছে",
      expect.anything()
    );
  });

  it("handles fetch failure gracefully", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ error: "সার্ভারে ত্রুটি হয়েছে" }),
    }) as any;

    const result = await printReportFile("/api/reports/groups/g1/pdf", {}, "PDF");

    expect(result).toBe(false);
    expect(toast.error).toHaveBeenCalledWith(
      "সার্ভারে ত্রুটি হয়েছে",
      expect.anything()
    );
  });
});
