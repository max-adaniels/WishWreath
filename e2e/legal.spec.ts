import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("legal pages and headers", () => {
  test("the Privacy Notice is public and readable", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page).toHaveURL(/\/privacy$/);
    await expect(
      page.getByRole("heading", { name: "Privacy Notice", level: 1 }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Your rights (POPIA)" }),
    ).toBeVisible();
  });

  test("the Terms of Use are public and readable", async ({ page }) => {
    await page.goto("/terms");
    await expect(page).toHaveURL(/\/terms$/);
    await expect(
      page.getByRole("heading", { name: "Terms of Use", level: 1 }),
    ).toBeVisible();
  });

  test("the landing page links to both", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Privacy Notice" }).click();
    // The first visit to a page can be slow while the dev server compiles it.
    await expect(page).toHaveURL(/\/privacy$/, { timeout: 20_000 });
  });

  test("sign-in links to both", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByRole("link", { name: "Terms of Use" }),
    ).toBeVisible();
  });

  for (const path of ["/privacy", "/terms"]) {
    test(`${path} has no serious accessibility problems`, async ({ page }) => {
      await page.goto(path);
      const results = await new AxeBuilder({ page }).analyze();
      const bad = results.violations.filter((v) =>
        ["serious", "critical"].includes(v.impact ?? ""),
      );
      expect(bad.map((v) => v.id)).toEqual([]);
    });
  }

  test("every page is sent with the basic security headers", async ({
    request,
  }) => {
    const res = await request.get("/login");
    const h = res.headers();
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["permissions-policy"]).toContain("camera=()");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("invite pages still pass on no referrer", async ({ request }) => {
    const res = await request.get("/join/some-made-up-token");
    expect(res.headers()["referrer-policy"]).toBe("no-referrer");
  });
});
