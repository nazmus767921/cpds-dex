/**
 * Returns Tailwind class string for badge color according to design specification:
 * More saturated tinted pastel background with vivid deep colored text and distinct borders.
 * - সবুজ: Deputy Head (সবুজ)
 * - হলুদ: Assistant Deputy Head (হলুদ) (#FFC800)
 * - কমলা: Group Leader (কমলা) (#FF8427)
 * - লাল: Assistant Group Leader & Members (লাল)
 */
export function getBadgeColorClass(badgeTypeLabel?: string | null): string {
  switch (badgeTypeLabel) {
    case "সবুজ":
      return "bg-emerald-500/25 text-emerald-950 dark:bg-emerald-500/35 dark:text-emerald-100 border-emerald-500/50 font-bold";
    case "হলুদ":
      return "bg-[#FFC800]/35 text-[#664300] dark:bg-[#FFC800]/45 dark:text-[#fff2a8] border-[#FFC800]/65 font-bold";
    case "কমলা":
      return "bg-[#FF8427]/35 text-[#852c00] dark:bg-[#FF8427]/45 dark:text-[#ffd2b3] border-[#FF8427]/65 font-bold";
    case "লাল":
      return "bg-rose-500/25 text-rose-900 dark:bg-rose-500/40 dark:text-rose-100 border-rose-500/50 font-bold";
    default:
      return "bg-muted text-muted-foreground border-border font-medium";
  }
}
