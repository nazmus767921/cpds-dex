"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  MoreHorizontal,
  ShieldCheck,
  ArrowRightLeft,
  UserMinus,
  Search,
  Users,
  Award,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  setAssistantGroupLeaderAction,
  demoteAssistantGroupLeaderAction,
  removeMemberFromGroupAction,
  addMemberToGroupAction,
} from "../actions/group-actions";
import { TransferMemberDialog } from "./transfer-member-dialog";
import type { GroupRosterMember, GroupListItem } from "../services/group-service";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { EmptyState } from "@/components/ui/empty-state";

interface RosterTableProps {
  groupId: string;
  members: GroupRosterMember[];
  allGroups: GroupListItem[];
  canManage: boolean;
}

export function RosterTable({
  groupId,
  members,
  allGroups,
  canManage,
}: RosterTableProps) {
  const [search, setSearch] = useState("");
  const [transferCandidate, setTransferCandidate] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<{
    id: string;
    personId: string;
    name: string;
    role: "assistant_group_leader" | "regular_member";
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const hasAssistant = members.some(
    (m) => m.membershipRole === "assistant_group_leader"
  );

  const filteredMembers = members.filter((m) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      m.name.toLowerCase().includes(term) ||
      (m.ansarId && m.ansarId.toLowerCase().includes(term)) ||
      (m.badgeNo && m.badgeNo.toLowerCase().includes(term)) ||
      (m.phone && m.phone.includes(term))
    );
  });

  const handlePromoteAssistant = (personId: string, memberName?: string) => {
    const previousAssistant = members.find(
      (m) => m.membershipRole === "assistant_group_leader"
    );

    startTransition(async () => {
      const res = await setAssistantGroupLeaderAction({
        groupId,
        personId,
      });
      if (res.success) {
        toast.success(
          `${memberName || "সদস্যকে"} সফলভাবে সহকারী গ্রুপ লিডার হিসেবে নির্ধারণ করা হয়েছে`,
          {
            action: {
              label: "পূর্বাবস্থা",
              onClick: async () => {
                if (previousAssistant) {
                  await setAssistantGroupLeaderAction({
                    groupId,
                    personId: previousAssistant.personId,
                  });
                  toast.success(
                    `${previousAssistant.name}-কে পুনরায় সহকারী করা হয়েছে`
                  );
                } else {
                  await demoteAssistantGroupLeaderAction({
                    groupId,
                    personId,
                  });
                  toast.success(
                    `${memberName || "সদস্যকে"} সাধারণ সদস্য হিসেবে রাখা হয়েছে`
                  );
                }
              },
            },
          }
        );
      } else {
        toast.error(res.error || "সহকারী গ্রুপ লিডার নির্ধারণ করতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleRemoveMemberConfirm = () => {
    if (!memberToRemove) return;
    const { id: membershipId, personId, name: memberName, role: memberRole } =
      memberToRemove;

    startTransition(async () => {
      const res = await removeMemberFromGroupAction({
        groupId,
        membershipId,
      });
      if (res.success) {
        toast.success(
          `${memberName || "সদস্যকে"} গ্রুপ থেকে অপসারণ করা হয়েছে`,
          {
            action: {
              label: "পূর্বাবস্থা",
              onClick: async () => {
                const restoreRes = await addMemberToGroupAction({
                  groupId,
                  personId,
                  membershipRole: memberRole,
                });
                if (restoreRes.success) {
                  toast.success(
                    `${memberName || "সদস্যকে"} পুনরায় গ্রুপে যুক্ত করা হয়েছে`
                  );
                } else {
                  toast.error(
                    restoreRes.error || "পূর্বাবস্থায় ফিরিয়ে আনা যায়নি"
                  );
                }
              },
            },
          }
        );
      } else {
        toast.error(res.error || "সদস্য অপসারণ করতে ব্যর্থ হয়েছে");
      }
      setMemberToRemove(null);
    });
  };

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="নাম, ব্যাজ বা আইডি দিয়ে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs sm:text-sm"
          />
        </div>
        <div className="text-xs text-muted-foreground">
          মোট সদস্য:{" "}
          <span className="font-semibold text-foreground font-mono">
            {enToBnDigits(members.length)} জন
          </span>
        </div>
      </div>

      {/* Roster Table */}
      <div className="border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">ক্র.</TableHead>
              <TableHead className="w-28">ব্যাজ নং</TableHead>
              <TableHead>নাম</TableHead>
              <TableHead>মোবাইল নং</TableHead>
              {canManage && (
                <TableHead className="w-36 text-right">
                  <span className="sr-only">অ্যাকশন</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMembers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canManage ? 5 : 4}
                  className="p-4 text-center text-muted-foreground"
                >
                  <EmptyState
                    icon={Users}
                    title="এই গ্রুপে কোনো সদস্য নেই"
                    description={
                      search
                        ? "অনুসন্ধানের সাথে মেলে এমন কোনো সদস্য নেই।"
                        : "ওপরের অনুসন্ধান বক্স থেকে সদস্য নির্বাচন করে গ্রুপে যোগ করুন।"
                    }
                    action={
                      search
                        ? {
                            label: "অনুসন্ধান মুছুন",
                            onClick: () => setSearch(""),
                          }
                        : undefined
                    }
                    className="border-0 shadow-none py-6"
                  />
                </TableCell>
              </TableRow>
            ) : (
              filteredMembers.map((member, index) => {
                const isAssistant =
                  member.membershipRole === "assistant_group_leader";

                return (
                  <TableRow
                    key={member.id}
                    className={
                      isAssistant
                        ? "bg-primary/5 hover:bg-primary/10 border-l-4 border-l-primary"
                        : "hover:bg-muted/40"
                    }
                  >
                    <TableCell className="text-center font-medium text-xs text-muted-foreground font-mono">
                      {enToBnDigits(index + 1)}
                    </TableCell>
                    <TableCell>
                      {member.badgeNo ? (
                        <Badge
                          variant="outline"
                          className="font-mono text-xs font-semibold"
                        >
                          {member.badgeNo}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {isAssistant && (
                          <Award className="h-4 w-4 text-primary shrink-0" />
                        )}
                        <span className="font-semibold text-foreground">
                          {member.name}
                        </span>
                        {isAssistant && (
                          <Badge
                            variant="default"
                            className="bg-primary text-primary-foreground font-medium text-[10px] px-1.5 py-0"
                          >
                            সহকারী
                          </Badge>
                        )}
                      </div>
                      {member.ansarId && (
                        <span className="text-[11px] text-muted-foreground block font-mono">
                          আইডি: {member.ansarId}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {member.phone ? formatBangladeshiPhone(member.phone) : "—"}
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {/* If no assistant exists yet in group, show direct button on row */}
                          {!hasAssistant && !isAssistant && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                handlePromoteAssistant(
                                  member.personId,
                                  member.name
                                )
                              }
                              disabled={isPending}
                              className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                              সহকারী করুন
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-xs"
                                  aria-label="আরও অপশন"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              }
                            />
                            <DropdownMenuContent align="end">
                              <DropdownMenuGroup>
                                {hasAssistant && !isAssistant && (
                                  <DropdownMenuItem
                                    onClick={() =>
                                      handlePromoteAssistant(
                                        member.personId,
                                        member.name
                                      )
                                    }
                                    disabled={isPending}
                                    className="cursor-pointer"
                                  >
                                    <ShieldCheck className="h-4 w-4 mr-2 text-primary" />
                                    <span>সহকারী গ্রুপ লিডার করুন</span>
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() =>
                                    setTransferCandidate({
                                      id: member.personId,
                                      name: member.name,
                                    })
                                  }
                                  disabled={isPending}
                                  className="cursor-pointer"
                                >
                                  <ArrowRightLeft className="h-4 w-4 mr-2" />
                                  <span>অন্য গ্রুপে স্থানান্তর</span>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  variant="destructive"
                                  onClick={() =>
                                    setMemberToRemove({
                                      id: member.id,
                                      personId: member.personId,
                                      name: member.name,
                                      role:
                                        member.membershipRole ===
                                        "assistant_group_leader"
                                          ? "assistant_group_leader"
                                          : "regular_member",
                                    })
                                  }
                                  disabled={isPending}
                                  className="cursor-pointer"
                                >
                                  <UserMinus className="h-4 w-4 mr-2" />
                                  <span>গ্রুপ থেকে অপসারণ</span>
                                </DropdownMenuItem>
                              </DropdownMenuGroup>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Transfer Member Modal */}
      {transferCandidate && (
        <TransferMemberDialog
          currentGroupId={groupId}
          personId={transferCandidate.id}
          personName={transferCandidate.name}
          allGroups={allGroups}
          open={Boolean(transferCandidate)}
          onOpenChange={(open) => {
            if (!open) setTransferCandidate(null);
          }}
        />
      )}

      {/* Remove Member Confirmation Dialog */}
      <AlertDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => {
          if (!open) setMemberToRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>সদস্য অপসারণ নিশ্চিতকরণ</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিত যে{" "}
              {memberToRemove?.name ? `"${memberToRemove.name}"-কে` : "এই সদস্যকে"}{" "}
              গ্রুপ থেকে অপসারণ করতে চান?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleRemoveMemberConfirm}
              disabled={isPending}
            >
              {isPending ? "অপসারণ হচ্ছে..." : "অপসারণ করুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
