"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  FileDownloadIcon,
  SaveIcon,
  SearchIcon,
  SpinnerIcon,
  UserRemoveIcon,
} from "@/lib/icons";
import { cn } from "@/lib/utils";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { formatAlphanumericCode } from "@/domain/people/code-formatter";
import { AlphanumericCodeInput } from "@/components/shared/alphanumeric-code-input";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { bulkAssignPeopleBadgesAction } from "@/features/people/actions/people-actions";
import {
  addMembersToGroupAction,
  setAssistantGroupLeaderAction,
  updateGroupLeaderAction,
} from "@/features/groups/actions/group-actions";
import {
  assignDeputyHeadAction,
  quickUpdateIssuePersonFieldAction,
  removeDeputyFromGroupAction,
} from "../actions/issues-actions";
import type {
  ActiveGroupChoice,
  IssueCategoryCode,
  IssuePersonItem,
  IssuesWorkbenchPayload,
} from "../types";

export interface IssueCategoryFixerProps {
  category: IssueCategoryCode;
  data: IssuesWorkbenchPayload;
  isEn: boolean;
  mode?: "full" | "compact";
  onResolved: () => Promise<void> | void;
  nextCategoryLabel?: string;
  onNextCategory?: () => void;
}

function formatGroupOption(g: ActiveGroupChoice, isEn: boolean): string {
  const badge = g.leaderBadgeNo ? ` (${g.leaderBadgeNo})` : "";
  const count = isEn
    ? `${g.memberCount} members`
    : `${enToBnDigits(g.memberCount)} জন`;
  return `${g.name}${badge} — ${count}`;
}

export function IssueCategoryFixer({
  category,
  data,
  isEn,
  mode = "full",
  onResolved,
  nextCategoryLabel,
  onNextCategory,
}: IssueCategoryFixerProps) {
  const fmt = (val: number | string) => (isEn ? String(val) : enToBnDigits(val));
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isBulkBusy, setIsBulkBusy] = useState(false);

  // Per-row input drafts (personId -> string value)
  const [fieldDrafts, setFieldDrafts] = useState<Record<string, string>>({});
  // Per-row group/member/leader selections
  const [rowSelections, setRowSelections] = useState<Record<string, string>>({});
  // Multi-select checkboxes for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkGroupId, setBulkGroupId] = useState<string>("");
  const [deputyCandidateId, setDeputyCandidateId] = useState<string>("");

  const inputRefs = useRef<Map<string, HTMLInputElement>>(new Map());

  const { permissions, options, summary, items } = data;
  const isCompact = mode === "compact";

  const focusNextInput = (orderedIds: string[], currentId: string) => {
    const idx = orderedIds.indexOf(currentId);
    if (idx === -1) return;
    const nextId = orderedIds[idx + 1];
    if (!nextId) return;
    requestAnimationFrame(() => {
      const el = inputRefs.current.get(nextId);
      if (el) {
        el.focus();
        el.select();
      }
    });
  };

  // --- Shared inline text-field fixer (Missing Badge / Phone / Ansar ID / Parent Names) ---
  const handleQuickFieldSave = async (
    person: IssuePersonItem,
    field: "badgeNoOriginal" | "phone" | "ansarId" | "fatherName" | "motherName",
    overrideValue?: string,
    orderedIds?: string[]
  ) => {
    const rawVal = (overrideValue ?? fieldDrafts[person.id] ?? "").trim();
    const val =
      field === "phone"
        ? formatBangladeshiPhone(rawVal)
        : field === "ansarId"
          ? formatAlphanumericCode(rawVal)
          : rawVal;
    if (!val) {
      toast.error(isEn ? "Enter a value first" : "আগে একটি মান লিখুন");
      return;
    }
    setBusyId(person.id);
    try {
      const res = await quickUpdateIssuePersonFieldAction({
        personId: person.id,
        field,
        value: val,
      });
      if (res.success) {
        toast.success(
          isEn
            ? `Saved for ${person.fullName}`
            : `${person.fullName}-এর তথ্য সংরক্ষিত হয়েছে`
        );
        setFieldDrafts((prev) => {
          const next = { ...prev };
          delete next[person.id];
          return next;
        });
        if (orderedIds) {
          focusNextInput(orderedIds, person.id);
        }
        await onResolved();
      } else {
        toast.error(res.error);
      }
    } finally {
      setBusyId(null);
    }
  };

  // --- Bulk auto-fill missing badges ---
  const handleAutoFillAllBadges = async () => {
    if (items.missingBadgePeople.length === 0) return;
    const assignments = items.missingBadgePeople
      .map((p, idx) => ({
        personId: p.id,
        badgeNo: summary.nextSuggestedBadges[idx] ?? "",
      }))
      .filter((a) => a.badgeNo.length > 0);

    if (assignments.length === 0) return;
    setIsBulkBusy(true);
    try {
      const res = await bulkAssignPeopleBadgesAction({ assignments });
      if (res.success) {
        toast.success(
          isEn
            ? `Auto-assigned ${res.data.count} badge numbers`
            : `${enToBnDigits(res.data.count)} জনের ব্যাজ নম্বর স্বয়ংক্রিয়ভাবে বসানো হয়েছে`
        );
        await onResolved();
      } else {
        toast.error(res.error);
      }
    } finally {
      setIsBulkBusy(false);
    }
  };

  // --- Single & Bulk assign unassigned Ansar to group ---
  const handleAssignOneToGroup = async (
    person: IssuePersonItem,
    groupIdOverride?: string
  ) => {
    const groupId = groupIdOverride ?? rowSelections[person.id];
    if (!groupId) {
      toast.error(isEn ? "Select a group first" : "আগে একটি গ্রুপ নির্বাচন করুন");
      return;
    }
    setBusyId(person.id);
    try {
      const res = await addMembersToGroupAction({
        groupId,
        personIds: [person.id],
      });
      if (res.success) {
        const added = res.data?.count ?? 0;
        const skipped = res.data?.skippedDeputyCount ?? 0;
        if (added > 0) {
          toast.success(
            isEn
              ? `${person.fullName} assigned to group`
              : `${person.fullName}-কে গ্রুপে যুক্ত করা হয়েছে`
          );
          setSelectedIds((prev) => prev.filter((id) => id !== person.id));
          setRowSelections((prev) => {
            const next = { ...prev };
            delete next[person.id];
            return next;
          });
          await onResolved();
        } else if (skipped > 0) {
          toast.error(
            isEn
              ? "Deputy / Assistant Deputy cannot be assigned to a group"
              : "উপ-প্রধান বা সহকারী উপ-প্রধানকে গ্রুপে যুক্ত করা যায় না"
          );
        } else {
          toast.error(
            isEn
              ? "Could not assign person to group"
              : "এই আনসারকে গ্রুপে যুক্ত করা যায়নি"
          );
        }
      } else {
        toast.error(res.error);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleBulkAssignUnassigned = async () => {
    if (selectedIds.length === 0 || !bulkGroupId) {
      toast.error(
        isEn
          ? "Select Ansar and a target group"
          : "আনসার এবং লক্ষ্য গ্রুপ নির্বাচন করুন"
      );
      return;
    }
    setIsBulkBusy(true);
    try {
      const res = await addMembersToGroupAction({
        groupId: bulkGroupId,
        personIds: selectedIds,
      });
      if (res.success) {
        const added = res.data?.count ?? 0;
        const skipped = res.data?.skippedDeputyCount ?? 0;
        if (added > 0) {
          toast.success(
            isEn
              ? `Assigned ${added} Ansar to group${skipped > 0 ? ` (${skipped} deputy skipped)` : ""}`
              : `${enToBnDigits(added)} জন আনসারকে গ্রুপে যুক্ত করা হয়েছে${skipped > 0 ? ` (${enToBnDigits(skipped)} জন উপ-প্রধান বাদ)` : ""}`
          );
          setSelectedIds([]);
          setBulkGroupId("");
          await onResolved();
        } else {
          toast.error(
            isEn
              ? "Selected Ansar could not be assigned to this group"
              : "নির্বাচিত আনসারদের এই গ্রুপে যুক্ত করা যায়নি"
          );
        }
      } else {
        toast.error(res.error);
      }
    } finally {
      setIsBulkBusy(false);
    }
  };

  // --- Filtered search helper ---
  const q = search.trim().toLowerCase();

  const filteredMissingBadges = useMemo(
    () =>
      items.missingBadgePeople.filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          (p.groupName ?? "").toLowerCase().includes(q) ||
          (p.phone ?? "").toLowerCase().includes(q)
      ),
    [items.missingBadgePeople, q]
  );

  const filteredUnassigned = useMemo(
    () =>
      items.unassignedPeople.filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          (p.badgeNoOriginal ?? "").toLowerCase().includes(q) ||
          (p.phone ?? "").toLowerCase().includes(q)
      ),
    [items.unassignedPeople, q]
  );

  const filteredMissingPhone = useMemo(
    () =>
      items.missingPhonePeople.filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          (p.badgeNoOriginal ?? "").toLowerCase().includes(q) ||
          (p.groupName ?? "").toLowerCase().includes(q)
      ),
    [items.missingPhonePeople, q]
  );

  const filteredMissingAnsarId = useMemo(
    () =>
      items.missingAnsarIdPeople.filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          (p.badgeNoOriginal ?? "").toLowerCase().includes(q) ||
          (p.groupName ?? "").toLowerCase().includes(q)
      ),
    [items.missingAnsarIdPeople, q]
  );

  const filteredMissingParentNames = useMemo(
    () =>
      items.missingParentNamesPeople.filter(
        (p) =>
          !q ||
          p.fullName.toLowerCase().includes(q) ||
          (p.badgeNoOriginal ?? "").toLowerCase().includes(q) ||
          (p.groupName ?? "").toLowerCase().includes(q)
      ),
    [items.missingParentNamesPeople, q]
  );

  const renderAllClear = () => (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center border border-border rounded-md bg-card">
      <CheckCircleIcon
        className="size-7 text-[var(--status-success)] mb-2"
        aria-hidden="true"
      />
      <p className="text-sm font-semibold text-foreground">
        {isEn ? "All clear in this category" : "এই বিভাগে কোনো সমস্যা নেই"}
      </p>
      <p className="text-xs text-muted-foreground mt-0.5">
        {isEn
          ? "Every item here is already resolved."
          : "এই বিভাগের সব তথ্য সঠিকভাবে হালনাগাদ আছে।"}
      </p>
      {onNextCategory && nextCategoryLabel && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="mt-3"
          onClick={onNextCategory}
        >
          {isEn
            ? `Next: ${nextCategoryLabel} →`
            : `পরবর্তী: ${nextCategoryLabel} →`}
        </Button>
      )}
    </div>
  );

  // =========================================================================
  // 1. DEPUTY_ASSIGNED_TO_GROUP (Error)
  // =========================================================================
  if (category === "DEPUTY_ASSIGNED_TO_GROUP") {
    if (items.deputyInGroup.length === 0) return renderAllClear();
    return (
      <div className="space-y-2">
        {items.deputyInGroup.map((person) => {
          const isBusy = busyId === person.id;
          const isLeader = Boolean(person.isLeaderOfGroupId);
          return (
            <div
              key={person.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-md border border-border bg-card"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-foreground">
                    {person.fullName}
                  </span>
                  {person.badgeNoOriginal && (
                    <Badge variant="outline" className="font-mono tabular-nums text-xs">
                      {person.badgeNoOriginal}
                    </Badge>
                  )}
                  <Badge variant="destructive" className="text-xs">
                    {person.designationNameBn ?? (isEn ? "Deputy" : "উপ-প্রধান")}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isLeader
                    ? isEn
                      ? `Currently leading group: ${person.isLeaderOfGroupName}`
                      : `বর্তমানে গ্রুপ লিডার হিসেবে যুক্ত: ${person.isLeaderOfGroupName}`
                    : isEn
                      ? `Currently member of group: ${person.groupName}`
                      : `বর্তমানে সদস্য হিসেবে যুক্ত: ${person.groupName}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!isLeader && person.groupId && permissions.canAssignGroup ? (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyId(person.id);
                      try {
                        const res = await removeDeputyFromGroupAction({
                          personId: person.id,
                          groupId: person.groupId!,
                        });
                        if (res.success) {
                          toast.success(
                            isEn
                              ? `Removed ${person.fullName} from group`
                              : `${person.fullName}-কে গ্রুপ থেকে সরানো হয়েছে`
                          );
                          await onResolved();
                        } else {
                          toast.error(res.error);
                        }
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    {isBusy ? (
                      <SpinnerIcon className="size-3.5 animate-spin" />
                    ) : (
                      <UserRemoveIcon className="size-3.5" />
                    )}
                    {isEn ? "Remove from group" : "গ্রুপ থেকে সরান"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="outline"
                    render={
                      <Link
                        href={`/groups/${person.isLeaderOfGroupId ?? person.groupId}`}
                      />
                    }
                    nativeButton={false}
                  >
                    <ExternalLinkIcon className="size-3.5" />
                    {isEn ? "Open group" : "গ্রুপে যান"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // =========================================================================
  // 2. GROUP_MISSING_LEADER (Error)
  // =========================================================================
  if (category === "GROUP_MISSING_LEADER") {
    if (items.groupsMissingLeader.length === 0) return renderAllClear();
    return (
      <div className="space-y-2">
        {items.groupsMissingLeader.map((group) => {
          const isBusy = busyId === group.id;
          const selectedLeader = rowSelections[group.id] ?? "";
          return (
            <div
              key={group.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-md border border-border bg-card"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {group.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isEn
                    ? `${group.memberCount} members · Leader missing or inactive`
                    : `${fmt(group.memberCount)} জন সদস্য · লিডার অনুপস্থিত বা নিষ্ক্রিয়`}
                </p>
              </div>
              {permissions.canUpdateGroup && (
                <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                  <Select
                    value={selectedLeader || null}
                    onValueChange={(val) =>
                      setRowSelections((prev) => ({
                        ...prev,
                        [group.id]: val ?? "",
                      }))
                    }
                  >
                    <SelectTrigger className="h-8 w-56 sm:w-64 text-base sm:text-sm">
                      <SelectValue
                        placeholder={
                          isEn ? "Choose new leader..." : "নতুন লিডার বেছে নিন..."
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[60]">
                      {options.eligibleLeaderCandidates.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.fullName}
                          {c.badgeNoOriginal ? ` (${c.badgeNoOriginal})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    disabled={!selectedLeader || isBusy}
                    onClick={async () => {
                      setBusyId(group.id);
                      try {
                        const res = await updateGroupLeaderAction({
                          groupId: group.id,
                          leaderPersonId: selectedLeader,
                        });
                        if (res.success) {
                          toast.success(
                            isEn
                              ? "Group leader updated"
                              : "গ্রুপ লিডার হালনাগাদ হয়েছে"
                          );
                          await onResolved();
                        } else {
                          toast.error(res.error);
                        }
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    {isBusy ? (
                      <SpinnerIcon className="size-3.5 animate-spin" />
                    ) : (
                      <CheckIcon className="size-3.5" />
                    )}
                    {isEn ? "Assign" : "নির্ধারণ"}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // =========================================================================
  // 3. MISSING_DEPUTY_HEAD (Warning)
  // =========================================================================
  if (category === "MISSING_DEPUTY_HEAD") {
    if (!items.missingDeputyHead) return renderAllClear();
    return (
      <div className="p-4 rounded-md border border-border bg-card space-y-3">
        <div>
          <p className="text-sm font-semibold text-foreground">
            {isEn
              ? "Assign an active Deputy Head"
              : "একজন সক্রিয় উপ-প্রধান (সবুজ) নির্ধারণ করুন"}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {isEn
              ? "Choose an active Ansar who is not currently assigned to any group."
              : "কোনো গ্রুপে যুক্ত নন এমন একজন সক্রিয় আনসার নির্বাচন করুন।"}
          </p>
        </div>

        {permissions.canUpdatePeople ? (
          options.eligibleDeputyCandidates.length > 0 ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <Select
                value={deputyCandidateId || null}
                onValueChange={(v) => setDeputyCandidateId(v ?? "")}
              >
                <SelectTrigger className="h-9 flex-1 text-base sm:text-sm">
                  <SelectValue
                    placeholder={
                      isEn
                        ? "Select eligible Ansar..."
                        : "যোগ্য আনসার নির্বাচন করুন..."
                    }
                  />
                </SelectTrigger>
                <SelectContent className="z-[60]">
                  {options.eligibleDeputyCandidates.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.fullName}
                      {c.badgeNoOriginal ? ` (${c.badgeNoOriginal})` : ""}
                      {c.designationNameBn ? ` · ${c.designationNameBn}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                className="h-9"
                disabled={!deputyCandidateId || busyId === "deputy"}
                onClick={async () => {
                  setBusyId("deputy");
                  try {
                    const res = await assignDeputyHeadAction({
                      personId: deputyCandidateId,
                    });
                    if (res.success) {
                      toast.success(
                        isEn
                          ? "Deputy Head assigned"
                          : "উপ-প্রধান নির্ধারিত হয়েছে"
                      );
                      setDeputyCandidateId("");
                      await onResolved();
                    } else {
                      toast.error(res.error);
                    }
                  } finally {
                    setBusyId(null);
                  }
                }}
              >
                {busyId === "deputy" ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <CheckIcon className="size-3.5" />
                )}
                {isEn ? "Assign Deputy Head" : "উপ-প্রধান নির্ধারণ করুন"}
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-md bg-muted/40 border border-border text-xs text-muted-foreground">
              <span>
                {isEn
                  ? "No unassigned Ansar available. Register a new Ansar or remove someone from a group first."
                  : "গ্রুপবিহীন কোনো আনসার পাওয়া যায়নি। নতুন আনসার নিবন্ধন করুন অথবা কাউকে গ্রুপ থেকে সরিয়ে উপ-প্রধান করুন।"}
              </span>
              <Button
                size="xs"
                variant="outline"
                render={<Link href="/people?action=new" />}
                nativeButton={false}
              >
                {isEn ? "Add Ansar" : "নতুন আনসার"}
              </Button>
            </div>
          )
        ) : null}
      </div>
    );
  }

  // =========================================================================
  // 4. DUPLICATE_BADGE_NUMBER (Warning)
  // =========================================================================
  if (category === "DUPLICATE_BADGE_NUMBER") {
    if (items.duplicateBadges.length === 0) return renderAllClear();
    const flatIds = items.duplicateBadges.flatMap((g) =>
      g.people.map((p) => p.id)
    );
    const nextSuggestion = summary.nextSuggestedBadges[0];

    let dupSuggestionCursor = 0;
    const dupSuggestionByPersonId = new Map<string, string>();
    for (const dupGroup of items.duplicateBadges) {
      for (let i = 1; i < dupGroup.people.length; i++) {
        const badge = summary.nextSuggestedBadges[dupSuggestionCursor++];
        if (badge) {
          dupSuggestionByPersonId.set(dupGroup.people[i].id, badge);
        }
      }
    }

    return (
      <div className="space-y-3">
        {nextSuggestion && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-border bg-muted/30 text-xs">
            <span className="text-muted-foreground">
              {isEn
                ? "Next available badge suggestion:"
                : "পরবর্তী খালি ব্যাজ পরামর্শ:"}
            </span>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {nextSuggestion}
            </Badge>
          </div>
        )}

        {items.duplicateBadges.map((dupGroup) => (
          <div
            key={dupGroup.normalizedBadge}
            className="rounded-md border border-border bg-card overflow-hidden"
          >
            <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono tabular-nums font-semibold">
                  {dupGroup.displayBadge}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {isEn
                    ? `${dupGroup.people.length} Ansar share this badge`
                    : `${fmt(dupGroup.people.length)} জনের একই ব্যাজ নম্বর`}
                </span>
              </div>
            </div>
            <div className="divide-y divide-border/60">
              {dupGroup.people.map((person, pIdx) => {
                const draft =
                  fieldDrafts[person.id] ?? person.badgeNoOriginal ?? "";
                const isBusy = busyId === person.id;
                const suggested = dupSuggestionByPersonId.get(person.id);

                return (
                  <div
                    key={person.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">
                        {person.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {person.groupName ??
                          person.isLeaderOfGroupName ??
                          person.designationNameBn ??
                          "—"}
                      </p>
                    </div>
                    {permissions.canUpdatePeople && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Input
                          ref={(el) => {
                            if (el) inputRefs.current.set(person.id, el);
                            else inputRefs.current.delete(person.id);
                          }}
                          value={draft}
                          onChange={(e) =>
                            setFieldDrafts((prev) => ({
                              ...prev,
                              [person.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void handleQuickFieldSave(
                                person,
                                "badgeNoOriginal",
                                undefined,
                                flatIds
                              );
                            }
                          }}
                          aria-label={
                            isEn
                              ? `Badge number for ${person.fullName}`
                              : `${person.fullName}-এর ব্যাজ নম্বর`
                          }
                          className="h-8 w-28 font-mono tabular-nums text-base sm:text-sm"
                        />
                        {pIdx > 0 && suggested && (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={isBusy}
                            onClick={() =>
                              void handleQuickFieldSave(
                                person,
                                "badgeNoOriginal",
                                suggested,
                                flatIds
                              )
                            }
                            title={
                              isEn
                                ? `Use suggested ${suggested}`
                                : `পরামর্শকৃত ${suggested} বসান`
                            }
                          >
                            {suggested}
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          className="h-8"
                          disabled={
                            isBusy ||
                            draft.trim() === (person.badgeNoOriginal ?? "").trim()
                          }
                          onClick={() =>
                            void handleQuickFieldSave(
                              person,
                              "badgeNoOriginal",
                              undefined,
                              flatIds
                            )
                          }
                        >
                          {isBusy ? (
                            <SpinnerIcon className="size-3.5 animate-spin" />
                          ) : (
                            <SaveIcon className="size-3.5" />
                          )}
                          {!isCompact && (isEn ? "Save" : "সংরক্ষণ")}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // =========================================================================
  // 5. UNASSIGNED_ACTIVE_PERSONNEL (Warning)
  // =========================================================================
  if (category === "UNASSIGNED_ACTIVE_PERSONNEL") {
    if (items.unassignedPeople.length === 0) return renderAllClear();
    const allFilteredSelected =
      filteredUnassigned.length > 0 &&
      filteredUnassigned.every((p) => selectedIds.includes(p.id));
    const smallestGroup = options.activeGroups[0];

    return (
      <div className="space-y-2.5">
        {/* Search + Bulk Assign Toolbar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <SearchIcon className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn ? "Filter by name, badge, phone..." : "নাম, ব্যাজ বা মোবাইল খুঁজুন..."
              }
              className="h-8 pl-8 text-base sm:text-sm"
            />
          </div>

          {permissions.canAssignGroup && selectedIds.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <Select
                value={bulkGroupId || null}
                onValueChange={(v) => setBulkGroupId(v ?? "")}
              >
                <SelectTrigger className="h-8 w-56 sm:w-64 text-base sm:text-sm">
                  <SelectValue
                    placeholder={
                      isEn ? "Target group..." : "লক্ষ্য গ্রুপ বেছে নিন..."
                    }
                  />
                </SelectTrigger>
                <SelectContent className="z-[60]">
                  {options.activeGroups.map((g) => (
                    <SelectItem key={g.id} value={g.id}>
                      {formatGroupOption(g, isEn)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                className="h-8"
                disabled={!bulkGroupId || isBulkBusy}
                onClick={() => void handleBulkAssignUnassigned()}
              >
                {isBulkBusy ? (
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <CheckIcon className="size-3.5" />
                )}
                {isEn
                  ? `Assign ${selectedIds.length}`
                  : `${fmt(selectedIds.length)} জন যুক্ত করুন`}
              </Button>
            </div>
          )}
        </div>

        {/* Select-all header */}
        {permissions.canAssignGroup && filteredUnassigned.length > 1 && (
          <div className="flex items-center justify-between px-3 py-1.5 rounded-md bg-muted/30 border border-border text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <Checkbox
                checked={allFilteredSelected}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedIds(filteredUnassigned.map((p) => p.id));
                  } else {
                    setSelectedIds([]);
                  }
                }}
              />
              <span className="text-muted-foreground">
                {isEn
                  ? `Select all (${filteredUnassigned.length})`
                  : `সব নির্বাচন করুন (${fmt(filteredUnassigned.length)})`}
              </span>
            </label>
            {smallestGroup && (
              <span className="text-muted-foreground hidden sm:inline">
                {isEn
                  ? `Smallest group: ${smallestGroup.name} (${smallestGroup.memberCount})`
                  : `সবচেয়ে ছোট গ্রুপ: ${smallestGroup.name} (${fmt(smallestGroup.memberCount)} জন)`}
              </span>
            )}
          </div>
        )}

        <div className="rounded-md border border-border bg-card divide-y divide-border/60">
          {filteredUnassigned.map((person) => {
            const isBusy = busyId === person.id;
            const isChecked = selectedIds.includes(person.id);
            const selectedGroup = rowSelections[person.id] ?? "";

            return (
              <div
                key={person.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {permissions.canAssignGroup && (
                    <Checkbox
                      checked={isChecked}
                      aria-label={person.fullName}
                      onCheckedChange={(checked) => {
                        setSelectedIds((prev) =>
                          checked
                            ? [...prev, person.id]
                            : prev.filter((id) => id !== person.id)
                        );
                      }}
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-medium text-foreground truncate">
                        {person.fullName}
                      </span>
                      {person.badgeNoOriginal && (
                        <Badge
                          variant="outline"
                          className="font-mono tabular-nums text-xs"
                        >
                          {person.badgeNoOriginal}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {person.phone ?? "—"}
                      {person.designationNameBn
                        ? ` · ${person.designationNameBn}`
                        : ""}
                    </p>
                  </div>
                </div>

                {permissions.canAssignGroup && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Select
                      value={selectedGroup || null}
                      onValueChange={(val) =>
                        setRowSelections((prev) => ({
                          ...prev,
                          [person.id]: val ?? "",
                        }))
                      }
                    >
                      <SelectTrigger className="h-8 w-56 sm:w-64 text-base sm:text-sm">
                        <SelectValue
                          placeholder={
                            isEn ? "Select group..." : "গ্রুপ বেছে নিন..."
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className="z-[60]">
                        {options.activeGroups.map((g) => (
                          <SelectItem key={g.id} value={g.id}>
                            {formatGroupOption(g, isEn)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      size="sm"
                      className="h-8"
                      disabled={!selectedGroup || isBusy}
                      onClick={() => void handleAssignOneToGroup(person)}
                    >
                      {isBusy ? (
                        <SpinnerIcon className="size-3.5 animate-spin" />
                      ) : (
                        <CheckIcon className="size-3.5" />
                      )}
                      {!isCompact && (isEn ? "Assign" : "যুক্ত")}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 6. MISSING_BADGE_NUMBER (Warning)
  // =========================================================================
  if (category === "MISSING_BADGE_NUMBER") {
    if (items.missingBadgePeople.length === 0) return renderAllClear();
    const orderedIds = filteredMissingBadges.map((p) => p.id);

    return (
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="relative flex-1">
            <SearchIcon className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isEn ? "Filter by name or group..." : "নাম বা গ্রুপ খুঁজুন..."
              }
              className="h-8 pl-8 text-base sm:text-sm"
            />
          </div>

          {permissions.canUpdatePeople && (
            <Button
              size="sm"
              variant="outline"
              className="h-8 shrink-0"
              disabled={isBulkBusy}
              onClick={() => void handleAutoFillAllBadges()}
            >
              {isBulkBusy ? (
                <SpinnerIcon className="size-3.5 animate-spin" />
              ) : (
                <CheckIcon className="size-3.5" />
              )}
              {isEn
                ? `Auto-fill all (${items.missingBadgePeople.length})`
                : `সবগুলো স্বয়ংক্রিয় পূরণ (${fmt(items.missingBadgePeople.length)})`}
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {isEn
            ? "Tip: Press Enter to save and jump straight to the next person."
            : "টিপস: ব্যাজ লিখে Enter চাপলে সংরক্ষণ হয়ে পরের সারিতে চলে যাবে।"}
        </p>

        <div className="rounded-md border border-border bg-card divide-y divide-border/60">
          {filteredMissingBadges.map((person, idx) => {
            const isBusy = busyId === person.id;
            const suggested = summary.nextSuggestedBadges[idx];
            const draft = fieldDrafts[person.id] ?? "";

            return (
              <div
                key={person.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">
                    {person.fullName}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {person.groupName ??
                      person.isLeaderOfGroupName ??
                      person.designationNameBn ??
                      "—"}
                  </p>
                </div>

                {permissions.canUpdatePeople && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Input
                      ref={(el) => {
                        if (el) inputRefs.current.set(person.id, el);
                        else inputRefs.current.delete(person.id);
                      }}
                      value={draft}
                      placeholder={suggested ?? `${summary.departmentBadgePrefix}...`}
                      onChange={(e) =>
                        setFieldDrafts((prev) => ({
                          ...prev,
                          [person.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleQuickFieldSave(
                            person,
                            "badgeNoOriginal",
                            draft.trim() || suggested,
                            orderedIds
                          );
                        }
                      }}
                      aria-label={
                        isEn
                          ? `Badge number for ${person.fullName}`
                          : `${person.fullName}-এর ব্যাজ নম্বর`
                      }
                      className="h-8 w-28 font-mono tabular-nums text-base sm:text-sm"
                    />
                    {suggested && !draft.trim() && (
                      <Button
                        type="button"
                        size="xs"
                        variant="outline"
                        disabled={isBusy}
                        onClick={() =>
                          void handleQuickFieldSave(
                            person,
                            "badgeNoOriginal",
                            suggested,
                            orderedIds
                          )
                        }
                      >
                        {suggested}
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="h-8"
                      disabled={isBusy || (!draft.trim() && !suggested)}
                      onClick={() =>
                        void handleQuickFieldSave(
                          person,
                          "badgeNoOriginal",
                          draft.trim() || suggested,
                          orderedIds
                        )
                      }
                    >
                      {isBusy ? (
                        <SpinnerIcon className="size-3.5 animate-spin" />
                      ) : (
                        <SaveIcon className="size-3.5" />
                      )}
                      {!isCompact && (isEn ? "Save" : "সংরক্ষণ")}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 7. GROUP_MISSING_ASSISTANT_LEADER (Warning)
  // =========================================================================
  if (category === "GROUP_MISSING_ASSISTANT_LEADER") {
    if (items.groupsMissingAssistant.length === 0) return renderAllClear();
    return (
      <div className="space-y-2">
        {items.groupsMissingAssistant.map((group) => {
          const isBusy = busyId === group.id;
          const selectedMember = rowSelections[group.id] ?? "";
          return (
            <div
              key={group.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-md border border-border bg-card"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    href={`/groups/${group.id}`}
                    className="text-sm font-semibold text-foreground hover:underline"
                  >
                    {group.name}
                  </Link>
                  {group.leaderBadgeNo && (
                    <Badge variant="outline" className="font-mono tabular-nums text-xs">
                      {group.leaderBadgeNo}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isEn
                    ? `${group.memberCount} member(s) in roster`
                    : `রোস্টারে ${fmt(group.memberCount)} জন সদস্য`}
                </p>
              </div>

              {permissions.canAssignGroup && group.members.length > 0 ? (
                <div className="flex items-center gap-1.5 shrink-0">
                  <Select
                    value={selectedMember || null}
                    onValueChange={(val) =>
                      setRowSelections((prev) => ({
                        ...prev,
                        [group.id]: val ?? "",
                      }))
                    }
                  >
                    <SelectTrigger className="h-8 w-56 sm:w-64 text-base sm:text-sm">
                      <SelectValue
                        placeholder={
                          isEn ? "Select member..." : "সদস্য বেছে নিন..."
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="z-[60]">
                      {group.members.map((m) => (
                        <SelectItem key={m.personId} value={m.personId}>
                          {m.fullName}
                          {m.badgeNoOriginal ? ` (${m.badgeNoOriginal})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    className="h-8"
                    disabled={!selectedMember || isBusy}
                    onClick={async () => {
                      setBusyId(group.id);
                      try {
                        const res = await setAssistantGroupLeaderAction({
                          groupId: group.id,
                          personId: selectedMember,
                        });
                        if (res.success) {
                          toast.success(
                            isEn
                              ? `Assistant leader set for ${group.name}`
                              : `${group.name}-এর সহকারী লিডার নির্ধারিত হয়েছে`
                          );
                          await onResolved();
                        } else {
                          toast.error(res.error);
                        }
                      } finally {
                        setBusyId(null);
                      }
                    }}
                  >
                    {isBusy ? (
                      <SpinnerIcon className="size-3.5 animate-spin" />
                    ) : (
                      <CheckIcon className="size-3.5" />
                    )}
                    {isEn ? "Promote" : "সহকারী করুন"}
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  render={<Link href={`/groups/${group.id}`} />}
                  nativeButton={false}
                >
                  <ExternalLinkIcon className="size-3.5" />
                  {isEn ? "Add members first" : "আগে সদস্য যোগ করুন"}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // =========================================================================
  // 8. GROUP_NO_MEMBERS (Warning)
  // =========================================================================
  if (category === "GROUP_NO_MEMBERS") {
    if (items.emptyGroups.length === 0) return renderAllClear();
    return (
      <div className="space-y-2">
        {items.emptyGroups.map((group) => {
          const isBusy = busyId === group.id;
          const selectedPerson = rowSelections[group.id] ?? "";
          return (
            <div
              key={group.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-md border border-border bg-card"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/groups/${group.id}`}
                    className="text-sm font-semibold text-foreground hover:underline"
                  >
                    {group.name}
                  </Link>
                  {group.leaderBadgeNo && (
                    <Badge variant="outline" className="font-mono tabular-nums text-xs">
                      {group.leaderBadgeNo}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isEn ? "0 members in roster" : "রোস্টারে ০ জন সদস্য"}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {permissions.canAssignGroup &&
                  items.unassignedPeople.length > 0 && (
                    <>
                      <Select
                        value={selectedPerson || null}
                        onValueChange={(val) =>
                          setRowSelections((prev) => ({
                            ...prev,
                            [group.id]: val ?? "",
                          }))
                        }
                      >
                        <SelectTrigger className="h-8 w-56 sm:w-64 text-base sm:text-sm">
                          <SelectValue
                            placeholder={
                              isEn
                                ? "Quick-add unassigned..."
                                : "গ্রুপবিহীন আনসার যোগ..."
                            }
                          />
                        </SelectTrigger>
                        <SelectContent className="z-[60]">
                          {items.unassignedPeople.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.fullName}
                              {p.badgeNoOriginal ? ` (${p.badgeNoOriginal})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="sm"
                        className="h-8"
                        disabled={!selectedPerson || isBusy}
                        onClick={async () => {
                          setBusyId(group.id);
                          try {
                            const res = await addMembersToGroupAction({
                              groupId: group.id,
                              personIds: [selectedPerson],
                            });
                            if (res.success) {
                              toast.success(
                                isEn
                                  ? `Added member to ${group.name}`
                                  : `${group.name} গ্রুপে সদস্য যুক্ত হয়েছে`
                              );
                              await onResolved();
                            } else {
                              toast.error(res.error);
                            }
                          } finally {
                            setBusyId(null);
                          }
                        }}
                      >
                        {isBusy ? (
                          <SpinnerIcon className="size-3.5 animate-spin" />
                        ) : (
                          <CheckIcon className="size-3.5" />
                        )}
                        {isEn ? "Add" : "যোগ"}
                      </Button>
                    </>
                  )}
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  render={<Link href={`/groups/${group.id}`} />}
                  nativeButton={false}
                >
                  <ExternalLinkIcon className="size-3.5" />
                  {isEn ? "Open" : "খুলুন"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // =========================================================================
  // 9 & 10. MISSING_PHONE & MISSING_ANSAR_ID (Info / Data Hygiene)
  // =========================================================================
  if (category === "MISSING_PHONE" || category === "MISSING_ANSAR_ID") {
    const isPhone = category === "MISSING_PHONE";
    const list = isPhone ? filteredMissingPhone : filteredMissingAnsarId;
    const rawList = isPhone ? items.missingPhonePeople : items.missingAnsarIdPeople;
    if (rawList.length === 0) return renderAllClear();
    const orderedIds = list.map((p) => p.id);

    return (
      <div className="space-y-2.5">
        <div className="relative">
          <SearchIcon className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isEn ? "Filter by name, badge, group..." : "নাম, ব্যাজ বা গ্রুপ খুঁজুন..."
            }
            className="h-8 pl-8 text-base sm:text-sm"
          />
        </div>

        <div className="rounded-md border border-border bg-card divide-y divide-border/60">
          {list.slice(0, isCompact ? 25 : 200).map((person) => {
            const isBusy = busyId === person.id;
            const draft = fieldDrafts[person.id] ?? "";
            return (
              <div
                key={person.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate">
                      {person.fullName}
                    </span>
                    {person.badgeNoOriginal && (
                      <Badge
                        variant="outline"
                        className="font-mono tabular-nums text-xs"
                      >
                        {person.badgeNoOriginal}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {person.groupName ??
                      person.isLeaderOfGroupName ??
                      person.designationNameBn ??
                      "—"}
                  </p>
                </div>

                {permissions.canUpdatePeople && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isPhone ? (
                      <Input
                        ref={(el) => {
                          if (el) inputRefs.current.set(person.id, el);
                          else inputRefs.current.delete(person.id);
                        }}
                        type="tel"
                        value={draft}
                        placeholder="01XXX-XXX XXX"
                        onChange={(e) => {
                          const nextVal = formatBangladeshiPhone(e.target.value);
                          setFieldDrafts((prev) => ({
                            ...prev,
                            [person.id]: nextVal,
                          }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleQuickFieldSave(
                              person,
                              "phone",
                              undefined,
                              orderedIds
                            );
                          }
                        }}
                        aria-label={`${person.fullName} phone`}
                        className="h-8 w-36 font-mono tabular-nums text-base sm:text-sm"
                      />
                    ) : (
                      <AlphanumericCodeInput
                        ref={(el) => {
                          if (el) inputRefs.current.set(person.id, el);
                          else inputRefs.current.delete(person.id);
                        }}
                        value={draft}
                        placeholder={isEn ? "Ansar ID" : "আনসার আইডি"}
                        onValueChange={(nextVal) => {
                          setFieldDrafts((prev) => ({
                            ...prev,
                            [person.id]: nextVal,
                          }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void handleQuickFieldSave(
                              person,
                              "ansarId",
                              undefined,
                              orderedIds
                            );
                          }
                        }}
                        aria-label={`${person.fullName} Ansar ID`}
                        className="h-8 w-36 font-mono uppercase tabular-nums text-base sm:text-sm"
                      />
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="h-8"
                      disabled={isBusy || !draft.trim()}
                      onClick={() =>
                        void handleQuickFieldSave(
                          person,
                          isPhone ? "phone" : "ansarId",
                          undefined,
                          orderedIds
                        )
                      }
                    >
                      {isBusy ? (
                        <SpinnerIcon className="size-3.5 animate-spin" />
                      ) : (
                        <SaveIcon className="size-3.5" />
                      )}
                      {!isCompact && (isEn ? "Save" : "সংরক্ষণ")}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 11. MISSING_PARENT_NAMES (Info / Data Hygiene — Unified Father & Mother)
  // =========================================================================
  if (category === "MISSING_PARENT_NAMES") {
    const list = filteredMissingParentNames;
    if (items.missingParentNamesPeople.length === 0) return renderAllClear();

    const saveParentNames = async (person: IssuePersonItem) => {
      const fatherDraft = (fieldDrafts[`${person.id}:father`] ?? "").trim();
      const motherDraft = (fieldDrafts[`${person.id}:mother`] ?? "").trim();
      if (!fatherDraft && !motherDraft) {
        toast.error(
          isEn
            ? "Enter father's or mother's name first"
            : "আগে পিতার বা মাতার নাম লিখুন"
        );
        return;
      }

      setBusyId(person.id);
      try {
        let savedAny = false;
        if (fatherDraft) {
          const res = await quickUpdateIssuePersonFieldAction({
            personId: person.id,
            field: "fatherName",
            value: fatherDraft,
          });
          if (!res.success) {
            toast.error(res.error);
            return;
          }
          savedAny = true;
        }
        if (motherDraft) {
          const res = await quickUpdateIssuePersonFieldAction({
            personId: person.id,
            field: "motherName",
            value: motherDraft,
          });
          if (!res.success) {
            toast.error(res.error);
            return;
          }
          savedAny = true;
        }

        if (savedAny) {
          toast.success(
            isEn
              ? `Saved for ${person.fullName}`
              : `${person.fullName}-এর তথ্য সংরক্ষিত হয়েছে`
          );
          setFieldDrafts((prev) => {
            const next = { ...prev };
            if (fatherDraft) delete next[`${person.id}:father`];
            if (motherDraft) delete next[`${person.id}:mother`];
            return next;
          });
          await onResolved();
        }
      } finally {
        setBusyId(null);
      }
    };

    return (
      <div className="space-y-2.5">
        <div className="relative">
          <SearchIcon className="size-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              isEn
                ? "Filter by name, badge, group..."
                : "নাম, ব্যাজ বা গ্রুপ খুঁজুন..."
            }
            className="h-8 pl-8 text-base sm:text-sm"
          />
        </div>

        <div className="rounded-md border border-border bg-card divide-y divide-border/60">
          {list.slice(0, isCompact ? 25 : 200).map((person) => {
            const isBusy = busyId === person.id;
            const missingFather =
              !person.fatherName || person.fatherName.trim() === "";
            const missingMother =
              !person.motherName || person.motherName.trim() === "";
            const fatherDraft = fieldDrafts[`${person.id}:father`] ?? "";
            const motherDraft = fieldDrafts[`${person.id}:mother`] ?? "";
            const canSave = Boolean(fatherDraft.trim() || motherDraft.trim());

            return (
              <div
                key={person.id}
                className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium text-foreground truncate">
                      {person.fullName}
                    </span>
                    {person.badgeNoOriginal && (
                      <Badge
                        variant="outline"
                        className="font-mono tabular-nums text-xs"
                      >
                        {person.badgeNoOriginal}
                      </Badge>
                    )}
                    {missingFather && (
                      <Badge variant="secondary" className="text-xs">
                        {isEn ? "Father missing" : "পিতার নাম নেই"}
                      </Badge>
                    )}
                    {missingMother && (
                      <Badge variant="secondary" className="text-xs">
                        {isEn ? "Mother missing" : "মাতার নাম নেই"}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {person.groupName ??
                      person.isLeaderOfGroupName ??
                      person.designationNameBn ??
                      "—"}
                  </p>
                </div>

                {permissions.canUpdatePeople && (
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
                    {missingFather && (
                      <Input
                        type="text"
                        value={fatherDraft}
                        placeholder={isEn ? "Father's name" : "পিতার নাম"}
                        onChange={(e) => {
                          setFieldDrafts((prev) => ({
                            ...prev,
                            [`${person.id}:father`]: e.target.value,
                          }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void saveParentNames(person);
                          }
                        }}
                        aria-label={`${person.fullName} father's name`}
                        className="h-8 w-40 text-base sm:text-sm"
                      />
                    )}
                    {missingMother && (
                      <Input
                        type="text"
                        value={motherDraft}
                        placeholder={isEn ? "Mother's name" : "মাতার নাম"}
                        onChange={(e) => {
                          setFieldDrafts((prev) => ({
                            ...prev,
                            [`${person.id}:mother`]: e.target.value,
                          }));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void saveParentNames(person);
                          }
                        }}
                        aria-label={`${person.fullName} mother's name`}
                        className="h-8 w-40 text-base sm:text-sm"
                      />
                    )}
                    <Button
                      type="button"
                      size="sm"
                      className="h-8"
                      disabled={isBusy || !canSave}
                      onClick={() => void saveParentNames(person)}
                    >
                      {isBusy ? (
                        <SpinnerIcon className="size-3.5 animate-spin" />
                      ) : (
                        <SaveIcon className="size-3.5" />
                      )}
                      {!isCompact && (isEn ? "Save" : "সংরক্ষণ")}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 12. BADGE_SEQUENCE_GAPS (Info / Data Hygiene)
  // =========================================================================
  const gaps = items.badgeGaps;
  if (gaps.missingCount === 0) return renderAllClear();

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-md border border-border bg-card">
        <div className="text-xs sm:text-sm text-foreground">
          {isEn
            ? `Prefix ${gaps.prefix} · ${gaps.missingCount} unused badge numbers up to ${gaps.maxBadgeNumber}`
            : `প্রিফিক্স ${gaps.prefix} · ১ থেকে ${gaps.maxBadgeNumberBn} পর্যন্ত ${gaps.missingCountBn}টি ব্যাজ নম্বর ফাঁকা`}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  gaps.missingRanges.map((r) => r.labelBn).join(", ")
                );
                toast.success(
                  isEn
                    ? "Copied missing badge ranges"
                    : "ফাঁকা ব্যাজ তালিকা কপি হয়েছে"
                );
              } catch {
                toast.error(isEn ? "Copy failed" : "কপি করতে ব্যর্থ");
              }
            }}
          >
            <CopyIcon className="size-3.5" />
            {isEn ? "Copy list" : "কপি করুন"}
          </Button>
          <Button
            size="sm"
            variant="outline"
            render={
              <a
                href={`/api/reports/badges/missing/xlsx?prefix=${encodeURIComponent(gaps.prefix)}`}
                download
              />
            }
            nativeButton={false}
          >
            <FileDownloadIcon className="size-3.5" />
            {isEn ? "Excel" : "এক্সেল"}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-3 rounded-md border border-border bg-card">
        {gaps.missingRanges.map((r, i) => (
          <Badge
            key={`${r.start}-${r.end}-${i}`}
            variant="secondary"
            className="font-mono tabular-nums text-xs"
          >
            {r.labelBn}
          </Badge>
        ))}
      </div>
    </div>
  );
}
