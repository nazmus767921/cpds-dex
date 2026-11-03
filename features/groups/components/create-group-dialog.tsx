"use client";

import { useState, useEffect, useTransition, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Check,
  AlertCircle,
  X,
  Users,
  User,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import {
  createGroupAction,
  createBulkGroupsAction,
} from "../actions/group-actions";

export interface CandidateLeader {
  id: string;
  fullName: string;
  ansarId: string | null;
  phone: string | null;
  badgeNoOriginal: string | null;
}

interface CreateGroupDialogProps {
  eligibleLeaders: CandidateLeader[];
  canCreate: boolean;
  defaultOpen?: boolean;
}

export function CreateGroupDialog({
  eligibleLeaders,
  canCreate,
  defaultOpen = false,
}: CreateGroupDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [activeTab, setActiveTab] = useState<"single" | "bulk">("single");

  // Single mode state
  const [search, setSearch] = useState("");
  const [selectedLeaderId, setSelectedLeaderId] = useState<string | null>(null);

  // Bulk mode state
  const [bulkSearch, setBulkSearch] = useState("");
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (defaultOpen) {
      router.replace("/groups", { scroll: false });
    }
  }, [defaultOpen, router]);

  // Reset dialog state when opened or closed
  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setSearch("");
      setBulkSearch("");
      setSelectedLeaderId(null);
      setSelectedBulkIds([]);
      setError(null);
    }
  };

  const filteredCandidates = useMemo(() => {
    if (!search.trim()) return eligibleLeaders;
    const term = search.toLowerCase();
    return eligibleLeaders.filter(
      (c) =>
        c.fullName.toLowerCase().includes(term) ||
        (c.ansarId && c.ansarId.toLowerCase().includes(term)) ||
        (c.badgeNoOriginal && c.badgeNoOriginal.toLowerCase().includes(term)) ||
        (c.phone && c.phone.includes(term))
    );
  }, [eligibleLeaders, search]);

  const filteredBulkCandidates = useMemo(() => {
    if (!bulkSearch.trim()) return eligibleLeaders;
    const term = bulkSearch.toLowerCase();
    return eligibleLeaders.filter(
      (c) =>
        c.fullName.toLowerCase().includes(term) ||
        (c.ansarId && c.ansarId.toLowerCase().includes(term)) ||
        (c.badgeNoOriginal && c.badgeNoOriginal.toLowerCase().includes(term)) ||
        (c.phone && c.phone.includes(term))
    );
  }, [eligibleLeaders, bulkSearch]);

  const selectedLeader = useMemo(
    () => eligibleLeaders.find((l) => l.id === selectedLeaderId),
    [eligibleLeaders, selectedLeaderId]
  );

  if (!canCreate) {
    return null;
  }

  // Single group submit
  const handleSingleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLeaderId) {
      setError("অনুগ্রহ করে একজন গ্রুপ লিডার নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createGroupAction({
        leaderPersonId: selectedLeaderId,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      toast.success("নতুন গ্রুপ সফলভাবে তৈরি হয়েছে");
      handleOpenChange(false);

      if (result.data?.id) {
        router.push(`/groups/${result.data.id}`);
      } else {
        router.refresh();
      }
    });
  };

  // Bulk groups submit
  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedBulkIds.length === 0) {
      setError("কমপক্ষে একজন গ্রুপ লিডার নির্বাচন করুন।");
      return;
    }

    setError(null);
    startTransition(async () => {
      const result = await createBulkGroupsAction({
        leaderPersonIds: selectedBulkIds,
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      const count = result.data?.count ?? selectedBulkIds.length;
      toast.success(
        `${enToBnDigits(count)}টি নতুন গ্রুপ সফলভাবে তৈরি হয়েছে`
      );
      handleOpenChange(false);
      router.refresh();
    });
  };

  // Bulk selection toggles
  const handleToggleBulk = (id: string) => {
    setSelectedBulkIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllBulk = () => {
    const currentFilteredIds = filteredBulkCandidates.map((c) => c.id);
    const allSelected = currentFilteredIds.every((id) =>
      selectedBulkIds.includes(id)
    );
    if (allSelected) {
      setSelectedBulkIds((prev) =>
        prev.filter((id) => !currentFilteredIds.includes(id))
      );
    } else {
      setSelectedBulkIds((prev) =>
        Array.from(new Set([...prev, ...currentFilteredIds]))
      );
    }
  };

  const isAllBulkSelected =
    filteredBulkCandidates.length > 0 &&
    filteredBulkCandidates.every((c) => selectedBulkIds.includes(c.id));

  return (
    <>
      <Button
        onClick={() => handleOpenChange(true)}
        className="gap-2 shrink-0"
      >
        <Plus className="h-4 w-4" />
        <span>নতুন গ্রুপ তৈরি</span>
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-xl max-h-[90vh] flex flex-col p-6 gap-5">
          <DialogHeader className="gap-1.5 pb-2 border-b border-border">
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
              নতুন গ্রুপ গঠন
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              গ্রুপের জন্য লিডার নির্বাচন করুন। গ্রুপ গঠনের পর বিস্তারিত পাতা থেকে
              সহকারী লিডার ও সদস্য বণ্টন পরিচালনা করা যাবে।
            </DialogDescription>
          </DialogHeader>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs leading-normal">
                {error}
              </AlertDescription>
            </Alert>
          )}

          <Tabs
            value={activeTab}
            onValueChange={(val) => {
              setActiveTab(val as "single" | "bulk");
              setError(null);
            }}
            className="flex-1 flex flex-col min-h-0"
          >
            <TabsList className="grid grid-cols-2 w-full h-9 p-0.5 bg-muted rounded-md mb-3">
              <TabsTrigger
                value="single"
                className="gap-2 text-xs font-medium py-1.5 rounded-sm"
              >
                <User className="h-3.5 w-3.5" />
                <span>একক গ্রুপ</span>
              </TabsTrigger>
              <TabsTrigger
                value="bulk"
                className="gap-2 text-xs font-medium py-1.5 rounded-sm"
              >
                <Users className="h-3.5 w-3.5" />
                <span>একাধিক গ্রুপ (বাল্ক)</span>
                {selectedBulkIds.length > 0 && (
                  <span className="ml-1 px-1.5 py-0.2 bg-primary text-primary-foreground rounded-full text-[10px] font-mono tabular-nums">
                    {enToBnDigits(selectedBulkIds.length)}
                  </span>
                )}
              </TabsTrigger>
            </TabsList>

            {/* TAB 1: SINGLE GROUP CREATION */}
            <TabsContent
              value="single"
              className="flex-1 flex flex-col min-h-0 gap-4 mt-0 focus-visible:outline-none"
            >
              <form
                onSubmit={handleSingleSubmit}
                className="flex-1 flex flex-col min-h-0 gap-4"
              >
                {selectedLeader ? (
                  /* Focused Confirmation Card */
                  <div className="border border-border bg-card rounded-md p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-muted-foreground font-medium mb-1">
                          নির্বাচিত গ্রুপ লিডার:
                        </div>
                        <div className="text-base font-semibold text-foreground leading-snug">
                          {selectedLeader.fullName}
                        </div>
                      </div>
                      <Badge className="bg-[#f77f00] text-white border-transparent text-xs font-medium px-2.5 py-0.5 shadow-none shrink-0">
                        কমলা (গ্রুপ লিডার)
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-border/60 text-xs text-muted-foreground">
                      <div>
                        ব্যাজ নম্বর:{" "}
                        <span className="font-mono tabular-nums text-foreground font-medium">
                          {selectedLeader.badgeNoOriginal || "—"}
                        </span>
                      </div>
                      <div>
                        আইডি:{" "}
                        <span className="font-mono tabular-nums text-foreground font-medium">
                          {selectedLeader.ansarId || "—"}
                        </span>
                      </div>
                      <div>
                        মোবাইল:{" "}
                        <span className="font-mono tabular-nums text-foreground font-medium">
                          {selectedLeader.phone || "—"}
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedLeaderId(null)}
                        className="text-xs text-muted-foreground hover:text-foreground h-8 px-2.5"
                      >
                        অন্য লিডার নির্বাচন করুন
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Search & Select Leader */
                  <div className="flex-1 flex flex-col min-h-0 gap-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="leader-search"
                          className="text-xs font-medium text-foreground"
                        >
                          গ্রুপ লিডার খুঁজুন
                        </Label>
                        <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                          মোট যোগ্য প্রার্থী: {enToBnDigits(eligibleLeaders.length)} জন
                        </span>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                        <Input
                          id="leader-search"
                          autoFocus
                          placeholder="নাম, ব্যাজ নম্বর, আনসার আইডি বা মোবাইল..."
                          className="pl-9 pr-9 text-base sm:text-sm h-9"
                          value={search}
                          onChange={(e) => setSearch(e.target.value)}
                        />
                        {search.trim().length > 0 && (
                          <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground p-0.5 rounded-sm focus-visible:outline-ring"
                            aria-label="অনুসন্ধান মুছুন"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      role="listbox"
                      aria-label="যোগ্য গ্রুপ লিডার তালিকা"
                      className="flex-1 overflow-y-auto border border-border rounded-md divide-y divide-border/60 max-h-56 min-h-[160px]"
                    >
                      {eligibleLeaders.length === 0 ? (
                        <div className="p-6 text-center text-xs text-muted-foreground leading-relaxed">
                          বর্তমানে কোনো যোগ্য গ্রুপ লিডার পাওয়া যায়নি। সকল সক্রিয় সদস্য
                          ইতিমধ্যে দায়িত্বপ্রাপ্ত রয়েছেন অথবা নতুন সদস্য নিবন্ধন প্রয়োজন।
                        </div>
                      ) : filteredCandidates.length === 0 ? (
                        <div className="p-6 text-center text-xs text-muted-foreground leading-relaxed">
                          &quot;{search}&quot; দিয়ে কোনো প্রার্থী পাওয়া যায়নি। অন্য নাম বা
                          নম্বর দিয়ে চেষ্টা করুন।
                        </div>
                      ) : (
                        filteredCandidates.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            onClick={() => setSelectedLeaderId(c.id)}
                            className="w-full text-left p-3 flex items-center justify-between hover:bg-muted/40 transition-colors focus-visible:bg-muted/50 focus-visible:outline-none"
                          >
                            <div className="min-w-0 pr-3">
                              <div className="font-medium text-sm text-foreground truncate leading-tight">
                                {c.fullName}
                              </div>
                              <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 mt-1 font-mono tabular-nums">
                                {c.badgeNoOriginal && (
                                  <span>ব্যাজ: {c.badgeNoOriginal}</span>
                                )}
                                {c.ansarId && <span>আইডি: {c.ansarId}</span>}
                                {c.phone && <span>মোবাইল: {c.phone}</span>}
                              </div>
                            </div>
                            <span className="text-xs text-muted-foreground shrink-0 font-normal">
                              নির্বাচন করুন →
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                <DialogFooter className="pt-2 border-t border-border flex items-center justify-between sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                    disabled={isPending}
                    className="text-xs h-9"
                  >
                    বাতিল
                  </Button>
                  <Button
                    type="submit"
                    disabled={!selectedLeaderId || isPending}
                    className="gap-2 text-xs h-9"
                  >
                    {isPending ? (
                      "গ্রুপ তৈরি হচ্ছে..."
                    ) : (
                      <>
                        <span>গ্রুপ সংরক্ষণ ও অগ্রসর</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </TabsContent>

            {/* TAB 2: BULK GROUP CREATION */}
            <TabsContent
              value="bulk"
              className="flex-1 flex flex-col min-h-0 gap-4 mt-0 focus-visible:outline-none"
            >
              <form
                onSubmit={handleBulkSubmit}
                className="flex-1 flex flex-col min-h-0 gap-4"
              >
                <div className="flex-1 flex flex-col min-h-0 gap-2">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label
                        htmlFor="bulk-leader-search"
                        className="text-xs font-medium text-foreground"
                      >
                        প্রার্থী ফিল্টার করুন
                      </Label>
                      <span className="text-[11px] text-muted-foreground font-mono tabular-nums">
                        নির্বাচিত: {enToBnDigits(selectedBulkIds.length)} /{" "}
                        {enToBnDigits(eligibleLeaders.length)} জন
                      </span>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                      <Input
                        id="bulk-leader-search"
                        placeholder="নাম, ব্যাজ নম্বর বা আইডি দিয়ে ফিল্টার..."
                        className="pl-9 pr-9 text-base sm:text-sm h-9"
                        value={bulkSearch}
                        onChange={(e) => setBulkSearch(e.target.value)}
                      />
                      {bulkSearch.trim().length > 0 && (
                        <button
                          type="button"
                          onClick={() => setBulkSearch("")}
                          className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground p-0.5 rounded-sm focus-visible:outline-ring"
                          aria-label="ফিল্টার মুছুন"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bulk Master Toolbar */}
                  <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border border-border rounded-t-md text-xs">
                    <label className="flex items-center gap-2.5 cursor-pointer font-medium text-foreground select-none">
                      <Checkbox
                        checked={isAllBulkSelected}
                        onCheckedChange={handleSelectAllBulk}
                        disabled={filteredBulkCandidates.length === 0}
                        aria-label="তালিকার সবগুলো নির্বাচন করুন"
                      />
                      <span>সবগুলো নির্বাচন করুন</span>
                    </label>
                    {selectedBulkIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedBulkIds([])}
                        className="text-xs text-muted-foreground hover:text-foreground underline decoration-dotted"
                      >
                        নির্বাচন বাতিল
                      </button>
                    )}
                  </div>

                  {/* Bulk Candidate Checklist */}
                  <div
                    role="group"
                    aria-label="বাল্ক গ্রুপ লিডার চেকলিস্ট"
                    className="flex-1 overflow-y-auto border border-t-0 border-border rounded-b-md divide-y divide-border/60 max-h-56 min-h-[160px]"
                  >
                    {eligibleLeaders.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground leading-relaxed">
                        বর্তমানে কোনো যোগ্য গ্রুপ লিডার পাওয়া যায়নি।
                      </div>
                    ) : filteredBulkCandidates.length === 0 ? (
                      <div className="p-6 text-center text-xs text-muted-foreground leading-relaxed">
                        &quot;{bulkSearch}&quot; দিয়ে কোনো প্রার্থী পাওয়া যায়নি।
                      </div>
                    ) : (
                      filteredBulkCandidates.map((c) => {
                        const isChecked = selectedBulkIds.includes(c.id);
                        return (
                          <div
                            key={c.id}
                            onClick={() => handleToggleBulk(c.id)}
                            className={`p-3 flex items-center justify-between cursor-pointer transition-colors ${
                              isChecked
                                ? "bg-primary/5 hover:bg-primary/10"
                                : "hover:bg-muted/40"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 pr-2">
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={() => handleToggleBulk(c.id)}
                                onClick={(e) => e.stopPropagation()}
                                aria-label={`${c.fullName} নির্বাচন করুন`}
                              />
                              <div className="min-w-0">
                                <div className="font-medium text-sm text-foreground truncate leading-tight">
                                  {c.fullName}
                                </div>
                                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5 font-mono tabular-nums">
                                  {c.badgeNoOriginal && (
                                    <span>ব্যাজ: {c.badgeNoOriginal}</span>
                                  )}
                                  {c.ansarId && <span>আইডি: {c.ansarId}</span>}
                                  {c.phone && <span>মোবাইল: {c.phone}</span>}
                                </div>
                              </div>
                            </div>

                            {isChecked && (
                              <Badge
                                variant="outline"
                                className="bg-primary/10 text-primary border-primary/20 text-[11px] shrink-0 font-normal"
                              >
                                নির্বাচিত
                              </Badge>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <DialogFooter className="pt-2 border-t border-border flex items-center justify-between sm:justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                    disabled={isPending}
                    className="text-xs h-9"
                  >
                    বাতিল
                  </Button>
                  <Button
                    type="submit"
                    disabled={selectedBulkIds.length === 0 || isPending}
                    className="gap-2 text-xs h-9"
                  >
                    {isPending ? (
                      "গ্রুপ তৈরি হচ্ছে..."
                    ) : (
                      <>
                        <Users className="h-3.5 w-3.5" />
                        <span>
                          {selectedBulkIds.length > 0
                            ? `${enToBnDigits(selectedBulkIds.length)}টি গ্রুপ তৈরি করুন`
                            : "গ্রুপ তৈরি করুন"}
                        </span>
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </form>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </>
  );
}
