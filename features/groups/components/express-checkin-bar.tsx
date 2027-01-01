"use client";

import { useState, useRef, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

import {
  expressAddMemberAction,
  type ExpressCheckinConflict,
} from "@/features/groups/actions/express-checkin-actions";
import {
  UserCheckIcon,
  SpinnerIcon,
  UserAddIcon,
  ScanIcon,
} from "@/lib/icons";
import { formatAlphanumericCode } from "@/domain/people/code-formatter";
import { QuickCreateMemberDialog } from "./quick-create-member-dialog";
import { ExpressCheckinConflictDialog } from "./express-checkin-conflict-dialog";

export interface ExpressCheckinBarProps {
  groupId: string;
  canManage?: boolean;
  onMemberAdded?: (addedPerson?: {
    id: string;
    fullName: string;
    ansarId: string | null;
  }) => void;
}

function playCheckinChime() {
  try {
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.05, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    osc.onended = () => {
      void ctx.close();
    };
  } catch {
    // Audio playback is optional and safely ignored in restricted/headless environments
  }
}

export function ExpressCheckinBar({
  groupId,
  canManage = false,
  onMemberAdded,
}: ExpressCheckinBarProps) {
  const router = useRouter();
  const { t } = useI18n();
  const [ansarId, setAnsarId] = useState("");
  const [isPending, startTransition] = useTransition();
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [searchedNotFoundId, setSearchedNotFoundId] = useState("");
  const [conflict, setConflict] = useState<ExpressCheckinConflict | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [lastCheckedIn, setLastCheckedIn] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const onMemberAddedRef = useRef(onMemberAdded);
  useEffect(() => {
    onMemberAddedRef.current = onMemberAdded;
  }, [onMemberAdded]);

  if (!canManage) {
    return null;
  }

  const handleCheckin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = formatAlphanumericCode(ansarId);
    if (!cleanId) return;

    startTransition(async () => {
      const res = await expressAddMemberAction({
        groupId,
        ansarId: cleanId,
      });

      if (res.success) {
        playCheckinChime();
        toast.success(
          `${res.data.fullName} (${res.data.ansarId || cleanId}) গ্রুপে যুক্ত হয়েছেন`
        );
        setLastCheckedIn(res.data.fullName);
        setTimeout(() => setLastCheckedIn(null), 3200);
        setAnsarId("");
        onMemberAddedRef.current?.(res.data);
        router.refresh();
        inputRef.current?.focus();
      } else {
        if (res.notFound) {
          toast.warning("আইডিটি পাওয়া যায়নি। নতুন আনসার নিবন্ধন করুন।");
          setSearchedNotFoundId(cleanId);
          setQuickCreateOpen(true);
        } else if (res.conflict) {
          setConflict(res.conflict);
          setConflictOpen(true);
        } else {
          toast.error(res.error || "যুক্ত করতে ব্যর্থ হয়েছে।");
          inputRef.current?.focus();
        }
      }
    });
  };

  return (
    <>
      {/* Persistent Screen-Reader Live Region for Express Check-In */}
      <div role="status" aria-live="polite" className="sr-only">
        {lastCheckedIn ? `${lastCheckedIn} গ্রুপে যুক্ত হয়েছেন` : ""}
      </div>

      {/* Integrated Command-Strip Express Check-In Bar */}
      <div className="rounded-lg border border-border bg-muted/20 overflow-hidden">
        <form
          onSubmit={handleCheckin}
          className="flex flex-col sm:flex-row items-stretch sm:items-center"
        >
          <div className="flex items-center gap-1.5 px-3 py-1.5 sm:py-0 sm:h-9 text-xs font-medium text-muted-foreground border-b sm:border-b-0 sm:border-r border-border bg-muted/35 shrink-0">
            <ScanIcon className="size-3.5 text-primary shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">
              {t.groupDetails.expressCheckin}
            </span>
          </div>

          <div className="relative flex-1 min-w-0 bg-card">
            <Input
              ref={inputRef}
              type="text"
              placeholder={t.groupDetails.expressCheckinPlaceholder}
              value={ansarId}
              onChange={(e) =>
                setAnsarId(formatAlphanumericCode(e.target.value))
              }
              disabled={isPending}
              className="h-9 text-base sm:text-[13px] pl-3 pr-20 font-mono placeholder:font-sans placeholder:normal-case uppercase tabular-nums bg-transparent border-0 rounded-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:flex items-center gap-1.5">
              {lastCheckedIn ? (
                <Badge variant="success" className="py-0 h-5 text-[11px]">
                  ✓ {lastCheckedIn}
                </Badge>
              ) : (
                <kbd className="text-[11px] text-muted-foreground bg-muted/80 border border-border px-1.5 py-0.5 leading-none rounded-[3px] font-mono">
                  ↵ Enter
                </kbd>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 px-2 py-1.5 sm:py-0 sm:h-9 border-t sm:border-t-0 sm:border-l border-border bg-muted/20 shrink-0">
            <Button
              type="submit"
              variant="secondary"
              size="xs"
              disabled={isPending || !ansarId.trim()}
              className="h-7 border border-border px-2.5"
            >
              {isPending ? (
                <>
                  <SpinnerIcon className="size-3.5 animate-spin" />
                  {t.groupDetails.expressCheckinChecking}
                </>
              ) : (
                <>
                  <UserCheckIcon className="size-3.5" />
                  {t.groupDetails.expressCheckinAdd}
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() => {
                setSearchedNotFoundId("");
                setQuickCreateOpen(true);
              }}
              disabled={isPending}
              className="h-7 px-2.5 text-muted-foreground hover:text-foreground"
              title={t.groupDetails.expressCheckinNew}
            >
              <UserAddIcon className="size-3.5" />
              <span className="hidden sm:inline">
                {t.groupDetails.expressCheckinNew}
              </span>
            </Button>
          </div>
        </form>
      </div>

      <QuickCreateMemberDialog
        groupId={groupId}
        open={quickCreateOpen}
        onOpenChange={(open) => {
          setQuickCreateOpen(open);
          if (!open) {
            setAnsarId("");
            inputRef.current?.focus();
          }
        }}
        initialAnsarId={searchedNotFoundId}
        onSuccess={() => {
          onMemberAddedRef.current?.();
          router.refresh();
          setAnsarId("");
          inputRef.current?.focus();
        }}
      />

      <ExpressCheckinConflictDialog
        currentGroupId={groupId}
        conflict={conflict}
        open={conflictOpen}
        onOpenChange={(open) => {
          setConflictOpen(open);
          if (!open) {
            setConflict(null);
            inputRef.current?.focus();
          }
        }}
        onTransferred={(person) => {
          playCheckinChime();
          setLastCheckedIn(person.fullName);
          setTimeout(() => setLastCheckedIn(null), 3200);
          setAnsarId("");
          onMemberAddedRef.current?.(person);
          router.refresh();
          inputRef.current?.focus();
        }}
        onRemoved={() => {
          setAnsarId("");
          onMemberAddedRef.current?.();
          router.refresh();
          inputRef.current?.focus();
        }}
      />
    </>
  );
}
