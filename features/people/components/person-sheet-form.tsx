"use client";

import { useState, useRef, useEffect } from "react";
import { useI18n } from "@/lib/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ErrorCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  SpinnerIcon,
  MembersIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  createPersonAction,
  getDuplicateWarningsAction,
  updatePersonAction,
} from "../actions/people-actions";
import { toast } from "sonner";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import {
  formatAlphanumericCode,
  normalizeAlphanumericCodeOrNull,
} from "@/domain/people/code-formatter";
import { DesignationSelect } from "@/features/designations/components/designation-select";
import type { DesignationOption } from "@/domain/designations/singleton";
import { PrefixedBadgeInput } from "@/components/shared/prefixed-badge-input";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { cn } from "@/lib/utils";
import type { PersonItem, GroupOptionSummary } from "./person-panel";

export type { DesignationOption };

export interface PersonSheetFormProps {
  person: PersonItem | null;
  designations: DesignationOption[];
  activeGroups?: GroupOptionSummary[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  departmentPrefix?: string;
}

interface FormInnerProps {
  person: PersonItem | null;
  designations: DesignationOption[];
  activeGroups?: GroupOptionSummary[];
  onCancel: () => void;
  onSuccess: () => void;
  departmentPrefix?: string;
  sessionAddedCount?: number;
  onIncrementSessionCount?: () => void;
}

/**
 * Improved searchable group selector with live filtering and badge indicators.
 */
export function GroupComboboxSelector({
  value,
  onChange,
  groups,
  disabled,
  emptyLabel,
  showEmptyOption = true,
}: {
  value: string;
  onChange: (val: string) => void;
  groups: GroupOptionSummary[];
  disabled?: boolean;
  emptyLabel?: string;
  showEmptyOption?: boolean;
}) {
  const { t } = useI18n();
  const resolvedEmptyLabel = emptyLabel ?? t.personForm.noGroupLater;
  const [open, setOpen] = useState(false);
  const selectedGroup = groups.find((g) => g.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-label={t.personForm.selectGroupAria}
            disabled={disabled}
            className="w-full justify-between h-9 px-3 text-base sm:text-sm font-normal text-left bg-card hover:bg-muted/30 motion-safe:active:scale-[0.98] transition-[color,background-color,border-color,transform] focus-visible:ring-2 focus-visible:ring-ring min-w-0"
          >
            {value !== "none" && selectedGroup ? (
              <span className="flex items-center gap-2 truncate min-w-0">
                <MembersIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium text-foreground truncate">
                  {t.personForm.leaderPrefix} {selectedGroup.leaderName}
                </span>
                {selectedGroup.leaderBadge && (
                  <Badge
                    variant="outline"
                    className="font-mono tabular-nums text-xs px-1.5 py-0 h-5 bg-muted/40 shrink-0 font-medium"
                  >
                    {t.personForm.badgePrefix} {selectedGroup.leaderBadge}
                  </Badge>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground flex items-center gap-2 truncate min-w-0">
                <MembersIcon className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                <span className="truncate">{resolvedEmptyLabel}</span>
              </span>
            )}
            <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent
        className="w-[--anchor-width] min-w-[280px] p-0 shadow-lg border border-border"
        align="start"
      >
        <Command>
          <CommandInput
            placeholder={t.personForm.searchGroupPlaceholder}
            className="h-9 text-base sm:text-sm"
          />
          <CommandList className="max-h-56">
            <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
              {t.personForm.noGroupFound}
            </CommandEmpty>
            <CommandGroup>
              {showEmptyOption && (
                <CommandItem
                  value={`none ${resolvedEmptyLabel}`}
                  onSelect={() => {
                    onChange("none");
                    setOpen(false);
                  }}
                  className="flex items-center justify-between py-2 px-3 cursor-pointer text-xs sm:text-sm"
                >
                  <span className="text-muted-foreground">
                    {resolvedEmptyLabel}
                  </span>
                  {value === "none" && (
                    <CheckIcon className="h-4 w-4 text-primary shrink-0" />
                  )}
                </CommandItem>
              )}
              {groups.map((g) => {
                const isSelected = g.id === value;
                return (
                  <CommandItem
                    key={g.id}
                    value={`${g.leaderName} ${g.leaderBadge ?? ""} ${g.id}`}
                    onSelect={() => {
                      onChange(g.id);
                      setOpen(false);
                    }}
                    className="flex items-center justify-between py-2 px-3 cursor-pointer text-xs sm:text-sm"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <span className="font-medium text-foreground truncate">
                        {g.leaderName}
                      </span>
                      {g.leaderBadge && (
                        <Badge
                          variant="outline"
                          className="font-mono tabular-nums text-xs px-1.5 py-0 h-5 bg-muted/30 shrink-0 font-medium"
                        >
                          {t.personForm.badgePrefix} {g.leaderBadge}
                        </Badge>
                      )}
                    </div>
                    {isSelected && (
                      <CheckIcon className="h-4 w-4 text-primary shrink-0" />
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function PersonFormInner({
  person,
  designations,
  activeGroups = [],
  onCancel,
  onSuccess,
  departmentPrefix = "১৬/",
  sessionAddedCount = 0,
  onIncrementSessionCount,
}: FormInnerProps) {
  const isEditing = Boolean(person);
  const { t } = useI18n();

  // Continuous / Bulk entry state
  const [keepOpen, setKeepOpen] = useState(false);
  const fullNameInputRef = useRef<HTMLInputElement>(null);

  // Identity block state
  const [fullName, setFullName] = useState(person?.fullName ?? "");
  const [ansarId, setAnsarId] = useState(person?.ansarId ?? "");
  const [codeNo, setCodeNo] = useState(person?.codeNo ?? "");
  const [phone, setPhone] = useState(person?.phone ?? "");
  const [motherName, setMotherName] = useState(person?.motherName ?? "");
  const [fatherName, setFatherName] = useState(person?.fatherName ?? "");

  // Administrative / Deployment block state
  const [placementOpen, setPlacementOpen] = useState(false);
  const [badgeNoOriginal, setBadgeNoOriginal] = useState(person?.badgeNoOriginal ?? "");
  const [designationId, setDesignationId] = useState<string>(person?.designationId ?? "none");
  const [groupId, setGroupId] = useState<string>("none");

  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Non-blocking duplicate warnings state
  const [warnings, setWarnings] = useState<{
    ansarId?: boolean;
    badgeNo?: boolean;
  }>({});

  const selectedDesignation = designations.find((d) => d.id === designationId);
  const isTopRole =
    selectedDesignation?.category === "deputy_head" ||
    selectedDesignation?.category === "assistant_deputy_head";

  const handleDesignationChange = (val: string | null) => {
    const nextDesId = val ?? "none";
    setDesignationId(nextDesId);
    const chosen = designations.find((d) => d.id === nextDesId);
    if (
      chosen?.category === "deputy_head" ||
      chosen?.category === "assistant_deputy_head"
    ) {
      setGroupId("none");
    }
  };

  // Live duplicate warning check on blur
  async function triggerWarningCheck() {
    try {
      const res = await getDuplicateWarningsAction({
        ansarId: ansarId.trim() || undefined,
        badgeNo: badgeNoOriginal.trim() || undefined,
        excludePersonId: person?.id,
      });
      setWarnings({
        ansarId: res.hasDuplicateAnsarId,
        badgeNo: res.hasDuplicateBadgeNo,
      });
    } catch {
      // Ignore background warning check failure
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    if (!fullName.trim() || fullName.trim().length < 2) {
      setServerError(t.personForm.nameRequiredError);
      return;
    }

    if (!ansarId.trim()) {
      setServerError(t.personForm.ansarIdRequiredError);
      return;
    }

    setLoading(true);

    try {
      const payload = {
        fullName: fullName.trim(),
        ansarId: formatAlphanumericCode(ansarId),
        codeNo: normalizeAlphanumericCodeOrNull(codeNo),
        phone: phone.trim() || null,
        badgeNoOriginal: badgeNoOriginal.trim() || null,
        fatherName: fatherName.trim() || null,
        motherName: motherName.trim() || null,
        designationId: designationId === "none" ? null : designationId,
      };

      if (isEditing && person) {
        await updatePersonAction({
          ...payload,
          id: person.id,
        });
        toast.success(t.personForm.updatedToast);
        onSuccess();
        onCancel();
      } else {
        await createPersonAction({
          ...payload,
          groupId: isTopRole || groupId === "none" ? null : groupId,
        });
        toast.success(t.personForm.createdToast);

        if (keepOpen) {
          onSuccess();
          onIncrementSessionCount?.();
          // Reset personal identity fields while preserving role/group deployment context
          setFullName("");
          setAnsarId("");
          setCodeNo("");
          setPhone("");
          setFatherName("");
          setMotherName("");
          setBadgeNoOriginal("");
          setServerError(null);
          setWarnings({});

          // Focus back on Full Name for seamless keyboard-only bulk entry
          setTimeout(() => {
            fullNameInputRef.current?.focus();
          }, 50);
        } else {
          onSuccess();
          onCancel();
        }
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
    >
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
        {serverError && (
          <Alert variant="destructive" className="py-2.5">
            <ErrorCircleIcon className="h-4 w-4" />
            <AlertDescription className="text-xs sm:text-sm font-medium">
              {serverError}
            </AlertDescription>
          </Alert>
        )}

        {/* --- SECTION 1: PERSONAL IDENTITY & PRIORITY ATTRIBUTES --- */}
        <div className="space-y-4">
          {/* Priority 1: Full Name (Spans full width for prominence) */}
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-xs sm:text-sm font-semibold">
              {t.personForm.nameLabel} <span className="text-destructive">*</span>
            </Label>
            <Input
              ref={fullNameInputRef}
              id="fullName"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.personForm.namePlaceholder}
              required
              autoFocus
              disabled={loading}
              className="h-9 text-base sm:text-sm"
              autoComplete="name"
            />
          </div>

          {/* Priority 2, 3 & 4: Joint [Ansar ID | Code No.] + Mobile No. */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
            <div className="sm:col-span-7 space-y-1.5">
              <div className="grid grid-cols-[1.55fr_1fr] items-center">
                <Label htmlFor="ansarId" className="text-xs sm:text-sm font-semibold">
                  {t.personForm.ansarIdLabel}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Label
                  htmlFor="codeNo"
                  className="text-xs sm:text-sm font-semibold pl-3 text-muted-foreground"
                >
                  {t.personForm.codeNoLabel}
                </Label>
              </div>
              <div
                role="group"
                aria-label={t.personForm.ansarIdAndCodeAria}
                className={cn(
                  "flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-card overflow-hidden transition-[color,border-color,box-shadow] duration-150 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30",
                  warnings.ansarId &&
                    "border-destructive/70 focus-within:border-destructive focus-within:ring-destructive/20",
                  loading && "opacity-50 pointer-events-none cursor-not-allowed"
                )}
              >
                <Input
                  id="ansarId"
                  value={ansarId}
                  onChange={(e) => setAnsarId(formatAlphanumericCode(e.target.value))}
                  onBlur={triggerWarningCheck}
                  placeholder={t.personForm.ansarIdPlaceholder}
                  className="flex-[1.55] min-w-0 h-full border-0 rounded-none bg-transparent px-3 shadow-none uppercase placeholder:normal-case tabular-nums font-sans text-base sm:text-sm focus-visible:ring-0 focus-visible:border-transparent"
                  required
                  disabled={loading}
                  autoCapitalize="characters"
                  spellCheck={false}
                />
                <span
                  aria-hidden="true"
                  className="w-px self-stretch bg-border shrink-0"
                />
                <Input
                  id="codeNo"
                  value={codeNo}
                  onChange={(e) => setCodeNo(formatAlphanumericCode(e.target.value))}
                  placeholder={t.personForm.codeNoPlaceholder}
                  className="flex-1 min-w-0 h-full border-0 rounded-none bg-muted/25 focus-visible:bg-card px-3 shadow-none uppercase placeholder:normal-case tabular-nums font-sans text-base sm:text-sm transition-colors duration-150 focus-visible:ring-0 focus-visible:border-transparent"
                  disabled={loading}
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </div>
              {warnings.ansarId && (
                <p
                  className="text-xs text-destructive flex items-center gap-1 leading-relaxed"
                  aria-live="polite"
                >
                  <ErrorCircleIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>{t.personForm.duplicateAnsarIdWarning}</span>
                </p>
              )}
            </div>

            <div className="sm:col-span-5 space-y-1.5">
              <Label htmlFor="phone" className="text-xs sm:text-sm font-semibold">
                {t.personForm.phoneLabel}
              </Label>
              <Input
                id="phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(e) => setPhone(formatBangladeshiPhone(e.target.value))}
                placeholder={t.personForm.phonePlaceholder}
                className="h-9 tabular-nums text-base sm:text-sm"
                disabled={loading}
                autoComplete="tel"
              />
            </div>
          </div>

          {/* Priority 5 & 6: Mother Name (First) & Father Name (Second) (2-column grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="motherName" className="text-xs sm:text-sm font-semibold">
                {t.personForm.motherNameLabel}
              </Label>
              <Input
                id="motherName"
                value={motherName}
                onChange={(e) => setMotherName(e.target.value)}
                placeholder={t.personForm.motherNamePlaceholder}
                disabled={loading}
                className="h-9 text-base sm:text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="fatherName" className="text-xs sm:text-sm font-semibold">
                {t.personForm.fatherNameLabel}
              </Label>
              <Input
                id="fatherName"
                value={fatherName}
                onChange={(e) => setFatherName(e.target.value)}
                placeholder={t.personForm.fatherNamePlaceholder}
                disabled={loading}
                className="h-9 text-base sm:text-sm"
              />
            </div>
          </div>
        </div>

        {/* --- SECTION 2: ADMINISTRATIVE PLACEMENT & GROUP ASSIGNMENT --- */}
        <Collapsible
          open={placementOpen}
          onOpenChange={setPlacementOpen}
          className="pt-4 border-t border-border"
        >
          <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 rounded-md py-1 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer">
            <span className="text-xs font-semibold text-foreground/80 group-hover:text-foreground transition-colors">
              {t.personForm.orgSection}
            </span>
            <span className="flex items-center gap-2 shrink-0">
              {!placementOpen &&
                (designationId !== "none" ||
                  badgeNoOriginal.trim() !== "" ||
                  groupId !== "none") && (
                  <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                )}
              <ChevronDownIcon
                aria-hidden="true"
                className={cn(
                  "h-4 w-4 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none group-hover:text-foreground",
                  placementOpen && "rotate-180"
                )}
              />
            </span>
          </CollapsibleTrigger>

          <CollapsibleContent keepMounted className="pt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Designation */}
              <div className="space-y-1.5">
                <Label htmlFor="designation" className="text-xs sm:text-sm font-semibold">
                  {t.personForm.designationOptional}
                </Label>
                <DesignationSelect
                  id="designation"
                  value={designationId}
                  onValueChange={handleDesignationChange}
                  designations={designations}
                  currentPersonId={person?.id ?? null}
                  disabled={loading}
                  placeholder={t.dossier.selectRole}
                  noRoleLabel={t.dossier.noRole}
                />
              </div>

              {/* Badge Number */}
              <div className="space-y-1.5">
                <Label htmlFor="badgeNo" className="text-xs sm:text-sm font-semibold">
                  {t.personForm.badgeNoManual}
                </Label>
                <PrefixedBadgeInput
                  id="badgeNo"
                  value={badgeNoOriginal}
                  onChange={setBadgeNoOriginal}
                  prefix={departmentPrefix}
                  onBlur={triggerWarningCheck}
                  placeholder="১"
                  disabled={loading}
                />
                {warnings.badgeNo && (
                  <p
                    className="text-xs text-[var(--status-warning)] flex items-center gap-1 leading-snug"
                    aria-live="polite"
                  >
                    <ErrorCircleIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.people.badgeWarning}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Group Assignment (Searchable Combobox) */}
            {!isEditing && !isTopRole && activeGroups && activeGroups.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="groupId" className="text-xs sm:text-sm font-semibold">
                  {t.personForm.groupOptional}
                </Label>
                <GroupComboboxSelector
                  value={groupId}
                  onChange={setGroupId}
                  groups={activeGroups}
                  disabled={loading}
                />
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t.personForm.groupOptionalHelp}
                </p>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>
      </div>

      {/* --- STICKY FOOTER: EXPLICIT ACTIONS --- */}
      <div className="shrink-0 px-6 py-3.5 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {!isEditing ? (
          <div className="flex items-center gap-2 select-none">
            <Switch
              id="continuous-entry-mode"
              checked={keepOpen}
              onCheckedChange={setKeepOpen}
              disabled={loading}
              size="sm"
            />
            <Label
              htmlFor="continuous-entry-mode"
              className="text-xs font-medium cursor-pointer text-muted-foreground hover:text-foreground transition-colors"
            >
              {t.personForm.addAnotherAfterSave}
            </Label>
          </div>
        ) : (
          <div />
        )}
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={loading}
            className="flex-1 sm:flex-initial sm:min-w-24"
          >
            {sessionAddedCount > 0 ? t.personForm.doneButton : t.personForm.cancel}
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-initial sm:min-w-28"
          >
            {loading ? (
              <span className="flex items-center gap-1.5">
                <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
                {t.personForm.saving}
              </span>
            ) : isEditing ? (
              t.personForm.updateButton
            ) : keepOpen ? (
              t.personForm.saveAndNext
            ) : (
              t.personForm.addButton
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}

/**
 * Centered Registration & Edit Dialog Modal.
 *
 * Invariant: Clicking outside will NOT close the modal. Only explicit "বাতিল"
 * (Cancel) button action or programmatic completion closes it, safeguarding
 * the operator against uncommitted data loss.
 */
export function PersonSheetForm({
  person,
  designations,
  activeGroups,
  open,
  onOpenChange,
  onSuccess,
  departmentPrefix = "১৬/",
}: PersonSheetFormProps) {
  const isEditing = Boolean(person);
  const { t, locale } = useI18n();
  const [sessionAddedCount, setSessionAddedCount] = useState(0);

  useEffect(() => {
    if (!open) {
      setSessionAddedCount(0);
    }
  }, [open]);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen, eventDetails) => {
        // Prevent accidental closing on backdrop / outside clicks
        if (!nextOpen && (eventDetails as { reason?: string } | undefined)?.reason === "outsidePress") {
          return;
        }
        onOpenChange(nextOpen);
      }}
      disablePointerDismissal={true}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full sm:max-w-2xl max-h-[92vh] p-0 flex flex-col gap-0 overflow-hidden border border-border bg-card rounded-lg"
      >
        <DialogHeader className="px-6 py-4 border-b border-border bg-card text-left shrink-0">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-lg font-bold text-foreground font-heading text-balance">
              {isEditing ? t.personForm.titleEdit : t.personForm.titleAdd}
            </DialogTitle>
            {!isEditing && sessionAddedCount > 0 && (
              <Badge
                variant="secondary"
                className="text-xs font-mono tabular-nums px-2.5 py-0.5 border border-primary/20 bg-primary/10 text-primary shrink-0"
              >
                {t.personForm.sessionAddedPrefix}{" "}
                {locale === "bn" ? enToBnDigits(sessionAddedCount) : sessionAddedCount}
                {t.personForm.sessionAddedSuffix ? ` ${t.personForm.sessionAddedSuffix}` : ""}
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-1 leading-relaxed text-pretty">
            {t.personForm.desc}
          </DialogDescription>
        </DialogHeader>

        {open && (
          <PersonFormInner
            key={person?.id ?? "new"}
            person={person}
            designations={designations}
            activeGroups={activeGroups}
            departmentPrefix={departmentPrefix}
            sessionAddedCount={sessionAddedCount}
            onIncrementSessionCount={() => setSessionAddedCount((c) => c + 1)}
            onCancel={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// Alias export for progressive naming clarity
export const PersonModalForm = PersonSheetForm;
