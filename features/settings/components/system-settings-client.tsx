"use client";

import React, { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  SlidersHorizontal,
  Building2,
  RefreshCw,
  AlertTriangle,
  Database,
  Download,
  Upload,
  Trash2,
  CalendarIcon,
  Globe,
  Check,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  updateSystemSettingsAction,
  batchSyncPrefixAction,
  getPrefixCountAction,
  restoreDatabaseBackupAction,
  startNewCycleAction,
} from "../actions/system-settings-actions";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  formatIsoToBnDate,
  type CurrentReportEvent,
} from "@/features/reports/schemas/report-export-schema";

export interface SystemSettingsClientProps {
  initialSettings: CurrentReportEvent;
  memberCountWithPrefix: number;
}

export function SystemSettingsClient({
  initialSettings,
  memberCountWithPrefix: initialCount,
}: SystemSettingsClientProps) {
  const router = useRouter();
  const { locale, setLocale, t } = useI18n();
  const [, setSettings] = useState(initialSettings);
  const [savedPrefix, setSavedPrefix] = useState(
    initialSettings.departmentBadgePrefix || "১৬/"
  );
  const [memberCount, setMemberCount] = useState(initialCount);

  const [departmentBadgePrefix, setDepartmentBadgePrefix] = useState(
    initialSettings.departmentBadgePrefix || "১৬/"
  );
  const [reportTitle, setReportTitle] = useState(
    initialSettings.reportTitle ||
      "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
  );
  const [eventName, setEventName] = useState(initialSettings.eventName);
  const [divisionName, setDivisionName] = useState(
    initialSettings.divisionName
  );
  const [reportDate, setReportDate] = useState(initialSettings.reportDate);
  const [reportFooter, setReportFooter] = useState(
    initialSettings.reportFooter !== undefined
      ? initialSettings.reportFooter
      : "উপ-প্রধান/সহকারী উপ-প্রধান"
  );
  const [footerOnAllPages, setFooterOnAllPages] = useState(
    initialSettings.footerOnAllPages ?? true
  );
  const [notes, setNotes] = useState(initialSettings.notes || "");

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [isSaving, startSaveTransition] = useTransition();
  const [syncDialogOpen, setSyncDialogOpen] = useState(false);
  const [isSyncing, startSyncTransition] = useTransition();

  // Parse current reportDate into a Date object for the Calendar
  const selectedDate = (() => {
    try {
      if (reportDate) {
        const d = new Date(reportDate);
        if (!isNaN(d.getTime())) return d;
      }
    } catch {
      // fallback
    }
    return new Date();
  })();

  const handleDateSelect = (date: Date | undefined) => {
    if (date) {
      const isoStr = format(date, "yyyy-MM-dd");
      setReportDate(isoStr);
      setCalendarOpen(false);
    }
  };

  // Data management state
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [pendingBackupFile, setPendingBackupFile] = useState<{
    name: string;
    content: string;
  } | null>(null);
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [isDataPending, startDataTransition] = useTransition();

  // Read one-time flash message on mount after hard reloads (e.g., backup restore or new cycle)
  useEffect(() => {
    try {
      const rawFlash = sessionStorage.getItem("cpds_settings_flash_toast");
      if (rawFlash) {
        sessionStorage.removeItem("cpds_settings_flash_toast");
        const flash = JSON.parse(rawFlash);
        if (flash?.message) {
          if (flash.type === "error") {
            toast.error(flash.message);
          } else {
            toast.success(flash.message);
          }
        }
      }
    } catch {
      // ignore storage access restrictions or parse errors
    }
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPrefix = departmentBadgePrefix.trim();
    if (!cleanPrefix) {
      toast.error("বিভাগীয় ব্যাজ প্রিফিক্স খালি রাখা যাবে না");
      return;
    }
    const cleanTitle = reportTitle.trim();
    if (!cleanTitle) {
      toast.error("মূল শিরোনাম খালি রাখা যাবে না");
      return;
    }
    const cleanDate = reportDate.trim();
    if (!cleanDate) {
      toast.error("তারিখ খালি রাখা যাবে না");
      return;
    }

    startSaveTransition(async () => {
      const res = await updateSystemSettingsAction({
        reportTitle: cleanTitle,
        eventName: eventName.trim(),
        divisionName: divisionName.trim(),
        reportDate: cleanDate,
        departmentBadgePrefix: cleanPrefix,
        reportFooter: reportFooter.trim(),
        footerOnAllPages,
        notes: notes.trim() || null,
      });

      if (res.success) {
        setSettings(res.data);
        setSavedPrefix(res.data.departmentBadgePrefix);
        toast.success("সিস্টেম সেটিংস সফলভাবে সংরক্ষিত হয়েছে");

        const countRes = await getPrefixCountAction(
          res.data.departmentBadgePrefix
        );
        if (countRes.success) {
          setMemberCount(countRes.data);
        }
      } else {
        toast.error(res.error || "সেটিংস সংরক্ষণ ব্যর্থ হয়েছে");
      }
    });
  };

  const handleBatchSync = async () => {
    startSyncTransition(async () => {
      const res = await batchSyncPrefixAction(
        savedPrefix,
        departmentBadgePrefix.trim()
      );
      if (res.success) {
        toast.success(
          `মোট ${enToBnDigits(res.data.updatedCount)} জন আনসারের ব্যাজ নম্বর সফলভাবে আপডেট করা হয়েছে`
        );
        setSavedPrefix(departmentBadgePrefix.trim());
        setSyncDialogOpen(false);

        const countRes = await getPrefixCountAction(
          departmentBadgePrefix.trim()
        );
        if (countRes.success) {
          setMemberCount(countRes.data);
        }
      } else {
        toast.error(res.error || "ব্যাচ রূপান্তর ব্যর্থ হয়েছে");
      }
    });
  };

  const MAX_BACKUP_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

  const handleSelectBackupFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > MAX_BACKUP_SIZE_BYTES) {
      toast.error(
        locale === "en"
          ? "Backup file exceeds maximum allowed size (100 MB)."
          : "ব্যাকআপ ফাইলের আকার সর্বোচ্চ সীমার (১০০ মেগাবাইট) চেয়ে বেশি।"
      );
      return;
    }

    try {
      const content = await file.text();
      setPendingBackupFile({ name: file.name, content });
      setRestoreDialogOpen(true);
    } catch {
      toast.error(locale === "en" ? "Failed to read backup file." : "ব্যাকআপ ফাইলটি পড়া যায়নি");
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingBackupFile) return;

    startDataTransition(async () => {
      try {
        const res = await restoreDatabaseBackupAction(pendingBackupFile.content);
        if (res.success) {
          const successMsg =
            locale === "en"
              ? `Backup restored successfully: ${enToBnDigits(res.data.restoredPeople)} personnel and ${enToBnDigits(res.data.restoredGroups)} groups loaded.`
              : `ব্যাকআপ পুনরুদ্ধার সম্পন্ন: ${enToBnDigits(res.data.restoredPeople)} জন আনসার ও ${enToBnDigits(res.data.restoredGroups)}টি গ্রুপ লোড হয়েছে`;

          try {
            sessionStorage.setItem(
              "cpds_settings_flash_toast",
              JSON.stringify({ type: "success", message: successMsg })
            );
          } catch {
            // fallback if storage is unavailable
          }

          setRestoreDialogOpen(false);
          setPendingBackupFile(null);
          window.location.reload();
        } else {
          toast.error(res.error);
        }
      } catch (err) {
        toast.error(
          locale === "en"
            ? (err instanceof Error ? err.message : "Failed to restore backup.")
            : (err instanceof Error ? err.message : "ব্যাকআপ পুনরুদ্ধার করতে ব্যর্থ হয়েছে")
        );
      }
    });
  };

  const handleConfirmNewCycle = () => {
    startDataTransition(async () => {
      const res = await startNewCycleAction();
      if (res.success) {
        const successMsg =
          locale === "en"
            ? "New cycle ready. An automatic backup of previous data was saved."
            : "নতুন সাইকেল প্রস্তুত। আগের তথ্যের একটি ব্যাকআপ স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়েছে।";

        try {
          sessionStorage.setItem(
            "cpds_settings_flash_toast",
            JSON.stringify({ type: "success", message: successMsg })
          );
        } catch {
          // fallback if storage is unavailable
        }

        setResetDialogOpen(false);
        window.location.reload();
      } else {
        toast.error(res.error);
      }
    });
  };

  const prefixChanged =
    departmentBadgePrefix.trim() !== savedPrefix.trim() &&
    departmentBadgePrefix.trim().length > 0;

  return (
    <div className="space-y-6 max-w-4xl pb-12 font-sans">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-semibold text-foreground font-heading text-balance">
          {t.settings.title}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed text-pretty">
          {t.settings.description}
        </p>
      </div>

      {/* Language Preference Card */}
      <Card className="shadow-none">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex items-center gap-2">
            <Globe className="size-4 text-muted-foreground shrink-0" />
            <CardTitle className="text-base font-semibold text-foreground">
              {t.settings.languageTitle}
            </CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground text-pretty">
            {t.settings.languageDesc}
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
            <button
              type="button"
              onClick={() => setLocale("bn")}
              className={`flex items-center justify-between p-3 rounded-md border text-left transition-[color,background-color,border-color] duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                locale === "bn"
                  ? "border-primary bg-primary/5 text-foreground font-semibold ring-1 ring-primary"
                  : "border-border hover:bg-muted/40 text-muted-foreground"
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium">বাংলা (Bengali)</span>
                <span className="text-xs text-muted-foreground">
                  {locale === "en" ? "Default interface language" : "ডিফল্ট ইন্টারফেস ভাষা"}
                </span>
              </div>
              {locale === "bn" && <Check className="size-4 text-primary shrink-0" />}
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              className={`flex items-center justify-between p-3 rounded-md border text-left transition-[color,background-color,border-color] duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${
                locale === "en"
                  ? "border-primary bg-primary/5 text-foreground font-semibold ring-1 ring-primary"
                  : "border-border hover:bg-muted/40 text-muted-foreground"
              }`}
            >
              <div className="flex flex-col">
                <span className="text-sm font-medium">English</span>
                <span className="text-xs text-muted-foreground">
                  {locale === "en" ? "Application UI in English" : "ইংরেজিতে অ্যাপ্লিকেশন ইউআই"}
                </span>
              </div>
              {locale === "en" && <Check className="size-4 text-primary shrink-0" />}
            </button>
          </div>
        </CardContent>
      </Card>

      <form onSubmit={handleSave} className="space-y-6">
        <Card className="shadow-none">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-muted-foreground shrink-0" />
              <CardTitle className="text-base font-semibold text-foreground">
                {t.settings.prefixTitle}
              </CardTitle>
            </div>
            <CardDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
              {t.settings.prefixDesc}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            <div className="space-y-2 max-w-xs">
              <Label
                htmlFor="badgePrefix"
                className="text-xs sm:text-sm font-medium"
              >
                {t.settings.prefixLabel} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="badgePrefix"
                value={departmentBadgePrefix}
                onChange={(e) => setDepartmentBadgePrefix(e.target.value)}
                placeholder="যেমন: ১৬/"
                className="font-mono text-base sm:text-sm font-semibold tracking-tight tabular-nums max-w-[200px] h-9"
                required
              />
              <p className="text-[11px] sm:text-xs text-muted-foreground">
                {t.settings.prefixHelp}
              </p>
            </div>

            <div
              className={`rounded-md border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
                prefixChanged
                  ? "border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/20"
                  : "border-border/70 bg-muted/20"
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <RefreshCw
                    className={`size-3.5 shrink-0 ${
                      prefixChanged
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-muted-foreground"
                    }`}
                  />
                  <span className="text-xs sm:text-sm font-semibold text-foreground">
                    {t.settings.syncBadgeTitle}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {locale === "en" ? (
                    <>
                      Currently{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {enToBnDigits(memberCount)}
                      </span>{" "}
                      active personnel have &apos;{savedPrefix}&apos; as their badge prefix.
                    </>
                  ) : (
                    <>
                      বর্তমানে{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {enToBnDigits(memberCount)}
                      </span>{" "}
                      জন সক্রিয় আনসারের ব্যাজ নম্বরে &apos;{savedPrefix}&apos; প্রিফিক্স রয়েছে।
                    </>
                  )}
                  {prefixChanged && (
                    <span className="block text-amber-700 dark:text-amber-300 font-medium mt-0.5">
                      {locale === "en" ? (
                        <>
                          You changed the prefix (&apos;{savedPrefix}&apos; → &apos;{departmentBadgePrefix.trim()}&apos;). You can batch convert existing badges to the new prefix.
                        </>
                      ) : (
                        <>
                          আপনি প্রিফিক্স পরিবর্তন করেছেন (&apos;{savedPrefix}&apos; →
                          &apos;{departmentBadgePrefix.trim()}&apos;)। চাইলে বিদ্যমান
                          আনসারদের ব্যাজগুলো নতুন প্রিফিক্সে রূপান্তর করতে পারেন।
                        </>
                      )}
                    </span>
                  )}
                </p>
              </div>

              <Button
                type="button"
                variant={prefixChanged ? "default" : "outline"}
                size="sm"
                onClick={() => setSyncDialogOpen(true)}
                disabled={isSyncing || memberCount === 0 || !prefixChanged}
                className="shrink-0 text-xs h-8 gap-1.5 active:scale-[0.96] transition-transform"
              >
                <RefreshCw
                  className={`size-3.5 ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>{t.settings.syncButton}</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-none">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-muted-foreground shrink-0" />
              <CardTitle className="text-base font-semibold text-foreground">
                {t.settings.eventInfoTitle}
              </CardTitle>
            </div>
            <CardDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
              {t.settings.eventInfoDesc}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="reportTitle" className="text-xs sm:text-sm font-medium">
                  {t.settings.reportTitleLabel} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="reportTitle"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder={
                    locale === "en"
                      ? "e.g. Division Ansar Badge Distribution Roster"
                      : "যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
                  }
                  className="h-9 text-base sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="eventName" className="text-xs sm:text-sm font-medium">
                  {t.settings.eventNameLabel} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="eventName"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  className="h-9 text-base sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="divisionName" className="text-xs sm:text-sm font-medium">
                  {t.settings.divisionNameLabel}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="divisionName"
                  value={divisionName}
                  onChange={(e) => setDivisionName(e.target.value)}
                  className="h-9 text-base sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reportDate" className="text-xs sm:text-sm font-medium">
                  {t.settings.reportDateLabel} <span className="text-destructive">*</span>
                </Label>
                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger
                    render={
                      <Button
                        id="reportDate"
                        type="button"
                        variant="outline"
                        className="w-full justify-start text-left font-normal h-9 text-base sm:text-sm"
                      />
                    }
                  >
                    <CalendarIcon className="mr-2 size-4 text-muted-foreground shrink-0" />
                    <span className="font-mono tabular-nums">
                      {formatIsoToBnDate(reportDate) ||
                        (locale === "en" ? "Select date" : "তারিখ নির্বাচন করুন")}
                    </span>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedDate}
                      onSelect={handleDateSelect}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="reportFooter" className="text-xs sm:text-sm font-medium">
                    {t.settings.reportFooterLabel}
                  </Label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground active:scale-[0.96] transition-transform"
                      onClick={() => setReportFooter("উপ-প্রধান/সহকারী উপ-প্রধান")}
                    >
                      {t.common.default}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs text-muted-foreground hover:text-destructive active:scale-[0.96] transition-transform"
                      onClick={() => setReportFooter("")}
                    >
                      {t.common.clear}
                    </Button>
                  </div>
                </div>
                <Input
                  id="reportFooter"
                  value={reportFooter}
                  onChange={(e) => setReportFooter(e.target.value)}
                  placeholder={t.reports.reportFooterPlaceholder}
                  className="h-9 text-base sm:text-sm"
                />
                <p className="text-[11px] sm:text-xs text-muted-foreground">
                  {t.settings.reportFooterHelp}
                </p>
              </div>

              <div className="flex items-center justify-between rounded-none border border-border p-3 bg-muted/20">
                <div className="space-y-0.5">
                  <Label htmlFor="settingsFooterOnAllPages" className="text-xs sm:text-sm font-medium cursor-pointer">
                    {t.settings.footerOnAllPagesLabel}
                  </Label>
                  <p className="text-[11px] sm:text-xs text-muted-foreground">
                    {t.settings.footerOnAllPagesHelp}
                  </p>
                </div>
                <Switch
                  id="settingsFooterOnAllPages"
                  checked={footerOnAllPages}
                  onCheckedChange={setFooterOnAllPages}
                />
              </div>
            </div>
          </CardContent>

          <CardFooter className="border-t border-border/60 bg-muted/15 px-6 py-3.5 flex items-center justify-between">
            <p className="text-xs text-muted-foreground hidden sm:block">
              {t.settings.saveNotice}
            </p>
            <Button
              type="submit"
              disabled={isSaving}
              className="gap-2 min-w-[140px] ml-auto active:scale-[0.96] transition-transform"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  <span>{t.common.saving}</span>
                </>
              ) : (
                <span>{t.settings.saveSettings}</span>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Offline Data Backup / Restore / New Cycle Card */}
      <Card className="shadow-none">
        <CardHeader className="border-b border-border/60 pb-4">
          <div className="flex items-center gap-2">
            <Database className="size-4 text-muted-foreground shrink-0" />
            <CardTitle className="text-base font-semibold text-foreground">
              {t.settings.backupTitle}
            </CardTitle>
          </div>
          <CardDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
            {t.settings.backupDesc}
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-6 space-y-4">
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleSelectBackupFile}
            className="hidden"
            tabIndex={-1}
            aria-label={t.settings.restoreBackup}
          />

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              render={<a href="/api/backup/export" download />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs active:scale-[0.96] transition-transform"
            >
              <Download className="size-3.5" />
              <span>{t.settings.downloadBackup}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => restoreInputRef.current?.click()}
              disabled={isDataPending}
              className="gap-1.5 text-xs active:scale-[0.96] transition-transform"
            >
              <Upload className="size-3.5" />
              <span>{t.settings.restoreBackup}</span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setResetDialogOpen(true)}
              disabled={isDataPending}
              className="gap-1.5 text-xs sm:ml-auto active:scale-[0.96] transition-transform"
            >
              <Trash2 className="size-3.5" />
              <span>{t.settings.startNewCycle}</span>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {locale === "en" ? (
              <>
                An automatic backup copy of current data is saved to your computer&apos;s <code className="font-mono text-[11px]">Documents/CPDS Backups</code> folder before restoring or starting a new cycle.
              </>
            ) : (
              <>
                ব্যাকআপ পুনরুদ্ধার বা নতুন সাইকেল শুরু করার আগে বর্তমান তথ্যের একটি স্বয়ংক্রিয় কপি আপনার কম্পিউটারের <code className="font-mono text-[11px]">Documents/CPDS Backups</code> ফোল্ডারে সংরক্ষিত হয়।
              </>
            )}
          </p>
        </CardContent>
      </Card>

      {/* Confirmation Dialog for Batch Sync */}
      <Dialog open={syncDialogOpen} onOpenChange={setSyncDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-heading">
              <AlertTriangle className="size-5 text-amber-500" />
              <span>{t.settings.batchSyncTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed pt-1">
              {t.settings.batchSyncDesc}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <div className="rounded-md border bg-muted/40 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.settings.currentPrefixLabel}</span>
                <span className="font-mono font-semibold">{savedPrefix}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">{t.settings.newPrefixLabel}</span>
                <span className="font-mono font-semibold text-primary">
                  {departmentBadgePrefix.trim()}
                </span>
              </div>
              <div className="flex justify-between border-t pt-1.5">
                <span className="text-muted-foreground">{t.settings.migratedPersonnelCountLabel}</span>
                <span className="font-semibold tabular-nums">
                  {enToBnDigits(memberCount)} {locale === "en" ? "personnel" : "জন"}
                </span>
              </div>
            </div>

            <Alert variant="destructive" className="py-2.5">
              <AlertDescription className="text-xs leading-relaxed">
                {t.settings.batchSyncWarning}
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSyncDialogOpen(false)}
              disabled={isSyncing}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleBatchSync}
              disabled={isSyncing}
              className="gap-1.5 active:scale-[0.96] transition-transform"
            >
              {isSyncing && <RefreshCw className="size-3.5 animate-spin" />}
              <span>{t.settings.batchSyncConfirmBtn}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Restore Backup */}
      <Dialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-heading">
              <AlertTriangle className="size-5 text-amber-500" />
              <span>{t.settings.restoreBackupTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed pt-1">
              {locale === "en" ? (
                <>
                  Loading data from selected backup file (<span className="font-mono">{pendingBackupFile?.name}</span>) will replace all current data.
                </>
              ) : (
                <>
                  নির্বাচিত ব্যাকআপ ফাইল (<span className="font-mono">{pendingBackupFile?.name}</span>) থেকে তথ্য লোড করলে বর্তমান তথ্য প্রতিস্থাপিত হবে।
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive" className="py-2.5">
            <AlertDescription className="text-xs leading-relaxed">
              {locale === "en" ? (
                <>
                  An automatic backup of current data will first be saved to <code className="font-mono">Documents/CPDS Backups</code>.
                </>
              ) : (
                <>
                  বর্তমান তথ্যের একটি স্বয়ংক্রিয় ব্যাকআপ আগে <code className="font-mono">Documents/CPDS Backups</code> ফোল্ডারে সংরক্ষিত হবে।
                </>
              )}
            </AlertDescription>
          </Alert>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setRestoreDialogOpen(false);
                setPendingBackupFile(null);
              }}
              disabled={isDataPending}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmRestore}
              disabled={isDataPending}
              className="gap-1.5 active:scale-[0.96] transition-transform"
            >
              {isDataPending && <RefreshCw className="size-3.5 animate-spin" />}
              <span>{t.settings.restoreBackupConfirmBtn}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmation Dialog for Start New Cycle */}
      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-heading">
              <AlertTriangle className="size-5 text-destructive" />
              <span>{t.settings.newCycleModalTitle}</span>
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed pt-1">
              {t.settings.newCycleModalDesc}
            </DialogDescription>
          </DialogHeader>

          <Alert variant="destructive" className="py-2.5">
            <AlertDescription className="text-xs leading-relaxed">
              {locale === "en" ? (
                <>
                  An automatic backup of current data will be saved to <code className="font-mono">Documents/CPDS Backups</code> before clearing data.
                </>
              ) : (
                <>
                  মুছে ফেলার আগে বর্তমান তথ্যের একটি স্বয়ংক্রিয় ব্যাকআপ <code className="font-mono">Documents/CPDS Backups</code> ফোল্ডারে সংরক্ষিত হবে।
                </>
              )}
            </AlertDescription>
          </Alert>

          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setResetDialogOpen(false)}
              disabled={isDataPending}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmNewCycle}
              disabled={isDataPending}
              className="gap-1.5 active:scale-[0.96] transition-transform"
            >
              {isDataPending && <RefreshCw className="size-3.5 animate-spin" />}
              <span>{t.settings.newCycleModalConfirmBtn}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
