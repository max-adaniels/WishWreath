/** Largest price we accept: R 1 000 000. */
export const MAX_PRICE_CENTS = 100_000_000;

/**
 * Turns what someone typed ("1299", "1 299,50", "R 49.99") into cents.
 * Returns null for empty input and undefined when it cannot be understood.
 */
export function parsePriceToCents(input: string): number | null | undefined {
  const cleaned = input.replace(/^\s*R\s*/i, "").replace(/[\s ]/g, "");
  if (cleaned === "") return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(cleaned)) return undefined;
  const [whole, fraction = ""] = cleaned.replace(",", ".").split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents > MAX_PRICE_CENTS ? undefined : cents;
}

/** "R 1 299" for whole rand amounts, "R 49,99" otherwise. */
export function formatRand(cents: number): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  })
    .format(cents / 100)
    .replace(/[  ]/g, " ");
}

/** For filling the price box when editing: 249900 -> "2499", 4999 -> "49.99". */
export function centsToInput(cents: number | null): string {
  if (cents === null) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}
