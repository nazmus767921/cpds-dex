import { test, expect } from "@playwright/test";

test.describe("Phase 1 Authentication & RBAC Route Protection", () => {
  test("redirects unauthenticated users from protected routes to /login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: /বিভাগীয় আনসার ডিভিশন — লগইন/i })
    ).toBeVisible();
  });

  test("rejects public sign-up requests at /api/auth/sign-up/email", async ({
    request,
  }) => {
    const res = await request.post("/api/auth/sign-up/email", {
      data: {
        name: "Unauthorized Caller",
        email: "attacker@example.com",
        password: "Password123!",
      },
    });
    expect(res.ok()).toBe(false);
  });

  test("keeps /api/health accessible for readiness probes", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    expect([200, 503]).toContain(res.status());
    const body = await res.json();
    expect(body).toHaveProperty("status");
  });
});
