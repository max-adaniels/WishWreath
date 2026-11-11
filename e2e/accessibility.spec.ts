import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function serious(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => ({
      rule: v.id,
      impact: v.impact,
      help: v.help,
      where: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
    }));
}

const pages = [
  ["start page", "/"],
  ["sign in", "/login"],
  ["sign up", "/signup"],
  ["forgot password", "/forgot-password"],
  ["check your inbox", "/verify-email"],
  ["offline", "/offline"],
  ["bad unsubscribe link", "/unsubscribe?token=bad"],
  ["bad invite link", "/join/not-a-real-token"],
  ["not found", "/auth/does-not-exist"],
] as const;

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility, ${scheme} mode`, () => {
    test.use({ colorScheme: scheme });

    for (const [name, path] of pages) {
      test(`${name} has no serious problems`, async ({ page }) => {
        await page.goto(path);
        expect(await serious(page)).toEqual([]);
      });
    }

    test("sign up with errors showing has no serious problems", async ({
      page,
    }) => {
      await page.goto("/signup");
      await page.getByLabel("Your name").fill("Sam");
      await page.getByLabel("Email").fill("not-an-email");
      await page.getByLabel("Password", { exact: true }).fill("short");
      await page.getByLabel("Confirm password").fill("different");
      await page.getByRole("button", { name: "Create account" }).click();
      await expect(page.getByText("Enter a valid email address")).toBeVisible();
      expect(await serious(page)).toEqual([]);
    });

    test("sign in with errors showing has no serious problems", async ({
      page,
    }) => {
      await page.goto("/login");
      await page.getByRole("button", { name: "Sign in" }).click();
      await expect(page.getByText("Enter your password")).toBeVisible();
      expect(await serious(page)).toEqual([]);
    });
  });
}

test.describe("keyboard use", () => {
  test("the first Tab stop is the skip link, and it jumps to the main content", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main$/);
  });

  test("every control on the sign-in page can be reached with Tab and shows a focus ring", async ({
    page,
  }) => {
    await page.goto("/login");
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      // Past the page's own controls, focus reaches the dev-only Next.js overlay: stop there.
      const inOverlay = await page.evaluate(
        () => document.activeElement?.tagName === "NEXTJS-PORTAL",
      );
      if (inOverlay) break;
      const focused = page.locator(":focus");
      if ((await focused.count()) === 0) break;
      const outline = await focused.evaluate((el) => {
        const s = getComputedStyle(el);
        return { width: parseFloat(s.outlineWidth), style: s.outlineStyle };
      });
      const tag = await focused.evaluate((el) => el.tagName);
      if (["A", "BUTTON", "INPUT", "SELECT", "TEXTAREA"].includes(tag)) {
        expect(outline.style, `${tag} focus style`).not.toBe("none");
        expect(outline.width, `${tag} focus width`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
