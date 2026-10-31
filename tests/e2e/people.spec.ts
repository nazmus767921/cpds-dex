import { test, expect } from "@playwright/test";

test.describe("Phase 2 People Management & Designation Route Protection", () => {
  test("redirects unauthenticated users from /people to /login", async ({
    page,
  }) => {
    await page.goto("/people");
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: /বিভাগীয় আনসার ডিভিশন — লগইন/i })
    ).toBeVisible();
  });

  test("redirects unauthenticated users from /designations to /login", async ({
    page,
  }) => {
    await page.goto("/designations");
    await expect(page).toHaveURL(/\/login$/);
  });
});
