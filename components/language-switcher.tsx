"use client";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlobeIcon, CheckIcon } from "@/lib/icons";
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
            aria-keyshortcuts="Alt+Shift+L"
            title={`${t("nav.language", "ভাষা নির্বাচন")} (Alt+Shift+L)`}
            className={cn(
              "h-8 px-2.5 gap-1.5 text-[13px] font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/70",
              className
            )}
          />
        }
      >
        <GlobeIcon className="size-3.5 shrink-0" />
        <span>{locale === "bn" ? "বাংলা" : "EN"}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            {t("nav.language", "ভাষা নির্বাচন")}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setLocale("bn")}
            className="flex items-center justify-between gap-2 cursor-pointer"
          >
            <span>বাংলা (BN)</span>
            {locale === "bn" ? (
              <CheckIcon className="size-3.5 text-primary" />
            ) : (
              <DropdownMenuShortcut>Alt+Shift+L</DropdownMenuShortcut>
            )}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setLocale("en")}
            className="flex items-center justify-between gap-2 cursor-pointer"
          >
            <span>English (EN)</span>
            {locale === "en" ? (
              <CheckIcon className="size-3.5 text-primary" />
            ) : (
              <DropdownMenuShortcut>Alt+Shift+L</DropdownMenuShortcut>
            )}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
