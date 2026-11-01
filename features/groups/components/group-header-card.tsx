"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  CheckCircle2,
  Phone,
  FileSpreadsheet,
  Archive,
  Info,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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
import { EditSlugDialog } from "./edit-slug-dialog";
import { EditLeaderDialog } from "./edit-leader-dialog";
import { archiveGroupAction } from "../actions/group-actions";
import type { GroupDetailWithRoster } from "../services/group-service";
import type { CandidateLeader } from "./create-group-dialog";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

interface GroupHeaderCardProps {
  group: GroupDetailWithRoster;
  eligibleLeaders: CandidateLeader[];
  canManage: boolean;
  canUpdate: boolean;
}

export function GroupHeaderCard({
  group,
  eligibleLeaders,
  canUpdate,
}: GroupHeaderCardProps) {
  const router = useRouter();
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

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

  const hasAssistant = Boolean(group.assistantLeader);

  return (
    <div className="space-y-4">
      {/* Policy Notice as a brief line with Tooltip */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-md border border-border/40">
        <span className="font-medium text-foreground">গ্রুপ লিডার: {group.leader.fullName}</span>
        <Tooltip>
          <TooltipTrigger
            render={
              <button
                type="button"
                className="inline-flex items-center text-muted-foreground hover:text-foreground focus:outline-none"
                aria-label="রিপোর্ট নিয়ম নীতি তথ্য"
              >
                <Info className="size-3.5 text-primary" />
              </button>
            }
          />
          <TooltipContent side="right" className="max-w-xs text-xs">
            গ্রুপ লিডারের নাম রিপোর্টে ছাপা হয় না; শুধু ফাইলের নাম হিসেবে ব্যবহৃত হয়। সদস্য তালিকার ১ম সারি সহকারী গ্রুপ লিডার হিসেবে নির্ধারিত হয়।
          </TooltipContent>
        </Tooltip>
      </div>

      {/* Top Banner / Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Leader Card */}
        <Card className="border-l-4 border-l-amber-500 bg-card">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  গ্রুপ লিডার
                </span>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {group.leader.fullName}
                </h3>
              </div>
              <Badge
                variant="outline"
                className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 font-medium"
              >
                কমলা
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div>
                <span>ব্যাজ নং: </span>
                <span className="font-mono font-semibold text-foreground">
                  {group.leader.badgeNoOriginal ?? "—"}
                </span>
              </div>
              <div>
                <span>আইডি নং: </span>
                <span className="font-mono text-foreground">
                  {group.leader.ansarId ?? "—"}
                </span>
              </div>
              {group.leader.phone && (
                <div className="col-span-2 flex items-center gap-1 text-foreground">
                  <Phone className="h-3 w-3 text-muted-foreground" />
                  <span>{group.leader.phone}</span>
                </div>
              )}
            </div>

            {canUpdate && (
              <div className="pt-1 flex items-center justify-between border-t border-border/50">
                <EditLeaderDialog
                  groupId={group.id}
                  currentLeaderId={group.leaderPersonId}
                  currentLeaderName={group.leader.fullName}
                  eligibleLeaders={eligibleLeaders}
                  canEdit={canUpdate}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setArchiveDialogOpen(true)}
                  disabled={isPending}
                  className="text-destructive hover:text-destructive h-8 px-2 text-xs"
                >
                  <Archive className="h-3.5 w-3.5 mr-1" />
                  আর্কাইভ
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Assistant Leader Card */}
        <Card className={`border-l-4 ${hasAssistant ? "border-l-emerald-500" : "border-l-amber-500"} bg-card`}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  সহকারী গ্রুপ লিডার
                </span>
                <h3 className="text-lg font-bold text-foreground mt-0.5">
                  {hasAssistant ? group.assistantLeader?.fullName : "নির্ধারিত হয়নি"}
                </h3>
              </div>
              {hasAssistant ? (
                <Badge
                  variant="outline"
                  className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/30"
                >
                  লাল
                </Badge>
              ) : (
                <Badge variant="destructive" className="bg-destructive/15 text-destructive border-destructive/20">
                  অনুপস্থিত
                </Badge>
              )}
            </div>

            {hasAssistant ? (
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div>
                  <span>ব্যাজ নং: </span>
                  <span className="font-mono font-semibold text-foreground">
                    {group.assistantLeader?.badgeNoOriginal ?? "—"}
                  </span>
                </div>
                <div>
                  <span>আইডি নং: </span>
                  <span className="font-mono text-foreground">
                    {group.assistantLeader?.ansarId ?? "—"}
                  </span>
                </div>
                {group.assistantLeader?.phone && (
                  <div className="col-span-2 flex items-center gap-1 text-foreground">
                    <Phone className="h-3 w-3 text-muted-foreground" />
                    <span>{group.assistantLeader.phone}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-xs text-amber-700 dark:text-amber-400 bg-amber-500/10 p-2 rounded border border-amber-500/20">
                রিপোর্টের জন্য একজন সহকারী লিডার আবশ্যক। সদস্য তালিকা থেকে একজনকে সহকারী লিডার নির্বাচন করুন।
              </div>
            )}

            <div className="pt-1 flex items-center justify-between border-t border-border/50 text-xs text-muted-foreground">
              <span>অবস্থা: </span>
              {hasAssistant ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  প্রস্তুত
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  সহকারী নির্ধারণ বাকি
                </span>
              )}
            </div>
          </CardContent>
        </Card>

        {/* File Name (Slug) Card */}
        <Card className="border-l-4 border-l-blue-500 bg-card">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  ফাইলের নাম
                </span>
                <div className="mt-1">
                  <code className="text-sm font-bold bg-muted px-2 py-1 rounded text-foreground font-mono">
                    {group.computedExportSlug}
                  </code>
                </div>
              </div>
              <FileSpreadsheet className="h-5 w-5 text-blue-500" />
            </div>

            <p className="text-xs text-muted-foreground">
              গ্রুপ রিপোর্ট এবং এক্সেল ফাইলে শনাক্তকারী নাম হিসেবে ব্যবহৃত হয়।
              {group.exportSlugOverride ? " (ম্যানুয়ালি নির্ধারিত)" : " (স্বয়ংক্রিয়ভাবে তৈরি)"}
            </p>

            <div className="pt-1 flex items-center justify-between border-t border-border/50">
              <span className="text-xs text-muted-foreground">
                সদস্য সংখ্যা: <strong className="text-foreground">{enToBnDigits(group.rosterMembers.length)} জন</strong>
              </span>
              {canUpdate && (
                <EditSlugDialog
                  groupId={group.id}
                  currentSlug={group.computedExportSlug}
                  currentOverride={group.exportSlugOverride}
                  canEdit={canUpdate}
                />
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Archive Group Confirmation Dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>গ্রুপ আর্কাইভ নিশ্চিতকরণ</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিত যে এই গ্রুপটি আর্কাইভ করতে চান? এতে গ্রুপের সকল সদস্যপদ নিষ্ক্রিয় হবে।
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
