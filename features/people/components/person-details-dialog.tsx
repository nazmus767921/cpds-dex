"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";

export interface PersonItem {
  id: string;
  fullName: string;
  ansarId: string | null;
  codeNo: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
  badgeSortKey: string | null;
  fatherName: string | null;
  motherName: string | null;
  designationId: string | null;
  designationNameBn: string | null;
  badgeTypeLabel: "সবুজ" | "হলুদ" | "কমলা" | "লাল" | null;
  status: "active" | "archived";
  createdAt: Date | string;
  updatedAt: Date | string;
}

interface PersonDetailsDialogProps {
  person: PersonItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PersonDetailsDialog({
  person,
  open,
  onOpenChange,
}: PersonDetailsDialogProps) {
  if (!person) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between pr-4">
            <DialogTitle className="text-xl font-bold text-foreground">
              {person.fullName}
            </DialogTitle>
            <Badge
              variant={person.status === "active" ? "default" : "secondary"}
            >
              {person.status === "active" ? "সক্রিয়" : "আর্কাইভড"}
            </Badge>
          </div>
          <DialogDescription className="text-sm text-muted-foreground">
            ব্যক্তিগত ও প্রাতিষ্ঠানিক তথ্যাদি
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">পদবি ও ধরন</div>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-medium text-foreground">
                {person.designationNameBn ?? "সাধারণ সদস্য"}
              </span>
              {person.badgeTypeLabel && (
                <Badge
                  variant="outline"
                  className={getBadgeColorClass(person.badgeTypeLabel)}
                >
                  {person.badgeTypeLabel}
                </Badge>
              )}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">ব্যাজ নম্বর</div>
            <div className="mt-1 font-mono text-base font-semibold text-foreground">
              {person.badgeNoOriginal || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">আনসার আইডি</div>
            <div className="mt-1 font-mono uppercase font-medium text-foreground">
              {person.ansarId || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">কার্ড / কোড নং</div>
            <div className="mt-1 font-mono uppercase font-medium text-foreground">
              {person.codeNo || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">মোবাইল নম্বর</div>
            <div className="mt-1 font-mono font-medium text-foreground">
              {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">পিতার নাম</div>
            <div className="mt-1 font-medium text-foreground">
              {person.fatherName || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">মাতার নাম</div>
            <div className="mt-1 font-medium text-foreground">
              {person.motherName || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">নিবন্ধনের তারিখ</div>
            <div className="mt-1 text-sm font-medium tabular-nums text-foreground">
              {new Date(person.createdAt).toLocaleDateString("bn-BD")}
            </div>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
