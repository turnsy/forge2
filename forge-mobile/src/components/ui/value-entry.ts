/** Number pads in many regions type a comma where numbers need a point. */
export const normalizeDecimal = (text: string) => text.replace(",", ".");

/** Null when empty, and NaN when it isn't a number. */
export function parseNumberEntry(text: string): number | null {
  const trimmed = normalizeDecimal(text).trim();
  return trimmed === "" ? null : Number(trimmed);
}

/** 20040318 becomes 2004-03-18, one digit at a time. */
export function formatDateEntry(text: string): string {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6)].filter(Boolean).join("-");
}
