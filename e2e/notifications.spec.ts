import { expect, test } from "@playwright/test";

test.describe("email links and the daily job (signed out)", () => {
  test("an unsubscribe link with a bad token is refused", async ({ page }) => {
    await page.goto("/unsubscribe?token=not-a-real-token");
    await expect(
      page.getByRole("heading", { name: "This link isn't valid" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Stop these emails" }),
    ).toHaveCount(0);
  });

  test("an unsubscribe link with no token is refused", async ({ page }) => {
    await page.goto("/unsubscribe");
    await expect(
      page.getByRole("heading", { name: "This link isn't valid" }),
    ).toBeVisible();
  });

  test("the daily job refuses callers without the secret", async ({
    request,
  }) => {
    const none = await request.get("/api/cron/notifications");
    expect([401, 503]).toContain(none.status());

    const wrong = await request.get("/api/cron/notifications", {
      headers: { authorization: "Bearer not-the-secret" },
    });
    expect([401, 503]).toContain(wrong.status());
    expect(wrong.status()).not.toBe(200);
  });
});
