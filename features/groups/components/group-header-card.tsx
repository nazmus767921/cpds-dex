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
  UserPlus,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { formatBangladeshiPhone } from "@/domain/people/phone";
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
import { useI18n } from "@/lib/i18n";

interface GroupHeaderCardProps {
  group: GroupDetailWithRoster;
  eligibleLeaders: CandidateLeader[];
  canManage: boolean;
  canUpdate: boolean;
  readinessIssues: GroupReadinessIssue[];
  previewRows: GroupReportRow[];
  onAddMember?: () => void;
}

export function GroupHeaderCard({
  group,
  eligibleLeaders,
  canManage,
  canUpdate,
  readinessIssues,
  previewRows,
  onAddMember,
}: GroupHeaderCardProps) {
  const router = useRouter();
  const { t } = useI18n();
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
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {/* Leader & Assistant Info */}
        <div className="flex items-start gap-3">
          <Button
            variant="outline"
            size="sm"
            className="h-9 w-9 p-0 shrink-0 mt-0.5 active:scale-[0.96] transition-transform"
            nativeButton={false}
            render={
              <Link href="/groups">
                <ArrowLeft className="h-4 w-4" />
                <span className="sr-only">{t.groupDetails.backToGroups}</span>
              </Link>
            }
          />
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <span>{t.groupDetails.groupLeader}: {group.leader.fullName}</span>
              </h1>
              {group.leader.badgeNoOriginal && (
                <Badge
                  variant="outline"
                  className="font-mono text-xs bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 font-semibold tabular-nums"
                >
                  {t.groupDetails.badge}: {group.leader.badgeNoOriginal}
                </Badge>
              )}
              {group.leader.phone && (
                <span className="font-mono text-xs text-muted-foreground tabular-nums hidden md:inline">
                  {formatBangladeshiPhone(group.leader.phone)}
                </span>
              )}
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      className="inline-flex items-center text-muted-foreground hover:text-foreground focus:outline-none"
                      aria-label={t.groupDetails.reportRuleInfo}
                    >
                      <Info className="size-4 text-muted-foreground hover:text-primary transition-colors" />
                    </button>
                  }
                />
                <TooltipContent side="right" className="max-w-xs text-xs">
                  {t.groupDetails.reportRuleTooltip}
                </TooltipContent>
              </Tooltip>
            </div>

            {/* Assistant Leader Status Strip */}
            <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
              {group.assistantLeader ? (
                <div className="inline-flex items-center gap-1.5 flex-wrap">
                  <span className="font-medium text-foreground inline-flex items-center gap-1">
                    <ShieldCheck className="size-3.5 text-primary" />
                    <span>{t.groupDetails.assistantLeaderTitle}: {group.assistantLeader.fullName}</span>
                  </span>
                  {group.assistantLeader.badgeNoOriginal && (
                    <Badge variant="outline" className="font-mono text-[11px] py-0 h-4.5 tabular-nums">
                      {t.groupDetails.badge}: {group.assistantLeader.badgeNoOriginal}
                    </Badge>
                  )}
                  {group.assistantLeader.phone && (
                    <span className="font-mono text-[11px] tabular-nums hidden sm:inline">
                      {formatBangladeshiPhone(group.assistantLeader.phone)}
                    </span>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => setChangeAssistantOpen(true)}
                      className="text-[11px] font-medium text-primary hover:underline hover:text-primary/80 transition-colors ml-0.5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded px-1 active:scale-[0.96]"
                    >
                      {t.groupDetails.changeAssistantAction}
                    </button>
                  )}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <span className="text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 font-medium text-xs">
                    <AlertTriangle className="size-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>{t.groupDetails.noAssistantAssigned}</span>
                  </span>
                  {canManage && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setChangeAssistantOpen(true)}
                      className="h-5 px-1.5 text-[11px] font-medium border-dashed border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 active:scale-[0.96] transition-transform"
                    >
                      + {t.groupDetails.setAssistantAction}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right: Readiness Chip, Download Menu, Secondary Actions */}
        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          {/* Readiness Chip */}
          {isReady ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{t.groupDetails.readyBadge}</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{t.groupDetails.needsFixBadge}</span>
            </span>
          )}

          {/* Download Menu */}
          <GroupDownloadMenu
            groupId={group.id}
            exportSlug={group.computedExportSlug}
            previewRows={previewRows}
          />

          {/* Add Member Button */}
          {canManage && onAddMember && (
            <Button
              size="sm"
              onClick={onAddMember}
              className="gap-1.5 font-semibold text-xs sm:text-sm h-9 shadow-xs active:scale-[0.96] transition-transform"
            >
              <UserPlus className="h-4 w-4" />
              <span>{t.groupDetails.addAnsar}</span>
            </Button>
          )}

          {/* Secondary Actions Menu (⋯) */}
          {canUpdate && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 active:scale-[0.96] transition-transform"
                    aria-label={t.groupDetails.moreOptions}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => setEditLeaderOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <UserCog className="h-4 w-4" />
                    <span>{t.groupDetails.changeLeader}</span>
                  </DropdownMenuItem>
                  {canManage && (
                    <DropdownMenuItem
                      onClick={() => setChangeAssistantOpen(true)}
                      className="cursor-pointer gap-2"
                    >
                      <UserCheck className="h-4 w-4 text-primary" />
                      <span>{t.groupDetails.changeAssistantAction}</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => setEditSlugOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <FileSpreadsheet className="h-4 w-4" />
                    <span>{t.groupDetails.changeSlug}</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setArchiveDialogOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <Archive className="h-4 w-4" />
                    <span>{t.groupDetails.archiveGroup}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Readiness Warning Banner (if not ready) */}
      {!isReady && (
        <div className="bg-amber-500/10 border border-amber-500/25 rounded-lg p-3 text-xs text-amber-900 dark:text-amber-300 space-y-2">
          <div className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{t.groupDetails.readinessIssuesTitle}</span>
          </div>
          <div className="space-y-1.5">
            {readinessIssues.map((issue, idx) => (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-background/80 dark:bg-background/60 border border-amber-500/25 rounded-md px-3 py-2"
              >
                <div className="flex items-center gap-2 text-muted-foreground font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                  <span>
                    {issue.code === "GROUP_MISSING_ASSISTANT_LEADER"
                      ? t.groupDetails.issueMissingAssistant
                      : issue.code === "GROUP_NO_MEMBERS"
                      ? t.groupDetails.issueNoMembers
                      : issue.messageBn}
                  </span>
                </div>
                {issue.code === "GROUP_MISSING_ASSISTANT_LEADER" && canManage && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setChangeAssistantOpen(true)}
                    className="h-6 px-2.5 text-[11px] font-semibold self-start sm:self-auto bg-background border-amber-500/40 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 active:scale-[0.96] transition-transform shrink-0"
                  >
                    {t.groupDetails.setAssistantAction}
                  </Button>
                )}
                {issue.code === "GROUP_NO_MEMBERS" && canManage && onAddMember && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={onAddMember}
                    className="h-6 px-2.5 text-[11px] font-semibold self-start sm:self-auto bg-background border-amber-500/40 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 active:scale-[0.96] transition-transform shrink-0"
                  >
                    {t.groupDetails.addAnsar}
                  </Button>
                )}
                {issue.code === "GROUP_MISSING_LEADER" && canUpdate && (
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => setEditLeaderOpen(true)}
                    className="h-6 px-2.5 text-[11px] font-semibold self-start sm:self-auto bg-background border-amber-500/40 text-amber-900 dark:text-amber-200 hover:bg-amber-500/20 active:scale-[0.96] transition-transform shrink-0"
                  >
                    {t.groupDetails.changeLeader}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}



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
            <AlertDialogTitle>{t.groupDetails.archiveDialogTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {t.groupDetails.archiveDialogDesc}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleArchiveConfirm}
              disabled={isPending}
            >
              {isPending ? t.groupDetails.archivingState : t.groupDetails.archiveGroup}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
