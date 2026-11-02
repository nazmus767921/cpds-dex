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
  GripVertical,
} from "lucide-react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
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
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
  removeMemberFromGroupAction,
  addMemberToGroupAction,
  reorderGroupMembersAction,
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

interface SortableRosterRowProps {
  member: GroupRosterMember;
  index: number;
  canManage: boolean;
  isSearching: boolean;
  isPending: boolean;
  onPromoteToTop: (membershipId: string, name: string) => void;
  onTransfer: (candidate: { id: string; name: string }) => void;
  onRemove: (candidate: {
    id: string;
    personId: string;
    name: string;
    role: "assistant_group_leader" | "regular_member";
  }) => void;
}

function SortableRosterRow({
  member,
  index,
  canManage,
  isSearching,
  isPending,
  onPromoteToTop,
  onTransfer,
  onRemove,
}: SortableRosterRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: member.id,
    disabled: !canManage || isSearching,
  });

  const isAssistant = index === 0 || member.membershipRole === "assistant_group_leader";

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    position: isDragging ? "relative" : undefined,
    opacity: isDragging ? 0.6 : 1,
    background: isDragging ? "var(--accent)" : undefined,
  };

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={
        isAssistant
          ? "bg-primary/5 hover:bg-primary/10 border-l-4 border-l-primary"
          : "hover:bg-muted/40"
      }
    >
      {canManage && (
        <TableCell className="w-10 text-center px-1">
          {isSearching ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <span className="inline-flex cursor-not-allowed text-muted-foreground/30 p-1">
                    <GripVertical className="h-4 w-4" />
                  </span>
                }
              />
              <TooltipContent side="right">
                রস্টার সাজাতে সার্চ ফিল্টার মুছে ফেলুন
              </TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              {...attributes}
              {...listeners}
              aria-label={`পুনর্বিন্যাস করুন: ${member.name}`}
              className="inline-flex items-center justify-center p-1 rounded text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <GripVertical className="h-4 w-4" />
            </button>
          )}
        </TableCell>
      )}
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
            {!isAssistant && index > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPromoteToTop(member.id, member.name)}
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
                  {!isAssistant && index > 0 && (
                    <DropdownMenuItem
                      onClick={() => onPromoteToTop(member.id, member.name)}
                      disabled={isPending}
                      className="cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4 mr-2 text-primary" />
                      <span>১ম ক্রমিকে নিন (সহকারী লিডার)</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() =>
                      onTransfer({
                        id: member.personId,
                        name: member.name,
                      })
                    }
                    disabled={isPending}
                    className="cursor-pointer"
                  >
                    <ArrowRightLeft className="h-4 w-4 mr-2 text-muted-foreground" />
                    <span>অন্য গ্রুপে স্থানান্তর করুন</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() =>
                      onRemove({
                        id: member.id,
                        personId: member.personId,
                        name: member.name,
                        role: isAssistant ? "assistant_group_leader" : "regular_member",
                      })
                    }
                    disabled={isPending}
                    className="text-destructive focus:text-destructive cursor-pointer"
                  >
                    <UserMinus className="h-4 w-4 mr-2 text-destructive" />
                    <span>গ্রুপ থেকে অপসারণ করুন</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}

export function RosterTable({
  groupId,
  members,
  allGroups,
  canManage,
}: RosterTableProps) {
  const [prevMembers, setPrevMembers] = useState(members);
  const [localMembers, setLocalMembers] = useState(members);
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

  if (members !== prevMembers) {
    setPrevMembers(members);
    setLocalMembers(members);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const isSearching = search.trim().length > 0;
  const filteredMembers = localMembers.filter((m) => {
    if (!isSearching) return true;
    const term = search.toLowerCase();
    return (
      m.name.toLowerCase().includes(term) ||
      (m.ansarId && m.ansarId.toLowerCase().includes(term)) ||
      (m.badgeNo && m.badgeNo.toLowerCase().includes(term)) ||
      (m.phone && m.phone.includes(term))
    );
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = localMembers.findIndex((m) => m.id === active.id);
    const newIndex = localMembers.findIndex((m) => m.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const previousOrder = localMembers;
    const newOrder = arrayMove(localMembers, oldIndex, newIndex).map(
      (m, idx) => ({
        ...m,
        sortOrder: idx,
        membershipRole: (idx === 0
          ? "assistant_group_leader"
          : "regular_member") as "assistant_group_leader" | "regular_member",
      })
    );

    setLocalMembers(newOrder);

    startTransition(async () => {
      const res = await reorderGroupMembersAction({
        groupId,
        orderedMemberIds: newOrder.map((m) => m.id),
      });

      if (res.success) {
        toast.success("রস্টারের নতুন ক্রম সংরক্ষিত হয়েছে", {
          description: `সহকারী গ্রুপ লিডার: ${newOrder[0].name}`,
        });
      } else {
        setLocalMembers(previousOrder);
        toast.error(res.error || "রস্টার সাজাতে ব্যর্থ হয়েছে");
      }
    });
  };

  const handlePromoteToTop = (membershipId: string, memberName?: string) => {
    const currentIndex = localMembers.findIndex((m) => m.id === membershipId);
    if (currentIndex <= 0) return;

    const previousOrder = localMembers;
    const newOrder = arrayMove(localMembers, currentIndex, 0).map(
      (m, idx) => ({
        ...m,
        sortOrder: idx,
        membershipRole: (idx === 0
          ? "assistant_group_leader"
          : "regular_member") as "assistant_group_leader" | "regular_member",
      })
    );

    setLocalMembers(newOrder);

    startTransition(async () => {
      const res = await reorderGroupMembersAction({
        groupId,
        orderedMemberIds: newOrder.map((m) => m.id),
      });

      if (res.success) {
        toast.success(
          `${memberName || "সদস্যকে"} সহকারী গ্রুপ লিডার হিসেবে ১ম ক্রমিকে নির্ধারণ করা হয়েছে`
        );
      } else {
        setLocalMembers(previousOrder);
        toast.error(res.error || "সহকারী নির্ধারণ করতে ব্যর্থ হয়েছে");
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
            {enToBnDigits(localMembers.length)} জন
          </span>
        </div>
      </div>

      {/* Roster Table */}
      <div className="border rounded-md overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {canManage && (
                <TableHead className="w-10 text-center px-1">
                  <span className="sr-only">ক্রম পরিবর্তন</span>
                </TableHead>
              )}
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
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={filteredMembers.map((m) => m.id)}
              strategy={verticalListSortingStrategy}
            >
              <TableBody>
                {filteredMembers.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={canManage ? 6 : 4}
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
                  filteredMembers.map((member, index) => (
                    <SortableRosterRow
                      key={member.id}
                      member={member}
                      index={index}
                      canManage={canManage}
                      isSearching={isSearching}
                      isPending={isPending}
                      onPromoteToTop={handlePromoteToTop}
                      onTransfer={setTransferCandidate}
                      onRemove={setMemberToRemove}
                    />
                  ))
                )}
              </TableBody>
            </SortableContext>
          </DndContext>
        </Table>
      </div>

      {/* Transfer Member Dialog */}
      <TransferMemberDialog
        currentGroupId={groupId}
        personId={transferCandidate?.id ?? ""}
        personName={transferCandidate?.name ?? ""}
        allGroups={allGroups}
        open={!!transferCandidate}
        onOpenChange={(open) => !open && setTransferCandidate(null)}
      />

      {/* Remove Member Confirmation Dialog */}
      <AlertDialog
        open={!!memberToRemove}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>সদস্য অপসারণ নিশ্চিতকরণ</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিত যে{" "}
              <strong className="text-foreground">
                {memberToRemove?.name}
              </strong>
              -কে এই গ্রুপ থেকে অপসারণ করতে চান? অপসারণের পর পরবর্তী সদস্য
              স্বয়ংক্রিয়ভাবে সহকারী পদে পদোন্নতি পাবেন।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemoveMemberConfirm}
              disabled={isPending}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              অপসারণ করুন
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
