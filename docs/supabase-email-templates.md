# Supabase email templates (one-time setup)

The app's links use a one-time token that works on any device, for example when someone taps the email on their phone but signed up on a laptop. Supabase's default templates use a different link, so edit these two templates once.

In Supabase: **Authentication**, then **Emails** (or **Email Templates**).

## 1. Confirm sign up

Subject: `Confirm your Wishwreath account`

Body (use the HTML or source view and replace everything):

```html
<h2>Welcome to Wishwreath</h2>
<p>Tap the button to confirm your email and finish creating your account.</p>
<p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Confirm my email</a></p>
<p>If you didn't create an account, you can ignore this email.</p>
```

## 2. Reset password

Subject: `Reset your Wishwreath password`

```html
<h2>Reset your password</h2>
<p>Tap the button to choose a new password.</p>
<p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=recovery">Choose a new password</a></p>
<p>If you didn't ask for this, you can ignore this email. Your password won't change.</p>
```

## Check these settings too

- **URL Configuration**: Site URL is `https://wish-wreath.vercel.app`; Redirect URLs include `https://wish-wreath.vercel.app/**` and `http://localhost:3000/**`.
- **Sign In / Providers, Email**: Confirm email is on; minimum password length is 8.
- **SMTP Settings**: your Gmail details (see the project notes). Never put the App Password in this repo.

## Why `{{ .RedirectTo }}&token_hash=...`

The app asks Supabase to send the link back to `/auth/confirm?next=<page>`. `{{ .RedirectTo }}` already contains that `?next=...`, so the token is added with `&`. If a redirect address isn't in the allowed list above, Supabase drops it and the link breaks, which is why the list matters.
