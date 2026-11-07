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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertCircle,
  Check,
  ChevronsUpDown,
  Loader2,
  Users,
} from "lucide-react";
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
import { PrefixedBadgeInput } from "@/components/shared/prefixed-badge-input";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { cn } from "@/lib/utils";
import type { PersonItem, GroupOptionSummary } from "./person-panel";

export interface DesignationOption {
  id: string;
  nameBn: string;
  category: string;
  badgeTypeLabel: string;
}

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
  emptyLabel = "কোনো গ্রুপ নয় (পরে বণ্টন করা যাবে)",
  showEmptyOption = true,
}: {
  value: string;
  onChange: (val: string) => void;
  groups: GroupOptionSummary[];
  disabled?: boolean;
  emptyLabel?: string;
  showEmptyOption?: boolean;
}) {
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
            aria-label="গ্রুপ নির্বাচন করুন"
            disabled={disabled}
            className="w-full justify-between h-9 px-3 text-base sm:text-sm font-normal text-left bg-background hover:bg-muted/30 active:scale-[0.98] transition-transform focus-visible:ring-2 focus-visible:ring-ring min-w-0"
          >
            {value !== "none" && selectedGroup ? (
              <span className="flex items-center gap-2 truncate min-w-0">
                <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium text-foreground truncate">
                  লিডার: {selectedGroup.leaderName}
                </span>
                {selectedGroup.leaderBadge && (
                  <Badge
                    variant="outline"
                    className="font-mono tabular-nums text-[11px] px-1.5 py-0 h-4.5 bg-muted/40 shrink-0 font-medium"
                  >
                    ব্যাজ {selectedGroup.leaderBadge}
                  </Badge>
                )}
              </span>
            ) : (
              <span className="text-muted-foreground flex items-center gap-2 truncate min-w-0">
                <Users className="h-4 w-4 text-muted-foreground/60 shrink-0" />
                <span className="truncate">{emptyLabel}</span>
              </span>
            )}
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        }
      />
      <PopoverContent
        className="w-[--anchor-width] min-w-[280px] p-0 shadow-lg border border-border"
        align="start"
      >
        <Command>
          <CommandInput
            placeholder="লিডারের নাম বা ব্যাজ দিয়ে খুঁজুন..."
            className="h-9 text-base sm:text-sm"
          />
          <CommandList className="max-h-56">
            <CommandEmpty className="py-4 text-center text-xs text-muted-foreground">
              কোনো গ্রুপ পাওয়া যায়নি
            </CommandEmpty>
            <CommandGroup>
              {showEmptyOption && (
                <CommandItem
                  value={`none ${emptyLabel}`}
                  onSelect={() => {
                    onChange("none");
                    setOpen(false);
                  }}
                  className="flex items-center justify-between py-2 px-3 cursor-pointer text-xs sm:text-sm"
                >
                  <span className="text-muted-foreground">
                    {emptyLabel}
                  </span>
                  {value === "none" && (
                    <Check className="h-4 w-4 text-primary shrink-0" />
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
                          className="font-mono tabular-nums text-[10px] px-1.5 py-0 h-4 bg-muted/30 shrink-0 font-medium"
                        >
                          ব্যাজ {g.leaderBadge}
                        </Badge>
                      )}
                    </div>
                    {isSelected && (
                      <Check className="h-4 w-4 text-primary shrink-0" />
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
      setServerError("নাম আবশ্যক এবং কমপক্ষে ২ অক্ষরের হতে হবে।");
      return;
    }

    if (!ansarId.trim()) {
      setServerError("আনসার আইডি আবশ্যক।");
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
        toast.success("আনসারের তথ্য সফলভাবে আপডেট করা হয়েছে");
        onSuccess();
        onCancel();
      } else {
        await createPersonAction({
          ...payload,
          groupId: isTopRole || groupId === "none" ? null : groupId,
        });
        toast.success("নতুন আনসার সফলভাবে নিবন্ধিত হয়েছে");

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
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {serverError && (
          <Alert variant="destructive" className="py-2.5">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription className="text-xs sm:text-sm font-medium">
              {serverError}
            </AlertDescription>
          </Alert>
        )}

        {/* --- SECTION 1: PERSONAL IDENTITY & PRIORITY ATTRIBUTES --- */}
        <div className="space-y-3.5">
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

          {/* Priority 2 & 3: Ansar ID & Code No (Paired 2-column grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <Label htmlFor="ansarId" className="text-xs sm:text-sm font-semibold">
                {t.personForm.ansarIdLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="ansarId"
                value={ansarId}
                onChange={(e) => setAnsarId(formatAlphanumericCode(e.target.value))}
                onBlur={triggerWarningCheck}
                placeholder={t.personForm.ansarIdPlaceholder}
                className="h-9 uppercase tabular-nums font-sans text-base sm:text-sm"
                required
                disabled={loading}
                autoCapitalize="characters"
                spellCheck={false}
              />
              {warnings.ansarId && (
                <p
                  className="text-xs text-destructive flex items-center gap-1 leading-relaxed mt-1"
                  aria-live="polite"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>এই আনসার আইডিটি ইতিমধ্যে নিবন্ধিত রয়েছে।</span>
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="codeNo" className="text-xs sm:text-sm font-semibold">
                {t.personForm.codeNoLabel}
              </Label>
              <Input
                id="codeNo"
                value={codeNo}
                onChange={(e) => setCodeNo(formatAlphanumericCode(e.target.value))}
                placeholder={t.personForm.codeNoPlaceholder}
                className="h-9 uppercase tabular-nums font-sans text-base sm:text-sm"
                disabled={loading}
                autoCapitalize="characters"
                spellCheck={false}
              />
            </div>
          </div>

          {/* Priority 4: Mobile Number (Paired row) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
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
        <div className="pt-3 border-t border-border space-y-3.5">
          <div className="text-xs font-semibold text-muted-foreground">
            {t.personForm.orgSection}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Designation */}
            <div className="space-y-1.5">
              <Label htmlFor="designation" className="text-xs sm:text-sm font-semibold">
                {t.personForm.designationOptional}
              </Label>
              <Select
                value={designationId}
                onValueChange={handleDesignationChange}
                disabled={loading}
              >
                <SelectTrigger id="designation" className="w-full h-9 text-base sm:text-sm">
                  <SelectValue placeholder={t.dossier.selectRole}>
                    {(val: string) => {
                      if (!val || val === "none") {
                        return (
                          <span className="flex items-center gap-2">
                            <span>{t.dossier.noRole}</span>
                            <span
                              className={cn(
                                "inline-flex items-center justify-center rounded px-2.5 py-0.5 text-xs font-semibold select-none shrink-0",
                                getBadgeColorClass("লাল")
                              )}
                            >
                              লাল
                            </span>
                          </span>
                        );
                      }
                      const found = designations.find((d) => d.id === val);
                      if (!found) return t.dossier.selectRole;
                      return (
                        <span className="flex items-center gap-2">
                          <span>{found.nameBn}</span>
                          <span
                            className={cn(
                              "inline-flex items-center justify-center rounded px-2.5 py-0.5 text-xs font-semibold select-none shrink-0",
                              getBadgeColorClass(found.badgeTypeLabel)
                            )}
                          >
                            {found.badgeTypeLabel}
                          </span>
                        </span>
                      );
                    }}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent className="border border-border shadow-lg">
                  <SelectItem value="none">
                    <div className="flex items-center justify-between w-full gap-3">
                      <span>{t.dossier.noRole}</span>
                      <span
                        className={cn(
                          "inline-flex items-center justify-center rounded px-2.5 py-0.5 text-xs font-semibold select-none shrink-0",
                          getBadgeColorClass("লাল")
                        )}
                      >
                        লাল
                      </span>
                    </div>
                  </SelectItem>
                  {designations.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      <div className="flex items-center justify-between w-full gap-3">
                        <span>{d.nameBn}</span>
                        <span
                          className={cn(
                            "inline-flex items-center justify-center rounded px-2.5 py-0.5 text-xs font-semibold select-none shrink-0",
                            getBadgeColorClass(d.badgeTypeLabel)
                          )}
                        >
                          {d.badgeTypeLabel}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                  className="text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1 leading-snug"
                  aria-live="polite"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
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
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {t.personForm.groupOptionalHelp}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* --- STICKY FOOTER: EXPLICIT ACTIONS --- */}
      <div className="shrink-0 px-4 sm:px-6 py-3 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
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
              সংরক্ষণের পর আরেকটি যোগ করুন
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
            className="flex-1 sm:flex-initial sm:min-w-24 text-xs sm:text-sm active:scale-[0.96] transition-transform"
          >
            {sessionAddedCount > 0 ? "সম্পন্ন" : t.personForm.cancel}
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="flex-1 sm:flex-initial sm:min-w-28 text-xs sm:text-sm bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.96] transition-transform"
          >
            {loading ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t.personForm.saving}
              </span>
            ) : isEditing ? (
              t.personForm.updateButton
            ) : keepOpen ? (
              "সংরক্ষণ ও পরবর্তী"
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
  const { t } = useI18n();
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
        if (!nextOpen && (eventDetails as any)?.reason === "outsidePress") {
          return;
        }
        onOpenChange(nextOpen);
      }}
      disablePointerDismissal={true}
    >
      <DialogContent
        showCloseButton={false}
        className="w-full sm:max-w-2xl max-h-[92vh] p-0 flex flex-col gap-0 overflow-hidden border border-border bg-card shadow-2xl rounded-lg sm:rounded-xl"
      >
        <DialogHeader className="px-6 py-4 border-b border-border bg-muted/15 text-left shrink-0">
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-lg font-bold text-foreground font-heading">
              {isEditing ? t.personForm.titleEdit : t.personForm.titleAdd}
            </DialogTitle>
            {!isEditing && sessionAddedCount > 0 && (
              <Badge
                variant="secondary"
                className="text-xs font-mono tabular-nums px-2.5 py-0.5 border border-primary/20 bg-primary/10 text-primary shrink-0"
              >
                এই সেশনে যোগ হয়েছে: {enToBnDigits(sessionAddedCount)} জন
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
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
