"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { CalendarIcon, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { updateCurrentReportEventAction } from "../actions/report-event-actions";
import {
  formatIsoToBnDate,
  type CurrentReportEvent,
  type ReportEventSettingsInput,
} from "../schemas/report-export-schema";
import { toast } from "sonner";

interface EditReportEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  event: CurrentReportEvent;
  onSaved?: (updated: CurrentReportEvent) => void;
}

export function EditReportEventDialog({
  open,
  onOpenChange,
  event,
  onSaved,
}: EditReportEventDialogProps) {
  const { t, locale } = useI18n();
  const [formData, setFormData] = useState<ReportEventSettingsInput>({
    reportTitle:
      event.reportTitle || "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা",
    eventName: event.eventName,
    divisionName: event.divisionName,
    reportDate: event.reportDate,
    departmentBadgePrefix: event.departmentBadgePrefix ?? "১৬/",
    reportFooter:
      event.reportFooter !== undefined
        ? event.reportFooter
        : "উপ-প্রধান/সহকারী উপ-প্রধান",
    footerOnAllPages:
      event.footerOnAllPages !== undefined ? event.footerOnAllPages : true,
    notes: event.notes ?? "",
  });

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);

  // Parse current reportDate into a Date object for the Calendar
  const selectedDate = (() => {
    try {
      if (formData.reportDate) {
        const d = new Date(formData.reportDate);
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
      setFormData((prev) => ({ ...prev, reportDate: isoStr }));
      setCalendarOpen(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.reportTitle?.trim()) {
      toast.error("মূল শিরোনাম আবশ্যক");
      return;
    }
    if (!formData.eventName.trim()) {
      toast.error("অনুষ্ঠানের নাম আবশ্যক");
      return;
    }
    if (!formData.divisionName.trim()) {
      toast.error("বিভাগের নাম আবশ্যক");
      return;
    }
    if (!formData.reportDate.trim()) {
      toast.error("তারিখ আবশ্যক");
      return;
    }

    setIsPending(true);
    try {
      const res = await updateCurrentReportEventAction(formData);
      if (!res.success) {
        toast.error(res.error);
        return;
      }

      toast.success("অনুষ্ঠানের তথ্য সফলভাবে হালনাগাদ করা হয়েছে");
      onSaved?.(res.data);
      onOpenChange(false);
    } catch {
      toast.error("অনুষ্ঠানের তথ্য সংরক্ষণে ত্রুটি হয়েছে");
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t.reports.editEventSettings}</DialogTitle>
          <DialogDescription>
            {t.settings.eventInfoDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reportTitle" className="text-xs font-semibold">
              {t.reports.reportTitle} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="reportTitle"
              value={formData.reportTitle}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, reportTitle: e.target.value }))
              }
              placeholder={
                locale === "en"
                  ? "e.g. Division Ansar Badge Distribution Roster"
                  : "যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
              }
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eventName" className="text-xs font-semibold">
              {t.reports.eventName} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="eventName"
              value={formData.eventName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, eventName: e.target.value }))
              }
              placeholder={
                locale === "en"
                  ? "e.g. Jalsa-e-Oras Pak Shah Chandrapuri - 2026"
                  : "যেমন: জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬"
              }
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="divisionName" className="text-xs font-semibold">
              {t.reports.divisionName} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="divisionName"
              value={formData.divisionName}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  divisionName: e.target.value,
                }))
              }
              placeholder={
                locale === "en" ? "e.g. Khanaye Tabarak Field" : "যেমন: খানায়ে তাবারক মাঠ"
              }
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reportDate" className="text-xs font-semibold">
              {t.reports.reportDate} <span className="text-destructive">*</span>
            </Label>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger
                render={
                  <Button
                    id="reportDate"
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                  />
                }
              >
                <CalendarIcon className="mr-2 size-4 text-muted-foreground" />
                <span className="font-mono tabular-nums">
                  {formatIsoToBnDate(formData.reportDate) ||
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

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="reportFooter" className="text-xs font-semibold">
                {t.reports.reportFooter}
              </Label>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[11px] text-muted-foreground hover:text-foreground"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      reportFooter: "উপ-প্রধান/সহকারী উপ-প্রধান",
                    }))
                  }
                >
                  {t.common.default}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    setFormData((prev) => ({
                      ...prev,
                      reportFooter: "",
                    }))
                  }
                >
                  {t.common.clear}
                </Button>
              </div>
            </div>
            <Input
              id="reportFooter"
              value={formData.reportFooter ?? ""}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  reportFooter: e.target.value,
                }))
              }
              placeholder={t.reports.reportFooterPlaceholder}
            />
            <p className="text-[11px] text-muted-foreground">
              {t.reports.reportFooterHelp}
            </p>
          </div>

          <div className="flex items-center justify-between rounded-none border border-border p-2.5 bg-muted/20">
            <div className="space-y-0.5">
              <Label htmlFor="footerOnAllPages" className="text-xs font-semibold cursor-pointer">
                {t.reports.footerOnAllPagesLabel}
              </Label>
              <p className="text-[11px] text-muted-foreground">
                {t.reports.footerOnAllPagesHelp}
              </p>
            </div>
            <Switch
              id="footerOnAllPages"
              checked={formData.footerOnAllPages ?? true}
              onCheckedChange={(checked) =>
                setFormData((prev) => ({
                  ...prev,
                  footerOnAllPages: checked,
                }))
              }
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-2 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {isPending ? t.common.saving : t.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
