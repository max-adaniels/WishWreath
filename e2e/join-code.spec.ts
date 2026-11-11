import { expect, test } from "@playwright/test";

test.describe("joining with a code, signed out", () => {
  test("the join page needs a session", async ({ page }) => {
    await page.goto("/circles/join");
    await expect(page).toHaveURL(/\/login\?next=%2Fcircles%2Fjoin$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});
