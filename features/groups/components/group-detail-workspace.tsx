"use client";

import { useState } from "react";
import { GroupHeaderCard } from "./group-header-card";
import { GroupReportPreviewTable } from "@/features/reports/components/group-report-preview-table";
import { AddMemberDialog } from "./add-member-dialog";
import { ExpressCheckinBar } from "./express-checkin-bar";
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
}

export function GroupDetailWorkspace({
  group,
  eligibleLeaders,
  eligibleMembers,
  allGroups,
  canManage,
  canUpdate,
  readinessIssues,
  previewRows,
}: GroupDetailWorkspaceProps) {
  const [addMemberOpen, setAddMemberOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Top Header Card (Leader info, Readiness chip, Download/Print menu, ⋯ options, Add member button, Readiness warning, Assistant summary) */}
      <GroupHeaderCard
        group={group}
        eligibleLeaders={eligibleLeaders}
        canManage={canManage}
        canUpdate={canUpdate}
        readinessIssues={readinessIssues}
        previewRows={previewRows}
        onAddMember={canManage ? () => setAddMemberOpen(true) : undefined}
      />

      {/* Main Full-Width Ledger Table */}
      <div className="space-y-3.5">
        <ExpressCheckinBar groupId={group.id} canManage={canManage} />

        <GroupReportPreviewTable
          groupId={group.id}
          rows={previewRows}
          canEdit={canManage || canUpdate}
          canManage={canManage}
          allGroups={allGroups}
        />
      </div>

      {/* Add Member Modal Dialog */}
      {canManage && (
        <AddMemberDialog
          groupId={group.id}
          eligibleCandidates={eligibleMembers}
          open={addMemberOpen}
          onOpenChange={setAddMemberOpen}
        />
      )}
    </div>
  );
}
