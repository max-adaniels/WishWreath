import { expect, test } from "@playwright/test";

test.describe("two-factor sign-in, signed out", () => {
  test("the code page needs a session", async ({ page }) => {
    await page.goto("/login/two-factor");
    await expect(page).toHaveURL(/\/login\?next=%2Flogin%2Ftwo-factor$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("the data download refuses signed-out callers", async ({ request }) => {
    const res = await request.get("/account/export", { maxRedirects: 0 });
    // Signed-out visitors are sent to sign in, never handed any data.
    expect([307, 401]).toContain(res.status());
  });
});
