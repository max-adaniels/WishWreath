type Factor = { factor_type?: string; status?: string };

/** The six digits from an authenticator app, from whatever was typed ("123 456" works too). */
export function parseAuthCode(input: string): string | null {
  const digits = input.replace(/\s|-/g, "");
  return /^\d{6}$/.test(digits) ? digits : null;
}

/** Does this person have a finished authenticator-app setup? (A half-finished one does not count.) */
export function hasTwoFactor(
  factors: readonly Factor[] | null | undefined,
): boolean {
  return Boolean(
    factors?.some((f) => f.factor_type === "totp" && f.status === "verified"),
  );
}

/**
 * True when someone has two-factor on but this session has only done the password step.
 * They must enter their code before seeing anything. (The database enforces the same rule.)
 */
export function needsSecondStep(
  factors: readonly Factor[] | null | undefined,
  currentLevel: string | null | undefined,
): boolean {
  return hasTwoFactor(factors) && currentLevel !== "aal2";
}
