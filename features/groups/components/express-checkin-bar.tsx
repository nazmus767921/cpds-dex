"use client";

import { useState, useRef, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UserCheck, Loader2, UserPlus, ScanLine } from "lucide-react";
import { expressAddMemberAction } from "@/features/groups/actions/express-checkin-actions";
import { formatAlphanumericCode } from "@/domain/people/code-formatter";
import { QuickCreateMemberDialog } from "./quick-create-member-dialog";
import { motion, AnimatePresence } from "motion/react";

export interface ExpressCheckinBarProps {
  groupId: string;
  canManage?: boolean;
  onMemberAdded?: (addedPerson?: { id: string; fullName: string; ansarId: string | null }) => void;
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
        toast.success(
          `${res.data.fullName} (${res.data.ansarId || cleanId}) গ্রুপে যুক্ত হয়েছেন`
        );
        setLastCheckedIn(res.data.fullName);
        setTimeout(() => setLastCheckedIn(null), 3500);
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
      <div className="rounded-lg border border-border bg-card p-2 sm:p-2.5">
        <form
          onSubmit={handleCheckin}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
        >
          <div className="flex items-center gap-2 px-2 text-xs font-semibold text-primary shrink-0">
            <ScanLine className="h-4 w-4" />
            <span className="hidden md:inline">{t.groupDetails.expressCheckin}</span>
          </div>

          <div className="relative flex-1">
            <Input
              ref={inputRef}
              type="text"
              placeholder={t.groupDetails.expressCheckinPlaceholder}
              value={ansarId}
              onChange={(e) => setAnsarId(formatAlphanumericCode(e.target.value))}
              disabled={isPending}
              className="h-9 text-base sm:text-sm pl-3 pr-14 font-mono uppercase tabular-nums bg-background"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:flex items-center gap-1">
              <kbd className="text-[10px] text-muted-foreground bg-muted border border-border px-1 py-0.5 rounded font-mono">
                ↵ Enter
              </kbd>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="submit"
              disabled={isPending || !ansarId.trim()}
              className="h-9 px-3.5 text-xs sm:text-sm font-medium gap-1.5 active:scale-[0.96] transition-transform"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t.groupDetails.expressCheckinChecking}
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  {t.groupDetails.expressCheckinAdd}
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSearchedNotFoundId("");
                setQuickCreateOpen(true);
              }}
              disabled={isPending}
              className="h-9 px-2.5 sm:px-3 text-xs gap-1 text-muted-foreground hover:text-foreground active:scale-[0.96] transition-transform"
              title={t.groupDetails.expressCheckinNew}
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.groupDetails.expressCheckinNew}</span>
            </Button>
          </div>
        </form>

        <AnimatePresence>
          {lastCheckedIn && (
            <motion.div
              initial={{ opacity: 0, height: 0, y: -4 }}
              animate={{ opacity: 1, height: "auto", y: 0 }}
              exit={{ opacity: 0, height: 0, y: -4 }}
              transition={{ duration: 0.25, ease: [0.2, 0, 0, 1] }}
              className="overflow-hidden mt-1.5"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md">
                <UserCheck className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                <span><strong>{lastCheckedIn}</strong> সফলভাবে গ্রুপে যুক্ত হয়েছেন</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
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
