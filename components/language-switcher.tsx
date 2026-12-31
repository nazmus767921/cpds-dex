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
import { cn } from "@/lib/utils";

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
            className={cn(
              "h-8 px-2.5 gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70",
              className
            )}
          />
        }
      >
        <Globe className="size-3.5 shrink-0" />
        <span>{locale === "bn" ? "বাংলা" : "EN"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("nav.language", "ভাষা নির্বাচন")}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setLocale("bn")}
            className="flex items-center justify-between cursor-pointer"
          >
            <span>বাংলা (BN)</span>
            {locale === "bn" && <Check className="size-3.5 text-primary" />}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setLocale("en")}
            className="flex items-center justify-between cursor-pointer"
          >
            <span>English (EN)</span>
            {locale === "en" && <Check className="size-3.5 text-primary" />}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
