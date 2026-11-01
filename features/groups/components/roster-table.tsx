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
  removeMemberFromGroupAction,
} from "../actions/group-actions";
import { TransferMemberDialog } from "./transfer-member-dialog";
import type { GroupRosterMember, GroupListItem } from "../services/group-service";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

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
  const [isPending, startTransition] = useTransition();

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

  const [memberToRemove, setMemberToRemove] = useState<{ id: string; name: string } | null>(null);

  const handlePromoteAssistant = (personId: string, memberName?: string) => {
    startTransition(async () => {
      const res = await setAssistantGroupLeaderAction({
        groupId,
        personId,
      });
      if (res.success) {
        toast.success(`${memberName || "সদস্যকে"} সফলভাবে সহকারী গ্রুপ লিডার হিসেবে নির্ধারণ করা হয়েছে`);
      } else {
        toast.error(res.error || "সহকারী গ্রুপ লিডার নির্ধারণ করতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handleRemoveMemberConfirm = () => {
    if (!memberToRemove) return;
    const { id: membershipId, name: memberName } = memberToRemove;
    startTransition(async () => {
      const res = await removeMemberFromGroupAction({
        groupId,
        membershipId,
      });
      if (res.success) {
        toast.success(`${memberName || "সদস্যকে"} গ্রুপ থেকে অপসারণ করা হয়েছে`);
      } else {
        toast.error(res.error || "সদস্য অপসারণ করতে ব্যর্থ হয়েছে");
      }
      setMemberToRemove(null);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="সদস্যের নাম, আইডি বা ব্যাজ দিয়ে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="text-xs text-muted-foreground">
          মোট সদস্য:{" "}
          <span className="font-semibold text-foreground font-mono">
            {enToBnDigits(members.length)} জন
          </span>
        </div>
      </div>

      <div className="border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">ক্র.</TableHead>
              <TableHead>নাম</TableHead>
              <TableHead>ব্যাজ নং</TableHead>
              <TableHead>আইডি নং</TableHead>
              <TableHead>মোবাইল নং</TableHead>
              <TableHead>দায়িত্ব</TableHead>
              <TableHead>ব্যাজ ধরন</TableHead>
              {canManage && (
                <TableHead className="w-16 text-right">
                  <span className="sr-only">আরও অপশন</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredMembers.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={canManage ? 8 : 7}
                  className="h-32 text-center text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Users className="h-8 w-8 text-muted-foreground/50" />
                    <p>এই গ্রুপে কোনো সদস্য পাওয়া যায়নি।</p>
                  </div>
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
                      <div className="font-semibold text-foreground flex items-center gap-1.5">
                        {isAssistant && (
                          <Award className="h-4 w-4 text-primary shrink-0" />
                        )}
                        <span>{member.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {member.badgeNo ? (
                        <span className="font-mono text-sm font-medium">
                          {member.badgeNo}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {member.ansarId ?? "—"}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">
                      {member.phone ?? "—"}
                    </TableCell>
                    <TableCell>
                      {isAssistant ? (
                        <Badge
                          variant="default"
                          className="bg-primary text-primary-foreground font-medium text-xs"
                        >
                          সহকারী গ্রুপ লিডার
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="text-xs font-normal">
                          সাধারণ সদস্য
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30 text-xs"
                      >
                        লাল
                      </Badge>
                    </TableCell>
                    {canManage && (
                      <TableCell className="text-right">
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
                              {!isAssistant && (
                                <DropdownMenuItem
                                  onClick={() => handlePromoteAssistant(member.personId, member.name)}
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
                                    name: member.name,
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
              আপনি কি নিশ্চিত যে {memberToRemove?.name ? `"${memberToRemove.name}"-কে` : "এই সদস্যকে"} গ্রুপ থেকে অপসারণ করতে চান?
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
