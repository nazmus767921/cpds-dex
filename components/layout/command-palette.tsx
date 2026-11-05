"use client";

import { useEffect, useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  UsersRound,
  FileSpreadsheet,
  FileText,
  Users,
  Layers,
  History,
  ArrowRight,
  Loader2,
  AlertCircle,
} from "lucide-react";
import {
  CommandDialog,
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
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
      title="কমান্ড প্যালেট ও দ্রুত অনুসন্ধান"
      description="আনসার, গ্রুপ বা দ্রুত কার্যক্রমে যেতে অনুসন্ধান করুন"
    >
      <Command shouldFilter={false} className="rounded-lg">
        <CommandInput
          placeholder="অনুসন্ধান করুন... (আনসারের নাম, ব্যাজ, আইডি বা গ্রুপ)"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList className="max-h-[360px]">
          {isSearching && (
            <div className="flex items-center justify-center p-4 text-xs text-muted-foreground gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>অনুসন্ধান করা হচ্ছে...</span>
            </div>
          )}

          {!isSearching && hasSearchQuery && !hasResults && (
            <CommandEmpty>
              {searchError
                ? "অনুসন্ধানে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।"
                : "কোনো ফলাফল পাওয়া যায়নি।"}
            </CommandEmpty>
          )}

          {/* People Section */}
          {displayPeople.length > 0 && (
            <CommandGroup heading={`আনসার (${displayPeople.length})`}>
              {displayPeople.map((person) => (
                <CommandItem
                  key={person.id}
                  value={`person-${person.id}`}
                  onSelect={() => navigateTo(`/people?person=${person.id}`)}
                  className="flex items-center justify-between cursor-pointer py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Users className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="font-medium text-foreground truncate">
                      {person.fullName}
                    </span>
                    {person.badgeNoOriginal && (
                      <Badge variant="outline" className="text-xs px-1.5 py-0 font-mono">
                        ব্যাজ {person.badgeNoOriginal}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground font-mono">
                      {person.ansarId}
                    </span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 opacity-60" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {/* Groups Section */}
          {displayGroups.length > 0 && (
            <CommandGroup heading={`গ্রুপ (${displayGroups.length})`}>
              {displayGroups.map((grp) => (
                <CommandItem
                  key={grp.id}
                  value={`group-${grp.id}`}
                  onSelect={() => navigateTo(`/groups/${grp.id}`)}
                  className="flex items-center justify-between cursor-pointer py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="font-medium text-foreground truncate">
                      লিডার: {grp.leaderName}
                    </span>
                    {grp.leaderBadge && (
                      <Badge variant="outline" className="text-xs px-1.5 py-0 font-mono">
                        ব্যাজ {grp.leaderBadge}
                      </Badge>
                    )}
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 opacity-60" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {(!hasSearchQuery || hasResults) && <CommandSeparator />}

          {/* Actions Section */}
          <CommandGroup heading="কাজ (দ্রুত লিঙ্ক)">
            <CommandItem
              value="action-new-person"
              onSelect={() => navigateTo("/people?action=new")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <UserPlus className="h-4 w-4 text-primary" />
              <span>নতুন আনসার নিবন্ধন</span>
            </CommandItem>
            <CommandItem
              value="action-new-group"
              onSelect={() => navigateTo("/groups?action=new")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <UsersRound className="h-4 w-4 text-primary" />
              <span>নতুন গ্রুপ তৈরি</span>
            </CommandItem>
            <CommandItem
              value="action-import"
              onSelect={() => navigateTo("/imports/new")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <FileSpreadsheet className="h-4 w-4 text-primary" />
              <span>ফাইল থেকে তালিকা আনুন</span>
            </CommandItem>
            <CommandItem
              value="action-reports"
              onSelect={() => navigateTo("/reports")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <FileText className="h-4 w-4 text-primary" />
              <span>রিপোর্ট সেন্টার ও ডাউনলোড</span>
            </CommandItem>
            <CommandItem
              value="action-people"
              onSelect={() => navigateTo("/people")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <Users className="h-4 w-4 text-muted-foreground" />
              <span>আনসার তালিকা দেখুন</span>
            </CommandItem>
            <CommandItem
              value="action-groups"
              onSelect={() => navigateTo("/groups")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <Layers className="h-4 w-4 text-muted-foreground" />
              <span>গ্রুপ তালিকা দেখুন</span>
            </CommandItem>
            <CommandItem
              value="action-history"
              onSelect={() => navigateTo("/reports/history")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <History className="h-4 w-4 text-muted-foreground" />
              <span>সংরক্ষিত রিপোর্টসমূহ</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
