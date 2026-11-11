import { expect, test } from "@playwright/test";

test.describe("an ended session", () => {
  test("is sent to sign in with a clear message, not a 404", async ({
    page,
  }) => {
    await page.goto("/auth/reset-session");
    await expect(page).toHaveURL(/\/login\?error=session$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(
      page.getByText("Your session ended, so please sign in again."),
    ).toBeVisible();
  });
});
