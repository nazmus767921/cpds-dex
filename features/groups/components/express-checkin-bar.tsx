"use client";

import { useState, useRef, useTransition, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { UserCheck, Loader2, UserPlus, ScanLine, Smartphone } from "lucide-react";
import { expressAddMemberAction } from "@/features/groups/actions/express-checkin-actions";
import {
  createScannerPairingSessionAction,
  getActiveGroupScannerSessionAction,
  resumeScannerPairingSessionAction,
  closeScannerPairingSessionAction,
} from "@/features/groups/actions/scanner-session-actions";
import type { ScannerSession } from "@/server/scanner/scanner-session-store";
import { QuickCreateMemberDialog } from "./quick-create-member-dialog";
import { PairScannerDialog } from "./pair-scanner-dialog";

export interface ExpressCheckinBarProps {
  groupId: string;
  canManage?: boolean;
  onMemberAdded?: () => void;
}

export function ExpressCheckinBar({
  groupId,
  canManage = false,
  onMemberAdded,
}: ExpressCheckinBarProps) {
  const router = useRouter();
  const [ansarId, setAnsarId] = useState("");
  const [isPending, startTransition] = useTransition();
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [searchedNotFoundId, setSearchedNotFoundId] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Scanner pairing state
  const [pairDialogOpen, setPairDialogOpen] = useState(false);
  const [isPairingPending, startPairingTransition] = useTransition();
  const [sessionData, setSessionData] = useState<{
    token: string;
    pairUrl: string;
    qrSvgDataUrl: string;
    session: ScannerSession;
  } | null>(null);
  const [liveSession, setLiveSession] = useState<ScannerSession | null>(null);

  const onMemberAddedRef = useRef(onMemberAdded);
  useEffect(() => {
    onMemberAddedRef.current = onMemberAdded;
  }, [onMemberAdded]);

  const justRegisteredRef = useRef(false);

  // Auto-connect to existing active session for this group on mount
  useEffect(() => {
    let isMounted = true;
    const restoreSession = async () => {
      try {
        const origin = typeof window !== "undefined" ? window.location.origin : undefined;
        const res = await getActiveGroupScannerSessionAction({ groupId, origin });
        if (isMounted && res.success && res.data) {
          setSessionData(res.data);
          setLiveSession(res.data.session);
        }
      } catch {
        // ignore
      }
    };
    void restoreSession();
    return () => {
      isMounted = false;
    };
  }, [groupId]);

  // Open or initialize mobile scanner pairing
  const handleOpenScanner = () => {
    if (sessionData && liveSession && liveSession.status !== "closed") {
      setPairDialogOpen(true);
      return;
    }

    startPairingTransition(async () => {
      const origin = typeof window !== "undefined" ? window.location.origin : undefined;
      const res = await createScannerPairingSessionAction({ groupId, origin });

      if (res.success) {
        setSessionData(res.data);
        setLiveSession(res.data.session);
        setPairDialogOpen(true);
      } else {
        toast.error(res.error || "স্ক্যানার সেশন তৈরি করতে ব্যর্থ হয়েছে।");
      }
    });
  };

  // Disconnect companion scanner
  const handleDisconnectScanner = async () => {
    if (!sessionData?.token) return;
    await closeScannerPairingSessionAction({ token: sessionData.token });
    setSessionData(null);
    setLiveSession(null);
    setPairDialogOpen(false);
    toast.info("মোবাইল স্ক্যানার সংযোগ বিচ্ছিন্ন করা হয়েছে");
  };

  // Resume scanner after desktop modal completes/dismisses
  const handleResumeScanner = useCallback(
    async (reason: "registered" | "skipped" | "cancelled") => {
      if (!sessionData?.token) return;
      try {
        const res = await resumeScannerPairingSessionAction({
          token: sessionData.token,
          reason,
        });
        if (res.session) {
          setLiveSession(res.session);
        }
      } catch {
        // ignore
      }
    },
    [sessionData?.token]
  );

  // Hybrid SSE + Polling subscription to scanner session updates on the desktop
  const lastProcessedEventIdRef = useRef<string | null>(null);
  const lastScannedCountRef = useRef<number>(0);
  const lastPausedAnsarIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!sessionData?.token) return;

    let eventSource: EventSource | null = null;
    const token = sessionData.token;
    lastScannedCountRef.current = sessionData.session?.scannedCount ?? 0;

    const handleSessionUpdate = (data: ScannerSession) => {
      setLiveSession(data);

      if (data.status !== "paused_for_registration") {
        lastPausedAnsarIdRef.current = null;
      }

      const event = data.lastEvent;
      let handledRefresh = false;

      if (event && lastProcessedEventIdRef.current !== event.id) {
        lastProcessedEventIdRef.current = event.id;

        if (event.type === "scan_added") {
          handledRefresh = true;
          lastScannedCountRef.current = data.scannedCount;
          toast.success(event.message);
          onMemberAddedRef.current?.();
          router.refresh();
        } else if (event.type === "scan_not_found") {
          const missingId = event.ansarId || data.pendingAnsarId || "";
          if (missingId && lastPausedAnsarIdRef.current !== missingId) {
            lastPausedAnsarIdRef.current = missingId;
            toast.warning(`নতুন আইডি স্ক্যান হয়েছে: ${missingId}`);
            setSearchedNotFoundId(missingId);
            setPairDialogOpen(false);
            setQuickCreateOpen(true);
          }
        }
      }

      // State-driven fallback: if scannedCount increased between polls, always refresh desktop table
      if (!handledRefresh && data.scannedCount > lastScannedCountRef.current) {
        lastScannedCountRef.current = data.scannedCount;
        onMemberAddedRef.current?.();
        router.refresh();
      }

      // State-driven fallback: if session is paused for registration with a pendingAnsarId, ensure dialog opens with that ID
      if (
        data.status === "paused_for_registration" &&
        data.pendingAnsarId &&
        lastPausedAnsarIdRef.current !== data.pendingAnsarId
      ) {
        const missingId = data.pendingAnsarId;
        lastPausedAnsarIdRef.current = missingId;
        toast.warning(`নতুন আইডি স্ক্যান হয়েছে: ${missingId}`);
        setSearchedNotFoundId(missingId);
        setPairDialogOpen(false);
        setQuickCreateOpen(true);
      }
    };

    const fetchState = async () => {
      try {
        const res = await fetch(
          `/api/scanner/session/${encodeURIComponent(token)}/state?t=${Date.now()}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const json = (await res.json()) as { session: ScannerSession };
          if (json.session) {
            handleSessionUpdate(json.session);
          }
        }
      } catch {
        // network
      }
    };

    const setupSSE = () => {
      try {
        const streamUrl = `/api/scanner/session/${encodeURIComponent(token)}/stream`;
        eventSource = new EventSource(streamUrl);

        eventSource.addEventListener("state", (e) => {
          try {
            const data = JSON.parse(e.data) as ScannerSession;
            handleSessionUpdate(data);
          } catch {
            // ignore
          }
        });

        eventSource.onerror = () => {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
        };
      } catch {
        // fallback handled by pollInterval
      }
    };

    void fetchState();
    setupSSE();
    const pollInterval = setInterval(fetchState, 1200);

    return () => {
      if (eventSource) eventSource.close();
      clearInterval(pollInterval);
    };
  }, [sessionData?.token, sessionData?.session?.scannedCount, router]);

  if (!canManage) {
    return null;
  }

  const handleCheckin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanId = ansarId.trim();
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
        setAnsarId("");
        onMemberAddedRef.current?.();
        router.refresh();
        inputRef.current?.focus();
      } else {
        if (res.notFound) {
          toast.warning("আইডিটি পাওয়া যায়নি। নতুন সদস্য নিবন্ধন করুন।");
          setSearchedNotFoundId(cleanId);
          setQuickCreateOpen(true);
        } else {
          toast.error(res.error || "যুক্ত করতে ব্যর্থ হয়েছে।");
          inputRef.current?.focus();
        }
      }
    });
  };

  const isScannerActive =
    liveSession &&
    (liveSession.status === "active" ||
      liveSession.status === "paused_for_registration");

  return (
    <>
      <div className="rounded-xl border border-border/80 bg-card/60 backdrop-blur-sm p-2 sm:p-2.5 shadow-sm">
        <form onSubmit={handleCheckin} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          {/* Label icon strip */}
          <div className="flex items-center gap-2 px-2 text-xs font-semibold text-primary shrink-0">
            <ScanLine className="h-4 w-4" />
            <span className="hidden md:inline">দ্রুত অন্তর্ভুক্তি:</span>
          </div>

          {/* Rapid input */}
          <div className="relative flex-1">
            <Input
              ref={inputRef}
              type="text"
              placeholder="আনসার আইডি লিখুন বা স্ক্যান করে Enter চাপুন..."
              value={ansarId}
              onChange={(e) => setAnsarId(e.target.value)}
              disabled={isPending}
              className="h-9 sm:h-9 text-xs sm:text-sm pl-3 pr-14 font-mono tabular-nums bg-background"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:flex items-center gap-1">
              <kbd className="text-[10px] text-muted-foreground bg-muted border border-border/60 px-1 py-0.5 rounded font-mono">
                ↵ Enter
              </kbd>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="submit"
              disabled={isPending || !ansarId.trim()}
              className="h-9 px-3.5 text-xs sm:text-sm font-medium gap-1.5"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  যাচাই হচ্ছে...
                </>
              ) : (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  গ্রুপে যুক্ত করুন
                </>
              )}
            </Button>

            {/* Mobile Companion Scanner Button */}
            <Button
              type="button"
              variant={isScannerActive ? "default" : "outline"}
              onClick={handleOpenScanner}
              disabled={isPairingPending}
              className={`h-9 px-2.5 sm:px-3 text-xs gap-1.5 transition-all ${
                isScannerActive
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              title="মোবাইল ফোন দিয়ে ওয়্যারলেস বারকোড স্ক্যান করুন"
            >
              {isPairingPending ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isScannerActive ? (
                <>
                  <span className="size-2 rounded-full bg-white animate-pulse" />
                  <Smartphone className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">স্ক্যানার সংযুক্ত ({liveSession.scannedCount})</span>
                </>
              ) : (
                <>
                  <Smartphone className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">মোবাইল স্ক্যানার</span>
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
              className="h-9 px-2.5 sm:px-3 text-xs gap-1 text-muted-foreground hover:text-foreground"
              title="নতুন সদস্য তৈরি ও গ্রুপে যুক্ত করুন"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">নতুন সদস্য</span>
            </Button>
          </div>
        </form>
      </div>

      {/* Desktop Pairing Dialog */}
      <PairScannerDialog
        open={pairDialogOpen}
        onOpenChange={setPairDialogOpen}
        groupId={groupId}
        sessionData={sessionData}
        currentSession={liveSession}
        onDisconnect={handleDisconnectScanner}
      />

      {/* Quick Create Dialog */}
      <QuickCreateMemberDialog
        groupId={groupId}
        open={quickCreateOpen}
        onOpenChange={(open) => {
          setQuickCreateOpen(open);
          if (!open) {
            setAnsarId("");
            inputRef.current?.focus();
            // If phone was paused for registration and user dismissed without saving, resume it
            if (!justRegisteredRef.current && liveSession?.status === "paused_for_registration") {
              void handleResumeScanner("cancelled");
            }
            justRegisteredRef.current = false;
          }
        }}
        initialAnsarId={searchedNotFoundId}
        onSuccess={() => {
          justRegisteredRef.current = true;
          onMemberAddedRef.current?.();
          router.refresh();
          setAnsarId("");
          inputRef.current?.focus();
          // Resume phone scanner on success
          if (liveSession?.status === "paused_for_registration") {
            void handleResumeScanner("registered");
          }
        }}
      />
    </>
  );
}
