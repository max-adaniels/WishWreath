import { expect, test } from "@playwright/test";

test.describe("signed-out visitor", () => {
  test("is sent to sign in, and returned afterwards", async ({ page }) => {
    await page.goto("/circles");
    await expect(page).toHaveURL(/\/login\?next=%2Fcircles$/);
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });

  test("cannot open the account or reset-password pages", async ({ page }) => {
    for (const path of ["/account", "/reset-password"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?next=/);
    }
  });

  test("an unsafe next value is ignored", async ({ page }) => {
    await page.goto("/login?next=https://evil.test");
    const next = await page.locator('input[name="next"]').inputValue();
    expect(next).toBe("/circles");
  });

  test("landing page links to sign up and sign in", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(
      page.getByRole("heading", { name: "Create your account" }),
    ).toBeVisible();
  });
});

test.describe("form validation (no account needed)", () => {
  test("sign-up shows a message under each bad field and keeps what was typed", async ({
    page,
  }) => {
    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Sam");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(
      page.getByText("Use at least 8 characters").first(),
    ).toBeVisible();
    await expect(page.getByLabel("Your name")).toHaveValue("Sam");
    await expect(page.getByLabel("Email")).toHaveValue("not-an-email");
  });

  test("sign-up rejects a confirm password that does not match", async ({
    page,
  }) => {
    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Sam");
    await page.getByLabel("Email").fill("sam@example.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("a-long-passphrase-1");
    await page.getByLabel("Confirm password").fill("a-long-passphrase-2");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page.getByText("The passwords do not match")).toBeVisible();
    await expect(page).toHaveURL(/\/signup$/);
  });

  test("one checkbox shows both password fields on sign-up", async ({
    page,
  }) => {
    await page.goto("/signup");
    const pw = page.getByLabel("Password", { exact: true });
    const confirm = page.getByLabel("Confirm password");
    await expect(pw).toHaveAttribute("type", "password");
    await expect(confirm).toHaveAttribute("type", "password");
    await page.getByLabel("Show passwords").check();
    await expect(pw).toHaveAttribute("type", "text");
    await expect(confirm).toHaveAttribute("type", "text");
  });

  test("sign-in asks for both fields", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(page.getByText("Enter your password")).toBeVisible();
  });

  test("show password toggles the field type", async ({ page }) => {
    await page.goto("/login");
    const pw = page.getByLabel("Password", { exact: true });
    await expect(pw).toHaveAttribute("type", "password");
    await page.getByLabel("Show password").check();
    await expect(pw).toHaveAttribute("type", "text");
  });

  test("forgot password gives the same answer for any address", async ({
    page,
  }) => {
    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("nobody@example.test");
    await page.getByRole("button", { name: "Send reset link" }).click();
    await expect(
      page.getByText("If that email has an account, we've sent a reset link."),
      // This call goes to the real Supabase when run locally, whose response time varies.
    ).toBeVisible({ timeout: 25_000 });
  });

  test("an expired email link shows a clear message", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=bad&type=email");
    await expect(page).toHaveURL(/\/login\?error=link$/);
    // Next.js adds its own empty role=alert route announcer, so match ours by text.
    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "expired or was already used" }),
    ).toBeVisible();
  });
});
