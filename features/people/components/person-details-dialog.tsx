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
import { useI18n } from "@/lib/i18n";
import type { PersonItem } from "./person-panel";
export type { PersonItem };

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
  const { t, locale } = useI18n();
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
              {person.status === "active" ? (locale === "en" ? "Active" : "সক্রিয়") : (locale === "en" ? "Archived" : "আর্কাইভড")}
            </Badge>
          </div>
          <DialogDescription className="text-sm text-muted-foreground">
            {locale === "en" ? "Personal & organizational details" : "ব্যক্তিগত ও প্রাতিষ্ঠানিক তথ্যাদি"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-4 py-2 sm:grid-cols-2">
          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{locale === "en" ? "Designation & Tier" : "পদবি ও ধরন"}</div>
            <div className="mt-1 flex items-center gap-2">
              <span className="font-medium text-foreground">
                {person.designationNameBn ?? "আনসার"}
              </span>
              <Badge
                variant="outline"
                className={getBadgeColorClass(person.badgeTypeLabel ?? "লাল")}
              >
                {person.badgeTypeLabel ?? "লাল"}
              </Badge>
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{t.dossier.badgeLabel}</div>
            <div className="mt-1 font-mono text-base font-semibold text-foreground">
              {person.badgeNoOriginal || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{t.dossier.ansarId}</div>
            <div className="mt-1 font-mono uppercase font-medium text-foreground">
              {person.ansarId || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{t.dossier.codeNo}</div>
            <div className="mt-1 font-mono uppercase font-medium text-foreground">
              {person.codeNo || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{t.dossier.phone}</div>
            <div className="mt-1 font-mono font-medium text-foreground">
              {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{t.dossier.fatherName}</div>
            <div className="mt-1 font-medium text-foreground">
              {person.fatherName || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{t.dossier.motherName}</div>
            <div className="mt-1 font-medium text-foreground">
              {person.motherName || "—"}
            </div>
          </Card>

          <Card className="p-3">
            <div className="text-xs text-muted-foreground">{locale === "en" ? "Registration Date" : "নিবন্ধনের তারিখ"}</div>
            <div className="mt-1 text-sm font-medium tabular-nums text-foreground">
              {new Date(person.createdAt).toLocaleDateString("bn-BD")}
            </div>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}
