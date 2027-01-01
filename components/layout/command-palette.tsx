"use client";

import { useEffect, useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

import {
  CommandDialog,
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from "@/components/ui/command";
import {
  UserAddIcon,
  GroupsIcon,
  SpreadsheetIcon,
  FileTextIcon,
  ShieldAlertIcon,
  MembersIcon,
  LayersIcon,
  HistoryIcon,
  ArrowRightIcon,
  SpinnerIcon,
  ErrorCircleIcon,
} from "@/lib/icons";
import { Badge } from "@/components/ui/badge";
import {
  globalSearchAction,
  type GlobalSearchPersonResult,
  type GlobalSearchGroupResult,
} from "@/features/search/actions/global-search-actions";

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [peopleResults, setPeopleResults] = useState<GlobalSearchPersonResult[]>(
    []
  );
  const [groupResults, setGroupResults] = useState<GlobalSearchGroupResult[]>([]);
  const [searchError, setSearchError] = useState(false);
  const [isSearching, startTransition] = useTransition();

  // Handle global shortcut (Ctrl+K or ⌘K)
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  // Perform search
  useEffect(() => {
    let active = true;
    setSearchError(false);
    if (!debouncedQuery) {
      return;
    }

    startTransition(async () => {
      try {
        const res = await globalSearchAction(debouncedQuery);
        if (active) {
          setPeopleResults(res.people);
          setGroupResults(res.groups);
        }
      } catch (err) {
        console.error("Global search failed:", err);
        if (active) {
          setSearchError(true);
        }
      }
    });

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  // Reset state when closed
  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        setQuery("");
        setDebouncedQuery("");
        setPeopleResults([]);
        setGroupResults([]);
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange]
  );

  const navigateTo = (url: string) => {
    handleOpenChange(false);
    router.push(url);
  };

  const hasSearchQuery = debouncedQuery.length > 0;
  const displayPeople = hasSearchQuery ? peopleResults : [];
  const displayGroups = hasSearchQuery ? groupResults : [];
  const hasResults = displayPeople.length > 0 || displayGroups.length > 0;

  return (
    <CommandDialog
      open={open}
      onOpenChange={handleOpenChange}
      title={t.command.title}
      description={t.command.desc}
    >
      <Command shouldFilter={false} className="rounded-lg">
        <CommandInput
          placeholder={t.command.placeholder}
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[360px]">
          {isSearching && (
            <div className="flex items-center justify-center p-4 text-xs text-muted-foreground gap-2">
              <SpinnerIcon className="h-4 w-4 animate-spin text-primary" />
              <span>{t.command.searching}</span>
            </div>
          )}

          {!isSearching && hasSearchQuery && !hasResults && (
            <CommandEmpty>
              {searchError
                ? t.command.error
                : t.command.notFound}
            </CommandEmpty>
          )}

          {/* People Section */}
          {displayPeople.length > 0 && (
            <CommandGroup heading={`${t.command.peopleHeading} (${enToBnDigits(displayPeople.length)})`}>
              {displayPeople.map((person) => (
                <CommandItem
                  key={person.id}
                  value={`person-${person.id}`}
                  onSelect={() => navigateTo(`/people?person=${person.id}`)}
                  className="flex items-center justify-between cursor-pointer py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MembersIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="font-medium text-foreground truncate">
                      {person.fullName}
                    </span>
                    {person.badgeNoOriginal && (
                      <Badge variant="outline" className="text-xs px-1.5 py-0 font-mono">
                        {t.dossier.badgeLabel} {person.badgeNoOriginal}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground font-mono">
                      {person.ansarId}
                    </span>
                  </div>
                  <ArrowRightIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0 opacity-60" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* Groups Section */}
          {displayGroups.length > 0 && (
            <CommandGroup heading={`${t.command.groupHeading} (${enToBnDigits(displayGroups.length)})`}>
              {displayGroups.map((grp) => (
                <CommandItem
                  key={grp.id}
                  value={`group-${grp.id}`}
                  onSelect={() => navigateTo(`/groups/${grp.id}`)}
                  className="flex items-center justify-between cursor-pointer py-2"
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <LayersIcon className="h-4 w-4 shrink-0 text-muted-foreground mt-0.5" />
                    <div className="flex flex-col min-w-0 gap-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-medium text-foreground truncate">
                          {t.dossier.leader}: {grp.leaderName}
                        </span>
                        {grp.leaderBadge && (
                          <Badge variant="outline" className="text-xs px-1.5 py-0 font-mono tabular-nums shrink-0">
                            {t.dossier.badgeLabel} {grp.leaderBadge}
                          </Badge>
                        )}
                      </div>
                      {grp.assistantName && (
                        <div className="flex items-center gap-1.5 min-w-0 text-xs text-muted-foreground">
                          <span className="truncate">
                            {t.groupDetails.assistantLeaderTitle}: {grp.assistantName}
                          </span>
                          {grp.assistantBadge && (
                            <span className="font-mono tabular-nums shrink-0">
                              ({grp.assistantBadge})
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <ArrowRightIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0 opacity-60" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* Actions Section */}
          <CommandGroup heading={t.command.actionsHeading}>
            <CommandItem
              value="action-new-person"
              onSelect={() => navigateTo("/people?action=new")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <UserAddIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionNewPerson}</span>
            </CommandItem>
            <CommandItem
              value="action-new-group"
              onSelect={() => navigateTo("/groups?action=new")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <GroupsIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionNewGroup}</span>
            </CommandItem>
            <CommandItem
              value="action-import"
              onSelect={() => navigateTo("/imports/new")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <SpreadsheetIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionImport}</span>
            </CommandItem>
            <CommandItem
              value="action-reports"
              onSelect={() => navigateTo("/reports")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <FileTextIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionReports}</span>
            </CommandItem>
            <CommandItem
              value="action-issues সমস্যা কেন্দ্র issues quick fix"
              onSelect={() => navigateTo("/issues")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <ShieldAlertIcon className="h-4 w-4 text-muted-foreground" />
              <span>{locale === "en" ? "Issues Workbench" : "সমস্যা কেন্দ্র"}</span>
            </CommandItem>
            <CommandItem
              value="action-people"
              onSelect={() => navigateTo("/people")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <MembersIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionPeopleList}</span>
            </CommandItem>
            <CommandItem
              value="action-groups"
              onSelect={() => navigateTo("/groups")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <LayersIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionGroupList}</span>
            </CommandItem>
            <CommandItem
              value="action-history"
              onSelect={() => navigateTo("/reports/history")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <HistoryIcon className="h-4 w-4 text-muted-foreground" />
              <span>{t.command.actionHistory}</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
