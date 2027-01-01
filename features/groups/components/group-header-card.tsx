"use client";

import { useState, useTransition } from "react";
import Link from "next/link";

import { toast } from "sonner";
import {
  demoteAssistantGroupLeaderAction,
  setAssistantGroupLeaderAction,
} from "../actions/group-actions";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  WarningIcon,
  MoreHorizontalIcon,
  UserSettingsIcon,
  SpreadsheetIcon,
  UserAddIcon,
  ShieldCheckIcon,
  ShieldOffIcon,
  UserCheckIcon,
} from "@/lib/icons";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  const [isDemoting, startDemoteTransition] = useTransition();

  const hasAssistant = Boolean(group.assistantLeader);
  const isReady = readinessIssues.length === 0;

  const handleDemoteAssistant = () => {
    const current = group.assistantLeader;
    if (!current) return;

    startDemoteTransition(async () => {
      const res = await demoteAssistantGroupLeaderAction({
        groupId: group.id,
        personId: current.personId,
      });

      if (res.success) {
        toast.success(
          `${current.fullName}-কে সহকারী গ্রুপ লিডার থেকে সরিয়ে সাধারণ আনসার করা হয়েছে`,
          {
            action: {
              label: "পূর্বাবস্থা",
              onClick: async () => {
                const restoreRes = await setAssistantGroupLeaderAction({
                  groupId: group.id,
                  personId: current.personId,
                });
                if (restoreRes.success) {
                  toast.success(`${current.fullName}-কে পুনরায় সহকারী করা হয়েছে`);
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
        toast.error(res.error || "সহকারী থেকে সরাতে ব্যর্থ হয়েছে");
      }
    });
  };

  return (
    <div className="space-y-2 pb-2.5 border-b border-border">
      {/* Compact Command Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        {/* Leader & Assistant Identity */}
        <div className="flex items-start gap-2.5 min-w-0">
          <Button
            variant="outline"
            size="icon-sm"
            className="shrink-0 mt-0.5"
            nativeButton={false}
            render={
              <Link href="/groups">
                <ArrowLeftIcon className="size-3.5" />
                <span className="sr-only">{t.groupDetails.backToGroups}</span>
              </Link>
            }
          />
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
                {t.groupDetails.groupLeader}: {group.leader.fullName}
              </h1>
              {group.leader.badgeNoOriginal && (
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] px-1.5 py-0.5 rounded-[4px] border border-[var(--badge-group-leader-border)] bg-[var(--badge-group-leader-bg)] text-[var(--badge-group-leader)] font-semibold tabular-nums">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--badge-group-leader-dot)]" />
                  <span>{group.leader.badgeNoOriginal}</span>
                </span>
              )}
              {group.leader.phone && (
                <span className="font-mono text-xs text-muted-foreground tabular-nums hidden md:inline">
                  {formatBangladeshiPhone(group.leader.phone)}
                </span>
              )}
            </div>

            {/* Quiet Metadata Strip: Assistant Leader */}
            <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-muted-foreground">
              {group.assistantLeader ? (
                <>
                  <span className="inline-flex items-center gap-1 text-foreground/85 font-medium">
                    <ShieldCheckIcon className="size-3.5 text-primary shrink-0" />
                    <span>{t.groupDetails.assistantLeaderTitle}: {group.assistantLeader.fullName}</span>
                  </span>
                  {group.assistantLeader.badgeNoOriginal && (
                    <>
                      <span className="text-border" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums text-[11px] text-foreground/80">
                        {group.assistantLeader.badgeNoOriginal}
                      </span>
                    </>
                  )}
                  {group.assistantLeader.phone && (
                    <>
                      <span className="text-border hidden sm:inline" aria-hidden="true">·</span>
                      <span className="font-mono text-[11px] tabular-nums hidden sm:inline">
                        {formatBangladeshiPhone(group.assistantLeader.phone)}
                      </span>
                    </>
                  )}
                  {canManage && (
                    <>
                      <span className="text-border" aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setChangeAssistantOpen(true)}
                        className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                      >
                        {t.groupDetails.changeAssistantAction}
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="inline-flex items-center gap-2">
                  <span className="text-[var(--status-warning)] inline-flex items-center gap-1 font-medium text-xs">
                    <WarningIcon className="size-3.5 shrink-0" />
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
        <div className="flex items-center gap-1.5 self-start sm:self-center shrink-0">
          {isReady ? (
            <Badge variant="success" className="h-8 px-2.5 gap-1.5 text-xs">
              <CheckCircleIcon className="size-3.5" />
              <span>{t.groupDetails.readyBadge}</span>
            </Badge>
          ) : (
            <Badge variant="warning" className="h-8 px-2.5 gap-1.5 text-xs">
              <WarningIcon className="size-3.5" />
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
              <UserAddIcon className="size-3.5" />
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
                    <MoreHorizontalIcon className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuGroup>
                  <DropdownMenuItem
                    onClick={() => setEditLeaderOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <UserSettingsIcon className="size-4 text-muted-foreground" />
                    <span>{t.groupDetails.changeLeader}</span>
                  </DropdownMenuItem>
                  {canManage && (
                    <DropdownMenuItem
                      onClick={() => setChangeAssistantOpen(true)}
                      className="cursor-pointer gap-2"
                    >
                      <UserCheckIcon className="size-4 text-muted-foreground" />
                      <span>{t.groupDetails.changeAssistantAction}</span>
                    </DropdownMenuItem>
                  )}
                  {canManage && hasAssistant && (
                    <DropdownMenuItem
                      onClick={handleDemoteAssistant}
                      disabled={isDemoting}
                      variant="destructive"
                      className="cursor-pointer gap-2"
                    >
                      <ShieldOffIcon className="size-4" />
                      <span>{t.groupDetails.removeAssistantAction}</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={() => setEditSlugOpen(true)}
                    className="cursor-pointer gap-2"
                  >
                    <SpreadsheetIcon className="size-4 text-muted-foreground" />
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
