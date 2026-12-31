import { bnToEnDigits } from "@/domain/people/badge-sorter";

export type SelectionApplyMode = "add" | "replace" | "remove";

/**
 * Parses a positive integer (>= 1) from English or Bengali digits.
 * Returns null if the input is empty, non-numeric, or < 1.
 */
export function parseLocalizedPositiveInt(raw: string): number | null {
  const normalized = bnToEnDigits(raw.trim());
  if (!normalized || !/^\d+$/.test(normalized)) {
    return null;
  }
  const value = Number.parseInt(normalized, 10);
  if (!Number.isFinite(value) || value < 1) {
    return null;
  }
  return value;
}

/**
 * Computes the IDs in `visibleIds` for a 1-based inclusive range [from, to]
 * with an optional step interval (default 1 = every row).
 * Reversed ranges (from > to) are automatically normalized.
 */
export function computeRangeIds(
  visibleIds: readonly string[],
  from1Based: number,
  to1Based: number,
  step = 1
): string[] {
  const total = visibleIds.length;
  if (total === 0) return [];

  const safeStep = Number.isFinite(step) && step >= 1 ? Math.floor(step) : 1;
  const rawStart = Math.min(from1Based, to1Based);
  const rawEnd = Math.max(from1Based, to1Based);

  const startIndex = Math.max(0, Math.floor(rawStart) - 1);
  const endIndex = Math.min(total - 1, Math.floor(rawEnd) - 1);

  if (startIndex > total - 1 || endIndex < 0 || startIndex > endIndex) {
    return [];
  }

  const result: string[] = [];
  for (let i = startIndex; i <= endIndex; i += safeStep) {
    const id = visibleIds[i];
    if (id !== undefined) {
      result.push(id);
    }
  }
  return result;
}

/**
 * Computes the contiguous slice of IDs between two 0-based indices (inclusive).
 */
export function computeShiftRangeIds(
  visibleIds: readonly string[],
  anchorIndex: number,
  targetIndex: number
): string[] {
  if (visibleIds.length === 0) return [];
  const start = Math.max(0, Math.min(anchorIndex, targetIndex));
  const end = Math.min(visibleIds.length - 1, Math.max(anchorIndex, targetIndex));
  if (start > end) return [];
  return visibleIds.slice(start, end + 1);
}

/**
 * Applies a selection mutation (add, replace, remove) to `currentIds`.
 * Preserves insertion order without duplicates.
 */
export function applySelectionOperation(
  currentIds: readonly string[],
  targetIds: readonly string[],
  mode: SelectionApplyMode
): string[] {
  if (mode === "replace") {
    return Array.from(new Set(targetIds));
  }

  if (mode === "remove") {
    const removeSet = new Set(targetIds);
    return currentIds.filter((id) => !removeSet.has(id));
  }

  // mode === "add"
  const next = new Set(currentIds);
  for (const id of targetIds) {
    next.add(id);
  }
  return Array.from(next);
}

/**
 * Inverts the selection for the currently visible IDs while preserving
 * any selected IDs that are currently off-screen / filtered out.
 */
export function invertVisibleSelection(
  currentIds: readonly string[],
  visibleIds: readonly string[]
): string[] {
  const currentSet = new Set(currentIds);
  const next = new Set(currentIds);

  for (const id of visibleIds) {
    if (currentSet.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
  }

  return Array.from(next);
}

/**
 * Helper to read shiftKey from a React mouse/pointer/keyboard event or Base UI
 * eventDetails object safely.
 */
export function hasShiftKey(
  event?: { shiftKey?: boolean; nativeEvent?: { shiftKey?: boolean } } | null
): boolean {
  if (!event) return false;
  return Boolean(event.shiftKey || event.nativeEvent?.shiftKey);
}
