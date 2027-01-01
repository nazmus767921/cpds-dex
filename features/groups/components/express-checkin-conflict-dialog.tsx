"use client";

import { useState, useTransition, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  SwapIcon,
  ExternalLinkIcon,
  SpinnerIcon,
  ShieldAlertIcon,
  DeleteIcon,
  WarningIcon,
  UserCheckIcon,
  CrownIcon,
} from "@/lib/icons";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";

import { toast } from "sonner";
import type { ExpressCheckinConflict } from "@/features/groups/actions/express-checkin-actions";
import {
  transferMemberAction,
  removeMemberFromGroupAction,
} from "@/features/groups/actions/group-actions";

export interface ExpressCheckinConflictDialogProps {
  currentGroupId: string;
  conflict: ExpressCheckinConflict | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onTransferred?: (person: {
    id: string;
    fullName: string;
    ansarId: string | null;
  }) => void;
  onRemoved?: (person: {
    id: string;
    fullName: string;
    ansarId: string | null;
  }) => void;
}

function getMembershipRoleLabel(role: string): string {
  return role === "assistant_group_leader"
    ? "সহকারী গ্রুপ প্রধান"
    : "সাধারণ সদস্য";
}

function getDialogHeading(conflict: ExpressCheckinConflict): {
  title: string;
  description: string;
  icon: "transfer" | "current" | "leader" | "restricted";
} {
  switch (conflict.type) {
    case "already_in_other_group":
      return {
        title: "এই আনসার অন্য গ্রুপে যুক্ত আছেন",
        description:
          "সরাসরি বর্তমান গ্রুপে স্থানান্তর করতে নিচের বাটনে ক্লিক করুন অথবা Enter চাপুন।",
        icon: "transfer",
      };
    case "already_in_current_group":
      return {
        title: "এই আনসার ইতিমধ্যে এই গ্রুপে যুক্ত আছেন",
        description:
          "একই গ্রুপে পুনরায় যুক্ত করা যাবে না। চাইলে নিচে থেকে সদস্যপদ অপসারণ করতে পারেন।",
        icon: "current",
      };
    case "group_leader":
      return {
        title: conflict.existingGroup.isCurrentGroup
          ? "এই আনসার এই গ্রুপের প্রধান"
          : "এই আনসার অন্য একটি গ্রুপের প্রধান",
        description:
          "গ্রুপ প্রধানকে সাধারণ সদস্য হিসেবে অন্য কোনো গ্রুপে যুক্ত করা যায় না।",
        icon: "leader",
      };
    case "restricted_designation":
      return {
        title: "পদবিজনিত কারণে গ্রুপে যুক্ত করা যাবে না",
        description:
          "উপ-প্রধান বা সহকারী উপ-প্রধান কোনো গ্রুপের সদস্য হতে পারেন না।",
        icon: "restricted",
      };
  }
}

export function ExpressCheckinConflictDialog({
  currentGroupId,
  conflict,
  open,
  onOpenChange,
  onTransferred,
  onRemoved,
}: ExpressCheckinConflictDialogProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState(false);
  const transferButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setConfirmingRemove(false);
    }
  }, [open, conflict]);

  useEffect(() => {
    if (open && conflict?.type === "already_in_other_group") {
      // Focus primary transfer button after dialog mount for rapid Enter-to-transfer workflow
      const timer = setTimeout(() => {
        transferButtonRef.current?.focus();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [open, conflict]);

  if (!conflict) return null;

  const { person } = conflict;
  const heading = getDialogHeading(conflict);
  const designationLabel = person.designationNameBn
    ? person.designationBadgeLabel
      ? `${person.designationNameBn} (${person.designationBadgeLabel})`
      : person.designationNameBn
    : "—";

  const isSourceAssistantLeader =
    conflict.type === "already_in_other_group" &&
    conflict.existingGroup.membershipRole === "assistant_group_leader";

  const handleTransfer = () => {
    if (conflict.type !== "already_in_other_group") return;
    setError(null);

    startTransition(async () => {
      const res = await transferMemberAction({
        sourceGroupId: conflict.existingGroup.groupId,
        targetGroupId: currentGroupId,
        personId: person.id,
      });

      if (!res.success) {
        setError(res.error || "স্থানান্তর করতে ব্যর্থ হয়েছে।");
        return;
      }

      toast.success(
        `${person.fullName} (${conflict.existingGroup.leaderName}-এর গ্রুপ → বর্তমান গ্রুপ)-এ স্থানান্তরিত হয়েছেন`
      );
      onOpenChange(false);
      onTransferred?.({
        id: person.id,
        fullName: person.fullName,
        ansarId: person.ansarId,
      });
    });
  };

  const handleRemoveFromCurrentGroup = () => {
    if (conflict.type !== "already_in_current_group") return;
    setError(null);

    startTransition(async () => {
      const res = await removeMemberFromGroupAction({
        groupId: currentGroupId,
        membershipId: conflict.existingGroup.membershipId,
      });

      if (!res.success) {
        setError(res.error || "গ্রুপ থেকে অপসারণ করতে ব্যর্থ হয়েছে।");
        return;
      }

      toast.success(`${person.fullName}-কে এই গ্রুপ থেকে অপসারণ করা হয়েছে`);
      setConfirmingRemove(false);
      onOpenChange(false);
      onRemoved?.({
        id: person.id,
        fullName: person.fullName,
        ansarId: person.ansarId,
      });
    });
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !isPending && onOpenChange(next)}>
      <DialogContent className="sm:max-w-[460px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-semibold leading-snug">
            {heading.icon === "transfer" && (
              <SwapIcon className="size-4 text-primary shrink-0" aria-hidden="true" />
            )}
            {heading.icon === "current" && (
              <UserCheckIcon className="size-4 text-primary shrink-0" aria-hidden="true" />
            )}
            {heading.icon === "leader" && (
              <CrownIcon className="size-4 text-foreground shrink-0" aria-hidden="true" />
            )}
            {heading.icon === "restricted" && (
              <ShieldAlertIcon className="size-4 text-destructive shrink-0" aria-hidden="true" />
            )}
            <span>{heading.title}</span>
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed">
            {heading.description}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          {/* Compact Ansar Identity Summary */}
          <div className="rounded-md border border-border bg-muted/20 p-3 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground leading-snug truncate">
                  {person.fullName}
                </p>
                <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                  {designationLabel}
                </p>
              </div>
              {conflict.type === "already_in_other_group" && (
                <Badge variant="secondary" className="shrink-0">
                  {getMembershipRoleLabel(conflict.existingGroup.membershipRole)}
                </Badge>
              )}
              {conflict.type === "already_in_current_group" && (
                <Badge variant="secondary" className="shrink-0">
                  {getMembershipRoleLabel(conflict.existingGroup.membershipRole)}
                </Badge>
              )}
            </div>

            <dl className="grid grid-cols-3 gap-x-3 gap-y-1.5 border-t border-border pt-2 text-xs">
              <div>
                <dt className="text-muted-foreground">আনসার আইডি</dt>
                <dd className="font-mono font-medium tabular-nums text-foreground mt-0.5">
                  {person.ansarId || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">ব্যাজ নং</dt>
                <dd className="font-mono font-medium tabular-nums text-foreground mt-0.5">
                  {person.badgeNo || "—"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">মোবাইল</dt>
                <dd className="font-mono font-medium tabular-nums text-foreground mt-0.5">
                  {person.phone || "—"}
                </dd>
              </div>
            </dl>
          </div>

          {/* Existing Group Context */}
          {conflict.type === "already_in_other_group" && (
            <div className="rounded-md border border-border bg-card px-3 py-2.5 text-xs space-y-1">
              <p className="text-muted-foreground">বর্তমান গ্রুপ</p>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">
                  {conflict.existingGroup.leaderName}
                </p>
                {conflict.existingGroup.leaderBadge && (
                  <span className="font-mono tabular-nums text-muted-foreground">
                    ব্যাজ: {conflict.existingGroup.leaderBadge}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Assistant Group Leader Vacancy Notice */}
          {isSourceAssistantLeader && (
            <Alert variant="warning">
              <WarningIcon className="size-4" aria-hidden="true" />
              <AlertDescription className="text-xs leading-relaxed">
                ইনি পূর্ববর্তী গ্রুপের সহকারী গ্রুপ প্রধান। স্থানান্তর করলে পূর্ববর্তী
                গ্রুপে সহকারী গ্রুপ প্রধানের পদ শূন্য থাকবে।
              </AlertDescription>
            </Alert>
          )}

          {/* Confirmation notice for removing from current group */}
          {conflict.type === "already_in_current_group" && confirmingRemove && (
            <Alert variant="destructive">
              <WarningIcon className="size-4" aria-hidden="true" />
              <AlertDescription className="text-xs leading-relaxed">
                আপনি কি নিশ্চিত যে <strong>{person.fullName}</strong>-কে এই গ্রুপ থেকে
                অপসারণ করতে চান?
              </AlertDescription>
            </Alert>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription className="text-xs leading-relaxed">
                {error}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          {conflict.type === "already_in_other_group" && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isPending}
              >
                বাতিল
              </Button>
              <Button
                ref={transferButtonRef}
                type="button"
                onClick={handleTransfer}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <SpinnerIcon className="size-4 animate-spin" aria-hidden="true" />
                    স্থানান্তর হচ্ছে...
                  </>
                ) : (
                  <>
                    <SwapIcon className="size-4" aria-hidden="true" />
                    বর্তমান গ্রুপে স্থানান্তর করুন
                  </>
                )}
              </Button>
            </>
          )}

          {conflict.type === "already_in_current_group" && !confirmingRemove && (
            <>
              <Button
                type="button"
                variant="outline"
                className="text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/10"
                onClick={() => setConfirmingRemove(true)}
                disabled={isPending}
              >
                <DeleteIcon className="size-4" aria-hidden="true" />
                গ্রুপ থেকে অপসারণ করুন
              </Button>
              <Button type="button" onClick={() => onOpenChange(false)}>
                বন্ধ করুন
              </Button>
            </>
          )}

          {conflict.type === "already_in_current_group" && confirmingRemove && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmingRemove(false)}
                disabled={isPending}
              >
                ফিরে যান
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleRemoveFromCurrentGroup}
                disabled={isPending}
              >
                {isPending ? (
                  <>
                    <SpinnerIcon className="size-4 animate-spin" aria-hidden="true" />
                    অপসারণ হচ্ছে...
                  </>
                ) : (
                  <>
                    <DeleteIcon className="size-4" aria-hidden="true" />
                    অপসারণ নিশ্চিত করুন
                  </>
                )}
              </Button>
            </>
          )}

          {conflict.type === "group_leader" && (
            <>
              {!conflict.existingGroup.isCurrentGroup && (
                <Button
                  variant="outline"
                  nativeButton={false}
                  render={
                    <Link
                      href={`/groups/${conflict.existingGroup.groupId}`}
                      onClick={() => onOpenChange(false)}
                    />
                  }
                >
                  <ExternalLinkIcon className="size-4" aria-hidden="true" />
                  গ্রুপটি দেখুন
                </Button>
              )}
              <Button type="button" onClick={() => onOpenChange(false)}>
                বন্ধ করুন
              </Button>
            </>
          )}

          {conflict.type === "restricted_designation" && (
            <Button type="button" onClick={() => onOpenChange(false)}>
              বন্ধ করুন
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
