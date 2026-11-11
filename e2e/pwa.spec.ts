import { expect, test } from "@playwright/test";

/** Width and height of a PNG, read from its header. */
function pngSize(body: Buffer) {
  const signature = body.subarray(0, 8).toString("hex");
  expect(signature).toBe("89504e470d0a1a0a");
  return { width: body.readUInt32BE(16), height: body.readUInt32BE(20) };
}

test.describe("installable app", () => {
  test("the manifest describes the app and is readable without signing in", async ({
    request,
  }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.status()).toBe(200);
    const m = await res.json();
    expect(m).toMatchObject({
      name: "Wishwreath",
      short_name: "Wishwreath",
      display: "standalone",
      start_url: "/circles",
      scope: "/",
      background_color: "#0f2b23",
      theme_color: "#0f2b23",
    });
    expect(m.icons).toHaveLength(3);
    expect(
      m.icons.some((i: { purpose?: string }) => i.purpose === "maskable"),
    ).toBe(true);
  });

  test("every icon in the manifest loads as a PNG of the stated size", async ({
    request,
  }) => {
    const m = await (await request.get("/manifest.webmanifest")).json();
    for (const icon of m.icons as { src: string; sizes: string }[]) {
      const res = await request.get(icon.src);
      expect(res.status(), icon.src).toBe(200);
      expect(res.headers()["content-type"]).toContain("image/png");
      const [w, h] = icon.sizes.split("x").map(Number);
      expect(pngSize(await res.body()), icon.src).toEqual({
        width: w,
        height: h,
      });
    }
  });

  test("the home-screen and tab icons exist", async ({ request, page }) => {
    await page.goto("/login");
    const apple = await page
      .locator('link[rel="apple-touch-icon"]')
      .getAttribute("href");
    expect(apple).toBeTruthy();
    const res = await request.get(apple as string);
    expect(res.status()).toBe(200);
    expect(pngSize(await res.body())).toEqual({ width: 180, height: 180 });
    await expect(page.locator('link[rel="manifest"]')).toHaveCount(1);
  });

  test("unknown files under /pwa/ are not found", async ({ request }) => {
    expect((await request.get("/pwa/secret.png")).status()).toBe(404);
  });

  test("the offline helper is served fresh, as JavaScript, without signing in", async ({
    request,
  }) => {
    const res = await request.get("/sw.js");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("javascript");
    expect(res.headers()["cache-control"]).toContain("no-cache");
    expect(res.headers()["service-worker-allowed"]).toBe("/");
  });

  test("the offline page explains what happened", async ({ page }) => {
    await page.goto("/offline");
    await expect(
      page.getByRole("heading", { name: "You're offline" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  });

  test("a page that does not exist shows the friendly 404 with the right status", async ({
    page,
  }) => {
    const res = await page.goto("/auth/does-not-exist");
    expect(res?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "We can't find that page" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Go to my Circles" }),
    ).toBeVisible();
  });
});
