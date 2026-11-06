"use client";

import { Globe, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-label={t("nav.language", "ভাষা নির্বাচন")}
            className={`h-8 px-2 gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary ${
              className ?? ""
            }`}
          />
        }
      >
        <Globe className="size-3.5 shrink-0" />
        <span className="font-semibold uppercase tracking-wider text-[11px]">
          {locale === "bn" ? "বাং" : "EN"}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground px-2 py-1.5">
            {t("nav.language", "ভাষা নির্বাচন")}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setLocale("bn")}
            className="flex items-center justify-between text-xs cursor-pointer py-1.5"
          >
            <span>বাংলা (BN)</span>
            {locale === "bn" && <Check className="size-3.5 text-primary" />}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setLocale("en")}
            className="flex items-center justify-between text-xs cursor-pointer py-1.5"
          >
            <span>English (EN)</span>
            {locale === "en" && <Check className="size-3.5 text-primary" />}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
