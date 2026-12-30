/**
 * Returns semantic token-backed Tailwind classes for official designation badge colors:
 * - সবুজ: Deputy Head (সবুজ)
 * - হলুদ: Assistant Deputy Head (হলুদ)
 * - কমলা: Group Leader (কমলা)
 * - লাল: Assistant Group Leader & Members (লাল)
 */
export function getBadgeColorClass(badgeTypeLabel?: string | null): string {
  switch (badgeTypeLabel) {
    case "সবুজ":
      return "bg-[var(--badge-deputy-bg)] text-[var(--badge-deputy)] border-[var(--badge-deputy-border)] font-medium";
    case "হলুদ":
      return "bg-[var(--badge-asst-deputy-bg)] text-[var(--badge-asst-deputy)] border-[var(--badge-asst-deputy-border)] font-medium";
    case "কমলা":
      return "bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] border-[var(--badge-group-leader-border)] font-medium";
    case "লাল":
      return "bg-[var(--badge-member-bg)] text-[var(--badge-member)] border-[var(--badge-member-border)] font-medium";
    default:
      return "bg-muted text-muted-foreground border-border font-medium";
  }
}
