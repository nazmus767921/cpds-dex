/**
 * Returns semantic token-backed Tailwind classes for official designation badge colors:
 * - সবুজ: Deputy Head (উপ-প্রধান)
 * - হলুদ: Assistant Deputy Head (সহকারী উপ-প্রধান)
 * - কমলা: Group Leader (গ্রুপ লিডার)
 * - লাল: Assistant Group Leader & Regular Members (quiet neutral chip + vivid crimson dot)
 */
export function getBadgeColorClass(
  badgeTypeLabel?: string | null,
  options?: { tintedRed?: boolean }
): string {
  switch (badgeTypeLabel) {
    case "সবুজ":
      return "bg-[var(--badge-deputy-bg)] text-[var(--badge-deputy)] border-[var(--badge-deputy-border)] font-medium";
    case "হলুদ":
      return "bg-[var(--badge-asst-deputy-bg)] text-[var(--badge-asst-deputy)] border-[var(--badge-asst-deputy-border)] font-medium";
    case "কমলা":
      return "bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] border-[var(--badge-group-leader-border)] font-medium";
    case "লাল":
      if (options?.tintedRed) {
        return "bg-[var(--badge-asst-group-leader-bg)] text-[var(--badge-asst-group-leader)] border-[var(--badge-asst-group-leader-border)] font-medium";
      }
      return "bg-[var(--badge-member-bg)] text-[var(--badge-member)] border-[var(--badge-member-border)] font-medium";
    default:
      return "bg-muted text-muted-foreground border-border font-medium";
  }
}

/**
 * Returns the 6px solid indicator dot background class for Dual-Cue designation chips.
 */
export function getBadgeDotColorClass(badgeTypeLabel?: string | null): string {
  switch (badgeTypeLabel) {
    case "সবুজ":
      return "bg-[var(--badge-deputy-dot)]";
    case "হলুদ":
      return "bg-[var(--badge-asst-deputy-dot)]";
    case "কমলা":
      return "bg-[var(--badge-group-leader-dot)]";
    case "লাল":
      return "bg-[var(--badge-member-dot)]";
    default:
      return "bg-muted-foreground/50";
  }
}

/**
 * Returns a concise Dual-Cue role + color label (e.g. "উপ-প্রধান · সবুজ", "আনসার · লাল").
 */
export function getDualCueBadgeLabel(
  badgeTypeLabel?: string | null,
  designationNameBn?: string | null,
  isAssistantGroupLeader?: boolean
): string {
  const color = badgeTypeLabel || "লাল";
  if (designationNameBn && designationNameBn.trim()) {
    return `${designationNameBn.trim()} · ${color}`;
  }
  if (isAssistantGroupLeader) {
    return `সহকারী লিডার · ${color}`;
  }
  switch (color) {
    case "সবুজ":
      return "উপ-প্রধান · সবুজ";
    case "হলুদ":
      return "সহকারী উপ-প্রধান · হলুদ";
    case "কমলা":
      return "গ্রুপ লিডার · কমলা";
    case "লাল":
    default:
      return `আনসার · ${color}`;
  }
}
