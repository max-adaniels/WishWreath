import { expect, test } from "@playwright/test";

test("home page shows the name and the four categories", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Wishwreath", level: 1 }),
  ).toBeVisible();
  for (const label of ["Want", "Need", "Wear", "Read"]) {
    await expect(page.getByText(label, { exact: true })).toBeVisible();
  }
});

test("no horizontal scroll at 320px wide", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflow).toBe(false);
});
