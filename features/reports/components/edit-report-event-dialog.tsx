"use client";

import { useState } from "react";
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
import { Textarea } from "@/components/ui/textarea";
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
  const [formData, setFormData] = useState<ReportEventSettingsInput>({
    reportTitle:
      event.reportTitle || "বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা",
    eventName: event.eventName,
    divisionName: event.divisionName,
    locationName: event.locationName,
    reportDate: event.reportDate,
    departmentBadgePrefix: event.departmentBadgePrefix ?? "১৬/",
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
    if (!formData.locationName?.trim()) {
      toast.error("স্থানের নাম আবশ্যক");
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
          <DialogTitle>চলতি অনুষ্ঠানের তথ্য সম্পাদনা</DialogTitle>
          <DialogDescription>
            এই তথ্যগুলো সকল রিপোর্টে শিরোনাম ও মেটাডাটা হিসেবে ব্যবহৃত হবে।
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reportTitle" className="text-xs font-semibold">
              মূল শিরোনাম <span className="text-destructive">*</span>
            </Label>
            <Input
              id="reportTitle"
              value={formData.reportTitle}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, reportTitle: e.target.value }))
              }
              placeholder="যেমন: বিভাগীয় আনসার ডিভিশনের ব্যাজ বিতরণের নামীয় তালিকা"
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="eventName" className="text-xs font-semibold">
              অনুষ্ঠানের নাম <span className="text-destructive">*</span>
            </Label>
            <Input
              id="eventName"
              value={formData.eventName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, eventName: e.target.value }))
              }
              placeholder="যেমন: জলসায়ে ওরস পাক-এ-শাহ চন্দ্রপুরী - ২০২৬"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="divisionName" className="text-xs font-semibold">
                বিভাগের নাম <span className="text-destructive">*</span>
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
                placeholder="যেমন: খানায়ে তাবারক মাঠ"
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="locationName" className="text-xs font-semibold">
                স্থান <span className="text-destructive">*</span>
              </Label>
              <Input
                id="locationName"
                value={formData.locationName}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    locationName: e.target.value,
                  }))
                }
                placeholder="যেমন: পাক দরবার শরীফ"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="reportDate" className="text-xs font-semibold">
              রিপোর্টের তারিখ <span className="text-destructive">*</span>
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
                  {formatIsoToBnDate(formData.reportDate) || "তারিখ নির্বাচন করুন"}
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
            <Label htmlFor="notes" className="text-xs font-semibold">
              মন্তব্য (ঐচ্ছিক)
            </Label>
            <Textarea
              id="notes"
              value={formData.notes ?? ""}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="রিপোর্ট সংক্রান্ত অতিরিক্ত নোট..."
              rows={2}
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0 mt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              বাতিল
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              সংরক্ষণ করুন
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
