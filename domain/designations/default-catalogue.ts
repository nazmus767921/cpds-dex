import type {
  BadgeTypeLabel,
  DesignationCategory,
} from "@/server/db/schema/designations";

export interface DefaultDesignationSeed {
  code: string;
  nameBn: string;
  category: DesignationCategory;
  badgeTypeLabel: BadgeTypeLabel;
  reportPriority: number;
  positionOrder: number | null;
}

export const DEFAULT_DESIGNATIONS: ReadonlyArray<DefaultDesignationSeed> = [
  {
    code: "deputy_head",
    nameBn: "উপ-প্রধান",
    category: "deputy_head",
    badgeTypeLabel: "সবুজ",
    reportPriority: 1,
    positionOrder: 1,
  },
  {
    code: "assistant_deputy_head_1",
    nameBn: "সহকারী উপ-প্রধান - ১",
    category: "assistant_deputy_head",
    badgeTypeLabel: "হলুদ",
    reportPriority: 2,
    positionOrder: 1,
  },
  {
    code: "assistant_deputy_head_2",
    nameBn: "সহকারী উপ-প্রধান - ২",
    category: "assistant_deputy_head",
    badgeTypeLabel: "হলুদ",
    reportPriority: 2,
    positionOrder: 2,
  },
  {
    code: "group_leader",
    nameBn: "গ্রুপ লিডার",
    category: "group_leader",
    badgeTypeLabel: "কমলা",
    reportPriority: 3,
    positionOrder: null,
  },
  {
    code: "assistant_group_leader",
    nameBn: "সহকারী গ্রুপ লিডার",
    category: "assistant_group_leader",
    badgeTypeLabel: "লাল",
    reportPriority: 4,
    positionOrder: null,
  },
] as const;
