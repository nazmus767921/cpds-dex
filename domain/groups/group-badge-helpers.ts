/**
 * Helper utilities for group badge processing and display.
 */

/**
 * Extracts the 2nd part (suffix) of a group leader badge number.
 * If the badge has a slash (e.g. "১৬/১"), extracts the part after the last slash ("১").
 * If the badge has no slash (e.g. "৫"), returns the trimmed badge string ("৫").
 * If null, undefined, or empty, returns an em-dash ("—").
 */
export function extractBadgeSuffix(badge: string | null | undefined): string {
  if (!badge) {
    return "—";
  }
  const trimmed = badge.trim();
  if (!trimmed) {
    return "—";
  }
  const lastSlashIndex = trimmed.lastIndexOf("/");
  if (lastSlashIndex !== -1 && lastSlashIndex < trimmed.length - 1) {
    const suffix = trimmed.slice(lastSlashIndex + 1).trim();
    if (suffix) {
      return suffix;
    }
  }
  return trimmed;
}
