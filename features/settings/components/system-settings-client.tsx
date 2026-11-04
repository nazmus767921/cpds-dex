"use client";

import React, { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  SlidersHorizontal,
  Building2,
  Calendar,
  MapPin,
  FileText,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  updateSystemSettingsAction,
  batchSyncPrefixAction,
  getPrefixCountAction,
} from "../actions/system-settings-actions";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import type { CurrentReportEvent } from "@/features/reports/schemas/report-export-schema";

export interface SystemSettingsClientProps {
  initialSettings: CurrentReportEvent;
  memberCountWithPrefix: number;
}

export function SystemSettingsClient({
  initialSettings,
  memberCountWithPrefix: initialCount,
}: SystemSettingsClientProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [savedPrefix, setSavedPrefix] = useState(
    initialSettings.departmentBadgePrefix || "১৬/"
  );
  const [memberCount, setMemberCount] = useState(initialCount);

  const [departmentBadgePrefix, setDepartmentBadgePrefix] = useState(
    initialSettings.departmentBadgePrefix || "১৬/"
  );
  const [reportTitle, setReportTitle] = useState(
    initialSettings.reportTitle || "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
  );
  const [eventName, setEventName] = useState(initialSettings.eventName);
  const [divisionName, setDivisionName] = useState(
    initialSettings.divisionName
  );
  const [locationName, setLocationName] = useState(
    initialSettings.locationName
  );
  const [reportDate, setReportDate] = useState(initialSettings.reportDate);
  const [notes, setNotes] = useState(initialSettings.notes || "");

  const [isSaving, startSaveTransition] = useTransition();
  const [syncDialogOpen, setSyncDialogOpen] = useState(false);
  const [isSyncing, startSyncTransition] = useTransition();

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

    startSaveTransition(async () => {
      const res = await updateSystemSettingsAction({
        reportTitle: cleanTitle,
        eventName: eventName.trim(),
        divisionName: divisionName.trim(),
        locationName: locationName.trim(),
        reportDate: reportDate.trim(),
        departmentBadgePrefix: cleanPrefix,
        notes: notes.trim() || null,
      });

      if (res.success) {
        setSettings(res.data);
        setSavedPrefix(res.data.departmentBadgePrefix);
        toast.success("সিস্টেম সেটিংস সফলভাবে সংরক্ষিত হয়েছে");

        // Refresh prefix count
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
          `মোট ${enToBnDigits(res.data.updatedCount)} জন সদস্যের ব্যাজ নম্বর সফলভাবে আপডেট করা হয়েছে`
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

  const prefixChanged =
    departmentBadgePrefix.trim() !== savedPrefix.trim() &&
    departmentBadgePrefix.trim().length > 0;

  return (
    <div className="space-y-6 max-w-4xl pb-12 font-sans">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-heading">
          সিস্টেম সেটিংস ও বিভাগীয় কনফিগারেশন
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          প্রতিষ্ঠান বা বিভাগের সাধারণ তথ্য, ব্যাজ নম্বর প্রিফিক্স এবং
          প্রতিবেদনের প্রাথমিক মানসমূহ নিয়ন্ত্রণ করুন।
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Department Badge Prefix Card */}
        <Card className="shadow-none">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="size-4 text-muted-foreground shrink-0" />
              <CardTitle className="text-base font-semibold text-foreground">
                বিভাগীয় ব্যাজ প্রিফিক্স
              </CardTitle>
            </div>
            <CardDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
              সদস্য নিবন্ধন ও ব্যাজ বণ্টনের সময় এই প্রিফিক্সটি স্বয়ংক্রিয়ভাবে
              যুক্ত হবে। ব্যবহারকারী কেবল নম্বর অংশটি ইনপুট করবেন।
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-5 pt-6">
            <div className="space-y-2 max-w-xs">
              <Label
                htmlFor="badgePrefix"
                className="text-xs sm:text-sm font-medium"
              >
                বিভাগীয় প্রিফিক্স <span className="text-destructive">*</span>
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
                সাধারণত বিভাগের নম্বর ও স্ল্যাশ (যেমন: ১৬/ বা 16/) ব্যবহৃত
                হয়।
              </p>
            </div>

            {/* Batch Migration Helper */}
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
                    বিদ্যমান ব্যাজ নম্বর সিঙ্ক (Batch Sync)
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  বর্তমানে{" "}
                  <span className="font-semibold text-foreground tabular-nums">
                    {enToBnDigits(memberCount)}
                  </span>{" "}
                  জন সক্রিয় সদস্যের ব্যাজ নম্বরে &apos;{savedPrefix}&apos; প্রিফিক্স
                  রয়েছে।
                  {prefixChanged && (
                    <span className="block text-amber-700 dark:text-amber-300 font-medium mt-0.5">
                      আপনি প্রিফিক্স পরিবর্তন করেছেন (&apos;{savedPrefix}&apos; →
                      &apos;{departmentBadgePrefix.trim()}&apos;)। চাইলে বিদ্যমান
                      সদস্যদের ব্যাজগুলো নতুন প্রিফিক্সে রূপান্তর করতে পারেন।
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
                className="shrink-0 text-xs h-8 gap-1.5"
              >
                <RefreshCw
                  className={`size-3.5 ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>বিদ্যমান ব্যাজ নম্বর সিঙ্ক</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* General Event Metadata Card */}
        <Card className="shadow-none">
          <CardHeader className="border-b border-border/60 pb-4">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-muted-foreground shrink-0" />
              <CardTitle className="text-base font-semibold text-foreground">
                সাধারণ ইভেন্ট ও প্রতিষ্ঠানের তথ্য
              </CardTitle>
            </div>
            <CardDescription className="text-xs sm:text-sm leading-relaxed text-muted-foreground">
              প্রতিবেদনের হেডারে এবং প্রাতিষ্ঠানিক ডকুমেন্টে এই তথ্যগুলো
              স্বয়ংক্রিয়ভাবে যুক্ত হবে।
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4 pt-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="reportTitle" className="text-xs sm:text-sm font-medium">
                  মূল শিরোনাম <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="reportTitle"
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
                  className="h-9 text-base sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="eventName" className="text-xs sm:text-sm font-medium">
                  অনুষ্ঠানের নাম <span className="text-destructive">*</span>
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
                  বিভাগ / ডিউটি পোস্টের নাম{" "}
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
                <Label htmlFor="locationName" className="text-xs sm:text-sm font-medium">
                  স্থান <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="locationName"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  className="h-9 text-base sm:text-sm"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reportDate" className="text-xs sm:text-sm font-medium">
                  তারিখ <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="reportDate"
                  value={reportDate}
                  onChange={(e) => setReportDate(e.target.value)}
                  placeholder="যেমন: ২০২৬-১১-০১ বা 2026-11-01"
                  className="h-9 text-base sm:text-sm"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5 pt-1">
              <Label htmlFor="notes" className="text-xs sm:text-sm font-medium">
                অতিরিক্ত মন্তব্য বা নির্দেশনা (ঐচ্ছিক)
              </Label>
              <Input
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="প্রতিবেদনের পাদটীকায় প্রদর্শনের জন্য"
                className="h-9 text-base sm:text-sm"
              />
            </div>
          </CardContent>

          <CardFooter className="border-t border-border/60 bg-muted/15 px-6 py-3.5 flex items-center justify-between">
            <p className="text-xs text-muted-foreground hidden sm:block">
              তথ্য পরিবর্তনের পর অবশ্যই সংরক্ষণ বাটনে ক্লিক করুন।
            </p>
            <Button
              type="submit"
              disabled={isSaving}
              className="gap-2 min-w-[140px] ml-auto"
            >
              {isSaving ? (
                <>
                  <RefreshCw className="size-4 animate-spin" />
                  <span>সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <span>সেটিংস সংরক্ষণ করুন</span>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Confirmation Dialog for Batch Sync */}
      <Dialog open={syncDialogOpen} onOpenChange={setSyncDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground font-heading">
              <AlertTriangle className="size-5 text-amber-500" />
              <span>ব্যাজ নম্বর ব্যাচ রূপান্তর নিশ্চিতকরণ</span>
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed pt-1">
              এই প্রক্রিয়াটি ডাটাবেজে সংরক্ষিত সমস্ত সদস্যের ব্যাজ নম্বর নতুন
              প্রিফিক্সে স্থানান্তর করবে।
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <div className="rounded-md border bg-muted/40 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">বর্তমান প্রিফিক্স:</span>
                <span className="font-mono font-semibold">{savedPrefix}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">নতুন প্রিফিক্স:</span>
                <span className="font-mono font-semibold text-primary">
                  {departmentBadgePrefix.trim()}
                </span>
              </div>
              <div className="flex justify-between border-t pt-1.5">
                <span className="text-muted-foreground">রূপান্তরিত সদস্য সংখ্যা:</span>
                <span className="font-semibold tabular-nums">
                  {enToBnDigits(memberCount)} জন
                </span>
              </div>
            </div>

            <Alert variant="destructive" className="py-2.5">
              <AlertDescription className="text-xs leading-relaxed">
                এটি নিশ্চিত করার পর সমস্ত সক্রিয় রেকর্ডের ব্যাজ পরিবর্তন হবে এবং
                একটি অডিট লগ সংরক্ষিত হবে।
              </AlertDescription>
            </Alert>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSyncDialogOpen(false)}
              disabled={isSyncing}
            >
              বাতিল
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleBatchSync}
              disabled={isSyncing}
              className="gap-1.5"
            >
              {isSyncing && <RefreshCw className="size-3.5 animate-spin" />}
              <span>হ্যাঁ, রূপান্তর করুন</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
