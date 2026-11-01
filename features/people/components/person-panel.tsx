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
import { Card } from "@/components/ui/card";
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
  Info,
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
          className="w-full sm:max-w-lg overflow-y-auto p-6"
        >
          <SheetHeader className="space-y-3 pb-4 border-b border-border">
            <div className="flex items-start justify-between gap-3 pr-6">
              <div>
                <SheetTitle className="text-xl sm:text-2xl font-bold text-foreground">
                  {person.fullName}
                </SheetTitle>
                <SheetDescription className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  সদস্য প্রোফাইল ও গ্রুপ অন্তর্ভুক্তি
                </SheetDescription>
              </div>

              <div className="flex items-center gap-1.5">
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
                          className={isArchived ? "" : "text-destructive focus:text-destructive"}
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

            <div className="flex items-center gap-2 flex-wrap pt-1">
              <Badge
                variant={isArchived ? "secondary" : "default"}
                className={
                  isArchived
                    ? "bg-muted text-muted-foreground"
                    : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                }
              >
                {isArchived ? "আর্কাইভ" : "সক্রিয়"}
              </Badge>

              <Badge variant="outline" className="text-xs font-normal">
                {person.designationNameBn ?? "সাধারণ সদস্য"}
              </Badge>

              {person.badgeTypeLabel && (
                <Badge
                  variant="outline"
                  className={`text-xs ${getBadgeColorClass(person.badgeTypeLabel)}`}
                >
                  {person.badgeTypeLabel}
                </Badge>
              )}
            </div>
          </SheetHeader>

          <div className="space-y-6 py-6">
            {/* Group Assignment Section */}
            <Card className="p-4 space-y-3.5 bg-muted/20 border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-primary" />
                  <span className="font-semibold text-sm text-foreground">
                    গ্রুপ অন্তর্ভুক্তি
                  </span>
                </div>
              </div>

              {isTopRole ? (
                <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    ইনি শীর্ষ পদে ({person.designationNameBn}) নিযুক্ত আছেন, তাই কোনো গ্রুপে অন্তর্ভুক্ত হবেন না।
                  </span>
                </div>
              ) : isLeader ? (
                <div className="space-y-2">
                  <div className="rounded-md border border-primary/20 bg-primary/5 p-3 text-xs text-foreground space-y-1.5">
                    <div className="font-medium flex items-center gap-1.5">
                      <UserCheck className="h-4 w-4 text-primary" />
                      ইনি একটি গ্রুপের লিডার
                    </div>
                    <p className="text-muted-foreground">
                      লিডার পরিবর্তন করতে গ্রুপ ব্যবস্থাপনা পাতায় যান।
                    </p>
                  </div>
                  {person.activeGroup && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs"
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
                  <div className="rounded-md border border-border bg-card p-3 space-y-1 text-xs">
                    <div className="text-muted-foreground">বর্তমান গ্রুপ:</div>
                    <Link
                      href={`/groups/${person.activeGroup.groupId}`}
                      className="font-semibold text-sm text-primary hover:underline flex items-center gap-1"
                    >
                      গ্রুপ লিডার: {person.activeGroup.leaderName}
                      {person.activeGroup.leaderBadge && (
                        <span className="font-mono text-xs">
                          ({person.activeGroup.leaderBadge})
                        </span>
                      )}
                    </Link>
                    <div className="pt-1">
                      <Badge variant="secondary" className="text-xs font-normal">
                        {person.activeGroup.role === "assistant_group_leader"
                          ? "সহকারী গ্রুপ লিডার"
                          : "সাধারণ সদস্য"}
                      </Badge>
                    </div>
                  </div>

                  {canEdit && (
                    <div className="space-y-2 pt-1">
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

                      <div className="pt-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRemoveDialogOpen(true)}
                          className="text-xs text-destructive hover:bg-destructive/10 w-full justify-center"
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
                  <div className="rounded-md border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                    বর্তমানে কোনো সক্রিয় গ্রুপে নেই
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
            </Card>

            {/* Profile Fields Section */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                ব্যক্তিগত তথ্যাদি
              </h3>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Card className="p-3">
                  <div className="text-xs text-muted-foreground">ব্যাজ নম্বর</div>
                  <div className="mt-1 font-mono text-base font-semibold text-foreground">
                    {person.badgeNoOriginal || "—"}
                  </div>
                </Card>

                <Card className="p-3">
                  <div className="text-xs text-muted-foreground">আনসার আইডি</div>
                  <div className="mt-1 font-mono uppercase font-medium text-foreground text-sm">
                    {person.ansarId || "—"}
                  </div>
                </Card>

                <Card className="p-3">
                  <div className="text-xs text-muted-foreground">কার্ড / কোড নং</div>
                  <div className="mt-1 font-mono uppercase font-medium text-foreground text-sm">
                    {person.codeNo || "—"}
                  </div>
                </Card>

                <Card className="p-3">
                  <div className="text-xs text-muted-foreground">মোবাইল নম্বর</div>
                  <div className="mt-1 font-mono font-medium text-foreground text-sm">
                    {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
                  </div>
                </Card>

                <Card className="p-3">
                  <div className="text-xs text-muted-foreground">পিতার নাম</div>
                  <div className="mt-1 font-medium text-foreground text-sm">
                    {person.fatherName || "—"}
                  </div>
                </Card>

                <Card className="p-3">
                  <div className="text-xs text-muted-foreground">মাতার নাম</div>
                  <div className="mt-1 font-medium text-foreground text-sm">
                    {person.motherName || "—"}
                  </div>
                </Card>

                <Card className="p-3 sm:col-span-2">
                  <div className="text-xs text-muted-foreground">নিবন্ধনের তারিখ</div>
                  <div className="mt-1 text-xs font-medium tabular-nums text-foreground">
                    {new Date(person.createdAt).toLocaleDateString("bn-BD", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                </Card>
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
