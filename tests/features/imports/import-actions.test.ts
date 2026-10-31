import { describe, it, expect, vi, beforeEach } from "vitest";
import * as auth from "@/server/auth";
import {
  uploadAndStageCsvAction,
  commitBatchAction,
} from "@/features/imports/actions/import-actions";
import type { AuthenticatedActor } from "@/server/authorization";

vi.mock("@/server/auth", () => ({
  getCurrentActor: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

describe("Import Server Actions RBAC and Validation", () => {
  const adminActor: AuthenticatedActor = {
    id: "admin-1",
    name: "Admin User",
    email: "admin@cpds.local",
    role: "admin",
    isActive: true,
  };

  const editorActor: AuthenticatedActor = {
    id: "editor-1",
    name: "Editor User",
    email: "editor@cpds.local",
    role: "editor",
    isActive: true,
  };

  const viewerActor: AuthenticatedActor = {
    id: "viewer-1",
    name: "Viewer User",
    email: "viewer@cpds.local",
    role: "viewer",
    isActive: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("denies uploadAndStageCsvAction for unauthenticated actor", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(null);

    const formData = new FormData();
    const file = new File(["name,ansar_id\nTest,001"], "test.csv", {
      type: "text/csv",
    });
    formData.append("file", file);

    await expect(uploadAndStageCsvAction(formData)).rejects.toThrow();
  });

  it("denies uploadAndStageCsvAction for viewer role", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    const formData = new FormData();
    const file = new File(["name,ansar_id\nTest,001"], "test.csv", {
      type: "text/csv",
    });
    formData.append("file", file);

    await expect(uploadAndStageCsvAction(formData)).rejects.toThrow(
      /অনুমতি নেই|Forbidden/i
    );
  });

  it("denies commitBatchAction for viewer role", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(viewerActor);

    await expect(commitBatchAction("batch-123")).rejects.toThrow(
      /অনুমতি নেই|Forbidden/i
    );
  });

  it("rejects non-csv files in uploadAndStageCsvAction", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(adminActor);

    const formData = new FormData();
    const file = new File(["executable content"], "malicious.exe", {
      type: "application/x-msdownload",
    });
    formData.append("file", file);

    const result = await uploadAndStageCsvAction(formData);
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/শুধুমাত্র CSV ফাইল আপলোড করুন/i);
  });

  it("allows editor role to access actions without forbidden error", async () => {
    vi.mocked(auth.getCurrentActor).mockResolvedValue(editorActor);

    const formData = new FormData();
    const file = new File(["executable content"], "malicious.exe", {
      type: "application/x-msdownload",
    });
    formData.append("file", file);

    const result = await uploadAndStageCsvAction(formData);
    // Should pass authorization check and hit format validation
    expect(result.success).toBe(false);
    expect(result.error).toMatch(/শুধুমাত্র CSV ফাইল আপলোড করুন/i);
  });
});
