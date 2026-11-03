"use client";

import { useState, useCallback } from "react";
import { Users, FileSpreadsheet } from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { GroupHeaderCard } from "./group-header-card";
import { InlineAddMember } from "./inline-add-member";
import { RosterTable } from "./roster-table";
import { GroupReportView } from "./group-report-view";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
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
  initialTab?: "roster" | "report";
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
  initialTab = "roster",
}: GroupDetailWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<"roster" | "report">(initialTab);

  const handleTabChange = useCallback((newTab: "roster" | "report") => {
    setActiveTab(newTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", newTab);
      window.history.replaceState(null, "", url.toString());
    }
  }, []);

  const isReady = readinessIssues.length === 0;

  return (
    <div className="space-y-6">
      {/* Top Header Card (Leader info, Readiness chip, Download menu, ⋯ options, Readiness warning, Assistant summary) */}
      <GroupHeaderCard
        group={group}
        eligibleLeaders={eligibleLeaders}
        canManage={canManage}
        canUpdate={canUpdate}
        readinessIssues={readinessIssues}
        previewRows={previewRows}
        onSelectPreview={() => handleTabChange("report")}
      />

      {/* In-Page Navigation Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => handleTabChange(val as "roster" | "report")}
        className="space-y-4"
      >
        <div className="border-b pb-3">
          <TabsList className="bg-muted p-1 h-10 w-fit">
            <TabsTrigger
              value="roster"
              className="gap-2 normal-case tracking-normal font-semibold text-xs sm:text-sm px-3.5"
            >
              <Users className="size-4" />
              <span>সদস্য ব্যবস্থাপনা</span>
              <Badge
                variant="secondary"
                className="font-mono text-xs tabular-nums ml-1"
              >
                {enToBnDigits(group.rosterMembers.length)}
              </Badge>
            </TabsTrigger>

            <TabsTrigger
              value="report"
              className="gap-2 normal-case tracking-normal font-semibold text-xs sm:text-sm px-3.5"
            >
              <FileSpreadsheet className="size-4" />
              <span>প্রতিবেদন প্রিভিউ</span>
              {isReady ? (
                <span className="size-2 rounded-full bg-emerald-500 ml-0.5" title="প্রস্তুত" />
              ) : (
                <span className="size-2 rounded-full bg-amber-500 animate-pulse ml-0.5" title="সতর্কতা রয়েছে" />
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Member Roster Management */}
        <TabsContent value="roster" className="space-y-4 mt-0">
          {canManage && (
            <InlineAddMember
              groupId={group.id}
              eligibleCandidates={eligibleMembers}
              canAdd={canManage}
            />
          )}

          <div className="space-y-3">
            <RosterTable
              groupId={group.id}
              members={group.rosterMembers}
              allGroups={allGroups}
              canManage={canManage}
            />
          </div>
        </TabsContent>

        {/* Tab 2: Full-Width Report Preview & Actions */}
        <TabsContent value="report" className="space-y-4 mt-0">
          <GroupReportView
            groupId={group.id}
            groupName={group.leader.fullName}
            exportSlug={group.computedExportSlug}
            leader={{
              name: group.leader.fullName,
              badgeNo: group.leader.badgeNoOriginal,
            }}
            assistantLeader={
              group.assistantLeader
                ? {
                    name: group.assistantLeader.fullName,
                    badgeNo: group.assistantLeader.badgeNoOriginal,
                  }
                : null
            }
            readinessIssues={readinessIssues}
            previewRows={previewRows}
            canEdit={canManage || canUpdate}
            canManage={canManage}
            allGroups={allGroups}
            onFixIssues={() => handleTabChange("roster")}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
