"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Smartphone,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  PowerOff,
  ScanLine,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { ScannerSession } from "@/server/scanner/scanner-session-store";
import { toast } from "sonner";

interface PairScannerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  sessionData: {
    token: string;
    pairUrl: string;
    qrSvgDataUrl: string;
    session: ScannerSession;
  } | null;
  currentSession: ScannerSession | null;
  onDisconnect: () => void;
}

export function PairScannerDialog({
  open,
  onOpenChange,
  groupId: _groupId,
  sessionData,
  currentSession,
  onDisconnect,
}: PairScannerDialogProps) {
  const [copied, setCopied] = useState(false);

  const activeSession = currentSession || sessionData?.session;
  const pairUrl = sessionData?.pairUrl || "";
  const qrSvg = sessionData?.qrSvgDataUrl || "";

  const handleCopyLink = () => {
    if (!pairUrl) return;
    navigator.clipboard.writeText(pairUrl);
    setCopied(true);
    toast.success("স্ক্যানার লিঙ্ক কপি করা হয়েছে");
    setTimeout(() => setCopied(false), 2000);
  };

  const isConnected =
    activeSession &&
    (activeSession.status === "active" ||
      activeSession.status === "paused_for_registration");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader className="text-center sm:text-left">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Smartphone className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">
                মোবাইল বারকোড স্ক্যানার পেয়ারিং
              </DialogTitle>
              <DialogDescription className="text-xs">
                আপনার Android বা iPhone ক্যামেরা দিয়ে নিচের QR কোডটি স্ক্যান করুন
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Status Chip */}
          <div className="flex items-center justify-between p-2.5 rounded-lg border bg-muted/40 text-xs">
            <span className="text-muted-foreground">বর্তমান অবস্থা:</span>
            {isConnected ? (
              <Badge
                variant="outline"
                className="bg-emerald-500/10 text-emerald-600 border-emerald-500/30 gap-1.5 font-medium text-xs"
              >
                <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                মোবাইল স্ক্যানার সংযুক্ত (যুক্ত: {activeSession?.scannedCount || 0})
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="bg-amber-500/10 text-amber-600 border-amber-500/30 gap-1.5 font-medium text-xs"
              >
                <span className="size-2 rounded-full bg-amber-500" />
                ফোনের সংযোগের অপেক্ষায়...
              </Badge>
            )}
          </div>

          {/* QR Code Canvas / Image Display */}
          <div className="flex flex-col items-center justify-center p-4 rounded-xl border border-border/80 bg-background/50">
            {qrSvg ? (
              <div className="relative size-56 sm:size-60 rounded-lg p-2 bg-white shadow-xs border flex items-center justify-center">
                <Image
                  src={qrSvg}
                  alt="Scanner Pairing QR Code"
                  width={240}
                  height={240}
                  className="size-full object-contain"
                  unoptimized
                />
              </div>
            ) : (
              <div className="size-56 flex items-center justify-center text-xs text-muted-foreground">
                QR কোড লোড হচ্ছে...
              </div>
            )}

            <p className="text-[11px] text-muted-foreground text-center mt-3 max-w-xs leading-relaxed">
              আইফোন বা অ্যান্ড্রয়েড ফোনের ডিফল্ট ক্যামেরা অ্যাপ দিয়ে QR কোডটি স্ক্যান করলেই ক্যামেরা ইন্টারফেস চালু হবে। কোনো লগইনের প্রয়োজন নেই।
            </p>
          </div>

          {/* Pairing URL Copy Box */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <input
                readOnly
                value={pairUrl}
                className="h-8 text-xs font-mono bg-muted/50 rounded-md border border-input px-2.5 flex-1 select-all overflow-ellipsis"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyLink}
                className="h-8 px-2.5 text-xs gap-1 shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="size-3.5 text-emerald-500" />
                    <span>কপি হয়েছে</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3.5" />
                    <span>কপি লিঙ্ক</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Connected Session Details */}
          {isConnected && activeSession && (
            <div className="p-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/5 space-y-1 text-xs">
              <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                <CheckCircle2 className="size-3.5" />
                <span>তাত্ক্ষণিক সিঙ্ক চালু আছে</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                মোবাইল থেকে আনসার আইডি বারকোড স্ক্যান করলেই সদস্য সরাসরি এই গ্রুপে যুক্ত হবেন। কোনো নতুন আইডি পাওয়া গেলে এই পর্দায় স্বয়ংক্রিয়ভাবে সদস্য তৈরির ফর্ম খুলে যাবে।
              </p>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t">
          {pairUrl ? (
            <a
              href={pairUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 underline underline-offset-4"
            >
              <span>ব্রাউজারে টেস্ট করুন</span>
              <ExternalLink className="size-3" />
            </a>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            {isConnected && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={onDisconnect}
                className="h-8 text-xs gap-1"
              >
                <PowerOff className="size-3.5" />
                <span>সংযোগ বিচ্ছিন্ন</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              বন্ধ করুন
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
