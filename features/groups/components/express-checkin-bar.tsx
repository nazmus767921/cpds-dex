"use client";

import { useState, useRef, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { UserCheck, Loader2, UserPlus, ScanLine } from "lucide-react";
import { expressAddMemberAction } from "@/features/groups/actions/express-checkin-actions";
import { formatAlphanumericCode } from "@/domain/people/code-formatter";
import { QuickCreateMemberDialog } from "./quick-create-member-dialog";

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

      {/* Zero-Layout-Shift Compact Check-In Bar */}
      <div className="rounded-lg border border-border bg-muted/25 px-2.5 py-1.5">
        <form
          onSubmit={handleCheckin}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="flex items-center gap-1.5 px-1.5 text-xs font-semibold text-foreground shrink-0">
            <ScanLine className="size-3.5 text-primary" aria-hidden="true" />
            <span className="hidden md:inline">
              {t.groupDetails.expressCheckin}
            </span>
          </div>

          <div className="relative flex-1 min-w-0">
            <Input
              ref={inputRef}
              type="text"
              placeholder={t.groupDetails.expressCheckinPlaceholder}
              value={ansarId}
              onChange={(e) =>
                setAnsarId(formatAlphanumericCode(e.target.value))
              }
              disabled={isPending}
              className="h-8 text-base sm:text-[13px] pl-2.5 pr-16 font-mono uppercase tabular-nums bg-card"
            />
            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:flex items-center gap-1.5">
              {lastCheckedIn ? (
                <Badge variant="success" className="py-0 h-5 text-xs">
                  ✓ {lastCheckedIn}
                </Badge>
              ) : (
                <kbd className="text-xs text-muted-foreground bg-muted border border-border px-1.5 py-0 rounded-sm font-mono">
                  ↵ Enter
                </kbd>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="submit"
              variant="secondary"
              size="sm"
              disabled={isPending || !ansarId.trim()}
              className="border border-border"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  {t.groupDetails.expressCheckinChecking}
                </>
              ) : (
                <>
                  <UserCheck className="size-3.5" />
                  {t.groupDetails.expressCheckinAdd}
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchedNotFoundId("");
                setQuickCreateOpen(true);
              }}
              disabled={isPending}
              className="text-muted-foreground hover:text-foreground"
              title={t.groupDetails.expressCheckinNew}
            >
              <UserPlus className="size-3.5" />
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
    </>
  );
}
