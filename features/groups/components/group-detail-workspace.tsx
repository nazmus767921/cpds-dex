"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { GroupHeaderCard } from "./group-header-card";
import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { AddMemberDialog } from "./add-member-dialog";
import { ExpressCheckinBar } from "./express-checkin-bar";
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

  return (
    <div className="space-y-5 pb-10 sm:pb-14">
      {/* Top Header Card (Leader info, Readiness chip, Download/Print menu, ⋯ options, Add member button, Readiness warning, Assistant summary) */}
      <GroupHeaderCard
        group={group}
        eligibleLeaders={eligibleLeaders}
        canManage={canManage}
        canUpdate={canUpdate}
        readinessIssues={currentIssues}
        previewRows={currentRows}
        onAddMember={canManage ? () => setAddMemberOpen(true) : undefined}
      />

      {/* Main Full-Width Ledger Table */}
      <div className="space-y-3">
        <ExpressCheckinBar
          groupId={group.id}
          canManage={canManage}
          onMemberAdded={handleRefreshRoster}
        />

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
