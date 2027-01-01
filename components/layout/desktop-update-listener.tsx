"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  RefreshIcon,
  RedoIcon,
  ShieldCheckIcon,
} from "@/lib/icons";
import { useI18n } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/app-version";
import type { AppUpdateState } from "@/types/electron";

export const OPEN_UPDATE_DIALOG_EVENT = "cpds:open-update-dialog";

export function openUpdateDialog() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_UPDATE_DIALOG_EVENT));
  }
}

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

function formatReleaseDate(iso?: string, locale?: string): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString(locale === "en" ? "en-GB" : "bn-BD", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function renderChangelogLines(notes?: string) {
  if (!notes || !notes.trim()) return null;

  return notes
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, index) => {
      const cleanedHeading = line.replace(/^#{1,6}\s*/, "");
      if (/^#{1,6}\s+/.test(line)) {
        return (
          <p
            key={index}
            className="font-semibold text-foreground pt-1.5 first:pt-0"
          >
            {cleanedHeading}
          </p>
        );
      }

      const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
      if (bulletMatch) {
        return (
          <div key={index} className="flex items-start gap-2 text-foreground/90">
            <span
              aria-hidden="true"
              className="mt-2 size-1 rounded-full bg-primary shrink-0"
            />
            <span className="leading-relaxed">{bulletMatch[1]}</span>
          </div>
        );
      }

      return (
        <p key={index} className="text-foreground/90 leading-relaxed">
          {line}
        </p>
      );
    });
}

export function DesktopUpdateListener() {
  const { locale } = useI18n();
  const [updateState, setUpdateState] = useState<AppUpdateState>({
    status: "idle",
    currentVersion: APP_VERSION,
  });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  const lastNotifiedStatusRef = useRef<string | null>(null);
  const localeRef = useRef(locale);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    const handleOpenDialog = () => setDialogOpen(true);
    window.addEventListener(OPEN_UPDATE_DIALOG_EVENT, handleOpenDialog);
    return () => {
      window.removeEventListener(OPEN_UPDATE_DIALOG_EVENT, handleOpenDialog);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !window.cpdsDesktop) return;

    void window.cpdsDesktop.getUpdateState().then((initial) => {
      if (initial) setUpdateState(initial);
    });

    const cleanup = window.cpdsDesktop.onUpdateState((next) => {
      setUpdateState(next);

      const isEn = localeRef.current === "en";
      const statusKey = `${next.status}:${next.availableVersion ?? ""}:${next.lastCheckedAt ?? ""}`;

      if (next.status === "available" && lastNotifiedStatusRef.current !== statusKey) {
        lastNotifiedStatusRef.current = statusKey;
        toast.info(
          <div className="flex flex-col gap-1.5 w-full">
            <div className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 text-foreground">
              <DownloadIcon className="size-4 text-primary shrink-0" />
              <span>
                {isEn
                  ? `Update v${next.availableVersion} available`
                  : `নতুন আপডেট v${next.availableVersion} পাওয়া গেছে`}
              </span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isEn
                ? "Downloading in the background."
                : "ব্যাকগ্রাউন্ডে ডাউনলোড হচ্ছে।"}
            </p>
            <div className="flex items-center gap-2 mt-0.5">
              <Button
                size="xs"
                variant="outline"
                className="gap-1.5 h-7 text-xs font-medium cursor-pointer"
                onClick={() => setDialogOpen(true)}
              >
                <FileTextIcon className="size-3" />
                <span>{isEn ? "View changelog" : "চেঞ্জলগ দেখুন"}</span>
              </Button>
            </div>
          </div>,
          { duration: 10000 }
        );
      } else if (
        next.status === "downloaded" &&
        lastNotifiedStatusRef.current !== statusKey
      ) {
        lastNotifiedStatusRef.current = statusKey;
        toast.success(
          <div className="flex flex-col gap-1.5 w-full">
            <div className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 text-foreground">
              <CheckCircleIcon className="size-4 text-[var(--status-success)] shrink-0" />
              <span>
                {isEn
                  ? `CPDS DEX v${next.availableVersion} ready to install`
                  : `CPDS DEX v${next.availableVersion} ইনস্টলের জন্য প্রস্তুত`}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Button
                size="xs"
                className="gap-1.5 h-7 text-xs font-medium cursor-pointer"
                onClick={() => {
                  setIsInstalling(true);
                  void window.cpdsDesktop?.installUpdate();
                }}
              >
                <RedoIcon className="size-3" />
                <span>{isEn ? "Restart & Install" : "এখনই রিস্টার্ট করুন"}</span>
              </Button>
              <Button
                size="xs"
                variant="outline"
                className="gap-1.5 h-7 text-xs font-medium cursor-pointer"
                onClick={() => setDialogOpen(true)}
              >
                <FileTextIcon className="size-3" />
                <span>{isEn ? "Changelog" : "চেঞ্জলগ"}</span>
              </Button>
            </div>
          </div>,
          { duration: 15000 }
        );
      } else if (
        next.status === "not-available" &&
        next.isManualCheck &&
        lastNotifiedStatusRef.current !== statusKey
      ) {
        lastNotifiedStatusRef.current = statusKey;
        toast.success(
          isEn
            ? `You are on the latest version (v${next.currentVersion}).`
            : `আপনি সর্বশেষ সংস্করণ (v${next.currentVersion}) ব্যবহার করছেন।`
        );
      } else if (
        next.status === "error" &&
        next.isManualCheck &&
        lastNotifiedStatusRef.current !== statusKey
      ) {
        lastNotifiedStatusRef.current = statusKey;
        toast.error(
          isEn
            ? "Could not check for updates. Verify your internet connection."
            : "আপডেট যাচাই করা যায়নি। অনুগ্রহ করে ইন্টারনেট সংযোগ পরীক্ষা করুন।"
        );
      } else if (
        next.status === "unsupported" &&
        next.isManualCheck &&
        lastNotifiedStatusRef.current !== statusKey
      ) {
        lastNotifiedStatusRef.current = statusKey;
        toast.info(
          isEn
            ? "Auto-updates are only active in the installed Windows app."
            : "স্বয়ংক্রিয় আপডেট শুধুমাত্র ইনস্টলকৃত Windows অ্যাপে কাজ করে।"
        );
      }
    });

    return cleanup;
  }, []);

  const isEn = locale === "en";
  const releaseDateText = formatReleaseDate(updateState.releaseDate, locale);
  const changelogNodes = renderChangelogLines(updateState.releaseNotes);
  const percent = updateState.downloadPercent ?? 0;

  const handleInstall = () => {
    setIsInstalling(true);
    void window.cpdsDesktop?.installUpdate();
  };

  const handleDownload = () => {
    void window.cpdsDesktop?.downloadUpdate();
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground font-heading">
            <DownloadIcon className="size-4 text-primary shrink-0" />
            <span>
              {isEn ? "Software Update & Changelog" : "অ্যাপ আপডেট ও চেঞ্জলগ"}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs leading-relaxed pt-0.5">
            {updateState.availableVersion
              ? isEn
                ? `A new release of CPDS DEX is available from GitHub Releases.`
                : `GitHub Releases থেকে CPDS DEX-এর নতুন সংস্করণ পাওয়া গেছে।`
              : isEn
                ? `Current installed version details and release notes.`
                : `বর্তমান ইনস্টলকৃত সংস্করণের তথ্য ও পরিবর্তন তালিকা।`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1 text-sm">
          {/* Version Summary Strip */}
          <div className="rounded-md border border-border bg-muted/35 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <Badge variant="outline" className="font-mono tabular-nums">
                v{updateState.currentVersion}
              </Badge>
              {updateState.availableVersion &&
                updateState.availableVersion !== updateState.currentVersion && (
                  <>
                    <ArrowRightIcon className="size-3.5 text-muted-foreground" />
                    <Badge variant="default" className="font-mono tabular-nums">
                      v{updateState.availableVersion}
                    </Badge>
                  </>
                )}
            </div>
            {releaseDateText && (
              <span className="text-muted-foreground tabular-nums">
                {releaseDateText}
              </span>
            )}
          </div>

          {/* Live DownloadIcon Progress */}
          {updateState.status === "downloading" && (
            <div className="space-y-1.5 rounded-md border border-border bg-card p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">
                  {isEn ? "Downloading update..." : "আপডেট ডাউনলোড হচ্ছে..."}
                </span>
                <span className="font-mono font-semibold tabular-nums text-primary">
                  {percent}%
                </span>
              </div>
              <Progress value={percent} />
              {updateState.totalBytes ? (
                <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
                  {formatBytes(updateState.transferredBytes)} /{" "}
                  {formatBytes(updateState.totalBytes)}
                </p>
              ) : null}
            </div>
          )}

          {/* Changelog / Release Notes */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-foreground">
              <FileTextIcon className="size-3.5 text-muted-foreground" />
              <span>
                {isEn ? "What’s new (Changelog)" : "নতুন যা যুক্ত হয়েছে (চেঞ্জলগ)"}
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto rounded-md border border-border bg-muted/25 p-3 text-xs space-y-1.5">
              {changelogNodes ? (
                changelogNodes
              ) : (
                <p className="text-muted-foreground leading-relaxed">
                  {isEn
                    ? "Bug fixes, stability improvements, and performance enhancements."
                    : "বাগ ফিক্স, স্থিতিশীলতা উন্নয়ন এবং কর্মক্ষমতা বৃদ্ধি।"}
                </p>
              )}
            </div>
          </div>

          {/* Automatic Backup Safety Guarantee */}
          {updateState.status === "downloaded" && (
            <div className="flex items-start gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
              <ShieldCheckIcon className="size-4 text-primary shrink-0 mt-0.5" />
              <span className="leading-relaxed">
                {isEn
                  ? "An automatic database backup will be saved to Documents/CPDS Backups before the app restarts to install."
                  : "রিস্টার্ট করে আপডেট ইনস্টল করার আগে আপনার ডেটার স্বয়ংক্রিয় ব্যাকআপ Documents/CPDS Backups ফোল্ডারে সংরক্ষিত হবে।"}
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setDialogOpen(false)}
            disabled={isInstalling}
          >
            {isEn ? "Later" : "পরে"}
          </Button>

          {updateState.status === "available" && (
            <Button
              type="button"
              size="sm"
              onClick={handleDownload}
              className="gap-1.5"
            >
              <DownloadIcon className="size-3.5" />
              <span>{isEn ? "Download Update" : "আপডেট ডাউনলোড করুন"}</span>
            </Button>
          )}

          {updateState.status === "downloaded" && (
            <Button
              type="button"
              size="sm"
              onClick={handleInstall}
              disabled={isInstalling}
              className="gap-1.5"
            >
              {isInstalling ? (
                <RefreshIcon className="size-3.5 animate-spin" />
              ) : (
                <RedoIcon className="size-3.5" />
              )}
              <span>
                {isEn
                  ? "Restart & Install Now"
                  : "এখনই রিস্টার্ট ও ইনস্টল করুন"}
              </span>
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
