import { expect, test } from "@playwright/test";

test.describe("circles, signed out", () => {
  for (const path of [
    "/circles/new",
    "/circles/123e4567-e89b-12d3-a456-426614174000",
    "/circles/123e4567-e89b-12d3-a456-426614174000/settings",
    "/circles/123e4567-e89b-12d3-a456-426614174000/activity",
    "/circles/123e4567-e89b-12d3-a456-426614174000/export",
  ]) {
    test(`${path} needs a session`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?next=/);
    });
  }

  test("a made-up invite link shows the generic invalid page", async ({
    page,
  }) => {
    await page.goto("/join/this-is-not-a-real-token");
    await expect(
      page.getByRole("heading", { name: "This invite isn't valid" }),
    ).toBeVisible();
    // No hint about whether the Circle exists, and no sign-in buttons for a bad link.
    await expect(
      page.getByRole("link", { name: "Create an account" }),
    ).toHaveCount(0);
  });

  test("invite pages never leak the link to other sites or search engines", async ({
    request,
  }) => {
    const res = await request.get("/join/some-token");
    expect(res.headers()["referrer-policy"]).toBe("no-referrer");
    expect(res.headers()["x-robots-tag"]).toContain("noindex");
  });
});
