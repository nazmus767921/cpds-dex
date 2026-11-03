"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Camera,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PauseCircle,
  Smartphone,
  ChevronRight,
  Loader2,
  ScanLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ScannerSession } from "@/server/scanner/scanner-session-store";
import {
  createScanCooldownGuard,
  normalizeScannedBarcode,
  playScannerFeedback,
  unlockScannerAudio,
} from "@/features/groups/lib/barcode-feedback";

interface MobileCompanionScannerProps {
  token: string;
  initialSession: ScannerSession;
}

interface ScanFeedbackState {
  type: "success" | "not_found" | "error" | "paused";
  ansarId?: string;
  name?: string;
  message: string;
}

export function MobileCompanionScanner({
  token,
  initialSession,
}: MobileCompanionScannerProps) {
  const [session, setSession] = useState<ScannerSession>(initialSession);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isTorchOn, setIsTorchOn] = useState(false);
  const [facingMode, setFacingMode] = useState<"environment" | "user">(
    "environment"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [manualIdInput, setManualIdInput] = useState("");
  const [feedback, setFeedback] = useState<ScanFeedbackState | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cooldownGuardRef = useRef(createScanCooldownGuard(2500));
  const isScanningLoopActive = useRef(false);

  // Refs for fresh state inside the camera detection loop
  const sessionRef = useRef<ScannerSession>(initialSession);
  const isSubmittingRef = useRef<boolean>(false);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    isSubmittingRef.current = isSubmitting;
  }, [isSubmitting]);

  // 1. Always-on Hybrid Sync: SSE + 1.5s DB State Polling so phone never misses desktop resume
  useEffect(() => {
    let eventSource: EventSource | null = null;
    let pollInterval: NodeJS.Timeout | null = null;
    let isUnmounted = false;

    const applyIncomingSession = (incoming: ScannerSession) => {
      if (isUnmounted) return;
      const prevStatus = sessionRef.current.status;
      sessionRef.current = incoming;
      setSession(incoming);

      // If desktop just resumed from paused_for_registration, clear stale pause banner
      if (
        prevStatus === "paused_for_registration" &&
        incoming.status === "active"
      ) {
        cooldownGuardRef.current.reset();
        setFeedback({
          type: "success",
          ansarId: incoming.lastEvent?.ansarId,
          message:
            incoming.lastEvent?.message ||
            "পিসিতে নিবন্ধন সম্পন্ন হয়েছে। পরবর্তী কার্ড স্ক্যান করুন।",
        });
      }
    };

    const fetchSessionState = async () => {
      try {
        const res = await fetch(
          `/api/scanner/session/${encodeURIComponent(token)}/state?t=${Date.now()}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = (await res.json()) as { session?: ScannerSession };
          if (data.session) {
            applyIncomingSession(data.session);
          }
        }
      } catch {
        // network error
      }
    };

    try {
      const streamUrl = `/api/scanner/session/${encodeURIComponent(token)}/stream`;
      eventSource = new EventSource(streamUrl);

      eventSource.addEventListener("state", (e) => {
        try {
          const data = JSON.parse(e.data) as ScannerSession;
          applyIncomingSession(data);
        } catch {
          // ignore parse error
        }
      });

      eventSource.onerror = () => {
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }
      };
    } catch {
      // SSE unavailable, polling handles it
    }

    // Always run 1.5s lightweight state poll to bridge multi-worker / buffered proxy environments
    pollInterval = setInterval(fetchSessionState, 1500);

    return () => {
      isUnmounted = true;
      if (eventSource) eventSource.close();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [token]);

  // Notify server of connection on mount
  useEffect(() => {
    fetch(`/api/scanner/session/${encodeURIComponent(token)}/state`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "connect" }),
    })
      .then(async (res) => {
        if (res.ok) {
          const data = (await res.json()) as { session?: ScannerSession };
          if (data.session) {
            sessionRef.current = data.session;
            setSession(data.session);
          }
        }
      })
      .catch(() => {});
  }, [token]);

  // 2. Stop camera tracks helper
  const stopCameraTracks = useCallback(() => {
    isScanningLoopActive.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
    setIsTorchOn(false);
  }, []);

  // 3. Handle processing barcode scan
  const handleProcessBarcode = useCallback(
    async (rawCode: string) => {
      const cleanCode = normalizeScannedBarcode(rawCode);
      if (!cleanCode) return;

      if (isSubmittingRef.current) return;

      // Check if paused on desktop
      if (sessionRef.current.status === "paused_for_registration") {
        return;
      }

      // Check cooldown
      if (!cooldownGuardRef.current.canScan(cleanCode)) {
        return;
      }

      cooldownGuardRef.current.recordScan(cleanCode);
      isSubmittingRef.current = true;
      setIsSubmitting(true);

      try {
        const res = await fetch(
          `/api/scanner/session/${encodeURIComponent(token)}/scan`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ansarId: cleanCode }),
          }
        );

        const data = (await res.json()) as {
          status?: string;
          ansarId?: string;
          member?: { id: string; fullName: string; ansarId: string | null };
          message?: string;
          session?: ScannerSession;
        };

        // Immediately sync returned session state so phone UI updates without waiting for SSE
        if (data.session) {
          sessionRef.current = data.session;
          setSession(data.session);
        }

        if (res.status === 200 && data.status === "added") {
          playScannerFeedback("success");
          setFeedback({
            type: "success",
            ansarId: cleanCode,
            name: data.member?.fullName,
            message: `${data.member?.fullName || "সদস্য"} গ্রুপে যুক্ত হয়েছেন`,
          });
        } else if (res.status === 200 && data.status === "not_found") {
          playScannerFeedback("not_found");
          // Ensure local state immediately enters paused_for_registration even if session was omitted
          if (!data.session) {
            const pausedFallback: ScannerSession = {
              ...sessionRef.current,
              status: "paused_for_registration",
              pendingAnsarId: cleanCode,
            };
            sessionRef.current = pausedFallback;
            setSession(pausedFallback);
          }
          setFeedback({
            type: "not_found",
            ansarId: cleanCode,
            message: "আইডিটি ডাটাবেজে নেই। পিসির পর্দায় সদস্য নিবন্ধন চলছে।",
          });
        } else if (res.status === 409 || data.status === "paused") {
          playScannerFeedback("not_found");
          setFeedback({
            type: "paused",
            ansarId: data.ansarId || cleanCode,
            message: "পিসিতে নতুন সদস্য নিবন্ধন চলছে। অনুগ্রহ করে অপেক্ষা করুন।",
          });
        } else {
          playScannerFeedback("error");
          setFeedback({
            type: "error",
            ansarId: cleanCode,
            message: data.message || "যুক্ত করতে ব্যর্থ হয়েছে।",
          });
        }
      } catch (err: unknown) {
        playScannerFeedback("error");
        setFeedback({
          type: "error",
          ansarId: cleanCode,
          message: err instanceof Error ? err.message : "নেটওয়ার্ক ত্রুটি।",
        });
      } finally {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
      }
    },
    [token]
  );

  const handleProcessBarcodeRef = useRef(handleProcessBarcode);
  useEffect(() => {
    handleProcessBarcodeRef.current = handleProcessBarcode;
  }, [handleProcessBarcode]);

  // 4. Continuous Barcode Scanning Loop (sequential, throttled, fresh-ref safe)
  const startBarcodeDetectionLoop = useCallback(async () => {
    isScanningLoopActive.current = true;

    try {
      const { BarcodeDetector: BarcodeDetectorClass } = await import(
        "barcode-detector/ponyfill"
      );

      const detector = new BarcodeDetectorClass({
        formats: ["code_128", "code_39", "codabar", "ean_13", "qr_code"],
      });

      const runLoop = async () => {
        while (isScanningLoopActive.current) {
          const videoEl = videoRef.current;
          if (
            videoEl &&
            videoEl.readyState >= 2 &&
            !isSubmittingRef.current &&
            sessionRef.current.status !== "paused_for_registration"
          ) {
            try {
              const detectedBarcodes = await detector.detect(videoEl);
              if (detectedBarcodes && detectedBarcodes.length > 0) {
                const rawValue = detectedBarcodes[0]?.rawValue;
                if (rawValue) {
                  await handleProcessBarcodeRef.current(rawValue);
                }
              }
            } catch {
              // ignore single frame decode error
            }
          }
          await new Promise((resolve) => setTimeout(resolve, 140));
        }
      };

      void runLoop();
    } catch (err: unknown) {
      setCameraError(
        err instanceof Error
          ? `বারকোড ইঞ্জিন লোড করা যায়নি: ${err.message}`
          : "বারকোড ইঞ্জিন লোড করা যায়নি।"
      );
    }
  }, []);

  // 5. Start camera stream with BarcodeDetector ponyfill
  const startCamera = useCallback(async () => {
    unlockScannerAudio();
    setCameraError(null);
    stopCameraTracks();

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error(
          "আপনার ব্রাউজারে ক্যামেরা অ্যাক্সেস সমর্থিত নয় (HTTPS সংযোগ আবশ্যক)।"
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setIsCameraActive(true);
      void startBarcodeDetectionLoop();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "ক্যামেরা চালু করতে ব্যর্থ হয়েছে।";
      setCameraError(msg);
      setIsCameraActive(false);
    }
  }, [facingMode, stopCameraTracks, startBarcodeDetectionLoop]);

  // Toggle Torch/Flashlight
  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (!track) return;

    try {
      const nextTorch = !isTorchOn;
      // @ts-expect-error torch is part of MediaTrackConstraints in mobile browsers
      await track.applyConstraints({ advanced: [{ torch: nextTorch }] });
      setIsTorchOn(nextTorch);
    } catch {
      // Torch not supported on this track
    }
  };

  // Flip Camera
  const flipCamera = () => {
    setFacingMode((prev) => (prev === "environment" ? "user" : "environment"));
  };

  useEffect(() => {
    if (isCameraActive) {
      void startCamera();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facingMode]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCameraTracks();
    };
  }, [stopCameraTracks]);

  // Skip / Resume from phone
  const handleSkipOrResume = async () => {
    try {
      const res = await fetch(
        `/api/scanner/session/${encodeURIComponent(token)}/state`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "resume", reason: "skipped" }),
        }
      );
      if (res.ok) {
        const data = (await res.json()) as { session?: ScannerSession };
        if (data.session) {
          sessionRef.current = data.session;
          setSession(data.session);
          setFeedback(null);
          cooldownGuardRef.current.reset();
        }
      }
    } catch {
      // network error
    }
  };

  const isPausedOnDesktop = session.status === "paused_for_registration";

  return (
    <div className="flex flex-col min-h-[100dvh] bg-background text-foreground select-none">
      {/* Top Mobile App Bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between px-3.5 py-2.5 bg-card/90 backdrop-blur-md border-b border-border">
        <div className="flex items-center gap-2">
          <Smartphone className="size-4 text-primary" />
          <div className="flex flex-col">
            <span className="text-xs font-semibold leading-tight line-clamp-1">
              {session.groupName}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className={`inline-block size-2 rounded-full ${
                  isPausedOnDesktop
                    ? "bg-amber-500 animate-pulse"
                    : session.status === "active"
                    ? "bg-emerald-500"
                    : "bg-muted-foreground"
                }`}
              />
              <span className="text-[10px] text-muted-foreground font-medium">
                {isPausedOnDesktop
                  ? "বিরতিতে (পিসিতে নিবন্ধন)"
                  : session.status === "active"
                  ? "পিসির সাথে সংযুক্ত"
                  : "সংযোগ প্রতীক্ষারত"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Badge
            variant="outline"
            className="text-[11px] font-mono tabular-nums px-2 py-0.5 border-border/80"
          >
            যুক্ত: {session.scannedCount}
          </Badge>
          {isCameraActive && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={toggleTorch}
                title="ফ্ল্যাশলাইট"
                className="size-8"
              >
                {isTorchOn ? (
                  <FlashlightOff className="size-4 text-amber-500" />
                ) : (
                  <Flashlight className="size-4" />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={flipCamera}
                title="ক্যামেরা পরিবর্তন"
                className="size-8"
              >
                <RefreshCw className="size-3.5" />
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Main Viewport Area */}
      <main className="relative flex-1 flex flex-col bg-black overflow-hidden">
        {/* Live Video */}
        <video
          ref={videoRef}
          playsInline
          muted
          autoPlay
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
            isCameraActive ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        />

        {/* Camera Inactive / Start Placeholder */}
        {!isCameraActive && (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 text-center text-white bg-zinc-950">
            <div className="size-16 rounded-2xl bg-zinc-800/80 border border-zinc-700/80 flex items-center justify-center mb-4 shadow-lg">
              <Camera className="size-8 text-primary" />
            </div>
            <h2 className="text-base font-semibold mb-1 text-zinc-100">
              ওয়্যারলেস বারকোড স্ক্যানার
            </h2>
            <p className="text-xs text-zinc-400 max-w-xs mb-6 leading-relaxed">
              সদস্যের আনসার আইডি কার্ডের ১D বারকোড স্ক্যান করে সরাসরি গ্রুপে যুক্ত করতে নিচের বাটনে চাপুন।
            </p>

            {cameraError && (
              <div className="mb-4 p-2.5 rounded-lg bg-destructive/20 border border-destructive/40 text-destructive text-xs max-w-xs">
                {cameraError}
              </div>
            )}

            <Button
              type="button"
              size="lg"
              onClick={startCamera}
              className="gap-2 font-medium px-6 shadow-md"
            >
              <ScanLine className="size-4" />
              স্ক্যান শুরু করুন
            </Button>
          </div>
        )}

        {/* 1D Laser Reticle Overlay (Only when camera is active and not paused) */}
        {isCameraActive && !isPausedOnDesktop && (
          <div className="absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-center p-6">
            <div className="relative w-full max-w-xs h-28 border-2 border-primary/80 rounded-xl overflow-hidden shadow-[0_0_0_9999px_rgba(0,0,0,0.55)]">
              {/* Animated Horizontal Laser Scan Line */}
              <div className="absolute left-0 right-0 h-0.5 bg-red-500 shadow-[0_0_8px_#ef4444] animate-[bounce_2s_infinite]" />
              <div className="absolute inset-x-2 bottom-1.5 flex justify-center">
                <span className="text-[10px] text-zinc-300 font-mono tracking-wider bg-black/60 px-2 py-0.5 rounded">
                  1D বারকোড ফ্রেমের মাঝে রাখুন
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Paused for Desktop Registration Overlay */}
        {isPausedOnDesktop && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center p-5 bg-black/85 backdrop-blur-sm text-white">
            <Card className="w-full max-w-xs border-amber-500/50 bg-zinc-950/90 text-zinc-100 shadow-2xl">
              <CardContent className="p-4 sm:p-5 flex flex-col items-center text-center space-y-3">
                <div className="size-12 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center">
                  <PauseCircle className="size-6 animate-pulse" />
                </div>
                <Badge
                  variant="outline"
                  className="border-amber-500 text-amber-400 bg-amber-500/10 text-xs px-2.5 py-0.5"
                >
                  স্ক্যানিং বিরতিতে আছে
                </Badge>

                <div className="space-y-1">
                  <div className="text-base font-bold font-mono tracking-wider text-amber-300">
                    {session.pendingAnsarId || "অজ্ঞাত আইডি"}
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    এই আইডিটি ডাটাবেজে নেই। পিসির পর্দায় নতুন সদস্যের নাম ও তথ্য পূরণ করুন—সম্পন্ন হলে স্ক্যানার স্বয়ংক্রিয়ভাবে চালু হবে।
                  </p>
                </div>

                <div className="pt-2 w-full flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSkipOrResume}
                    className="w-full text-xs h-9 text-zinc-300 border-zinc-700 hover:text-white hover:bg-zinc-800"
                  >
                    স্কিপ করে পরবর্তী কার্ড স্ক্যান করুন
                    <ChevronRight className="size-3.5 ml-1" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>

      {/* Bottom Result HUD & Manual Entry Bar */}
      <footer className="sticky bottom-0 z-20 flex flex-col bg-card/95 backdrop-blur-md border-t border-border p-3 gap-2.5">
        {/* Dynamic Status / Feedback Card */}
        {feedback && (
          <div
            className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs leading-snug transition-all ${
              feedback.type === "success"
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-800 dark:text-emerald-300"
                : feedback.type === "not_found" || feedback.type === "paused"
                ? "bg-amber-500/15 border-amber-500/30 text-amber-800 dark:text-amber-300"
                : "bg-destructive/15 border-destructive/30 text-destructive"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="size-4 shrink-0 text-emerald-500 mt-0.5" />
            ) : feedback.type === "not_found" || feedback.type === "paused" ? (
              <AlertTriangle className="size-4 shrink-0 text-amber-500 mt-0.5" />
            ) : (
              <XCircle className="size-4 shrink-0 text-destructive mt-0.5" />
            )}
            <div className="flex-1">
              <span className="font-semibold block font-mono text-[11px]">
                {feedback.ansarId}
              </span>
              <span>{feedback.message}</span>
            </div>
          </div>
        )}

        {/* Fallback Manual ID Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualIdInput.trim()) {
              void handleProcessBarcode(manualIdInput.trim());
              setManualIdInput("");
            }
          }}
          className="flex items-center gap-2"
        >
          <Input
            type="text"
            placeholder="বারকোড পড়া না গেলে আইডি টাইপ করুন..."
            value={manualIdInput}
            onChange={(e) => setManualIdInput(e.target.value)}
            disabled={isSubmitting || isPausedOnDesktop}
            className="h-9 text-base sm:text-xs font-mono bg-background"
          />
          <Button
            type="submit"
            disabled={
              isSubmitting || !manualIdInput.trim() || isPausedOnDesktop
            }
            className="h-9 px-3 text-xs shrink-0 font-medium"
          >
            {isSubmitting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              "যুক্ত করুন"
            )}
          </Button>
        </form>
      </footer>
    </div>
  );
}
