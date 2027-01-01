"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";

import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CheckCircleIcon,
  ExternalLinkIcon,
  SpinnerIcon,
  SaveIcon,
  MembersIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  bulkAssignPeopleBadgesAction,
  getActiveGroupsAction,
  getPeopleAction,
} from "@/features/people/actions/people-actions";
import { addMembersToGroupAction } from "@/features/groups/actions/group-actions";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { bnToEnDigits } from "@/domain/people/badge-sorter";

interface IssuePersonRow {
  id: string;
  fullName: string;
  badgeNoOriginal: string | null;
  phone: string | null;
  ansarId: string | null;
  designationNameBn: string | null;
  groupLeaderName?: string | null;
}

interface ActiveGroupOption {
  id: string;
  leaderName: string;
  leaderBadge: string | null;
}

interface IssueFixDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEn?: boolean;
  onResolved?: () => void;
}

function formatGroupLabel(group: ActiveGroupOption, isEn: boolean): string {
  const badge = group.leaderBadge?.trim();
  if (badge) {
    return isEn
      ? `${group.leaderName} (${badge})`
      : `${group.leaderName} (${badge})`;
  }
  return group.leaderName;
}

export function AssignUnassignedDialog({
  open,
  onOpenChange,
  isEn = false,
  onResolved,
}: IssueFixDialogProps) {
  const [loading, setLoading] = useState(false);
  const [people, setPeople] = useState<IssuePersonRow[]>([]);
  const [groups, setGroups] = useState<ActiveGroupOption[]>([]);
  const [selectedGroupByPerson, setSelectedGroupByPerson] = useState<
    Record<string, string>
  >({});
  const [savingPersonId, setSavingPersonId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [peopleRes, groupsRes] = await Promise.all([
        getPeopleAction({
          filter: "unassigned",
          page: 1,
          pageSize: 200,
          sortBy: "hierarchy",
          sortOrder: "asc",
        }),
        getActiveGroupsAction(),
      ]);
      const rows = (peopleRes.items ?? []) as IssuePersonRow[];
      setPeople(rows);
      setGroups(groupsRes ?? []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? "Failed to load unassigned personnel."
            : "গ্রুপহীন সদস্যদের তালিকা লোড করা যায়নি।"
      );
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, loadData]);

  async function handleAssign(person: IssuePersonRow) {
    const groupId = selectedGroupByPerson[person.id];
    if (!groupId) {
      toast.error(
        isEn ? "Please select a group first." : "প্রথমে একটি গ্রুপ নির্বাচন করুন।"
      );
      return;
    }

    setSavingPersonId(person.id);
    try {
      const res = await addMembersToGroupAction({
        groupId,
        personIds: [person.id],
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        isEn
          ? `${person.fullName} assigned to group.`
          : `${person.fullName}-কে গ্রুপে যুক্ত করা হয়েছে।`
      );
      setPeople((prev) => prev.filter((p) => p.id !== person.id));
      onResolved?.();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not assign to group."
            : "গ্রুপে যুক্ত করা যায়নি।"
      );
    } finally {
      setSavingPersonId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-4 py-3 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold leading-relaxed">
            {isEn
              ? "Assign Unassigned Personnel"
              : "গ্রুপহীন আনসারদের গ্রুপে দিন"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {isEn
              ? "Select an active group for each unassigned person to resolve this warning immediately."
              : "প্রতিটি গ্রুপহীন সদস্যের জন্য একটি সক্রিয় গ্রুপ নির্বাচন করে সরাসরি যুক্ত করুন।"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 min-h-[160px]">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : error ? (
            <div className="rounded-[4px] border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive leading-relaxed">
              {error}
            </div>
          ) : groups.length === 0 ? (
            <div className="rounded-[4px] border border-border bg-muted/30 p-4 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">
                {isEn
                  ? "No active groups available."
                  : "কোনো সক্রিয় গ্রুপ পাওয়া যায়নি।"}
              </p>
              <Button
                variant="outline"
                size="sm"
                render={<Link href="/groups?action=new" />}
                nativeButton={false}
              >
                {isEn ? "Create a Group" : "নতুন গ্রুপ তৈরি করুন"}
              </Button>
            </div>
          ) : people.length === 0 ? (
            <div className="rounded-[4px] border border-border bg-muted/20 p-5 text-center space-y-1.5">
              <CheckCircleIcon
                className="size-5 text-[var(--status-success-dot)] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                {isEn
                  ? "All active personnel are assigned."
                  : "সকল সক্রিয় আনসার এখন গ্রুপে যুক্ত আছেন।"}
              </p>
            </div>
          ) : (
            people.map((person) => {
              const selectedGroupId = selectedGroupByPerson[person.id] ?? "";
              const isSaving = savingPersonId === person.id;
              return (
                <div
                  key={person.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-2.5 rounded-[4px] border border-border bg-card"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-foreground truncate leading-relaxed">
                      {person.fullName}
                    </p>
                    <p className="text-xs text-muted-foreground tabular-nums leading-relaxed">
                      {isEn ? "Badge:" : "ব্যাজ:"}{" "}
                      {person.badgeNoOriginal?.trim() || "—"}
                      {person.phone ? ` · ${person.phone}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={selectedGroupId}
                      onValueChange={(value) => {
                        if (!value) return;
                        setSelectedGroupByPerson((prev) => ({
                          ...prev,
                          [person.id]: value,
                        }));
                      }}
                    >
                      <SelectTrigger
                        className="h-8 w-full sm:w-[200px] text-base sm:text-sm"
                        aria-label={
                          isEn
                            ? `Select group for ${person.fullName}`
                            : `${person.fullName}-এর জন্য গ্রুপ নির্বাচন করুন`
                        }
                      >
                        <SelectValue
                          placeholder={
                            isEn ? "Choose group" : "গ্রুপ নির্বাচন করুন"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {groups.map((group) => (
                          <SelectItem key={group.id} value={group.id}>
                            {formatGroupLabel(group, isEn)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Button
                      size="sm"
                      className="h-8 shrink-0 gap-1"
                      disabled={!selectedGroupId || isSaving}
                      onClick={() => handleAssign(person)}
                    >
                      {isSaving ? (
                        <SpinnerIcon className="size-3.5 animate-spin" />
                      ) : (
                        <MembersIcon className="size-3.5" aria-hidden="true" />
                      )}
                      <span>{isEn ? "Assign" : "যুক্ত করুন"}</span>
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <DialogFooter className="px-4 py-2.5 border-t border-border bg-muted/20 flex flex-row items-center justify-between gap-2 shrink-0 sm:justify-between">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs"
            render={<Link href="/people?filter=unassigned" />}
            nativeButton={false}
          >
            <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
            <span>
              {isEn ? "Open in Directory" : "আনসার তালিকায় দেখুন"}
            </span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {isEn ? "Close" : "বন্ধ করুন"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function FixDuplicateBadgesDialog({
  open,
  onOpenChange,
  isEn = false,
  onResolved,
}: IssueFixDialogProps) {
  const [loading, setLoading] = useState(false);
  const [people, setPeople] = useState<IssuePersonRow[]>([]);
  const [badgeDrafts, setBadgeDrafts] = useState<Record<string, string>>({});
  const [savingPersonId, setSavingPersonId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getPeopleAction({
        filter: "duplicate-badge",
        page: 1,
        pageSize: 200,
        sortBy: "hierarchy",
        sortOrder: "asc",
      });
      const rows = (res.items ?? []) as IssuePersonRow[];
      setPeople(rows);
      const nextDrafts: Record<string, string> = {};
      for (const row of rows) {
        nextDrafts[row.id] = row.badgeNoOriginal ?? "";
      }
      setBadgeDrafts(nextDrafts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? "Failed to load duplicate badge records."
            : "একই ব্যাজ নম্বরের তালিকা লোড করা যায়নি।"
      );
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    if (open) {
      loadData();
    }
  }, [open, loadData]);

  const groupedDuplicates = useMemo(() => {
    const map = new Map<string, { displayBadge: string; rows: IssuePersonRow[] }>();
    for (const person of people) {
      const raw = person.badgeNoOriginal?.trim();
      if (!raw) continue;
      const key = bnToEnDigits(raw).toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.rows.push(person);
      } else {
        map.set(key, { displayBadge: raw, rows: [person] });
      }
    }
    return Array.from(map.entries()).map(([key, group]) => ({
      key,
      displayBadge: group.displayBadge,
      rows: group.rows,
    }));
  }, [people]);

  async function handleSaveBadge(person: IssuePersonRow) {
    const nextBadge = (badgeDrafts[person.id] ?? "").trim();
    if (!nextBadge) {
      toast.error(
        isEn ? "Badge number cannot be empty." : "ব্যাজ নম্বর খালি হতে পারে না।"
      );
      return;
    }

    setSavingPersonId(person.id);
    try {
      const res = await bulkAssignPeopleBadgesAction({
        assignments: [{ personId: person.id, badgeNo: nextBadge }],
      });
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success(
        isEn
          ? `Updated badge number for ${person.fullName}.`
          : `${person.fullName}-এর ব্যাজ নম্বর হালনাগাদ হয়েছে।`
      );
      await loadData();
      onResolved?.();
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : isEn
            ? "Could not update badge number."
            : "ব্যাজ নম্বর সংরক্ষণ করা যায়নি।"
      );
    } finally {
      setSavingPersonId(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[85vh] flex flex-col gap-0 p-0 overflow-hidden">
        <DialogHeader className="px-4 py-3 border-b border-border shrink-0">
          <DialogTitle className="text-base font-semibold leading-relaxed">
            {isEn
              ? "Fix Duplicate Badge Numbers"
              : "একাধিকবার ব্যবহৃত ব্যাজ নম্বর ঠিক করুন"}
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed">
            {isEn
              ? "Update one or more badge numbers below so every active person has a unique badge."
              : "প্রতিটি সক্রিয় আনসারের জন্য স্বতন্ত্র ব্যাজ নম্বর নিশ্চিত করতে নিচের মান পরিবর্তন করে সংরক্ষণ করুন।"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[160px]">
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : error ? (
            <div className="rounded-[4px] border border-destructive/40 bg-destructive/5 p-3 text-xs text-destructive leading-relaxed">
              {error}
            </div>
          ) : groupedDuplicates.length === 0 ? (
            <div className="rounded-[4px] border border-border bg-muted/20 p-5 text-center space-y-1.5">
              <CheckCircleIcon
                className="size-5 text-[var(--status-success-dot)] mx-auto"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">
                {isEn
                  ? "No duplicate badge numbers remaining."
                  : "কোনো ডুপ্লিকেট ব্যাজ নম্বর আর নেই।"}
              </p>
            </div>
          ) : (
            groupedDuplicates.map((group) => (
              <div
                key={group.key}
                className="rounded-[4px] border border-border bg-card overflow-hidden"
              >
                <div className="px-3 py-1.5 border-b border-border bg-muted/30 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground tabular-nums">
                    {isEn
                      ? `Badge: ${group.displayBadge}`
                      : `ব্যাজ নম্বর: ${group.displayBadge}`}
                  </span>
                  <span className="text-muted-foreground tabular-nums">
                    {isEn
                      ? `${group.rows.length} people`
                      : `${enToBnDigits(group.rows.length)} জন`}
                  </span>
                </div>

                <div className="divide-y divide-border">
                  {group.rows.map((person) => {
                    const draft = badgeDrafts[person.id] ?? "";
                    const unchanged =
                      draft.trim() === (person.badgeNoOriginal ?? "").trim();
                    const isSaving = savingPersonId === person.id;

                    return (
                      <div
                        key={person.id}
                        className="px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground truncate leading-relaxed">
                            {person.fullName}
                          </p>
                          <p className="text-xs text-muted-foreground leading-relaxed">
                            {person.groupLeaderName
                              ? `${isEn ? "Group:" : "গ্রুপ:"} ${person.groupLeaderName}`
                              : person.designationNameBn || "—"}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Input
                            value={draft}
                            onChange={(e) =>
                              setBadgeDrafts((prev) => ({
                                ...prev,
                                [person.id]: e.target.value,
                              }))
                            }
                            placeholder={
                              isEn ? "New badge no." : "নতুন ব্যাজ নম্বর"
                            }
                            className="h-8 w-32 text-base sm:text-sm tabular-nums"
                            aria-label={
                              isEn
                                ? `Badge number for ${person.fullName}`
                                : `${person.fullName}-এর ব্যাজ নম্বর`
                            }
                            onKeyDown={(e) => {
                              if (
                                e.key === "Enter" &&
                                !unchanged &&
                                draft.trim() &&
                                !isSaving
                              ) {
                                e.preventDefault();
                                handleSaveBadge(person);
                              }
                            }}
                          />
                          <Button
                            size="sm"
                            className="h-8 shrink-0 gap-1"
                            disabled={unchanged || !draft.trim() || isSaving}
                            onClick={() => handleSaveBadge(person)}
                          >
                            {isSaving ? (
                              <SpinnerIcon className="size-3.5 animate-spin" />
                            ) : (
                              <SaveIcon className="size-3.5" aria-hidden="true" />
                            )}
                            <span>{isEn ? "Save" : "সংরক্ষণ"}</span>
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        <DialogFooter className="px-4 py-2.5 border-t border-border bg-muted/20 flex flex-row items-center justify-between gap-2 shrink-0 sm:justify-between">
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-xs"
            render={<Link href="/people?filter=duplicate-badge" />}
            nativeButton={false}
          >
            <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
            <span>
              {isEn ? "Open in Directory" : "আনসার তালিকায় দেখুন"}
            </span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            {isEn ? "Close" : "বন্ধ করুন"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
