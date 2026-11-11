"use client";

import { useActionState, useState, useTransition } from "react";
import { FormMessage } from "@/components/auth/form-message";
import { SubmitButton } from "@/components/auth/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  cancelEnrollmentAction,
  disableTwoFactorAction,
  startEnrollmentAction,
  verifyEnrollmentAction,
  verifyLoginCodeAction,
} from "@/lib/mfa/actions";

/** One field for the 6-digit code, with the number keypad on phones and autofill from the keychain. */
function CodeInput({ error }: { error?: string }) {
  return (
    <Input
      label="6-digit code"
      name="code"
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="123 456"
      error={error}
      className="text-center font-mono text-2xl tracking-widest"
      required
    />
  );
}

export function TwoFactorLoginForm({ next }: { next: string }) {
  const [state, action] = useActionState(verifyLoginCodeAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="next" value={next} />
      <FormMessage error={state?.error} />
      <CodeInput error={state?.fieldErrors?.code} />
      <SubmitButton pendingText="Checking…">Continue</SubmitButton>
    </form>
  );
}

type Enrollment = { factorId: string; qr: string; secret: string };

/** The Account page section. `factorId` is set when two-factor is already on. */
export function TwoFactorSection({ factorId }: { factorId: string | null }) {
  if (factorId) return <TurnOff factorId={factorId} />;
  return <TurnOn />;
}

function TurnOn() {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [pending, start] = useTransition();
  const [state, action] = useActionState(verifyEnrollmentAction, undefined);

  function begin() {
    setError(undefined);
    start(async () => {
      const result = await startEnrollmentAction();
      if ("error" in result) setError(result.error);
      else setEnrollment(result);
    });
  }

  function cancel() {
    const id = enrollment?.factorId;
    setEnrollment(null);
    if (id) start(async () => cancelEnrollmentAction(id));
  }

  if (!enrollment) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-sm text-ink-muted">
          Status: <span className="font-semibold text-ink">Off</span>
        </p>
        <FormMessage error={error} />
        <Button
          onClick={begin}
          disabled={pending}
          variant="secondary"
          fullWidth
        >
          {pending ? "Starting…" : "Set up two-factor sign-in"}
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="factorId" value={enrollment.factorId} />
      <ol className="list-decimal space-y-1 pl-5 text-ink-muted">
        <li>
          Install an authenticator app (Google Authenticator, Microsoft
          Authenticator, Authy or similar).
        </li>
        <li>In the app, add an account by scanning this picture.</li>
        <li>Type the 6-digit code the app shows.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={enrollment.qr}
        alt="QR code to scan with your authenticator app"
        width={192}
        height={192}
        className="mx-auto rounded-xl bg-white p-2"
      />
      <div>
        <p className="text-sm text-ink-muted">
          Can&apos;t scan? Type this key into the app instead:
        </p>
        <p className="mt-1 break-all rounded-xl bg-surface-alt p-3 font-mono text-sm font-semibold">
          {enrollment.secret}
        </p>
      </div>
      <FormMessage error={state?.error} message={state?.message} />
      <CodeInput error={state?.fieldErrors?.code} />
      <SubmitButton pendingText="Checking…">Turn on</SubmitButton>
      <Button variant="secondary" onClick={cancel} fullWidth>
        Cancel
      </Button>
    </form>
  );
}

function TurnOff({ factorId }: { factorId: string }) {
  const [state, action] = useActionState(disableTwoFactorAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="factorId" value={factorId} />
      <p className="text-sm text-ink-muted">
        Status: <span className="font-semibold text-success">On</span>
      </p>
      <p className="text-sm text-ink-muted">
        You&apos;ll be asked for a code from your app each time you sign in. If
        you lose your phone, ask the person who runs Wishwreath to reset it for
        you.
      </p>
      <FormMessage error={state?.error} message={state?.message} />
      <CodeInput error={state?.fieldErrors?.code} />
      <SubmitButton pendingText="Checking…">Turn off two-factor</SubmitButton>
    </form>
  );
}
