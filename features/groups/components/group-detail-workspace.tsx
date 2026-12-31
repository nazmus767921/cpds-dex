"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { GroupHeaderCard } from "./group-header-card";
import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { AddMemberDialog } from "./add-member-dialog";
import { ExpressCheckinBar } from "./express-checkin-bar";
import { GroupLeadersMobileDrawer } from "./group-leaders-nav";
import { extractBadgeSuffix } from "@/domain/groups/group-badge-helpers";
import { getGroupReportPreviewRowsAction } from "@/features/groups/actions/group-actions";
import type {
  GroupDetailWithRoster,
  GroupListItem,
} from "../services/group-service";
import type { CandidateLeader } from "./create-group-dialog";
import type { GroupReadinessIssue, GroupReportRow } from "@/domain/reports/types";

interface GroupDetailWorkspaceProps {
  group: GroupDetailWithRoster;
  eligibleLeaders: CandidateLeader[];
  eligibleMembers: CandidateLeader[];
  allGroups: GroupListItem[];
  canManage: boolean;
  canUpdate: boolean;
  readinessIssues: GroupReadinessIssue[];
  previewRows: GroupReportRow[];
  departmentBadgePrefix?: string;
}

export function GroupDetailWorkspace({
  group,
  eligibleLeaders,
  eligibleMembers,
  allGroups,
  canManage,
  canUpdate,
  readinessIssues: initialIssues,
  previewRows: initialRows,
  departmentBadgePrefix,
}: GroupDetailWorkspaceProps) {
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [currentRows, setCurrentRows] = useState<GroupReportRow[]>(initialRows);
  const [currentIssues, setCurrentIssues] = useState<GroupReadinessIssue[]>(initialIssues);
  const [highlightedPersonId, setHighlightedPersonId] = useState<string | null>(null);

  // Sync state if initial server props update
  useEffect(() => {
    setCurrentRows(initialRows);
    setCurrentIssues(initialIssues);
  }, [initialRows, initialIssues]);

  const handleRefreshRoster = useCallback(
    async (addedPerson?: { id: string }) => {
      try {
        const res = await getGroupReportPreviewRowsAction(group.id);
        if (res.success && res.data) {
          setCurrentRows(res.data.rows);
          setCurrentIssues(res.data.issues);
          if (addedPerson?.id) {
            setHighlightedPersonId(addedPerson.id);
            setTimeout(() => {
              setHighlightedPersonId(null);
            }, 2500);
          }
        }
      } catch {
        toast.error("রোস্টার তথ্য রিফ্রেশ করা যায়নি");
      }
    },
    [group.id]
  );

  const currentBadgeSuffix = extractBadgeSuffix(group.leader.badgeNoOriginal);

  return (
    <div className="flex-1 flex flex-col min-h-0 h-full">
      {/* Mobile Drawer Navigation Trigger */}
      <div className="mb-3 lg:hidden shrink-0">
        <GroupLeadersMobileDrawer
          groups={allGroups}
          activeGroupId={group.id}
          currentLeaderName={group.leader.fullName}
          currentBadgeSuffix={currentBadgeSuffix}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 w-full flex flex-col gap-2.5 h-full min-h-0">
        {/* Top Header Card (Leader info, Readiness chip, Download/Print menu, ⋯ options, Add member button, Readiness warning, Assistant summary) */}
        <div className="shrink-0">
          <GroupHeaderCard
            group={group}
            eligibleLeaders={eligibleLeaders}
            canManage={canManage}
            canUpdate={canUpdate}
            readinessIssues={currentIssues}
            previewRows={currentRows}
            onAddMember={canManage ? () => setAddMemberOpen(true) : undefined}
          />
        </div>

        {/* On-Site Express Check-In Queue */}
        <div className="shrink-0">
          <ExpressCheckinBar
            groupId={group.id}
            canManage={canManage}
            onMemberAdded={handleRefreshRoster}
          />
        </div>

        {/* Main Full-Width Virtualized Ledger Table */}
        <div className="flex-1 min-h-0 flex flex-col">
          <GroupReportPreviewTable
            groupId={group.id}
            rows={currentRows}
            canEdit={canManage || canUpdate}
            canManage={canManage}
            allGroups={allGroups}
            departmentBadgePrefix={departmentBadgePrefix}
            highlightedPersonId={highlightedPersonId}
          />
        </div>
      </div>

      {/* Add Member Modal Dialog */}
      {canManage && (
        <AddMemberDialog
          groupId={group.id}
          eligibleCandidates={eligibleMembers}
          open={addMemberOpen}
          onOpenChange={(open) => {
            setAddMemberOpen(open);
            if (!open) {
              handleRefreshRoster();
            }
          }}
        />
      )}
    </div>
  );
}
