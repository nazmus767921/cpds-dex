"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";

export interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ShortcutRow {
  keys: string[];
  bn: string;
  en: string;
}

interface ShortcutSection {
  titleBn: string;
  titleEn: string;
  items: ShortcutRow[];
}

const SHORTCUT_SECTIONS: ShortcutSection[] = [
  {
    titleBn: "সাধারণ নেভিগেশন",
    titleEn: "General Navigation",
    items: [
      { keys: ["Ctrl", "K"], bn: "দ্রুত অনুসন্ধান ও কমান্ড প্যালেট", en: "Quick search & command palette" },
      { keys: ["Alt", "I"], bn: "যেকোনো পেজ থেকে দ্রুত সমস্যা সমাধান খুলুন", en: "Toggle Quick-Fix Issues sheet from any route" },
      { keys: ["Ctrl", "F"], bn: "পেজের সার্চ বক্সে যান বা পরবর্তী সার্চ বক্সে পরিবর্তন করুন", en: "Focus or cycle page search boxes" },
      { keys: ["Ctrl", "B"], bn: "সাইডবার সংকুচিত বা প্রসারিত করুন", en: "Toggle navigation sidebar" },
      { keys: ["Ctrl", "D"], bn: "থিম মোড পরিবর্তন করুন (হালকা / অন্ধকার)", en: "Switch theme mode (Light / Dark)" },
      { keys: ["Alt", "Shift", "L"], bn: "অ্যাপের ভাষা পরিবর্তন করুন (বাংলা / EN)", en: "Switch app language (বাংলা / EN)" },
      { keys: ["?"], bn: "কিবোর্ড শর্টকাট তালিকা খুলুন", en: "Open keyboard shortcuts help" },
      { keys: ["Esc"], bn: "সক্রিয় ডায়ালগ বা সম্পাদনা বন্ধ করুন", en: "Close active dialog or cancel edit" },
    ],
  },
  {
    titleBn: "আনসার ডসিয়ার ও তালিকা",
    titleEn: "Ansar Dossier & Tables",
    items: [
      { keys: ["Alt", "←"], bn: "ডসিয়ারে পূর্ববর্তী আনসারে যান", en: "Previous Ansar in dossier" },
      { keys: ["Alt", "→"], bn: "ডসিয়ারে পরবর্তী আনসারে যান", en: "Next Ansar in dossier" },
      { keys: ["Tab"], bn: "টেবিলের পরবর্তী সম্পাদনাযোগ্য ঘরে যান", en: "Move to next editable cell" },
      { keys: ["Shift", "Tab"], bn: "পূর্ববর্তী সম্পাদনাযোগ্য ঘরে ফিরুন", en: "Move to previous editable cell" },
      { keys: ["Enter"], bn: "ইনলাইন পরিবর্তন সংরক্ষণ করুন", en: "Save inline edit" },
      { keys: ["Esc"], bn: "টেবিলের নির্বাচিত সারি বাতিল করুন", en: "Clear table bulk selection" },
    ],
  },
];

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
}: KeyboardShortcutsDialogProps) {
  const { locale } = useI18n();
  const isEn = locale === "en";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton>
        <DialogHeader>
          <DialogTitle className="text-base sm:text-lg font-bold text-foreground">
            {isEn ? "Keyboard Shortcuts" : "কিবোর্ড শর্টকাট"}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm text-muted-foreground">
            {isEn
              ? "Navigate directories, edit rosters, and inspect dossiers without leaving the keyboard."
              : "মাউস ছাড়াই দ্রুত তালিকা পরিচালনা, ইনলাইন সম্পাদনা এবং ডসিয়ার দেখার শর্টকাটসমূহ।"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-1">
          {SHORTCUT_SECTIONS.map((section) => (
            <div key={section.titleEn} className="space-y-2">
              <h3 className="text-xs font-semibold text-muted-foreground border-b border-border/60 pb-1.5">
                {isEn ? section.titleEn : section.titleBn}
              </h3>
              <ul className="divide-y divide-border/40">
                {section.items.map((item) => (
                  <li
                    key={item.en}
                    className="flex items-center justify-between gap-4 py-2 text-xs sm:text-sm"
                  >
                    <span className="text-foreground">
                      {isEn ? item.en : item.bn}
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0">
                      {item.keys.map((key, idx) => (
                        <span key={key} className="inline-flex items-center gap-1">
                          {idx > 0 && (
                            <span className="text-muted-foreground text-xs">+</span>
                          )}
                          <kbd className="inline-flex h-6 min-w-6 items-center justify-center rounded-sm border border-border bg-muted/60 px-1.5 font-mono text-xs font-medium text-foreground">
                            {key}
                          </kbd>
                        </span>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
