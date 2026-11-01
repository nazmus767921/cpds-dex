"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertTriangle,
  MoreHorizontal,
  UserCog,
  FileSpreadsheet,
  Archive,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { EditSlugDialog } from "./edit-slug-dialog";
import { EditLeaderDialog } from "./edit-leader-dialog";
import { ChangeAssistantDialog } from "./change-assistant-dialog";
import { GroupDownloadMenu } from "./group-download-menu";
import { archiveGroupAction } from "../actions/group-actions";
import type { GroupDetailWithRoster } from "../services/group-service";
import type { CandidateLeader } from "./create-group-dialog";
import type { GroupReadinessIssue, GroupReportRow } from "@/domain/reports/types";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

interface GroupHeaderCardProps {
  group: GroupDetailWithRoster;
  eligibleLeaders: CandidateLeader[];
  canManage: boolean;
  canUpdate: boolean;
  readinessIssues: GroupReadinessIssue[];
  previewRows: GroupReportRow[];
}

export function GroupHeaderCard({
  group,
  eligibleLeaders,
  canManage,
  canUpdate,
  readinessIssues,
  previewRows,
}: GroupHeaderCardProps) {
  const router = useRouter();
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [editLeaderOpen, setEditLeaderOpen] = useState(false);
  const [editSlugOpen, setEditSlugOpen] = useState(false);
  const [changeAssistantOpen, setChangeAssistantOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const hasAssistant = Boolean(group.assistantLeader);
  const isReady = readinessIssues.length === 0;

  const handleArchiveConfirm = () => {
    startTransition(async () => {
      const result = await archiveGroupAction({ groupId: group.id });
      if (result.success) {
        toast.success("গ্রুপটি সফলভাবে আর্কাইভ করা হয়েছে");
        setArchiveDialogOpen(false);
        router.push("/groups");
      } else {
        toast.error(result.error || "গ্রুপ আর্কাইভ করতে ব্যর্থ হয়েছে");
        setArchiveDialogOpen(false);
      }
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        {/* Leader Info with Tooltip */}
        <div className="flex items-center gap-3">
          <Link href="/groups">
            <Button variant="outline" size="sm" className="h-9 w-9 p-0">
              <ArrowLeft className="h-4 w-4" />
              <span className="sr-only">গ্রুপ তালিকায় ফিরে যান</span>
            </Button>
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
              <span>গ্রুপ লিডার: {group.leader.fullName}</span>
            </h1>
            {group.leader.badgeNoOriginal && (
              <Badge
                variant="outline"
                className="font-mono text-xs bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 font-semibold"
              >
                ব্যাজ: {group.leader.badgeNoOriginal}
              </Badge>
            )}
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    className="inline-flex items-center text-muted-foreground hover:text-foreground focus:outline-none"
                    aria-label="রিপোর্ট নিয়ম নীতি তথ্য"
                  >
                    <Info className="size-4 text-muted-foreground hover:text-primary transition-colors" />
                  </button>
                }
              />
              <TooltipContent side="right" className="max-w-xs text-xs">
                গ্রুপ লিডারের নাম রিপোর্টে ছাপা হয় না; শুধু ফাইলের নাম হিসেবে
                ব্যবহৃত হয়।
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Top-Right: Readiness Chip, Download Menu, Secondary Actions */}
        <div className="flex items-center gap-2">
          {/* Readiness Chip */}
          {isReady ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>প্রস্তুত</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>ঠিক করা দরকার</span>
            </span>
          )}

          {/* Download Menu */}
          <GroupDownloadMenu
            groupId={group.id}
            exportSlug={group.computedExportSlug}
            previewRows={previewRows}
          />

          {/* Secondary Actions Menu (⋯) */}
          {canUpdate && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9"
                    aria-label="আরও অপশন"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => setEditLeaderOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <UserCog className="h-4 w-4" />
                    <span>লিডার পরিবর্তন</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setEditSlugOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>ফাইলের নাম পরিবর্তন</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setArchiveDialogOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <Archive className="h-4 w-4" />
                    <span>গ্রুপ আর্কাইভ</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Readiness Warning Banner (if not ready) */}
      {!isReady && (
        <div className="bg-amber-500/10 border border-amber-500/25 rounded-lg p-3 text-xs text-amber-900 dark:text-amber-300 space-y-1.5">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>রিপোর্টের জন্য নিচের বিষয়গুলো ঠিক করা প্রয়োজন:</span>
          </div>
          <ul className="list-disc list-inside space-y-0.5 pl-1 text-muted-foreground">
            {readinessIssues.map((issue, idx) => (
              <li key={idx}>
                {issue.code === "GROUP_MISSING_ASSISTANT_LEADER"
                  ? "সহকারী নেই — নিচের তালিকা থেকে একজনকে সহকারী করুন।"
                  : issue.code === "GROUP_NO_MEMBERS"
                  ? "গ্রুপে কোনো সদস্য নেই — ওপরের অনুসন্ধান থেকে সদস্য যোগ করুন।"
                  : issue.messageBn}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Assistant & Member Count Summary Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 rounded-lg border bg-card">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground font-medium">
            সহকারী:
          </span>
          {hasAssistant ? (
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                {group.assistantLeader?.fullName}
              </span>
              {group.assistantLeader?.badgeNoOriginal && (
                <Badge variant="outline" className="font-mono text-xs">
                  ব্যাজ: {group.assistantLeader.badgeNoOriginal}
                </Badge>
              )}
              {canManage && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setChangeAssistantOpen(true)}
                  className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground ml-1"
                >
                  পরিবর্তন
                </Button>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Badge
                variant="destructive"
                className="bg-destructive/15 text-destructive border-destructive/20 text-xs"
              >
                নির্ধারিত হয়নি
              </Badge>
              <span className="text-xs text-amber-700 dark:text-amber-400">
                (নিচের তালিকা থেকে একজনকে সহকারী করুন)
              </span>
            </div>
          )}
        </div>

        <div className="text-xs text-muted-foreground flex items-center gap-2">
          <span>সদস্য সংখ্যা:</span>
          <Badge
            variant="secondary"
            className="font-mono font-bold text-xs text-foreground"
          >
            {enToBnDigits(group.rosterMembers.length)} জন
          </Badge>
        </div>
      </div>

      {/* Controlled Dialogs */}
      <EditLeaderDialog
        groupId={group.id}
        currentLeaderId={group.leaderPersonId}
        currentLeaderName={group.leader.fullName}
        eligibleLeaders={eligibleLeaders}
        canEdit={canUpdate}
        open={editLeaderOpen}
        onOpenChange={setEditLeaderOpen}
        trigger={null}
      />

      <EditSlugDialog
        groupId={group.id}
        currentSlug={group.computedExportSlug}
        currentOverride={group.exportSlugOverride}
        canEdit={canUpdate}
        open={editSlugOpen}
        onOpenChange={setEditSlugOpen}
        trigger={null}
      />

      <ChangeAssistantDialog
        groupId={group.id}
        currentAssistantPersonId={group.assistantLeader?.personId}
        rosterMembers={group.rosterMembers}
        open={changeAssistantOpen}
        onOpenChange={setChangeAssistantOpen}
      />

      {/* Archive Group Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>গ্রুপ আর্কাইভ নিশ্চিতকরণ</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিত যে এই গ্রুপটি আর্কাইভ করতে চান? এতে গ্রুপের সকল সদস্যপদ
              নিষ্ক্রিয় হবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleArchiveConfirm}
              disabled={isPending}
            >
              {isPending ? "আর্কাইভ হচ্ছে..." : "আর্কাইভ করুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
