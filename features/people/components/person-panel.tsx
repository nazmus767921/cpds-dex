"use client";

import { useState, useEffect, useRef, useTransition, useCallback } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  MembersIcon,
  UserCheckIcon,
  UserInactiveIcon,
  ExternalLinkIcon,
  ArchiveIcon,
  RefreshIcon,
  CopyIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  SpinnerIcon,
  EditIcon,
  ErrorCircleIcon,
  FilterSlidersIcon,
} from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MorphIcon } from "@/components/ui/morph-icon";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import { getBadgeColorClass, getBadgeDotColorClass } from "@/lib/badge-colors";
import { DesignationSelect } from "@/features/designations/components/designation-select";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  addMemberToGroupAction,
  removeMemberFromGroupAction,
  transferMemberAction,
  setAssistantGroupLeaderAction,
  demoteAssistantGroupLeaderAction,
} from "@/features/groups/actions/group-actions";
import {
  archivePersonAction,
  restorePersonAction,
  getDuplicateWarningsAction,
} from "../actions/people-actions";
import {
  updatePersonInlineFieldAction,
  type InlineEditableField,
} from "../actions/inline-update-action";
import {
  decomposeBadge,
  composeBadge,
  normalizeBadgeInputText,
} from "@/components/shared/prefixed-badge-input";
import {
  GroupComboboxSelector,
  type DesignationOption,
} from "./person-sheet-form";
import type { PersonActiveGroup } from "../services/people-service";

export interface GroupOptionSummary {
  id: string;
  leaderName: string;
  leaderBadge: string | null;
}

export interface PersonItem {
  id: string;
  fullName: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
  badgeSortKey: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationId: string | null;
  designationNameBn: string | null;
  designationCategory?: string | null;
  badgeTypeLabel: "সবুজ" | "হলুদ" | "কমলা" | "লাল" | null;
  status: "active" | "archived";
  activeGroup?: PersonActiveGroup | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface PersonPanelProps {
  person: PersonItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeGroups: GroupOptionSummary[];
  designations?: DesignationOption[];
  departmentPrefix?: string;
  canEdit: boolean;
  canArchive: boolean;
  onEdit?: (person: PersonItem) => void;
  onPersonUpdated: () => void;
  onPersonFieldOptimisticUpdate?: (
    personId: string,
    patch: Partial<PersonItem>
  ) => void;
  currentIndex?: number;
  totalItemsInList?: number;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
}

type DossierFieldKey =
  | "fullName"
  | "badgeNoOriginal"
  | "ansarId"
  | "codeNo"
  | "phone"
  | "motherName"
  | "fatherName";

const DOSSIER_FIELD_ORDER: DossierFieldKey[] = [
  "fullName",
  "badgeNoOriginal",
  "ansarId",
  "codeNo",
  "phone",
  "motherName",
  "fatherName",
];

/**
 * Shared table-matched badge pill (`rounded px-2.5 py-0.5 text-xs font-semibold`)
 * matching the `/people` table badge column.
 */
function TableMatchedBadgePill({
  label,
  colorType,
  className,
}: {
  label: string;
  colorType: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 justify-center rounded-sm border px-2 py-0.5 text-xs font-medium select-none shrink-0",
        getBadgeColorClass(colorType),
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full shrink-0", getBadgeDotColorClass(colorType))}
      />
      <span>{label}</span>
    </span>
  );
}

interface DossierInlineFieldProps {
  personId: string;
  field: Exclude<InlineEditableField, "badgeNoOriginal" | "designationId">;
  label: string;
  value: string | null;
  canEdit: boolean;
  isActive: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onTabNavigate: (direction: 1 | -1) => void;
  placeholder?: string;
  mono?: boolean;
  uppercase?: boolean;
  isPhone?: boolean;
  warningMessage?: string | null;
  copiedKey: string | null;
  copyId: string;
  quietCopy?: boolean;
  onCopy: (text: string, key: string, label: string) => void;
  onSaved: (field: InlineEditableField, newValue: string | null) => void;
}

function DossierInlineField({
  personId,
  field,
  label,
  value,
  canEdit,
  isActive,
  onActivate,
  onDeactivate,
  onTabNavigate,
  placeholder = "—",
  mono = false,
  uppercase = false,
  isPhone = false,
  warningMessage,
  copiedKey,
  copyId,
  quietCopy = false,
  onCopy,
  onSaved,
}: DossierInlineFieldProps) {
  const { locale, t } = useI18n();
  const [draft, setDraft] = useState(value ?? "");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const isSavingRef = useRef(false);
  const skipNextBlurRef = useRef(false);

  useEffect(() => {
    if (!isActive) {
      setDraft(value ?? "");
      skipNextBlurRef.current = false;
    }
  }, [value, isActive]);

  useEffect(() => {
    if (isActive && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isActive]);

  const commitSave = (keepActiveState = false) => {
    if (isSavingRef.current) return;
    let trimmed = draft.trim();
    if (uppercase && trimmed) {
      trimmed = trimmed.toUpperCase();
    }
    if (isPhone && trimmed) {
      trimmed = formatBangladeshiPhone(trimmed);
    }

    const prevTrimmed = (value ?? "").trim();
    if (!keepActiveState) {
      onDeactivate();
    }

    if (trimmed === prevTrimmed) {
      setDraft(value ?? "");
      return;
    }

    isSavingRef.current = true;
    startTransition(async () => {
      try {
        const res = await updatePersonInlineFieldAction({
          personId,
          field,
          value: trimmed.length > 0 ? trimmed : null,
        });

        if (res.success) {
          const savedVal = res.updatedValue ?? null;
          setDraft(savedVal ?? "");
          onSaved(field, savedVal);
        } else {
          toast.error(res.error || "তথ্য সংরক্ষণ করতে ব্যর্থ হয়েছে");
          setDraft(value ?? "");
        }
      } finally {
        isSavingRef.current = false;
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      skipNextBlurRef.current = true;
      commitSave(false);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      skipNextBlurRef.current = true;
      setDraft(value ?? "");
      onDeactivate();
    } else if (e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      skipNextBlurRef.current = true;
      const dir = e.shiftKey ? -1 : 1;
      commitSave(true);
      onTabNavigate(dir);
    }
  };

  const displayValue =
    isPhone && value ? formatBangladeshiPhone(value) : value;

  return (
    <div
      data-dossier-field-wrapper="true"
      className="space-y-1 min-w-0"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="text-xs font-medium text-muted-foreground leading-[1.55]">
          {label}
        </span>
      </div>

      {/* Persistent outer box: identical height, padding, border width, and typography in both view & edit states */}
      <div
        onClick={(e) => {
          if (canEdit && !isActive) {
            if ((e.target as HTMLElement).closest("[data-field-actions='true']")) {
              return;
            }
            onActivate();
          }
        }}
        className={cn(
          "group/field relative flex items-center justify-between gap-1 h-9 w-full min-w-0 rounded-md border px-2.5 transition-[color,background-color,border-color,box-shadow] duration-150",
          isActive && canEdit
            ? "border-primary bg-background ring-2 ring-primary/15"
            : canEdit
              ? "border-border/70 bg-background hover:bg-muted/35 hover:border-border cursor-text"
              : "border-border/50 bg-muted/20 cursor-default"
        )}
      >
        {isActive && canEdit ? (
          <input
            ref={inputRef}
            type={isPhone ? "tel" : "text"}
            inputMode={isPhone ? "tel" : undefined}
            value={draft}
            disabled={isPending}
            onChange={(e) => {
              const raw = e.target.value;
              if (uppercase) {
                setDraft(raw.toUpperCase());
              } else if (isPhone) {
                setDraft(formatBangladeshiPhone(raw));
              } else {
                setDraft(raw);
              }
            }}
            onBlur={() => {
              if (skipNextBlurRef.current) {
                skipNextBlurRef.current = false;
                return;
              }
              commitSave(false);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            aria-label={label}
            spellCheck={false}
            className={cn(
              "flex-1 min-w-0 h-full bg-transparent border-0 p-0 text-base sm:text-sm font-medium text-foreground leading-[1.55] outline-none focus:outline-none focus:ring-0 placeholder:text-muted-foreground/60",
              mono && "font-mono tabular-nums",
              uppercase && "uppercase",
              isPhone && "tabular-nums"
            )}
          />
        ) : (
          <button
            type="button"
            data-dossier-editable-trigger={canEdit ? "true" : undefined}
            disabled={!canEdit}
            onClick={(e) => {
              e.stopPropagation();
              if (canEdit) onActivate();
            }}
            aria-label={`${label}: ${displayValue || (locale === "en" ? "empty" : "খালি")} — ${t.dossier.editPrompt}`}
            className={cn(
              "flex-1 min-w-0 h-full flex items-center justify-between gap-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm",
              canEdit ? "cursor-text" : "cursor-default"
            )}
          >
            <span
              className={cn(
                "truncate text-sm leading-[1.55]",
                displayValue
                  ? "font-medium text-foreground"
                  : "text-muted-foreground font-mono",
                mono && displayValue && "font-mono tabular-nums",
                isPhone && displayValue && "tabular-nums"
              )}
            >
              {displayValue || placeholder}
            </span>

            {canEdit && (
              <span className="inline-flex items-center gap-1 shrink-0">
                {!displayValue && (
                  <span className="text-xs text-muted-foreground opacity-0 group-hover/field:opacity-100 transition-opacity">
                    {locale === "en" ? "Add" : "যোগ করুন"}
                  </span>
                )}
                <MorphIcon iconKey={isPending ? "saving" : "edit"} className="shrink-0">
                  {isPending ? (
                    <SpinnerIcon className="size-3 animate-spin text-primary shrink-0" />
                  ) : (
                    <EditIcon className="size-3 text-muted-foreground/0 group-hover/field:text-muted-foreground/60 transition-opacity shrink-0" />
                  )}
                </MorphIcon>
              </span>
            )}
          </button>
        )}

        {/* Right-edge action buttons (CopyIcon / Saving spinner) */}
        {isActive && isPending ? (
          <SpinnerIcon className="size-3.5 animate-spin text-primary shrink-0" />
        ) : value ? (
          <div
            data-field-actions="true"
            className={cn(
              "flex items-center shrink-0 transition-opacity duration-150",
              quietCopy
                ? "opacity-0 group-hover/field:opacity-100 focus-within:opacity-100"
                : "opacity-55 group-hover/field:opacity-100 focus-within:opacity-100",
              copiedKey === copyId && "opacity-100"
            )}
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="h-6 w-6 text-muted-foreground hover:text-foreground hover:bg-muted/70"
              onClick={() => onCopy(value, copyId, label)}
              aria-label={`${t.dossier.copy} ${label}`}
              title={`${t.dossier.copy} ${label}`}
            >
              <MorphIcon iconKey={copiedKey === copyId ? "check" : "copy"}>
                {copiedKey === copyId ? (
                  <CheckIcon className="size-3 text-primary" />
                ) : (
                  <CopyIcon className="size-3" />
                )}
              </MorphIcon>
            </Button>
          </div>
        ) : null}
      </div>

      {warningMessage && (
        <p
          className="text-xs text-[var(--status-warning)] flex items-center gap-1 leading-[1.55] pt-0.5"
          aria-live="polite"
        >
          <ErrorCircleIcon className="size-3.5 shrink-0" />
          <span>{warningMessage}</span>
        </p>
      )}
    </div>
  );
}

interface DossierBadgeInlineFieldProps {
  personId: string;
  value: string | null;
  canEdit: boolean;
  isActive: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  onTabNavigate: (direction: 1 | -1) => void;
  badgePrefix: string;
  warningMessage?: string | null;
  copiedKey: string | null;
  onCopy: (text: string, key: string, label: string) => void;
  onSaved: (newValue: string | null) => void;
}

function DossierBadgeInlineField({
  personId,
  value,
  canEdit,
  isActive,
  onActivate,
  onDeactivate,
  onTabNavigate,
  badgePrefix,
  warningMessage,
  copiedKey,
  onCopy,
  onSaved,
}: DossierBadgeInlineFieldProps) {
  const { locale, t } = useI18n();
  const [currentVal, setCurrentVal] = useState<string>(value ?? "");
  const [suffix, setSuffix] = useState<string>(
    () => decomposeBadge(value, badgePrefix).suffix
  );
  const [isCustomMode, setIsCustomMode] = useState<boolean>(
    () => decomposeBadge(value, badgePrefix).isCustom
  );

  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isSavingRef = useRef(false);
  const skipNextBlurRef = useRef(false);

  useEffect(() => {
    if (!isActive) {
      setCurrentVal(value ?? "");
      const decomposed = decomposeBadge(value, badgePrefix);
      setSuffix(decomposed.suffix);
      setIsCustomMode(decomposed.isCustom);
      skipNextBlurRef.current = false;
    }
  }, [value, isActive, badgePrefix]);

  useEffect(() => {
    if (isActive && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isActive]);

  const commitSave = (keepActiveState = false) => {
    if (isSavingRef.current) return;

    let trimmed = currentVal.trim();
    if (!isCustomMode) {
      const cleanSuffix = suffix.trim();
      trimmed = cleanSuffix ? composeBadge(cleanSuffix, badgePrefix, false) : "";
    }

    const prevTrimmed = (value ?? "").trim();
    if (!keepActiveState) {
      onDeactivate();
    }

    if (trimmed === prevTrimmed) {
      return;
    }

    isSavingRef.current = true;
    startTransition(async () => {
      try {
        const res = await updatePersonInlineFieldAction({
          personId,
          field: "badgeNoOriginal",
          value: trimmed.length > 0 ? trimmed : null,
        });

        if (res.success) {
          const savedVal = res.updatedValue ?? null;
          setCurrentVal(savedVal ?? "");
          const decomposed = decomposeBadge(savedVal, badgePrefix);
          setSuffix(decomposed.suffix);
          setIsCustomMode(decomposed.isCustom);
          onSaved(savedVal);
        } else {
          toast.error(res.error || "ব্যাজ সংরক্ষণ করতে ব্যর্থ হয়েছে");
          setCurrentVal(value ?? "");
          const decomposed = decomposeBadge(value, badgePrefix);
          setSuffix(decomposed.suffix);
          setIsCustomMode(decomposed.isCustom);
        }
      } finally {
        isSavingRef.current = false;
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      skipNextBlurRef.current = true;
      commitSave(false);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      skipNextBlurRef.current = true;
      setCurrentVal(value ?? "");
      const decomposed = decomposeBadge(value, badgePrefix);
      setSuffix(decomposed.suffix);
      setIsCustomMode(decomposed.isCustom);
      onDeactivate();
    } else if (e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      skipNextBlurRef.current = true;
      const dir = e.shiftKey ? -1 : 1;
      commitSave(true);
      onTabNavigate(dir);
    }
  };

  const toggleCustomMode = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const nextCustom = !isCustomMode;
    setIsCustomMode(nextCustom);

    if (nextCustom) {
      const full = composeBadge(suffix, badgePrefix, false);
      setCurrentVal(full);
    } else {
      const decomposed = decomposeBadge(currentVal, badgePrefix);
      setSuffix(decomposed.suffix);
      setCurrentVal(composeBadge(decomposed.suffix, badgePrefix, false));
    }

    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  };

  const handleSuffixChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (isCustomMode) {
      setCurrentVal(raw);
    } else {
      const normalized = normalizeBadgeInputText(raw, badgePrefix);
      setSuffix(normalized);
      setCurrentVal(composeBadge(normalized, badgePrefix, false));
    }
  };

  return (
    <div
      data-dossier-field-wrapper="true"
      className="space-y-1 min-w-0"
    >
      <div className="flex items-center justify-between px-0.5">
        <span className="text-xs font-medium text-muted-foreground leading-[1.55]">
          {t.people.colBadgeNo}
        </span>
      </div>

      {isActive && canEdit ? (
        <div
          ref={containerRef}
          onBlur={(e) => {
            if (containerRef.current?.contains(e.relatedTarget as Node)) {
              return;
            }
            if (skipNextBlurRef.current) {
              skipNextBlurRef.current = false;
              return;
            }
            commitSave(false);
          }}
          className="relative flex items-center h-9 w-full min-w-0 rounded-md border border-primary bg-background ring-2 ring-primary/15 overflow-hidden transition-[color,background-color,border-color,box-shadow] duration-150"
        >
          {!isCustomMode ? (
            <span className="bg-muted/70 font-mono text-xs font-semibold text-muted-foreground select-none px-2.5 border-r border-border h-full flex items-center shrink-0 tabular-nums">
              {badgePrefix}
            </span>
          ) : (
            <span className="bg-[var(--status-warning-bg)] text-[var(--status-warning)] font-medium text-xs px-2 border-r border-border h-full flex items-center shrink-0">
              {locale === "en" ? "Custom" : "ব্যতিক্রমী"}
            </span>
          )}

          <input
            ref={inputRef}
            type="text"
            value={isCustomMode ? currentVal : suffix}
            disabled={isPending}
            maxLength={isCustomMode ? 20 : 5}
            onChange={handleSuffixChange}
            onKeyDown={handleKeyDown}
            placeholder={isCustomMode ? `${badgePrefix}১` : "১"}
            aria-label={t.people.colBadgeNo}
            className="h-full w-full min-w-0 bg-transparent border-0 text-base sm:text-sm font-mono font-semibold px-2.5 outline-none focus:outline-none focus:ring-0 tabular-nums text-foreground"
          />

          <button
            type="button"
            tabIndex={-1}
            onClick={toggleCustomMode}
            disabled={isPending}
            title={
              isCustomMode
                ? locale === "en"
                  ? "Switch back to standard prefix"
                  : "সাধারণ প্রিফিক্স ফরম্যাটে ফিরে যান"
                : locale === "en"
                  ? "Custom badge format"
                  : "ব্যতিক্রমী ফরম্যাট (কাস্টম ব্যাজ)"
            }
            aria-label={
              isCustomMode
                ? locale === "en"
                  ? "Switch back to standard prefix"
                  : "সাধারণ প্রিফিক্স ফরম্যাটে ফিরে যান"
                : locale === "en"
                  ? "Custom badge format"
                  : "ব্যতিক্রমী ফরম্যাট (কাস্টম ব্যাজ)"
            }
            className={cn(
              "h-full px-2 flex items-center justify-center transition-colors shrink-0 border-l border-border/60",
              isCustomMode
                ? "text-[var(--status-warning)] hover:opacity-80"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FilterSlidersIcon className="size-3.5" />
          </button>

          {isPending && (
            <SpinnerIcon className="size-3.5 animate-spin text-primary mr-2 shrink-0" />
          )}
        </div>
      ) : (
        <div
          onClick={(e) => {
            if (canEdit) {
              if ((e.target as HTMLElement).closest("[data-field-actions='true']")) {
                return;
              }
              onActivate();
            }
          }}
          className={cn(
            "group/field relative flex items-center justify-between gap-1 h-9 w-full min-w-0 rounded-md border px-2.5 transition-[color,background-color,border-color,box-shadow] duration-150",
            canEdit
              ? "border-border/75 bg-background hover:bg-muted/35 hover:border-border cursor-text"
              : "border-border/50 bg-muted/20 cursor-default"
          )}
        >
          <button
            type="button"
            data-dossier-editable-trigger={canEdit ? "true" : undefined}
            disabled={!canEdit}
            onClick={(e) => {
              e.stopPropagation();
              if (canEdit) onActivate();
            }}
            aria-label={`${t.people.colBadgeNo}: ${value || (locale === "en" ? "empty" : "খালি")} — ${t.dossier.editPrompt}`}
            className={cn(
              "flex-1 min-w-0 h-full flex items-center justify-between gap-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm",
              canEdit ? "cursor-text" : "cursor-default"
            )}
          >
            <span
              className={cn(
                "truncate text-sm font-mono tabular-nums leading-[1.55]",
                value ? "font-semibold text-foreground" : "text-muted-foreground"
              )}
            >
              {value || "—"}
            </span>

            {canEdit && (
              <span className="inline-flex items-center gap-1 shrink-0">
                {!value && (
                  <span className="text-xs font-sans text-muted-foreground opacity-0 group-hover/field:opacity-100 transition-opacity">
                    {locale === "en" ? "Add badge" : "ব্যাজ দিন"}
                  </span>
                )}
                <MorphIcon iconKey={isPending ? "saving" : "edit"} className="shrink-0">
                  {isPending ? (
                    <SpinnerIcon className="size-3 animate-spin text-primary shrink-0" />
                  ) : (
                    <EditIcon className="size-3 text-muted-foreground/0 group-hover/field:text-muted-foreground/60 transition-opacity shrink-0" />
                  )}
                </MorphIcon>
              </span>
            )}
          </button>

          {value && (
            <div
              data-field-actions="true"
              className={cn(
                "flex items-center shrink-0 opacity-55 group-hover/field:opacity-100 focus-within:opacity-100 transition-opacity duration-150",
                copiedKey === "badge" && "opacity-100"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="h-6 w-6 text-muted-foreground hover:text-foreground hover:bg-muted/70"
                onClick={() => onCopy(value, "badge", t.people.colBadgeNo)}
                aria-label={`${t.dossier.copy} ${t.people.colBadgeNo}`}
                title={`${t.dossier.copy} ${t.people.colBadgeNo}`}
              >
                <MorphIcon iconKey={copiedKey === "badge" ? "check" : "copy"}>
                  {copiedKey === "badge" ? (
                    <CheckIcon className="size-3 text-primary" />
                  ) : (
                    <CopyIcon className="size-3" />
                  )}
                </MorphIcon>
              </Button>
            </div>
          )}
        </div>
      )}

      {warningMessage && (
        <p
          className="text-xs text-[var(--status-warning)] flex items-center gap-1 leading-[1.55] pt-0.5"
          aria-live="polite"
        >
          <ErrorCircleIcon className="size-3.5 shrink-0" />
          <span>{warningMessage}</span>
        </p>
      )}
    </div>
  );
}

/**
 * Centered Spotlight Person Dossier Modal with zero-layout-shift inline editing,
 * searchable group assignment/transfer, assistant leader role toggle, and Prev/Next stepping.
 */
export function PersonPanel({
  person,
  open,
  onOpenChange,
  activeGroups,
  designations = [],
  departmentPrefix = "১৬/",
  canEdit,
  canArchive,
  onPersonUpdated,
  onPersonFieldOptimisticUpdate,
  currentIndex = -1,
  totalItemsInList = 0,
  onNavigatePrev,
  onNavigateNext,
}: PersonPanelProps) {
  const [localPerson, setLocalPerson] = useState<PersonItem | null>(person);
  const { locale, t } = useI18n();

  // Centralized active inline field state for deterministic Tab / Shift+Tab cycling
  const [activeField, setActiveField] = useState<DossierFieldKey | null>(null);

  // Header name inline edit draft state
  const [nameDraft, setNameDraft] = useState(person?.fullName ?? "");
  const [isSavingName, startNameTransition] = useTransition();
  const nameInputRef = useRef<HTMLInputElement>(null);
  const skipNameBlurRef = useRef(false);

  // Designation inline edit state
  const [isSavingDesignation, setIsSavingDesignation] = useState(false);

  // Group mutation states
  const [isGroupMutating, setIsGroupMutating] = useState(false);
  const [isRoleMutating, setIsRoleMutating] = useState(false);
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);

  // Collapsible organizational placement section (collapsed by default)
  const [isPlacementOpen, setIsPlacementOpen] = useState(false);

  // ArchiveIcon / Restore Dialog state
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  // CopyIcon-to-clipboard state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Duplicate warnings state
  const [warnings, setWarnings] = useState<{
    phone?: boolean;
    codeNo?: boolean;
    badgeNo?: boolean;
  }>({});

  // Sync localPerson data when prop changes (without wiping activeField during inline saves)
  useEffect(() => {
    setLocalPerson(person);
    if (activeField !== "fullName") {
      setNameDraft(person?.fullName ?? "");
    }
  }, [person, activeField]);

  // Reset activeField and collapse placement section when switching person or closing modal
  useEffect(() => {
    setActiveField(null);
    setIsPlacementOpen(false);
    skipNameBlurRef.current = false;
  }, [person?.id, open]);

  // Focus name input when entering name edit mode
  useEffect(() => {
    if (activeField === "fullName" && nameInputRef.current) {
      skipNameBlurRef.current = false;
      nameInputRef.current.focus();
      nameInputRef.current.select();
    }
  }, [activeField]);

  // Navigate to next / previous inline editable field on Tab / Shift+Tab
  const handleTabNavigate = useCallback(
    (fromField: DossierFieldKey, direction: 1 | -1) => {
      const idx = DOSSIER_FIELD_ORDER.indexOf(fromField);
      if (idx === -1) return;
      const nextIdx =
        (idx + direction + DOSSIER_FIELD_ORDER.length) %
        DOSSIER_FIELD_ORDER.length;
      const nextField = DOSSIER_FIELD_ORDER[nextIdx];
      if (nextField) {
        if (nextField === "badgeNoOriginal") {
          setIsPlacementOpen(true);
        }
        setActiveField(nextField);
      }
    },
    []
  );

  // Run duplicate warning check for current person
  const checkWarningsForPerson = useCallback(
    async (target: PersonItem | null) => {
      if (!target || target.status === "archived") {
        setWarnings({});
        return;
      }
      try {
        const res = await getDuplicateWarningsAction({
          phone: target.phone?.trim() || undefined,
          codeNo: target.codeNo?.trim() || undefined,
          badgeNo: target.badgeNoOriginal?.trim() || undefined,
          excludePersonId: target.id,
        });
        setWarnings({
          phone: res.hasDuplicatePhone,
          codeNo: res.hasDuplicateCodeNo,
          badgeNo: res.hasDuplicateBadgeNo,
        });
      } catch {
        // Ignore background warning check error
      }
    },
    []
  );

  useEffect(() => {
    if (open && localPerson) {
      checkWarningsForPerson(localPerson);
    }
  }, [
    open,
    localPerson?.id,
    localPerson?.phone,
    localPerson?.codeNo,
    localPerson?.badgeNoOriginal,
    checkWarningsForPerson,
    localPerson,
  ]);

  // Keyboard shortcuts for Prev/Next record stepping (Alt+ArrowLeft / Alt+ArrowRight)
  // Capture phase prevents inner controls/dialog from swallowing the event and stops
  // Windows browser Back/Forward navigation from hijacking Alt+Arrow while the modal is open.
  useEffect(() => {
    if (!open || removeDialogOpen || archiveDialogOpen) return;
    function handleGlobalKeyDown(e: KeyboardEvent) {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const isLeft = e.key === "ArrowLeft" || e.code === "ArrowLeft";
      const isRight = e.key === "ArrowRight" || e.code === "ArrowRight";
      if (!isLeft && !isRight) return;

      e.preventDefault();
      e.stopPropagation();

      if (isLeft && onNavigatePrev && currentIndex > 0) {
        onNavigatePrev();
      } else if (
        isRight &&
        onNavigateNext &&
        currentIndex >= 0 &&
        currentIndex < totalItemsInList - 1
      ) {
        onNavigateNext();
      }
    }
    window.addEventListener("keydown", handleGlobalKeyDown, { capture: true });
    return () =>
      window.removeEventListener("keydown", handleGlobalKeyDown, {
        capture: true,
      });
  }, [
    open,
    removeDialogOpen,
    archiveDialogOpen,
    onNavigatePrev,
    onNavigateNext,
    currentIndex,
    totalItemsInList,
  ]);

  if (!localPerson) return null;

  const isArchived = localPerson.status === "archived";
  const editable = canEdit && !isArchived;
  const isTopRole =
    localPerson.designationCategory === "deputy_head" ||
    localPerson.designationCategory === "assistant_deputy_head";
  const isLeader = localPerson.activeGroup?.isLeader ?? false;
  const hasActiveGroup = Boolean(localPerson.activeGroup);
  const badgeType = localPerson.badgeTypeLabel ?? "লাল";
  const isEditingName = activeField === "fullName";

  function handleCopy(text: string, key: string, label: string) {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} কপি করা হয়েছে`);
    setTimeout(() => {
      setCopiedKey(null);
    }, 1500);
  }

  function applyLocalPatch(patch: Partial<PersonItem>) {
    setLocalPerson((prev) => (prev ? { ...prev, ...patch } : null));
    if (localPerson) {
      onPersonFieldOptimisticUpdate?.(localPerson.id, patch);
    }
  }

  function handleCommitName(keepActiveState = false) {
    if (!localPerson) return;
    const trimmed = nameDraft.trim();
    if (!keepActiveState) {
      setActiveField((prev) => (prev === "fullName" ? null : prev));
    }

    if (!trimmed || trimmed.length < 2) {
      if (trimmed !== localPerson.fullName) {
        toast.error("নাম কমপক্ষে ২ অক্ষরের হতে হবে।");
      }
      setNameDraft(localPerson.fullName);
      return;
    }

    if (trimmed === localPerson.fullName.trim()) {
      setNameDraft(localPerson.fullName);
      return;
    }

    const targetId = localPerson.id;
    startNameTransition(async () => {
      const res = await updatePersonInlineFieldAction({
        personId: targetId,
        field: "fullName",
        value: trimmed,
      });

      if (res.success && res.updatedValue) {
        applyLocalPatch({ fullName: res.updatedValue, updatedAt: new Date() });
        onPersonUpdated();
      } else {
        toast.error(res.error || "নাম আপডেট করতে ব্যর্থ হয়েছে");
        setNameDraft(localPerson.fullName);
      }
    });
  }

  async function handleDesignationSelect(nextVal: string | null) {
    if (!localPerson || !editable) return;
    const targetDesId = !nextVal || nextVal === "none" ? null : nextVal;
    const currentDesId = localPerson.designationId ?? null;
    if (targetDesId === currentDesId) return;

    setIsSavingDesignation(true);
    try {
      const res = await updatePersonInlineFieldAction({
        personId: localPerson.id,
        field: "designationId",
        value: targetDesId,
      });

      if (res.success && res.designationMeta) {
        applyLocalPatch({
          designationId: res.designationMeta.designationId,
          designationNameBn: res.designationMeta.designationNameBn,
          designationCategory: res.designationMeta.designationCategory,
          badgeTypeLabel: res.designationMeta.badgeTypeLabel,
          updatedAt: new Date(),
        });
        toast.success("পদবি আপডেট করা হয়েছে");
        onPersonUpdated();
      } else {
        toast.error(res.error || "পদবি পরিবর্তন করতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsSavingDesignation(false);
    }
  }

  async function handleGroupComboboxChange(targetGroupId: string) {
    if (!localPerson || !editable) return;
    const currentGroupId = localPerson.activeGroup?.groupId ?? "none";
    if (targetGroupId === currentGroupId) return;

    if (targetGroupId === "none") {
      if (localPerson.activeGroup?.membershipId) {
        setRemoveDialogOpen(true);
      }
      return;
    }

    setIsGroupMutating(true);
    try {
      if (!localPerson.activeGroup) {
        const res = await addMemberToGroupAction({
          groupId: targetGroupId,
          personId: localPerson.id,
          membershipRole: "regular_member",
        });
        if (res.success) {
          const chosenGroup = activeGroups.find((g) => g.id === targetGroupId);
          applyLocalPatch({
            activeGroup: {
              groupId: targetGroupId,
              leaderName: chosenGroup?.leaderName ?? "",
              leaderBadge: chosenGroup?.leaderBadge ?? null,
              role: "regular_member",
              isLeader: false,
              membershipId: res.data?.id ?? null,
            },
            updatedAt: new Date(),
          });
          toast.success(`${localPerson.fullName} গ্রুপে যুক্ত হয়েছেন`);
          onPersonUpdated();
        } else {
          toast.error(res.error || "গ্রুপে যুক্ত করতে ব্যর্থ হয়েছে।");
        }
      } else {
        const res = await transferMemberAction({
          sourceGroupId: localPerson.activeGroup.groupId,
          targetGroupId,
          personId: localPerson.id,
        });
        if (res.success) {
          const chosenGroup = activeGroups.find((g) => g.id === targetGroupId);
          applyLocalPatch({
            activeGroup: {
              ...localPerson.activeGroup,
              groupId: targetGroupId,
              leaderName: chosenGroup?.leaderName ?? "",
              leaderBadge: chosenGroup?.leaderBadge ?? null,
              role: "regular_member",
            },
            updatedAt: new Date(),
          });
          toast.success(`${localPerson.fullName}-কে নতুন গ্রুপে স্থানান্তর করা হয়েছে`);
          onPersonUpdated();
        } else {
          toast.error(res.error || "গ্রুপ স্থানান্তর করতে ব্যর্থ হয়েছে।");
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsGroupMutating(false);
    }
  }

  async function handleRoleChange(nextRole: string | null) {
    if (
      !localPerson ||
      !localPerson.activeGroup ||
      localPerson.activeGroup.isLeader ||
      !nextRole
    ) {
      return;
    }
    const currentRole = localPerson.activeGroup.role;
    if (nextRole === currentRole) return;

    setIsRoleMutating(true);
    try {
      const groupId = localPerson.activeGroup.groupId;
      if (nextRole === "assistant_group_leader") {
        const res = await setAssistantGroupLeaderAction({
          groupId,
          personId: localPerson.id,
        });
        if (res.success) {
          applyLocalPatch({
            activeGroup: {
              ...localPerson.activeGroup,
              role: "assistant_group_leader",
            },
            updatedAt: new Date(),
          });
          toast.success(`${localPerson.fullName}-কে সহকারী গ্রুপ লিডার নির্ধারণ করা হয়েছে`);
          onPersonUpdated();
        } else {
          toast.error(res.error || "সহকারী গ্রুপ লিডার নির্ধারণ করতে ব্যর্থ হয়েছে।");
        }
      } else {
        const res = await demoteAssistantGroupLeaderAction({
          groupId,
          personId: localPerson.id,
        });
        if (res.success) {
          applyLocalPatch({
            activeGroup: {
              ...localPerson.activeGroup,
              role: "regular_member",
            },
            updatedAt: new Date(),
          });
          toast.success(`${localPerson.fullName}-কে আনসার হিসেবে নির্ধারণ করা হয়েছে`);
          onPersonUpdated();
        } else {
          toast.error(res.error || "রোল পরিবর্তন করতে ব্যর্থ হয়েছে।");
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsRoleMutating(false);
    }
  }

  async function handleRemoveMembership() {
    const prevGroup = localPerson?.activeGroup;
    if (!localPerson || !prevGroup?.membershipId || !prevGroup.groupId) {
      return;
    }
    const groupId = prevGroup.groupId;
    const membershipId = prevGroup.membershipId;
    const personId = localPerson.id;
    const personName = localPerson.fullName;
    setIsGroupMutating(true);
    try {
      const res = await removeMemberFromGroupAction({
        groupId,
        membershipId,
      });
      if (res.success) {
        const wasAssistantDesignation =
          localPerson.designationCategory === "assistant_group_leader";
        applyLocalPatch({
          activeGroup: null,
          ...(wasAssistantDesignation
            ? {
                designationId: null,
                designationNameBn: null,
                designationCategory: null,
              }
            : {}),
          updatedAt: new Date(),
        });
        toast.success(
          wasAssistantDesignation
            ? `${personName}-কে গ্রুপ থেকে সরানো হয়েছে এবং পদবি সাধারণ আনসার করা হয়েছে`
            : `${personName}-কে গ্রুপ থেকে সরানো হয়েছে`,
          {
          action: {
            label: "পূর্বাবস্থা",
            onClick: async () => {
              const undoRes = await addMemberToGroupAction({
                groupId,
                personId,
                membershipRole:
                  prevGroup.role === "assistant_group_leader"
                    ? "assistant_group_leader"
                    : "regular_member",
              });
              if (undoRes.success) {
                applyLocalPatch({ activeGroup: prevGroup, updatedAt: new Date() });
                toast.success(`${personName}-কে পুনরায় গ্রুপে যুক্ত করা হয়েছে`);
                onPersonUpdated();
              } else {
                toast.error(undoRes.error || "পূর্বাবস্থায় ফিরিয়ে আনা যায়নি।");
              }
            },
          },
        });
        setRemoveDialogOpen(false);
        onPersonUpdated();
      } else {
        toast.error(res.error || "গ্রুপ থেকে সরাতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsGroupMutating(false);
    }
  }

  async function handleToggleArchive() {
    if (!localPerson) return;
    const personId = localPerson.id;
    const personName = localPerson.fullName;
    setIsArchiving(true);
    try {
      if (isArchived) {
        const res = await restorePersonAction(personId);
        if (res.success) {
          applyLocalPatch({ status: "active", updatedAt: new Date() });
          toast.success(`${personName}-কে সক্রিয় করা হয়েছে`);
          setArchiveDialogOpen(false);
          onPersonUpdated();
        } else {
          toast.error("সক্রিয় করতে ব্যর্থ হয়েছে।");
        }
      } else {
        const res = await archivePersonAction(personId);
        if (res.success) {
          applyLocalPatch({ status: "archived", updatedAt: new Date() });
          toast.success(`${personName}-কে আর্কাইভ করা হয়েছে`, {
            action: {
              label: "পূর্বাবস্থা",
              onClick: async () => {
                const undoRes = await restorePersonAction(personId);
                if (undoRes.success) {
                  applyLocalPatch({ status: "active", updatedAt: new Date() });
                  toast.success(`${personName}-কে পুনরায় সক্রিয় করা হয়েছে`);
                  onPersonUpdated();
                } else {
                  toast.error("পূর্বাবস্থায় ফিরিয়ে আনা যায়নি।");
                }
              },
            },
          });
          setArchiveDialogOpen(false);
          onPersonUpdated();
        } else {
          toast.error("আর্কাইভ করতে ব্যর্থ হয়েছে।");
        }
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsArchiving(false);
    }
  }

  const showStepper = totalItemsInList > 1 && currentIndex >= 0;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={false}
          className="w-full sm:max-w-2xl max-h-[92vh] p-0 gap-0 overflow-hidden flex flex-col border border-border bg-card shadow-xl rounded-lg"
        >
          {/* --- MODAL HEADER: CLEAN INLINE EDITABLE NAME, DUAL-CUE BADGE & SPATIAL STEPPER --- */}
          <DialogHeader className="px-5 sm:px-6 pt-4 pb-3.5 border-b border-border/80 bg-card text-left shrink-0">
            <div className="flex items-start justify-between gap-3 w-full">
              {/* Left: Inline Editable Name + Dual-Cue Subheader */}
              <div className="flex-1 min-w-0 space-y-2">
                <div
                  data-dossier-field-wrapper="true"
                  className="group/name-row flex items-center gap-1 w-full min-w-0"
                >
                  <DialogTitle className="flex-1 min-w-0 text-lg font-bold text-foreground font-heading leading-[1.5]">
                    <div
                      onClick={() => {
                        if (editable && !isEditingName) {
                          setActiveField("fullName");
                        }
                      }}
                      className={cn(
                        "group/name flex items-center justify-between gap-2 w-full min-w-0 h-9 px-2 -ml-2 rounded-md border transition-[color,background-color,border-color,box-shadow] duration-150",
                        isEditingName && editable
                          ? "border-primary bg-background ring-2 ring-primary/15"
                          : editable
                            ? "border-transparent hover:border-border/70 hover:bg-muted/40 cursor-text"
                            : "border-transparent cursor-default"
                      )}
                    >
                      {isEditingName && editable ? (
                        <input
                          ref={nameInputRef}
                          type="text"
                          value={nameDraft}
                          disabled={isSavingName}
                          onChange={(e) => setNameDraft(e.target.value)}
                          onBlur={() => {
                            if (skipNameBlurRef.current) {
                              skipNameBlurRef.current = false;
                              return;
                            }
                            handleCommitName(false);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              skipNameBlurRef.current = true;
                              handleCommitName(false);
                            } else if (e.key === "Escape") {
                              e.preventDefault();
                              e.stopPropagation();
                              skipNameBlurRef.current = true;
                              setNameDraft(localPerson.fullName);
                              setActiveField((prev) =>
                                prev === "fullName" ? null : prev
                              );
                            } else if (e.key === "Tab") {
                              e.preventDefault();
                              e.stopPropagation();
                              skipNameBlurRef.current = true;
                              const dir = e.shiftKey ? -1 : 1;
                              handleCommitName(true);
                              handleTabNavigate("fullName", dir);
                            }
                          }}
                          aria-label={t.people.colName}
                          className="flex-1 min-w-0 h-full bg-transparent border-0 p-0 text-base sm:text-lg font-bold font-heading text-foreground leading-[1.5] outline-none focus:outline-none focus:ring-0"
                        />
                      ) : (
                        <button
                          type="button"
                          data-dossier-editable-trigger={editable ? "true" : undefined}
                          disabled={!editable}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (editable) setActiveField("fullName");
                          }}
                          aria-label={`${t.people.colName}: ${localPerson.fullName} — ${t.dossier.editPrompt}`}
                          className={cn(
                            "flex-1 min-w-0 h-full flex items-center gap-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-sm",
                            editable ? "cursor-text" : "cursor-default"
                          )}
                        >
                          <span className="truncate">{localPerson.fullName}</span>
                          {editable && (
                            <MorphIcon
                              iconKey={isSavingName ? "saving" : "edit"}
                              className="shrink-0"
                            >
                              {isSavingName ? (
                                <SpinnerIcon className="size-3.5 animate-spin text-primary shrink-0" />
                              ) : (
                                <EditIcon className="size-3.5 text-muted-foreground/0 group-hover/name:text-muted-foreground/60 transition-opacity shrink-0" />
                              )}
                            </MorphIcon>
                          )}
                        </button>
                      )}
                    </div>
                  </DialogTitle>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className={cn(
                      "h-7 w-7 text-muted-foreground hover:text-foreground shrink-0 transition-opacity duration-150",
                      copiedKey === "name"
                        ? "opacity-100"
                        : "opacity-0 group-hover/name-row:opacity-100 focus-visible:opacity-100"
                    )}
                    onClick={() =>
                      handleCopy(localPerson.fullName, "name", t.people.colName)
                    }
                    aria-label={`${t.dossier.copy} ${t.people.colName}`}
                    title={`${t.dossier.copy} ${t.people.colName}`}
                  >
                    <MorphIcon iconKey={copiedKey === "name" ? "check" : "copy"}>
                      {copiedKey === "name" ? (
                        <CheckIcon className="size-3.5 text-primary" />
                      ) : (
                        <CopyIcon className="size-3.5" />
                      )}
                    </MorphIcon>
                  </Button>
                </div>

                {/* Dual-Cue Role & Status Row */}
                <div className="flex items-center flex-wrap gap-2 text-xs">
                  <TableMatchedBadgePill
                    label={`${localPerson.designationNameBn ?? "আনসার"} (${badgeType} ব্যাজ)`}
                    colorType={badgeType}
                  />

                  {localPerson.badgeNoOriginal && (
                    <span className="inline-flex items-center font-mono tabular-nums text-xs text-muted-foreground px-1.5 py-0.5 rounded-sm bg-muted/50 border border-border/60">
                      {`${t.dossier.badgeLabel}: ${localPerson.badgeNoOriginal}`}
                    </span>
                  )}

                  {isArchived && (
                    <Badge
                      variant="secondary"
                      className="bg-muted text-muted-foreground text-xs px-2 py-0.5 rounded-sm border border-border/60"
                    >
                      {t.dossier.archived}
                    </Badge>
                  )}
                </div>

                <DialogDescription className="sr-only">
                  {t.dossier.srDesc}
                </DialogDescription>
              </div>

              {/* Right: Spatial Prev / Counter / Next Stepper & Close Button */}
              <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                {showStepper && (
                  <div className="flex items-center rounded-md border border-border/80 bg-muted/20 p-0.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={currentIndex <= 0}
                      onClick={onNavigatePrev}
                      aria-label={t.dossier.prevPerson}
                      title={t.dossier.prevPerson}
                      className="h-6 w-6 text-muted-foreground hover:text-foreground disabled:opacity-35"
                    >
                      <ChevronLeftIcon className="size-3.5" />
                    </Button>
                    <span className="text-xs font-mono tabular-nums text-muted-foreground px-1.5 select-none min-w-[3.75rem] text-center">
                      {locale === "en"
                        ? `${currentIndex + 1} / ${totalItemsInList}`
                        : `${enToBnDigits(currentIndex + 1)} / ${enToBnDigits(totalItemsInList)}`}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      disabled={currentIndex >= totalItemsInList - 1}
                      onClick={onNavigateNext}
                      aria-label={t.dossier.nextPerson}
                      title={t.dossier.nextPerson}
                      className="h-6 w-6 text-muted-foreground hover:text-foreground disabled:opacity-35"
                    >
                      <ChevronRightIcon className="size-3.5" />
                    </Button>
                  </div>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => onOpenChange(false)}
                  aria-label={t.dossier.closeModal}
                  title={t.dossier.closeModal}
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                >
                  <CloseIcon className="size-4" />
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* --- MODAL BODY: IDENTITY FIRST, COLLAPSIBLE PLACEMENT AT BOTTOM --- */}
          <div className="flex-1 overflow-y-auto">
            {/* ZONE 1 (TOP): IDENTITY, CONTACT & FAMILY DETAILS */}
            <div className="px-5 sm:px-6 py-4 space-y-4">
              {/* Row 1 (3-Column Grid): Ansar ID, Card/Code No, Mobile Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <DossierInlineField
                  personId={localPerson.id}
                  field="ansarId"
                  label={t.dossier.ansarId}
                  value={localPerson.ansarId}
                  canEdit={editable}
                  isActive={activeField === "ansarId"}
                  onActivate={() => setActiveField("ansarId")}
                  onDeactivate={() =>
                    setActiveField((prev) => (prev === "ansarId" ? null : prev))
                  }
                  onTabNavigate={(dir) => handleTabNavigate("ansarId", dir)}
                  mono
                  uppercase
                  copiedKey={copiedKey}
                  copyId="ansarId"
                  onCopy={handleCopy}
                  onSaved={(_, val) => {
                    applyLocalPatch({ ansarId: val, updatedAt: new Date() });
                    onPersonUpdated();
                  }}
                />

                <DossierInlineField
                  personId={localPerson.id}
                  field="codeNo"
                  label={t.dossier.codeNo}
                  value={localPerson.codeNo}
                  canEdit={editable}
                  isActive={activeField === "codeNo"}
                  onActivate={() => setActiveField("codeNo")}
                  onDeactivate={() =>
                    setActiveField((prev) => (prev === "codeNo" ? null : prev))
                  }
                  onTabNavigate={(dir) => handleTabNavigate("codeNo", dir)}
                  mono
                  uppercase
                  copiedKey={copiedKey}
                  copyId="codeNo"
                  onCopy={handleCopy}
                  onSaved={(_, val) => {
                    applyLocalPatch({ codeNo: val, updatedAt: new Date() });
                    onPersonUpdated();
                  }}
                />

                <DossierInlineField
                  personId={localPerson.id}
                  field="phone"
                  label={t.dossier.phone}
                  value={localPerson.phone}
                  canEdit={editable}
                  isActive={activeField === "phone"}
                  onActivate={() => setActiveField("phone")}
                  onDeactivate={() =>
                    setActiveField((prev) => (prev === "phone" ? null : prev))
                  }
                  onTabNavigate={(dir) => handleTabNavigate("phone", dir)}
                  isPhone
                  copiedKey={copiedKey}
                  copyId="phone"
                  onCopy={handleCopy}
                  onSaved={(_, val) => {
                    applyLocalPatch({ phone: val, updatedAt: new Date() });
                    onPersonUpdated();
                  }}
                />
              </div>

              {/* Row 2 (2-Column Grid): Mother's Name & Father's Name */}
              <div className="pt-3.5 border-t border-border/50 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <DossierInlineField
                  personId={localPerson.id}
                  field="motherName"
                  label={t.dossier.motherName}
                  value={localPerson.motherName}
                  canEdit={editable}
                  isActive={activeField === "motherName"}
                  onActivate={() => setActiveField("motherName")}
                  onDeactivate={() =>
                    setActiveField((prev) =>
                      prev === "motherName" ? null : prev
                    )
                  }
                  onTabNavigate={(dir) => handleTabNavigate("motherName", dir)}
                  quietCopy
                  copiedKey={copiedKey}
                  copyId="motherName"
                  onCopy={handleCopy}
                  onSaved={(_, val) => {
                    applyLocalPatch({ motherName: val, updatedAt: new Date() });
                    onPersonUpdated();
                  }}
                />

                <DossierInlineField
                  personId={localPerson.id}
                  field="fatherName"
                  label={t.dossier.fatherName}
                  value={localPerson.fatherName}
                  canEdit={editable}
                  isActive={activeField === "fatherName"}
                  onActivate={() => setActiveField("fatherName")}
                  onDeactivate={() =>
                    setActiveField((prev) =>
                      prev === "fatherName" ? null : prev
                    )
                  }
                  onTabNavigate={(dir) => handleTabNavigate("fatherName", dir)}
                  quietCopy
                  copiedKey={copiedKey}
                  copyId="fatherName"
                  onCopy={handleCopy}
                  onSaved={(_, val) => {
                    applyLocalPatch({ fatherName: val, updatedAt: new Date() });
                    onPersonUpdated();
                  }}
                />
              </div>
            </div>

            {/* ZONE 2 (BOTTOM): COLLAPSIBLE ORGANIZATIONAL PLACEMENT, BADGE & GROUP ALLOCATION */}
            <Collapsible
              open={isPlacementOpen}
              onOpenChange={setIsPlacementOpen}
              className="bg-muted/25 border-t border-border/70"
            >
              <CollapsibleTrigger
                className="group/placement flex items-center justify-between gap-3 w-full px-5 sm:px-6 py-3 text-left transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring cursor-pointer"
                aria-label={`${t.dossier.roleAndTier} & ${t.dossier.groupRoleHeading}`}
              >
                <div className="flex items-center flex-wrap gap-x-2 gap-y-1 min-w-0 text-xs">
                  <MembersIcon className="size-3.5 text-primary shrink-0" />
                  <span className="font-medium text-foreground truncate">
                    {localPerson.designationNameBn ??
                      (locale === "en" ? "Ansar" : "আনসার")}
                  </span>
                  <span aria-hidden="true" className="text-border">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                    {localPerson.badgeNoOriginal || "—"}
                  </span>
                  {!isTopRole && (
                    <>
                      <span aria-hidden="true" className="text-border">
                        ·
                      </span>
                      <span className="text-muted-foreground truncate">
                        {isLeader
                          ? t.dossier.isGroupLeader
                          : hasActiveGroup && localPerson.activeGroup
                            ? `${t.dossier.leader}: ${localPerson.activeGroup.leaderName}${
                                localPerson.activeGroup.leaderBadge
                                  ? ` (${localPerson.activeGroup.leaderBadge})`
                                  : ""
                              }`
                            : locale === "en"
                              ? "No group"
                              : "গ্রুপ নেই"}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0 text-xs text-muted-foreground">
                  <span className="hidden sm:inline opacity-0 group-hover/placement:opacity-100 group-focus-visible/placement:opacity-100 transition-opacity">
                    {isPlacementOpen
                      ? locale === "en"
                        ? "Hide"
                        : "লুকান"
                      : locale === "en"
                        ? "Edit"
                        : "পরিবর্তন"}
                  </span>
                  <ChevronDownIcon
                    className={cn(
                      "size-4 transition-transform duration-150 motion-reduce:transition-none",
                      isPlacementOpen && "rotate-180"
                    )}
                  />
                </div>
              </CollapsibleTrigger>

              <CollapsibleContent className="px-5 sm:px-6 pb-4 pt-3 border-t border-border/50 space-y-3.5">
                {/* Row 1: Designation Select (Col 1) + Prefixed Badge Inline Input (Col 2) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Col 1: Designation & Badge Category */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-xs font-medium text-muted-foreground leading-[1.55]">
                        {t.dossier.roleAndTier}
                      </span>
                    </div>

                    {editable && designations.length > 0 ? (
                      <DesignationSelect
                        ariaLabel={t.dossier.selectRole}
                        value={localPerson.designationId ?? "none"}
                        onValueChange={handleDesignationSelect}
                        designations={designations}
                        currentPersonId={localPerson.id}
                        disabled={isSavingDesignation}
                        placeholder={t.dossier.selectRole}
                        noRoleLabel={t.dossier.noRole}
                        triggerClassName="bg-background border-border/75 hover:border-border focus-visible:ring-2 focus-visible:ring-primary/15 focus-visible:border-primary"
                      />
                    ) : (
                      <div className="flex items-center justify-between h-9 px-2.5 rounded-md border border-border/60 bg-muted/20 text-sm">
                        <span className="font-medium text-foreground truncate">
                          {localPerson.designationNameBn ?? "আনসার"}
                        </span>
                        <TableMatchedBadgePill
                          label={badgeType}
                          colorType={badgeType}
                        />
                      </div>
                    )}
                  </div>

                  {/* Col 2: Prefixed Badge Inline Field */}
                  <DossierBadgeInlineField
                    personId={localPerson.id}
                    value={localPerson.badgeNoOriginal}
                    canEdit={editable}
                    isActive={activeField === "badgeNoOriginal"}
                    onActivate={() => setActiveField("badgeNoOriginal")}
                    onDeactivate={() =>
                      setActiveField((prev) =>
                        prev === "badgeNoOriginal" ? null : prev
                      )
                    }
                    onTabNavigate={(dir) =>
                      handleTabNavigate("badgeNoOriginal", dir)
                    }
                    badgePrefix={departmentPrefix}
                    warningMessage={
                      warnings.badgeNo
                        ? "এই ব্যাজ নম্বরে ইতিমধ্যে অন্য সক্রিয় আনসার বিদ্যমান।"
                        : null
                    }
                    copiedKey={copiedKey}
                    onCopy={handleCopy}
                    onSaved={(newVal) => {
                      applyLocalPatch({
                        badgeNoOriginal: newVal,
                        updatedAt: new Date(),
                      });
                      onPersonUpdated();
                    }}
                  />
                </div>

                {/* Row 2: Unified Group Assignment, Transfer & Role Bar */}
                {!isTopRole && (
                  <div className="pt-3 border-t border-border/60 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 px-0.5">
                      <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5 leading-[1.55]">
                        <MembersIcon className="size-3.5 text-primary shrink-0" />
                        <span>{t.dossier.groupRoleHeading}</span>
                      </span>
                      {hasActiveGroup && localPerson.activeGroup && (
                        <Link
                          href={`/groups/${localPerson.activeGroup.groupId}`}
                          className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1 shrink-0"
                        >
                          <span>{t.dossier.viewGroupPage}</span>
                          <ExternalLinkIcon className="size-3" />
                        </Link>
                      )}
                    </div>

                    {isLeader ? (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-primary/25 bg-primary/5 px-3 py-2 text-xs">
                        <div className="flex items-center gap-2 font-medium text-foreground">
                          <UserCheckIcon className="size-4 text-primary shrink-0" />
                          <span>
                            {t.dossier.isGroupLeader}
                            {localPerson.badgeNoOriginal
                              ? ` (· ${t.dossier.badgeLabel} ${localPerson.badgeNoOriginal})`
                              : ""}
                          </span>
                        </div>
                        {localPerson.activeGroup && (
                          <Button
                            variant="outline"
                            size="xs"
                            render={
                              <Link
                                href={`/groups/${localPerson.activeGroup.groupId}`}
                              />
                            }
                            nativeButton={false}
                            className="shrink-0"
                          >
                            <ExternalLinkIcon className="size-3 mr-1" />
                            {t.dossier.groupRoster}
                          </Button>
                        )}
                      </div>
                    ) : editable ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        {/* Searchable Group Combobox (Assign or Transfer on select) */}
                        <div className="flex-1 min-w-0">
                          <GroupComboboxSelector
                            value={localPerson.activeGroup?.groupId ?? "none"}
                            onChange={handleGroupComboboxChange}
                            groups={activeGroups}
                            disabled={isGroupMutating}
                            emptyLabel={
                              hasActiveGroup
                                ? t.dossier.removeFromGroup
                                : t.dossier.selectGroupInstant
                            }
                            showEmptyOption={hasActiveGroup}
                          />
                        </div>

                        {/* Member Role Selector & Remove Action when in an active group */}
                        {hasActiveGroup && localPerson.activeGroup && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Select
                              value={localPerson.activeGroup.role}
                              onValueChange={handleRoleChange}
                              disabled={isRoleMutating || isGroupMutating}
                            >
                              <SelectTrigger
                                aria-label={t.dossier.groupRoleHeading}
                                className="flex-1 sm:w-44 h-9 text-xs bg-background border-border/75 hover:border-border focus-visible:ring-2 focus-visible:ring-primary/15 focus-visible:border-primary"
                              >
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="regular_member">
                                  {t.dossier.regularMember}
                                </SelectItem>
                                <SelectItem value="assistant_group_leader">
                                  {t.dossier.asstGroupLeader}
                                </SelectItem>
                              </SelectContent>
                            </Select>

                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => setRemoveDialogOpen(true)}
                              disabled={isGroupMutating}
                              aria-label={t.dossier.removeMember}
                              title={t.dossier.removeMember}
                              className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                            >
                              <UserInactiveIcon className="size-4" />
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : hasActiveGroup && localPerson.activeGroup ? (
                      <div className="flex items-center justify-between gap-2 rounded-md border border-border/70 bg-background/60 px-3 py-2 text-xs">
                        <span className="font-medium text-foreground truncate">
                          {t.dossier.leader}:{" "}
                          {localPerson.activeGroup.leaderName}{" "}
                          {localPerson.activeGroup.leaderBadge
                            ? `(${localPerson.activeGroup.leaderBadge})`
                            : ""}
                        </span>
                        <Badge
                          variant="secondary"
                          className="text-xs font-normal"
                        >
                          {localPerson.activeGroup.role ===
                          "assistant_group_leader"
                            ? t.dossier.asstGroupLeader
                            : t.dossier.regularMember}
                        </Badge>
                      </div>
                    ) : (
                      <div className="flex items-center h-9 px-3 rounded-md border border-border/60 bg-muted/20 text-xs text-muted-foreground">
                        {t.dossier.notInActiveGroup}
                      </div>
                    )}
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
          </div>

          {/* --- MODAL FOOTER: AUDIT TIMESTAMPS & ARCHIVE / CLOSE ACTIONS --- */}
          <div className="shrink-0 px-5 sm:px-6 py-3 border-t border-border/80 bg-muted/20 flex flex-wrap items-center justify-between gap-3">
            {/* Left: Quiet Locale-Aware Registration & Update Timestamps */}
            <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-muted-foreground leading-[1.55]">
              <span>
                {t.dossier.registeredAt}:{" "}
                <strong className="font-medium tabular-nums text-foreground">
                  {new Date(localPerson.createdAt).toLocaleDateString(
                    locale === "en" ? "en-US" : "bn-BD",
                    {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    }
                  )}
                </strong>
              </span>
              <span aria-hidden="true" className="text-border">
                ·
              </span>
              <span>
                {t.dossier.lastUpdatedAt}:{" "}
                <strong className="font-medium tabular-nums text-foreground">
                  {new Date(localPerson.updatedAt).toLocaleDateString(
                    locale === "en" ? "en-US" : "bn-BD",
                    {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    }
                  )}
                </strong>
              </span>
            </div>

            {/* Right: ArchiveIcon/Restore & Close */}
            <div className="flex items-center gap-2 ml-auto">
              {canArchive && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setArchiveDialogOpen(true)}
                  className={cn(
                    "h-8 text-xs gap-1.5",
                    isArchived
                      ? "text-foreground hover:bg-muted"
                      : "text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  )}
                >
                  {isArchived ? (
                    <>
                      <RefreshIcon className="size-3.5" />
                      {t.dossier.activate}
                    </>
                  ) : (
                    <>
                      <ArchiveIcon className="size-3.5" />
                      {t.dossier.archive}
                    </>
                  )}
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                className="h-8 px-4 text-xs font-medium"
              >
                {t.dossier.close}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Remove from Group Confirmation Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.dossier.removeConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.dossier.removeConfirmDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isGroupMutating}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleRemoveMembership();
              }}
              disabled={isGroupMutating}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isGroupMutating ? t.dossier.removing : t.dossier.removeAction}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ArchiveIcon / Restore Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isArchived ? t.dossier.restoreConfirmTitle : t.dossier.archiveConfirmTitle}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isArchived
                ? t.dossier.restoreConfirmDesc
                : t.dossier.archiveConfirmDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isArchiving}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleToggleArchive();
              }}
              disabled={isArchiving}
              className={
                isArchived
                  ? undefined
                  : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
              }
            >
              {isArchiving
                ? t.dossier.archiving
                : isArchived
                  ? t.dossier.activate
                  : t.dossier.archive}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
