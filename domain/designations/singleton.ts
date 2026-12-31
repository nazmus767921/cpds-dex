export const SINGLETON_DESIGNATION_CATEGORIES = [
  "deputy_head",
  "assistant_deputy_head",
] as const;

export type SingletonDesignationCategory =
  (typeof SINGLETON_DESIGNATION_CATEGORIES)[number];

export interface DesignationOption {
  id: string;
  nameBn: string;
  category: string;
  badgeTypeLabel: string;
  positionOrder?: number | null;
  activeHolderId?: string | null;
  activeHolderName?: string | null;
}

export function isSingletonDesignationCategory(
  category?: string | null
): category is SingletonDesignationCategory {
  if (!category) return false;
  return (SINGLETON_DESIGNATION_CATEGORIES as readonly string[]).includes(
    category
  );
}

export function formatSingletonConflictErrorBn(
  designationNameBn: string,
  holderName: string
): string {
  return `এই পদবিটি (${designationNameBn}) ইতিমধ্যে '${holderName}'-কে নির্ধারিত আছে। একই পদে একাধিক ব্যক্তি নিযুক্ত হতে পারবেন না।`;
}

export function formatSingletonFileDuplicateErrorBn(
  designationNameBn: string,
  firstRowNumber: number
): string {
  return `পদবি '${designationNameBn}' ফাইলের সারি ${firstRowNumber}-এ ইতিমধ্যে নির্ধারিত হয়েছে। একই পদে একাধিক ব্যক্তি নিযুক্ত হতে পারবেন না।`;
}

export function isDesignationOccupiedByOther(
  designation: Pick<DesignationOption, "category" | "activeHolderId">,
  currentPersonId?: string | null
): boolean {
  if (!isSingletonDesignationCategory(designation.category)) return false;
  if (!designation.activeHolderId) return false;
  if (currentPersonId && designation.activeHolderId === currentPersonId) {
    return false;
  }
  return true;
}
