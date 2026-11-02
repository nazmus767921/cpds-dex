"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Edit,
  MoreHorizontal,
  Users,
  UserCheck,
  UserX,
  ExternalLink,
  Archive,
  RefreshCw,
  ShieldCheck,
  Copy,
  Check,
  Phone,
} from "lucide-react";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { toast } from "sonner";
import {
  addMemberToGroupAction,
  removeMemberFromGroupAction,
  transferMemberAction,
} from "@/features/groups/actions/group-actions";
import {
  archivePersonAction,
  restorePersonAction,
} from "../actions/people-actions";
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

interface PersonPanelProps {
  person: PersonItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeGroups: GroupOptionSummary[];
  canEdit: boolean;
  canArchive: boolean;
  onEdit: (person: PersonItem) => void;
  onPersonUpdated: () => void;
}

export function PersonPanel({
  person,
  open,
  onOpenChange,
  activeGroups,
  canEdit,
  canArchive,
  onEdit,
  onPersonUpdated,
}: PersonPanelProps) {
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [transferGroupId, setTransferGroupId] = useState<string>("");
  const [isAssigning, setIsAssigning] = useState(false);
  const [isTransferring, setIsTransferring] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  // Archive / Restore Dialog state
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [isArchiving, setIsArchiving] = useState(false);

  // Remove membership dialog state
  const [removeDialogOpen, setRemoveDialogOpen] = useState(false);

  // Copy-to-clipboard state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!person) return null;

  const isArchived = person.status === "archived";
  const isTopRole =
    person.designationCategory === "deputy_head" ||
    person.designationCategory === "assistant_deputy_head";
  const isLeader = person.activeGroup?.isLeader ?? false;
  const hasActiveGroup = Boolean(person.activeGroup);

  // Filter available groups for transfer (excluding current)
  const availableTransferGroups = activeGroups.filter(
    (g) => g.id !== person.activeGroup?.groupId
  );

  function handleCopy(text: string, key: string, label: string) {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(`${label} কপি করা হয়েছে`);
    setTimeout(() => {
      setCopiedKey(null);
    }, 1500);
  }

  async function handleAssignGroup() {
    if (!selectedGroupId || !person) return;
    setIsAssigning(true);
    try {
      const res = await addMemberToGroupAction({
        groupId: selectedGroupId,
        personId: person.id,
        membershipRole: "regular_member",
      });
      if (res.success) {
        toast.success(`${person.fullName} গ্রুপে যুক্ত হয়েছেন`);
        setSelectedGroupId("");
        onPersonUpdated();
      } else {
        toast.error(res.error || "গ্রুপে যুক্ত করতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsAssigning(false);
    }
  }

  async function handleTransferGroup() {
    if (!transferGroupId || !person || !person.activeGroup) return;
    setIsTransferring(true);
    try {
      const res = await transferMemberAction({
        sourceGroupId: person.activeGroup.groupId,
        targetGroupId: transferGroupId,
        personId: person.id,
      });
      if (res.success) {
        toast.success(`${person.fullName}-কে নতুন গ্রুপে স্থানান্তর করা হয়েছে`);
        setTransferGroupId("");
        onPersonUpdated();
      } else {
        toast.error(res.error || "গ্রুপ স্থানান্তর করতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsTransferring(false);
    }
  }

  async function handleRemoveMembership() {
    if (!person || !person.activeGroup?.membershipId) return;
    setIsRemoving(true);
    try {
      const res = await removeMemberFromGroupAction({
        groupId: person.activeGroup.groupId,
        membershipId: person.activeGroup.membershipId,
      });
      if (res.success) {
        toast.success(`${person.fullName}-কে গ্রুপ থেকে সরানো হয়েছে`);
        setRemoveDialogOpen(false);
        onPersonUpdated();
      } else {
        toast.error(res.error || "গ্রুপ থেকে সরাতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsRemoving(false);
    }
  }

  async function handleToggleArchive() {
    if (!person) return;
    setIsArchiving(true);
    try {
      if (isArchived) {
        const res = await restorePersonAction(person.id);
        if (res.success) {
          toast.success(`${person.fullName}-কে সক্রিয় করা হয়েছে`);
          setArchiveDialogOpen(false);
          onPersonUpdated();
        } else {
          toast.error("সক্রিয় করতে ব্যর্থ হয়েছে।");
        }
      } else {
        const res = await archivePersonAction(person.id);
        if (res.success) {
          toast.success(`${person.fullName}-কে আর্কাইভ করা হয়েছে`);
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

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-xl p-0 gap-0 overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="bg-muted/30 px-6 py-4 text-left">
            <SheetHeader className="p-0 text-left">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <SheetTitle className="text-lg font-semibold tracking-tight text-foreground font-heading normal-case tracking-normal">
                    {person.fullName}
                  </SheetTitle>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                    onClick={() =>
                      handleCopy(person.fullName, "name", "নাম")
                    }
                    aria-label="নাম কপি করুন"
                  >
                    {copiedKey === "name" ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>

                {/* Action Toolbar */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {canEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(person)}
                      className="gap-1.5 text-xs h-8"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      সম্পাদনা
                    </Button>
                  )}

                  {canArchive && (
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-8 w-8 p-0"
                            aria-label="আরও অপশন"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuGroup>
                          <DropdownMenuLabel className="text-xs text-muted-foreground">
                            অতিরিক্ত কাজ
                          </DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => setArchiveDialogOpen(true)}
                            className={
                              isArchived
                                ? ""
                                : "text-destructive focus:text-destructive"
                            }
                          >
                            {isArchived ? (
                              <>
                                <RefreshCw className="h-4 w-4 mr-2" />
                                ফিরিয়ে আনুন
                              </>
                            ) : (
                              <>
                                <Archive className="h-4 w-4 mr-2" />
                                আর্কাইভ করুন
                              </>
                            )}
                          </DropdownMenuItem>
                        </DropdownMenuGroup>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  )}
                </div>
              </div>

              <SheetDescription className="sr-only">
                সদস্য প্রোফাইল ও প্রাতিষ্ঠানিক বিবরণ
              </SheetDescription>
            </SheetHeader>
          </div>

          {/* Dossier Content Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Section 1: Group Allocation Slab */}
            <div className="rounded-lg bg-card border border-border p-4 space-y-3.5">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span className="font-semibold text-sm text-foreground">
                  গ্রুপ অন্তর্ভুক্তি ও সাংগঠনিক দায়িত্ব
                </span>
              </div>

              {isTopRole ? (
                <div className="rounded-md border border-amber-500/25 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5 leading-relaxed">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                  <span>
                    ইনি শীর্ষ পদে ({person.designationNameBn}) নিযুক্ত আছেন। সাংগঠনিক গঠনবিধি মোতাবেক শীর্ষ পদাধিকারীরা কোনো একক গ্রুপে অন্তর্ভুক্ত থাকেন না।
                  </span>
                </div>
              ) : isLeader ? (
                <div className="space-y-3">
                  <div className="rounded-md border border-primary/20 bg-primary/5 p-3.5 text-xs text-foreground space-y-2">
                    <div className="font-medium flex items-center gap-2">
                      <UserCheck className="h-4 w-4 text-primary" />
                      ইনি গ্রুপ প্রধান (গ্রুপ লিডার)
                    </div>
                    <p className="text-muted-foreground text-xs leading-relaxed">
                      গ্রুপের সদস্য তালিকা ও রস্টার পর্যালোচনা করতে গ্রুপ পাতায় যান।
                    </p>
                  </div>
                  {person.activeGroup && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs h-9 justify-center"
                      render={
                        <Link href={`/groups/${person.activeGroup.groupId}`} />
                      }
                      nativeButton={false}
                    >
                      <ExternalLink className="h-3.5 w-3.5 mr-1.5" />
                      গ্রুপের পাতায় যান
                    </Button>
                  )}
                </div>
              ) : hasActiveGroup && person.activeGroup ? (
                <div className="space-y-3">
                  <div className="rounded-md bg-muted/30 border border-border/80 p-3.5 space-y-2 text-xs">
                    <div className="text-muted-foreground text-xs">বর্তমান গ্রুপ:</div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Link
                        href={`/groups/${person.activeGroup.groupId}`}
                        className="font-semibold text-sm text-primary hover:underline inline-flex items-center gap-1.5"
                      >
                        গ্রুপ লিডার: {person.activeGroup.leaderName}
                        {person.activeGroup.leaderBadge && (
                          <span className="text-xs font-normal tabular-nums text-muted-foreground">
                            ({person.activeGroup.leaderBadge})
                          </span>
                        )}
                        <ExternalLink className="h-3.5 w-3.5 ml-0.5 opacity-70" />
                      </Link>

                      <Badge variant="secondary" className="text-xs font-normal">
                        {person.activeGroup.role === "assistant_group_leader"
                          ? "সহকারী গ্রুপ লিডার"
                          : "সাধারণ সদস্য"}
                      </Badge>
                    </div>
                  </div>

                  {canEdit && (
                    <div className="space-y-2.5 pt-1">
                      <div className="text-xs text-muted-foreground font-medium">
                        গ্রুপ পরিবর্তন করুন:
                      </div>
                      <div className="flex gap-2">
                        <Select
                          value={transferGroupId}
                          onValueChange={(val) => setTransferGroupId(val ?? "")}
                        >
                          <SelectTrigger className="text-xs flex-1 h-9">
                            <SelectValue placeholder="নতুন গ্রুপ নির্বাচন করুন..." />
                          </SelectTrigger>
                          <SelectContent>
                            {availableTransferGroups.map((g) => (
                              <SelectItem key={g.id} value={g.id}>
                                লিডার: {g.leaderName} {g.leaderBadge ? `(${g.leaderBadge})` : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={handleTransferGroup}
                          disabled={!transferGroupId || isTransferring}
                          className="h-9 text-xs whitespace-nowrap"
                        >
                          {isTransferring ? "স্থানান্তর হচ্ছে..." : "স্থানান্তর"}
                        </Button>
                      </div>

                      <div className="pt-0.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRemoveDialogOpen(true)}
                          className="text-xs text-destructive hover:bg-destructive/10 w-full justify-center h-8"
                        >
                          <UserX className="h-3.5 w-3.5 mr-1.5" />
                          গ্রুপ থেকে সরান
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-md border border-dashed border-border p-3.5 text-center text-xs text-muted-foreground">
                    বর্তমানে কোনো সক্রিয় গ্রুপে অন্তর্ভুক্ত নেই
                  </div>

                  {canEdit && (
                    <div className="space-y-2">
                      <div className="text-xs text-muted-foreground font-medium">
                        গ্রুপে অন্তর্ভুক্ত করুন:
                      </div>
                      <div className="flex gap-2">
                        <Select
                          value={selectedGroupId}
                          onValueChange={(val) => setSelectedGroupId(val ?? "")}
                        >
                          <SelectTrigger className="text-xs flex-1 h-9">
                            <SelectValue placeholder="গ্রুপ নির্বাচন করুন..." />
                          </SelectTrigger>
                          <SelectContent>
                            {activeGroups.map((g) => (
                              <SelectItem key={g.id} value={g.id}>
                                লিডার: {g.leaderName} {g.leaderBadge ? `(${g.leaderBadge})` : ""}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <Button
                          size="sm"
                          onClick={handleAssignGroup}
                          disabled={!selectedGroupId || isAssigning}
                          className="h-9 text-xs whitespace-nowrap"
                        >
                          {isAssigning ? "যুক্ত হচ্ছে..." : "গ্রুপে দিন"}
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 2: Official Credentials Grid */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground px-1">
                প্রাতিষ্ঠানিক পরিচিতি ও তথ্যাদি
              </h3>

              <div className="space-y-1 rounded-lg bg-muted/20 border border-border p-1.5">
                {/* Badge Number */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">ব্যাজ নম্বর</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold tabular-nums text-foreground">
                      {person.badgeNoOriginal || "অনির্ধারিত"}
                    </span>
                    {person.badgeNoOriginal && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() =>
                          handleCopy(person.badgeNoOriginal!, "badge", "ব্যাজ নম্বর")
                        }
                        aria-label="ব্যাজ নম্বর কপি করুন"
                      >
                        {copiedKey === "badge" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Designation */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">পদবি ও স্তর</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-foreground">
                      {person.designationNameBn ?? "আনসার"}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                      onClick={() =>
                        handleCopy(
                          person.designationNameBn ?? "আনসার",
                          "designation",
                          "পদবি"
                        )
                      }
                      aria-label="পদবি কপি করুন"
                    >
                      {copiedKey === "designation" ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Badge Type */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">ব্যাজ ক্যাটাগরি</span>
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="outline"
                      className={`text-xs ${getBadgeColorClass(person.badgeTypeLabel ?? "লাল")}`}
                    >
                      {person.badgeTypeLabel ?? "লাল"} ব্যাজ
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                      onClick={() =>
                        handleCopy(
                          `${person.badgeTypeLabel ?? "লাল"} ব্যাজ`,
                          "badge-type",
                          "ব্যাজ ক্যাটাগরি"
                        )
                      }
                      aria-label="ব্যাজ ক্যাটাগরি কপি করুন"
                    >
                      {copiedKey === "badge-type" ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Ansar ID */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">আনসার আইডি</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium tabular-nums text-foreground">
                      {person.ansarId || "অনির্ধারিত"}
                    </span>
                    {person.ansarId && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() =>
                          handleCopy(person.ansarId!, "ansar", "আনসার আইডি")
                        }
                        aria-label="আনসার আইডি কপি করুন"
                      >
                        {copiedKey === "ansar" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Card / Code No */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">কার্ড বা কোড নম্বর</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium tabular-nums text-foreground">
                      {person.codeNo || "অনির্ধারিত"}
                    </span>
                    {person.codeNo && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() =>
                          handleCopy(person.codeNo!, "code", "কোড নম্বর")
                        }
                        aria-label="কোড নম্বর কপি করুন"
                      >
                        {copiedKey === "code" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Personal & Contact Info Grid */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground px-1">
                ব্যক্তিগত ও যোগাযোগ তথ্য
              </h3>

              <div className="space-y-1 rounded-lg bg-muted/20 border border-border p-1.5">
                {/* Mobile Phone */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">মোবাইল নম্বর</span>
                  {person.phone ? (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${person.phone}`}
                        className="font-medium tabular-nums text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <Phone className="h-3.5 w-3.5 opacity-70" />
                        {formatBangladeshiPhone(person.phone)}
                      </a>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() =>
                          handleCopy(person.phone!, "phone", "মোবাইল নম্বর")
                        }
                        aria-label="মোবাইল নম্বর কপি করুন"
                      >
                        {copiedKey === "phone" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">অনির্ধারিত</span>
                  )}
                </div>

                {/* Father's Name */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">পিতার নাম</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-foreground">
                      {person.fatherName || "অনির্ধারিত"}
                    </span>
                    {person.fatherName && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() =>
                          handleCopy(person.fatherName!, "father", "পিতার নাম")
                        }
                        aria-label="পিতার নাম কপি করুন"
                      >
                        {copiedKey === "father" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>

                {/* Mother's Name */}
                <div className="flex items-center justify-between px-3 py-2 text-sm rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground text-xs">মাতার নাম</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-medium text-foreground">
                      {person.motherName || "অনির্ধারিত"}
                    </span>
                    {person.motherName && (
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0"
                        onClick={() =>
                          handleCopy(person.motherName!, "mother", "মাতার নাম")
                        }
                        aria-label="মাতার নাম কপি করুন"
                      >
                        {copiedKey === "mother" ? (
                          <Check className="h-3 w-3 text-emerald-600" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 4: System Record & Audit */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground px-1">
                সিস্টেম রেকর্ড ও অডিট
              </h3>

              <div className="space-y-1 rounded-lg bg-muted/20 border border-border p-1.5 text-xs">
                {/* Note: "except the নিবন্ধনের তারিখ" - strictly no copy button on registration date */}
                <div className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground">নিবন্ধনের তারিখ</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {new Date(person.createdAt).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>

                <div className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-muted/30 transition-colors">
                  <span className="text-muted-foreground">সর্বশেষ পরিবর্তন</span>
                  <span className="font-medium tabular-nums text-foreground">
                    {new Date(person.updatedAt).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Remove from Group Confirmation Dialog */}
      <AlertDialog open={removeDialogOpen} onOpenChange={setRemoveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>সদস্য অপসারণ নিশ্চিত করুন</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিতভাবে {person.fullName}-কে বর্তমান গ্রুপ থেকে সরাতে চান?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isRemoving}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleRemoveMembership();
              }}
              disabled={isRemoving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isRemoving ? "সরানো হচ্ছে..." : "গ্রুপ থেকে সরান"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Archive / Restore Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isArchived ? "সদস্য সক্রিয় করুন" : "সদস্য আর্কাইভ করুন"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {isArchived
                ? `আপনি কি '${person.fullName}'-কে পুনরায় সক্রিয় তালিকায় ফিরিয়ে আনতে চান?`
                : `আপনি কি '${person.fullName}'-কে আর্কাইভ করতে চান? ইনি সক্রিয় তালিকা ও গ্রুপ থেকে সরানো হবে।`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isArchiving}>বাতিল</AlertDialogCancel>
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
                ? "প্রক্রিয়াকরণ হচ্ছে..."
                : isArchived
                ? "সক্রিয় করুন"
                : "আর্কাইভ করুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
