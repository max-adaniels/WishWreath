import { expect, test } from "@playwright/test";

const circle = "123e4567-e89b-12d3-a456-426614174000";
const person = "223e4567-e89b-12d3-a456-426614174000";

test.describe("wish lists, signed out", () => {
  for (const path of [
    `/circles/${circle}/my-list`,
    `/circles/${circle}/members/${person}`,
  ]) {
    test(`${path} needs a session`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?next=/);
      await expect(
        page.getByRole("heading", { name: "Sign in" }),
      ).toBeVisible();
    });
  }
});
