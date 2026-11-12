/**
 * The only facts the Privacy Notice and Terms need from you. Edit these four values, then
 * commit: the two pages fill themselves in. Until they are edited the pages show the
 * bracketed placeholders, so it is obvious they are unfinished.
 */
export const LEGAL = {
  /** Your full name, as you want it to appear. */
  ownerName: "[OWNER NAME]",
  /** An address people can write to about their data. */
  contactEmail: "[CONTACT EMAIL]",
  /** Where Supabase stores the data, e.g. "Cape Town, South Africa" or "the EU (London)". */
  dataRegion: "[Cape Town, South Africa / the EU]",
  /** The day you launched or last changed the text, e.g. "1 December 2026". */
  lastUpdated: "[DATE OF LAUNCH]",
} as const;

/** True once every placeholder above has been replaced. */
export function legalIsFilledIn(values: Record<string, string> = LEGAL) {
  return Object.values(values).every((v) => !/^\[.*\]$/.test(v));
}
