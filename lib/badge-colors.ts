/**
 * Returns Tailwind class string for badge color according to ui-context.md:
 * - সবুজ: Deputy Head (সবুজ)
 * - হলুদ: Assistant Deputy Head (হলুদ)
 * - কমলা: Group Leader (কমলা)
 * - লাল: Assistant Group Leader & Members (লাল)
 */
export function getBadgeColorClass(badgeTypeLabel?: string | null): string {
  switch (badgeTypeLabel) {
    case "সবুজ":
      return "bg-[#70e000] text-emerald-950 border-transparent";
    case "হলুদ":
      return "bg-[#ffd60a] text-amber-950 border-transparent";
    case "কমলা":
      return "bg-[#f77f00] text-white border-transparent";
    case "লাল":
      return "bg-[#d62828] text-white border-transparent";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
