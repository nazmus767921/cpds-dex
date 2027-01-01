import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  printReportFile,
  subscribePrintPreview,
} from "@/features/reports/lib/print-report";
import { toast } from "sonner";

vi.mock("sonner", () => ({
  toast: {
    loading: vi.fn().mockReturnValue("toast-id"),
    success: vi.fn(),
    error: vi.fn(),
    dismiss: vi.fn(),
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

  it("supports GET method for history snapshot PDF printing", async () => {
    const fakeBlob = new Blob(["%PDF-1.4 snapshot"], { type: "application/pdf" });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      blob: () => Promise.resolve(fakeBlob),
    }) as any;

    globalThis.window = {
      URL: {
        createObjectURL: vi.fn().mockReturnValue("blob:http://localhost/snap-uuid"),
        revokeObjectURL: vi.fn(),
      },
      open: vi.fn(),
    } as any;

    const mockPrint = vi.fn();
    const mockIframe = {
      style: {},
      src: "",
      remove: vi.fn(),
      onload: null as any,
      contentWindow: {
        focus: vi.fn(),
        print: mockPrint,
      },
    };

    globalThis.document = {
      body: {
        appendChild: vi.fn((el: any) => {
          if (el.onload) {
            setTimeout(() => el.onload(), 0);
          }
          return el;
        }),
      },
      createElement: vi.fn(() => mockIframe),
    } as any;

    const result = await printReportFile(
      "/api/reports/history/run-1/download?format=pdf",
      undefined,
      "PDF",
      { method: "GET" }
    );

    expect(result).toBe(true);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "/api/reports/history/run-1/download?format=pdf",
      { method: "GET" }
    );
    expect(mockPrint).toHaveBeenCalled();
  });

  it("opens the in-app print preview dialog when a preview listener is subscribed", async () => {
    const fakeBlob = new Blob(["%PDF-1.4 preview"], { type: "application/pdf" });
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: {
        get: (name: string) =>
          name.toLowerCase() === "content-disposition"
            ? 'attachment; filename="combined-report.pdf"'
            : null,
      },
      blob: () => Promise.resolve(fakeBlob),
    }) as any;

    globalThis.window = {
      URL: {
        createObjectURL: vi.fn().mockReturnValue("blob:http://localhost/preview-uuid"),
        revokeObjectURL: vi.fn(),
      },
      open: vi.fn(),
    } as any;

    const listener = vi.fn();
    const unsubscribe = subscribePrintPreview(listener);

    try {
      const result = await printReportFile(
        "/api/reports/combined/pdf",
        {},
        "সম্মিলিত তালিকা PDF"
      );

      expect(result).toBe(true);
      expect(listener).toHaveBeenCalledWith({
        blobUrl: "blob:http://localhost/preview-uuid",
        title: "সম্মিলিত তালিকা PDF",
        filename: "combined-report.pdf",
      });
      expect(toast.dismiss).toHaveBeenCalledWith("toast-id");
    } finally {
      unsubscribe();
    }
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
