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
      return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800";
    case "হলুদ":
      return "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800";
    case "কমলা":
      return "bg-orange-100 text-orange-900 dark:bg-orange-950/60 dark:text-orange-300 border-orange-300 dark:border-orange-800";
    case "লাল":
      return "bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
