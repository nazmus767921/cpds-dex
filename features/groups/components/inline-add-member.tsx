"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, UserPlus, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  addMembersToGroupAction,
  removeMemberFromGroupAction,
  searchEligibleMembersAction,
} from "../actions/group-actions";
import type { CandidateLeader } from "./create-group-dialog";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { toast } from "sonner";

interface InlineAddMemberProps {
  groupId: string;
  eligibleCandidates: CandidateLeader[];
  canAdd: boolean;
}

export function InlineAddMember({
  groupId,
  eligibleCandidates,
  canAdd,
}: InlineAddMemberProps) {
  const router = useRouter();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [selectedPersons, setSelectedPersons] = useState<CandidateLeader[]>([]);
  const [isPending, startTransition] = useTransition();

  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CandidateLeader[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const candidates = query.trim()
    ? searchResults
    : eligibleCandidates.slice(0, 10);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    if (val.trim()) {
      setIsSearching(true);
    } else {
      setIsSearching(false);
    }
  };

  // Debounced server-side search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await searchEligibleMembersAction({
          groupId,
          query: trimmed,
          limit: 10,
        });

        if (res.success && res.data) {
          setSearchResults(res.data);
        }
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query, groupId]);

  if (!canAdd) {
    return null;
  }

  const toggleCandidate = (candidate: CandidateLeader) => {
    setSelectedPersons((prev) => {
      const exists = prev.some((p) => p.id === candidate.id);
      if (exists) {
        return prev.filter((p) => p.id !== candidate.id);
      } else {
        return [...prev, candidate];
      }
    });
  };

  const removeCandidate = (personId: string) => {
    setSelectedPersons((prev) => prev.filter((p) => p.id !== personId));
  };

  const handleAddSubmit = () => {
    if (selectedPersons.length === 0) return;

    const personsToAdd = [...selectedPersons];
    startTransition(async () => {
      const personIds = personsToAdd.map((p) => p.id);
      const result = await addMembersToGroupAction({
        groupId,
        personIds,
      });

      if (result.success && result.data) {
        const addedMembershipIds = result.data.membershipIds;
        const count = personsToAdd.length;
        const msg =
          count === 1
            ? `${personsToAdd[0].fullName} গ্রুপে যুক্ত হয়েছেন`
            : `${enToBnDigits(count)} জন সদস্য গ্রুপে যুক্ত হয়েছেন`;

        toast.success(msg, {
          action: {
            label: "পূর্বাবস্থা",
            onClick: async () => {
              for (const mId of addedMembershipIds) {
                await removeMemberFromGroupAction({
                  groupId,
                  membershipId: mId,
                });
              }
              toast.success("সদস্য সংযোজন সফলভাবে পূর্বাবস্থায় ফিরিয়ে আনা হয়েছে");
              router.refresh();
            },
          },
        });
        setSelectedPersons([]);
        setPopoverOpen(false);
        setQuery("");
        router.refresh();
      } else {
        toast.error((result as { error?: string }).error || "সদস্য যোগ করতে ব্যর্থ হয়েছে");
      }
    });
  };

  return (
    <div className="space-y-2 bg-muted/30 p-3 rounded-lg border border-border/50">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        {/* Multi-Select Search Popover */}
        <div className="relative flex-1">
          <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={popoverOpen}
                  className="w-full justify-start text-xs sm:text-sm font-normal text-muted-foreground h-9 bg-background"
                >
                  <Search className="h-4 w-4 mr-2 shrink-0 text-muted-foreground" />
                  <span className="truncate">
                    {selectedPersons.length > 0
                      ? `${enToBnDigits(selectedPersons.length)} জন সদস্য নির্বাচিত`
                      : "নাম, ব্যাজ বা আইডি লিখে সদস্য যোগ করুন..."}
                  </span>
                </Button>
              }
            />
            <PopoverContent
              className="w-[320px] sm:w-[420px] p-0"
              align="start"
            >
              <Command shouldFilter={false}>
                <CommandInput
                  value={query}
                  onValueChange={handleQueryChange}
                  placeholder="নাম, ব্যাজ বা আইডি লিখে খুঁজুন..."
                />
                <CommandList className="max-h-60 overflow-y-auto p-1">
                  {isSearching ? (
                    <div className="py-6 text-center text-xs text-muted-foreground flex items-center justify-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                      <span>অনুসন্ধান করা হচ্ছে...</span>
                    </div>
                  ) : candidates.length === 0 ? (
                    <CommandEmpty>কোনো ব্যক্তি পাওয়া যায়নি।</CommandEmpty>
                  ) : (
                    <CommandGroup
                      heading={
                        query.trim()
                          ? `অনুসন্ধানের ফলাফল (${enToBnDigits(candidates.length)}টি)`
                          : `প্রস্তাবিত সদস্যবৃন্দ (${enToBnDigits(candidates.length)} জন)`
                      }
                    >
                      {candidates.map((candidate) => {
                        const isSelected = selectedPersons.some(
                          (p) => p.id === candidate.id
                        );
                        return (
                          <CommandItem
                            key={candidate.id}
                            value={candidate.id}
                            onSelect={() => toggleCandidate(candidate)}
                            className="flex items-center justify-between py-2 cursor-pointer"
                          >
                            <div className="flex items-center gap-2">
                              <Checkbox
                                checked={isSelected}
                                className="pointer-events-none"
                              />
                              <div className="flex flex-col">
                                <span className="font-medium text-xs sm:text-sm">
                                  {candidate.fullName}
                                </span>
                                <span className="text-[11px] text-muted-foreground font-mono">
                                  {candidate.ansarId
                                    ? `আইডি: ${candidate.ansarId}`
                                    : ""}
                                  {candidate.phone ? ` • ${candidate.phone}` : ""}
                                </span>
                              </div>
                            </div>
                            {candidate.badgeNoOriginal && (
                              <Badge
                                variant="outline"
                                className="font-mono text-xs"
                              >
                                {candidate.badgeNoOriginal}
                              </Badge>
                            )}
                          </CommandItem>
                        );
                      })}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        {/* Add Button */}
        <Button
          onClick={handleAddSubmit}
          disabled={selectedPersons.length === 0 || isPending}
          className="h-9 gap-1.5 text-xs sm:text-sm shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          <span>
            যোগ করুন{" "}
            {selectedPersons.length > 0
              ? `(${enToBnDigits(selectedPersons.length)})`
              : ""}
          </span>
        </Button>
      </div>

      {/* Selected Member Chips */}
      {selectedPersons.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-xs text-muted-foreground font-medium mr-1">
            নির্বাচিত:
          </span>
          {selectedPersons.map((person) => (
            <Badge
              key={person.id}
              variant="secondary"
              className="gap-1 pl-2 pr-1 py-0.5 text-xs font-normal"
            >
              <span>{person.fullName}</span>
              {person.badgeNoOriginal && (
                <span className="font-mono text-[10px] text-muted-foreground">
                  ({person.badgeNoOriginal})
                </span>
              )}
              <button
                type="button"
                onClick={() => removeCandidate(person.id)}
                className="rounded-full hover:bg-muted-foreground/20 p-0.5 text-muted-foreground hover:text-foreground"
                aria-label={`বাদ দিন ${person.fullName}`}
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedPersons([])}
            className="h-6 px-1.5 text-[11px] text-muted-foreground hover:text-destructive"
          >
            সব মুছুন
          </Button>
        </div>
      )}
    </div>
  );
}
