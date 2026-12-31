"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertTriangle,
  MoreHorizontal,
  UserCog,
  FileSpreadsheet,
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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditSlugDialog } from "./edit-slug-dialog";
import { EditLeaderDialog } from "./edit-leader-dialog";
import { ChangeAssistantDialog } from "./change-assistant-dialog";
import { GroupDownloadMenu } from "./group-download-menu";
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
  const { t } = useI18n();
  const [editLeaderOpen, setEditLeaderOpen] = useState(false);
  const [editSlugOpen, setEditSlugOpen] = useState(false);
  const [changeAssistantOpen, setChangeAssistantOpen] = useState(false);

  const hasAssistant = Boolean(group.assistantLeader);
  const isReady = readinessIssues.length === 0;

  return (
    <div className="space-y-2.5 pb-2.5 border-b border-border">
      {/* Compact Group Identity & Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Leader & Assistant Info */}
        <div className="flex items-start gap-2.5 min-w-0">
          <Button
            variant="outline"
            size="icon-sm"
            className="shrink-0 mt-0.5"
            nativeButton={false}
            render={
              <Link href="/groups">
                <ArrowLeft className="size-4" />
                <span className="sr-only">{t.groupDetails.backToGroups}</span>
              </Link>
            }
          />
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-semibold text-foreground leading-snug">
                {t.groupDetails.groupLeader}: {group.leader.fullName}
              </h1>
              {group.leader.badgeNoOriginal && (
                <span className="inline-flex items-center gap-1.5 font-mono text-xs px-2 py-0.5 rounded-sm border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] font-semibold tabular-nums">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--badge-group-leader-dot)]" />
                  <span>{t.groupDetails.badge}: {group.leader.badgeNoOriginal}</span>
                </span>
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
                      className="inline-flex items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      aria-label={t.groupDetails.reportRuleInfo}
                    >
                      <Info className="size-3.5 text-muted-foreground hover:text-primary transition-colors" />
                    </button>
                  }
                />
                <TooltipContent side="right" className="max-w-xs">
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
                    <Badge variant="secondary" className="font-mono text-xs py-0 tabular-nums">
                      {t.groupDetails.badge}: {group.assistantLeader.badgeNoOriginal}
                    </Badge>
                  )}
                  {group.assistantLeader.phone && (
                    <span className="font-mono text-xs tabular-nums hidden sm:inline">
                      {formatBangladeshiPhone(group.assistantLeader.phone)}
                    </span>
                  )}
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => setChangeAssistantOpen(true)}
                      className="text-xs font-medium text-primary hover:underline ml-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1"
                    >
                      {t.groupDetails.changeAssistantAction}
                    </button>
                  )}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <span className="text-[var(--status-warning)] inline-flex items-center gap-1 font-medium text-xs">
                    <AlertTriangle className="size-3.5 shrink-0" />
                    <span>{t.groupDetails.noAssistantAssigned}</span>
                  </span>
                  {canManage && (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={() => setChangeAssistantOpen(true)}
                      className="h-6 px-2 text-xs border-[var(--status-warning-border)] text-[var(--status-warning)] hover:bg-[var(--status-warning-bg)]"
                    >
                      + {t.groupDetails.setAssistantAction}
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Top-Right Uniform h-8 (32px) Controls */}
        <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
          {isReady ? (
            <Badge variant="success" className="h-7 px-2.5 gap-1.5">
              <CheckCircle2 className="size-3.5" />
              <span>{t.groupDetails.readyBadge}</span>
            </Badge>
          ) : (
            <Badge variant="warning" className="h-7 px-2.5 gap-1.5">
              <AlertTriangle className="size-3.5" />
              <span>{t.groupDetails.needsFixBadge}</span>
            </Badge>
          )}

          <GroupDownloadMenu
            groupId={group.id}
            exportSlug={group.computedExportSlug}
            previewRows={previewRows}
          />

          {canManage && onAddMember && (
            <Button size="sm" onClick={onAddMember}>
              <UserPlus className="size-3.5" />
              <span>{t.groupDetails.addAnsar}</span>
            </Button>
          )}

          {canUpdate && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    variant="outline"
                    size="icon-sm"
                    aria-label={t.groupDetails.moreOptions}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => setEditLeaderOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <UserCog className="size-4 text-muted-foreground" />
                    <span>{t.groupDetails.changeLeader}</span>
                  </DropdownMenuItem>
                  {canManage && (
                    <DropdownMenuItem
                      onClick={() => setChangeAssistantOpen(true)}
                      className="cursor-pointer gap-2"
                    >
                      <UserCheck className="size-4 text-muted-foreground" />
                      <span>{t.groupDetails.changeAssistantAction}</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => setEditSlugOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <FileSpreadsheet className="size-4 text-muted-foreground" />
                    <span>{t.groupDetails.changeSlug}</span>
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Compact Inline Readiness Strip (Zero Double-Box Bloat) */}
      {!isReady && (
        <div className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {readinessIssues.map((issue, idx) => (
              <div key={idx} className="inline-flex items-center gap-2 text-foreground">
                <span className="size-1.5 rounded-full bg-[var(--status-warning-dot)] shrink-0" />
                <span className="font-medium">
                  {issue.code === "GROUP_MISSING_ASSISTANT_LEADER"
                    ? t.groupDetails.issueMissingAssistant
                    : issue.code === "GROUP_NO_MEMBERS"
                    ? t.groupDetails.issueNoMembers
                    : issue.messageBn}
                </span>
                {issue.code === "GROUP_MISSING_ASSISTANT_LEADER" && canManage && (
                  <button
                    type="button"
                    onClick={() => setChangeAssistantOpen(true)}
                    className="font-semibold text-primary hover:underline"
                  >
                    {t.groupDetails.setAssistantAction} →
                  </button>
                )}
                {issue.code === "GROUP_NO_MEMBERS" && canManage && onAddMember && (
                  <button
                    type="button"
                    onClick={onAddMember}
                    className="font-semibold text-primary hover:underline"
                  >
                    {t.groupDetails.addAnsar} →
                  </button>
                )}
                {issue.code === "GROUP_MISSING_LEADER" && canUpdate && (
                  <button
                    type="button"
                    onClick={() => setEditLeaderOpen(true)}
                    className="font-semibold text-primary hover:underline"
                  >
                    {t.groupDetails.changeLeader} →
                  </button>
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
    </div>
  );
}
