"use client";

import { useEffect, useState } from "react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/lib/i18n";
import { APP_VERSION } from "@/lib/app-version";
import { openUpdateDialog } from "@/components/layout/desktop-update-listener";
import type { AppUpdateState } from "@/types/electron";
import {
  CheckCircleIcon,
  DownloadIcon,
  FileTextIcon,
  RefreshIcon,
  RedoIcon,
  ErrorCircleIcon,
} from "@/lib/icons";

function formatCheckedTime(iso?: string, locale?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleTimeString(locale === "en" ? "en-GB" : "bn-BD", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AppUpdateCard() {
  const { locale } = useI18n();
  const isEn = locale === "en";

  const [isDesktop, setIsDesktop] = useState(false);
  const [updateState, setUpdateState] = useState<AppUpdateState>({
    status: "idle",
    currentVersion: APP_VERSION,
  });
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.cpdsDesktop) return;
    queueMicrotask(() => {
      setIsDesktop(true);
    });

    void window.cpdsDesktop.getUpdateState().then((initial) => {
      if (initial) setUpdateState(initial);
    });

    const cleanup = window.cpdsDesktop.onUpdateState((next) => {
      setUpdateState(next);
    });

    return cleanup;
  }, []);

  const handleCheck = () => {
    if (!window.cpdsDesktop) return;
    void window.cpdsDesktop.checkForUpdates();
  };

  const handleInstall = () => {
    if (!window.cpdsDesktop) return;
    setIsInstalling(true);
    void window.cpdsDesktop.installUpdate();
  };

  const isChecking = updateState.status === "checking";
  const isDownloading = updateState.status === "downloading";
  const isDownloaded = updateState.status === "downloaded";
  const isAvailable = updateState.status === "available";
  const hasNewVersion =
    Boolean(updateState.availableVersion) &&
    updateState.availableVersion !== updateState.currentVersion &&
    (isAvailable || isDownloading || isDownloaded);

  const lastChecked = formatCheckedTime(updateState.lastCheckedAt, locale);

  const renderStatusBadge = () => {
    if (!isDesktop || updateState.status === "unsupported") {
      return (
        <Badge variant="outline" className="text-muted-foreground font-normal">
          {isEn ? "Desktop app only" : "শুধু ডেস্কটপ অ্যাপে"}
        </Badge>
      );
    }
    if (isChecking) {
      return (
        <Badge variant="secondary" className="gap-1">
          <RefreshIcon className="size-3 animate-spin" />
          <span>{isEn ? "Checking..." : "যাচাই হচ্ছে..."}</span>
        </Badge>
      );
    }
    if (isDownloaded) {
      return (
        <Badge variant="default" className="gap-1">
          <CheckCircleIcon className="size-3" />
          <span>
            {isEn
              ? `v${updateState.availableVersion} Ready`
              : `v${updateState.availableVersion} প্রস্তুত`}
          </span>
        </Badge>
      );
    }
    if (isDownloading) {
      return (
        <Badge variant="secondary" className="gap-1 font-mono tabular-nums">
          <DownloadIcon className="size-3" />
          <span>
            {isEn
              ? `Downloading ${updateState.downloadPercent ?? 0}%`
              : `ডাউনলোড ${updateState.downloadPercent ?? 0}%`}
          </span>
        </Badge>
      );
    }
    if (isAvailable) {
      return (
        <Badge variant="default" className="gap-1">
          <DownloadIcon className="size-3" />
          <span>
            {isEn
              ? `v${updateState.availableVersion} Available`
              : `v${updateState.availableVersion} পাওয়া গেছে`}
          </span>
        </Badge>
      );
    }
    if (updateState.status === "not-available") {
      return (
        <Badge variant="outline" className="gap-1 text-foreground">
          <CheckCircleIcon className="size-3 text-[var(--status-success)]" />
          <span>{isEn ? "Up to date" : "সর্বশেষ সংস্করণ"}</span>
        </Badge>
      );
    }
    if (updateState.status === "error") {
      return (
        <Badge variant="outline" className="gap-1 text-destructive border-destructive/40">
          <ErrorCircleIcon className="size-3" />
          <span>{isEn ? "Check failed" : "যাচাই ব্যর্থ"}</span>
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-muted-foreground font-normal">
        {isEn ? "Automatic via GitHub" : "স্বয়ংক্রিয় (GitHub)"}
      </Badge>
    );
  };

  return (
    <Card className="border-border bg-card shadow-none">
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-0.5">
            <CardTitle className="text-base font-heading font-semibold text-foreground">
              {isEn ? "Application Updates" : "অ্যাপ আপডেট ও সংস্করণ"}
            </CardTitle>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {isEn
                ? "Automatically checks GitHub Releases for bug fixes and new versions when online."
                : "ইন্টারনেট সংযোগ থাকলে GitHub Releases থেকে নতুন সংস্করণ ও বাগ ফিক্স স্বয়ংক্রিয়ভাবে যাচাই করে।"}
            </p>
          </div>
          {renderStatusBadge()}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-muted/25 px-3 py-2.5">
          <div className="space-y-0.5">
            <div className="text-xs text-muted-foreground">
              {isEn ? "Installed version" : "বর্তমান সংস্করণ"}
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                v{updateState.currentVersion}
              </span>
              {lastChecked && (
                <span className="text-[11px] text-muted-foreground tabular-nums">
                  · {isEn ? `Last checked ${lastChecked}` : `সর্বশেষ যাচাই ${lastChecked}`}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasNewVersion && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => openUpdateDialog()}
                className="gap-1.5"
              >
                <FileTextIcon className="size-3.5" />
                <span>{isEn ? "View Changelog" : "চেঞ্জলগ দেখুন"}</span>
              </Button>
            )}

            {isDownloaded ? (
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
                  {isEn ? "Restart & Install" : "রিস্টার্ট ও ইনস্টল করুন"}
                </span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCheck}
                disabled={!isDesktop || isChecking || isDownloading}
                className="gap-1.5"
              >
                <RefreshIcon
                  className={`size-3.5 ${isChecking ? "animate-spin" : ""}`}
                />
                <span>
                  {isChecking
                    ? isEn
                      ? "Checking..."
                      : "যাচাই হচ্ছে..."
                    : isEn
                      ? "Check for Updates"
                      : "আপডেট যাচাই করুন"}
                </span>
              </Button>
            )}
          </div>
        </div>

        {isDownloading && (
          <div className="space-y-1.5 pt-0.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                {isEn
                  ? `Downloading v${updateState.availableVersion}...`
                  : `v${updateState.availableVersion} ডাউনলোড হচ্ছে...`}
              </span>
              <span className="font-mono font-medium tabular-nums text-foreground">
                {updateState.downloadPercent ?? 0}%
              </span>
            </div>
            <Progress value={updateState.downloadPercent ?? 0} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
