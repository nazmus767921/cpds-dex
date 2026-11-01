"use client";

import { useState, useTransition } from "react";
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

  const handlePromoteAssistant = (personId: string) => {
    startTransition(async () => {
      await setAssistantGroupLeaderAction({
        groupId,
        personId,
      });
    });
  };

  const handleRemoveMember = (membershipId: string) => {
    if (!confirm("আপনি কি নিশ্চিত যে এই সদস্যকে গ্রুপ রোস্টার থেকে অপসারণ করতে চান?")) {
      return;
    }
    startTransition(async () => {
      await removeMemberFromGroupAction({
        groupId,
        membershipId,
      });
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="সদস্যের নাম, আইডি বা ব্যাজ দিয়ে খুঁজুন..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="text-xs text-muted-foreground">
          মোট রোস্টার সদস্য:{" "}
          <span className="font-semibold text-foreground font-mono">
            {members.length} জন
          </span>
        </div>
      </div>

      <div className="border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">রোস্টার ক্র.</TableHead>
              <TableHead>নাম</TableHead>
              <TableHead>ব্যাজ নং</TableHead>
              <TableHead>আইডি নং</TableHead>
              <TableHead>মোবাইল নং</TableHead>
              <TableHead>দায়িত্ব / পদমর্যাদা</TableHead>
              <TableHead>ব্যাজ ধরন</TableHead>
              {canManage && <TableHead className="text-right">অ্যাকশন</TableHead>}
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
                    <p>রোস্টারে কোনো সদস্য পাওয়া যায়নি।</p>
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
                      {index + 1}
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
                      {/* Both assistant and regular member derived badge type is লাল */}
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
                                size="sm"
                                className="h-8 w-8 p-0"
                                disabled={isPending}
                              >
                                <MoreHorizontal className="h-4 w-4" />
                                <span className="sr-only">অ্যাকশন মেনু</span>
                              </Button>
                            }
                          />
                          <DropdownMenuContent align="end">
                            <DropdownMenuGroup>
                              {!isAssistant && (
                                <DropdownMenuItem
                                  onClick={() =>
                                    handlePromoteAssistant(member.personId)
                                  }
                                  className="cursor-pointer gap-2"
                                >
                                  <ShieldCheck className="h-4 w-4 text-primary" />
                                  <span>সহকারী লিডার হিসেবে নির্ধারণ</span>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem
                                onClick={() =>
                                  setTransferCandidate({
                                    id: member.personId,
                                    name: member.name,
                                  })
                                }
                                className="cursor-pointer gap-2"
                              >
                                <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                                <span>অন্য গ্রুপে স্থানান্তর</span>
                              </DropdownMenuItem>
                            </DropdownMenuGroup>
                            <DropdownMenuSeparator />
                            <DropdownMenuGroup>
                              <DropdownMenuItem
                                onClick={() => handleRemoveMember(member.id)}
                                className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                              >
                                <UserMinus className="h-4 w-4" />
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
    </div>
  );
}
