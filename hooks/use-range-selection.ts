"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  applySelectionOperation,
  computeRangeIds,
  computeShiftRangeIds,
  invertVisibleSelection,
  type SelectionApplyMode,
} from "@/lib/selection";

interface UseRangeSelectionOptions {
  /** Ordered IDs of currently visible rows (post-filter, post-sort, current page). */
  visibleIds: readonly string[];
  /** Controlled selection array. If omitted, the hook manages state internally. */
  selectedIds?: string[];
  /** Controlled change handler. */
  onSelectionChange?: (nextIds: string[]) => void;
}

interface AnchorState {
  id: string;
  index: number;
  /** Resulting checked state applied by the anchor click. */
  checked: boolean;
}

export function useRangeSelection({
  visibleIds,
  selectedIds: controlledSelectedIds,
  onSelectionChange,
}: UseRangeSelectionOptions) {
  const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>([]);
  const isControlled = controlledSelectedIds !== undefined;
  const selectedIds = isControlled ? controlledSelectedIds : internalSelectedIds;

  const anchorRef = useRef<AnchorState | null>(null);
  const latestSelectedIdsRef = useRef<string[]>(selectedIds);
  useEffect(() => {
    latestSelectedIdsRef.current = selectedIds;
  }, [selectedIds]);

  // Reset Shift+click anchor whenever the visible list or its order changes,
  // while keeping selected IDs intact across search/filter/pagination.
  const visibleSignature = useMemo(() => visibleIds.join("\0"), [visibleIds]);
  const prevSignatureRef = useRef(visibleSignature);

  useEffect(() => {
    if (prevSignatureRef.current !== visibleSignature) {
      prevSignatureRef.current = visibleSignature;
      anchorRef.current = null;
    }
  }, [visibleSignature]);

  const commit = useCallback(
    (nextIds: string[]) => {
      latestSelectedIdsRef.current = nextIds;
      if (!isControlled) {
        setInternalSelectedIds(nextIds);
      }
      onSelectionChange?.(nextIds);
    },
    [isControlled, onSelectionChange]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const visibleSelectedCount = useMemo(() => {
    let count = 0;
    for (const id of visibleIds) {
      if (selectedSet.has(id)) count += 1;
    }
    return count;
  }, [visibleIds, selectedSet]);

  const hiddenSelectedCount = Math.max(0, selectedIds.length - visibleSelectedCount);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleSelectedCount === visibleIds.length;
  const someVisibleSelected =
    visibleSelectedCount > 0 && visibleSelectedCount < visibleIds.length;

  /**
   * Toggle a single row or apply a Shift+click range from the last anchor.
   * When Shift is held and a valid anchor exists, applies the anchor's state
   * (checked or unchecked) to every row between anchor and target inclusive.
   */
  const toggleRow = useCallback(
    (id: string, index: number, shiftKey: boolean) => {
      const current = latestSelectedIdsRef.current;
      const anchor = anchorRef.current;

      if (shiftKey && anchor && anchor.index >= 0 && anchor.index < visibleIds.length) {
        const rangeIds = computeShiftRangeIds(visibleIds, anchor.index, index);
        const mode: SelectionApplyMode = anchor.checked ? "add" : "remove";
        const nextIds = applySelectionOperation(current, rangeIds, mode);
        commit(nextIds);
        return;
      }

      const isCurrentlySelected = current.includes(id);
      const nextChecked = !isCurrentlySelected;
      const nextIds = applySelectionOperation(
        current,
        [id],
        nextChecked ? "add" : "remove"
      );
      anchorRef.current = { id, index, checked: nextChecked };
      commit(nextIds);
    },
    [visibleIds, commit]
  );

  const selectAllVisible = useCallback(() => {
    commit(applySelectionOperation(latestSelectedIdsRef.current, visibleIds, "add"));
  }, [visibleIds, commit]);

  const deselectAllVisible = useCallback(() => {
    commit(applySelectionOperation(latestSelectedIdsRef.current, visibleIds, "remove"));
  }, [visibleIds, commit]);

  const toggleAllVisible = useCallback(() => {
    if (allVisibleSelected) {
      deselectAllVisible();
    } else {
      selectAllVisible();
    }
  }, [allVisibleSelected, deselectAllVisible, selectAllVisible]);

  const invertVisible = useCallback(() => {
    commit(invertVisibleSelection(latestSelectedIdsRef.current, visibleIds));
  }, [visibleIds, commit]);

  const clearAll = useCallback(() => {
    anchorRef.current = null;
    commit([]);
  }, [commit]);

  const applyInterval = useCallback(
    (from1Based: number, to1Based: number, step: number, mode: SelectionApplyMode) => {
      const rangeIds = computeRangeIds(visibleIds, from1Based, to1Based, step);
      const nextIds = applySelectionOperation(
        latestSelectedIdsRef.current,
        rangeIds,
        mode
      );
      commit(nextIds);
      return rangeIds;
    },
    [visibleIds, commit]
  );

  return {
    selectedIds,
    selectedSet,
    visibleCount: visibleIds.length,
    visibleSelectedCount,
    hiddenSelectedCount,
    allVisibleSelected,
    someVisibleSelected,
    toggleRow,
    selectAllVisible,
    deselectAllVisible,
    toggleAllVisible,
    invertVisible,
    clearAll,
    applyInterval,
  };
}

const OPEN_OVERLAY_SELECTOR =
  '[role="dialog"]:not([data-closed]), [role="alertdialog"]:not([data-closed]), [role="menu"]:not([data-closed]), [role="listbox"]:not([data-closed]), [data-slot="dialog-content"]:not([data-closed]), [data-slot="sheet-content"]:not([data-closed]), [data-slot="popover-content"]:not([data-closed]), [data-slot="dropdown-menu-content"]:not([data-closed])';

/**
 * Clears bulk table selection when the user presses Escape, unless:
 * - No rows are currently selected (`active` is false).
 * - Another handler already prevented the event (`e.defaultPrevented`).
 * - Focus is inside an editable form control (`input`, `textarea`, `select`, `contentEditable`).
 * - A modal dialog, alert dialog, sheet, menu, listbox, or popover is currently open.
 */
export function useEscapeClearSelection(active: boolean, onClear: () => void) {
  const onClearRef = useRef(onClear);
  useEffect(() => {
    onClearRef.current = onClear;
  }, [onClear]);

  useEffect(() => {
    if (!active) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (e.defaultPrevented) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (document.querySelector(OPEN_OVERLAY_SELECTOR)) {
        return;
      }

      e.preventDefault();
      onClearRef.current();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [active]);
}
