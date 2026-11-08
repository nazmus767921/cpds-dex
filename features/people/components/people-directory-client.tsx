"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus,
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  SlidersHorizontal,
  Users,
  Archive,
  Trash2,
  Loader2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { PeopleTable } from "./people-table";
import {
  PersonSheetForm,
  type DesignationOption,
} from "./person-sheet-form";
import {
  PersonPanel,
  type PersonItem,
  type GroupOptionSummary,
} from "./person-panel";
import { PersonArchiveDialog } from "./person-archive-dialog";
import {
  getPeopleAction,
  getPersonAction,
  bulkArchivePeopleAction,
  bulkClearPeopleBadgesAction,
  exportPeopleCsvAction,
} from "../actions/people-actions";
import { addMembersToGroupAction } from "@/features/groups/actions/group-actions";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { useI18n } from "@/lib/i18n";
import type { PeopleFilterType } from "../schemas/people-schemas";

interface PeopleDirectoryClientProps {
  initialItems: PersonItem[];
  initialTotal: number;
  initialPage: number;
  initialPageSize: number;
  initialTotalPages: number;
  designations: DesignationOption[];
  activeGroups: GroupOptionSummary[];
  initialFilter?: PeopleFilterType;
  initialSearch?: string;
  initialPersonId?: string;
  initialDesignation?: string;
  canCreate: boolean;
  canEdit: boolean;
  canArchive: boolean;
  defaultOpenCreate?: boolean;
  departmentPrefix?: string;
}

const FILTER_CHIPS: Array<{ key: PeopleFilterType; label: string }> = [
  { key: "all", label: "সব" },
  { key: "unassigned", label: "গ্রুপহীন" },
  { key: "no-badge", label: "ব্যাজ নেই" },
  { key: "duplicate-badge", label: "একই ব্যাজ" },
  { key: "archived", label: "আর্কাইভ" },
];

export function PeopleDirectoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialPageSize,
  initialTotalPages,
  designations,
  activeGroups,
  initialFilter = "all",
  initialSearch = "",
  initialPersonId,
  initialDesignation = "all",
  canCreate,
  canEdit,
  canArchive,
  defaultOpenCreate = false,
  departmentPrefix = "১৬/",
}: PeopleDirectoryClientProps) {
  const router = useRouter();
  const { locale, t } = useI18n();
  const [items, setItems] = useState<PersonItem[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize || 5000);
  const [totalPages, setTotalPages] = useState(initialTotalPages);

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [filterChip, setFilterChip] = useState<PeopleFilterType>(initialFilter);
  const [designationFilter, setDesignationFilter] = useState(initialDesignation);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();
  const isFirstRender = useRef(true);

  // Modals & Panels state
  const [sheetOpen, setSheetOpen] = useState(defaultOpenCreate);
  const [editingPerson, setEditingPerson] = useState<PersonItem | null>(null);

  const [panelOpen, setPanelOpen] = useState(Boolean(initialPersonId));
  const [selectedPerson, setSelectedPerson] = useState<PersonItem | null>(() => {
    if (initialPersonId) {
      return initialItems.find((p) => p.id === initialPersonId) ?? null;
    }
    return null;
  });

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivingPerson, setArchivingPerson] = useState<PersonItem | null>(null);

  // Bulk archive dialog
  const [bulkArchiveOpen, setBulkArchiveOpen] = useState(false);
  const [isBulkArchiving, setIsBulkArchiving] = useState(false);

  // Bulk clear badges dialog
  const [bulkClearBadgesOpen, setBulkClearBadgesOpen] = useState(false);
  const [isBulkClearingBadges, setIsBulkClearingBadges] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isBulkExporting, setIsBulkExporting] = useState(false);

  // Clear ?action=new if present
  useEffect(() => {
    if (defaultOpenCreate) {
      setSheetOpen(true);
      router.replace("/people", { scroll: false });
    }
  }, [defaultOpenCreate, router]);

  const initialPersonHandledRef = useRef<string | null>(
    initialPersonId && initialItems.some((p) => p.id === initialPersonId)
      ? initialPersonId
      : null
  );

  // Load initial person if provided in URL and not handled yet
  useEffect(() => {
    if (initialPersonId && initialPersonHandledRef.current !== initialPersonId) {
      initialPersonHandledRef.current = initialPersonId;
      if (!selectedPerson || selectedPerson.id !== initialPersonId) {
        getPersonAction(initialPersonId).then((p) => {
          if (p) {
            setSelectedPerson(p as PersonItem);
            setPanelOpen(true);
          }
        });
      }
    }
  }, [initialPersonId, selectedPerson]);

  // Debounce search input (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Sync URL parameters (?filter=, ?q=, ?person=, ?page=, ?pageSize=, ?designation=)
  useEffect(() => {
    const params = new URLSearchParams();
    if (filterChip && filterChip !== "all") {
      params.set("filter", filterChip);
    }
    if (debouncedSearch) {
      params.set("q", debouncedSearch);
    }
    if (designationFilter && designationFilter !== "all") {
      params.set("designation", designationFilter);
    }
    if (panelOpen && selectedPerson) {
      params.set("person", selectedPerson.id);
    }
    if (page > 1) {
      params.set("page", String(page));
    }
    if (pageSize !== 5000) {
      params.set("pageSize", String(pageSize));
    }
    const query = params.toString();
    const nextUrl = query ? `/people?${query}` : "/people";
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [filterChip, debouncedSearch, designationFilter, panelOpen, selectedPerson, page, pageSize]);

  // Fetch people on search, filter, page, or pageSize change (skip initial mount since server already rendered initialItems)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    loadPeople(page, debouncedSearch, filterChip, designationFilter, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, filterChip, designationFilter, pageSize]);

  function loadPeople(
    targetPage: number,
    query = debouncedSearch,
    filter = filterChip,
    designation = designationFilter,
    targetPageSize = pageSize
  ) {
    startTransition(async () => {
      window.dispatchEvent(new CustomEvent("top-bar-start"));
      try {
        const res = await getPeopleAction({
          page: targetPage,
          pageSize: targetPageSize,
          search: query || undefined,
          filter: filter,
          designationId: designation === "all" ? undefined : designation,
          sortBy: "hierarchy",
          sortOrder: "asc",
        });

        setItems(res.items as PersonItem[]);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.totalPages);
      } catch (err) {
        console.error("Failed to load people:", err);
        toast.error("আনসার তালিকা লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
      } finally {
        window.dispatchEvent(new CustomEvent("top-bar-done"));
      }
    });
  }

  function handleCreateClick() {
    setEditingPerson(null);
    setSheetOpen(true);
  }

  function handleEditClick(person: PersonItem) {
    setSelectedPerson(person);
    setPanelOpen(true);
  }

  function handleViewClick(person: PersonItem) {
    setSelectedPerson(person);
    setPanelOpen(true);
  }

  function handleArchiveClick(person: PersonItem) {
    setArchivingPerson(person);
    setArchiveOpen(true);
  }

  function handlePersonFieldOptimisticUpdate(
    personId: string,
    patch: Partial<PersonItem>
  ) {
    setItems((prev) =>
      prev.map((item) => (item.id === personId ? { ...item, ...patch } : item))
    );
    setSelectedPerson((prev) =>
      prev && prev.id === personId ? { ...prev, ...patch } : prev
    );
  }

  function handleBadgeUpdated(personId: string, newBadge: string | null) {
    handlePersonFieldOptimisticUpdate(personId, { badgeNoOriginal: newBadge });
    router.refresh();
  }

  const currentPersonIndex = selectedPerson
    ? items.findIndex((p) => p.id === selectedPerson.id)
    : -1;

  function handleNavigatePrevPerson() {
    if (currentPersonIndex > 0) {
      const prevPerson = items[currentPersonIndex - 1];
      if (prevPerson) {
        setSelectedPerson(prevPerson);
      }
    }
  }

  function handleNavigateNextPerson() {
    if (currentPersonIndex >= 0 && currentPersonIndex < items.length - 1) {
      const nextPerson = items[currentPersonIndex + 1];
      if (nextPerson) {
        setSelectedPerson(nextPerson);
      }
    }
  }

  function handleSuccess() {
    loadPeople(page, debouncedSearch, filterChip, designationFilter, pageSize);
    if (selectedPerson) {
      getPersonAction(selectedPerson.id).then((p) => {
        if (p) setSelectedPerson(p as PersonItem);
      });
    }
  }

  function handleToggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleToggleSelectAll() {
    const selectedSet = new Set(selectedIds);
    const allOnPageSelected =
      items.length > 0 && items.every((i) => selectedSet.has(i.id));
    if (allOnPageSelected) {
      const pageIdSet = new Set(items.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !pageIdSet.has(id)));
    } else {
      for (const item of items) {
        selectedSet.add(item.id);
      }
      setSelectedIds(Array.from(selectedSet));
    }
  }

  async function handleBulkAssign(groupId: string, leaderName: string) {
    if (selectedIds.length === 0) return;
    try {
      const res = await addMembersToGroupAction({
        groupId,
        personIds: selectedIds,
      });
      if (!res.success) {
        toast.error(res.error || "গ্রুপে যুক্ত করতে ব্যর্থ হয়েছে।");
        return;
      }

      if (res.data?.skippedDeputyCount && res.data.skippedDeputyCount > 0) {
        if (res.data.count > 0) {
          toast.success(
            `${enToBnDigits(res.data.count)} জন আনসারকে ${leaderName}-এর গ্রুপে যুক্ত করা হয়েছে (${enToBnDigits(res.data.skippedDeputyCount)} জন উপ-প্রধান/সহকারী উপ-প্রধানকে স্বতন্ত্র পদবি বিধায় বাদ রাখা হয়েছে)`
          );
        } else {
          toast.error(
            `নির্বাচিত ${enToBnDigits(res.data.skippedDeputyCount)} জন উপ-প্রধান/সহকারী উপ-প্রধান স্বতন্ত্র পদবি বিধায় কোনো গ্রুপে যুক্ত করা সম্ভব নয়।`
          );
        }
      } else {
        toast.success(
          `${enToBnDigits(res.data?.count ?? 0)} জন আনসারকে ${leaderName}-এর গ্রুপে যুক্ত করা হয়েছে`
        );
      }
      setSelectedIds([]);
      handleSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    }
  }

  async function handleBulkArchiveConfirm() {
    if (selectedIds.length === 0) return;
    setIsBulkArchiving(true);
    try {
      const res = await bulkArchivePeopleAction(selectedIds);
      if (res.success) {
        toast.success(
          `${enToBnDigits(selectedIds.length)} জন আনসারকে আর্কাইভ করা হয়েছে`
        );
        setSelectedIds([]);
        setBulkArchiveOpen(false);
        handleSuccess();
      } else {
        toast.error("আর্কাইভ করতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsBulkArchiving(false);
    }
  }

  async function handleBulkClearBadgesConfirm() {
    if (selectedIds.length === 0) return;
    setIsBulkClearingBadges(true);
    try {
      const res = await bulkClearPeopleBadgesAction(selectedIds);
      if (res.success) {
        toast.success(
          `${enToBnDigits(res.count)} জন আনসারের ব্যাজ নম্বর মুছে ফেলা হয়েছে`
        );
        setSelectedIds([]);
        setBulkClearBadgesOpen(false);
        handleSuccess();
      } else {
        toast.error("ব্যাজ নম্বর মুছতে ব্যর্থ হয়েছে।");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsBulkClearingBadges(false);
    }
  }

  const handleExportCsv = async (selectedOnly = false) => {
    try {
      if (selectedOnly) {
        setIsBulkExporting(true);
      } else {
        setIsExporting(true);
      }

      const res = await exportPeopleCsvAction({
        search: debouncedSearch || undefined,
        filter: filterChip,
        designationId: designationFilter !== "all" ? designationFilter : undefined,
        selectedIds: selectedOnly && selectedIds.length > 0 ? selectedIds : undefined,
      });

      if (!res.success || !res.csv) {
        toast.error(res.error || (locale === "en" ? "Failed to export CSV" : "CSV রপ্তানি করতে ব্যর্থ হয়েছে"));
        return;
      }

      const today = new Date().toISOString().split("T")[0];
      const filename = `আনসার_তালিকা_${today}.csv`;
      const blob = new Blob([res.csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(
        locale === "en" ? "CSV exported successfully" : "CSV ফাইল সফলভাবে ডাউনলোড হয়েছে"
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : (locale === "en" ? "An error occurred while exporting" : "রপ্তানি করার সময় একটি ত্রুটি ঘটেছে")
      );
    } finally {
      setIsExporting(false);
      setIsBulkExporting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 md:h-full gap-2 sm:gap-2.5 relative">
      {/* Header with Title, Actions */}
      <div className="shrink-0 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground text-balance">
              {locale === "en" ? "Personnel" : "আনসার"}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              {locale === "en" ? `Total: ${enToBnDigits(total)} persons` : `মোট: ${enToBnDigits(total)} জন`}
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground text-pretty leading-relaxed">
            {locale === "en"
              ? "Search, register, and organize division personnel into groups."
              : "এখানে আনসার খুঁজুন, নতুন আনসার নিবন্ধন করুন ও গ্রুপে বণ্টন করুন।"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => handleExportCsv(false)}
            disabled={isExporting}
            className="gap-1.5 text-xs sm:text-sm active:scale-[0.96] transition-transform"
          >
            {isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {locale === "en" ? "Export CSV" : "এক্সপোর্ট CSV"}
          </Button>

          <Button
            variant="outline"
            className="gap-1.5 text-xs sm:text-sm active:scale-[0.96] transition-transform"
            render={<Link href="/imports/new" />}
            nativeButton={false}
          >
            <FileSpreadsheet className="h-4 w-4" />
            {locale === "en" ? "Import from File" : "ফাইল থেকে আনুন"}
          </Button>

          {canCreate && (
            <Button onClick={handleCreateClick} className="gap-1.5 text-xs sm:text-sm active:scale-[0.96] transition-transform">
              <Plus className="h-4 w-4" />
              {locale === "en" ? "New Ansar" : "নতুন আনসার"}
            </Button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="shrink-0 space-y-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search box */}
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={locale === "en" ? "Search by name, ID, phone, badge..." : "নাম, আনসার আইডি, মোবাইল, ব্যাজ..."}
              className="pl-9 h-9 text-xs sm:text-sm"
            />
          </div>

          {/* Quick Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {FILTER_CHIPS.map((chip) => {
              const chipLabel =
                locale === "en"
                  ? chip.key === "all"
                    ? "All"
                    : chip.key === "unassigned"
                    ? "Unassigned"
                    : chip.key === "no-badge"
                    ? "No Badge"
                    : chip.key === "duplicate-badge"
                    ? "Duplicate Badge"
                    : "Archived"
                  : chip.label;

              return (
                <Button
                  key={chip.key}
                  variant={filterChip === chip.key ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterChip(chip.key);
                    setPage(1);
                  }}
                  className={`h-8 text-xs whitespace-nowrap rounded-md px-3 active:scale-[0.96] transition-transform ${
                    filterChip === chip.key
                      ? ""
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {chipLabel}
                </Button>
              );
            })}

            {/* Designation filter popover ("আরও ফিল্টার") */}
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant={designationFilter !== "all" ? "secondary" : "outline"}
                    size="sm"
                    className="h-8 text-xs gap-1.5 rounded-md px-3 whitespace-nowrap active:scale-[0.96] transition-transform"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    {locale === "en" ? "More Filters" : "আরও ফিল্টার"}
                    {designationFilter !== "all" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    )}
                  </Button>
                }
              />
              <PopoverContent align="end" className="w-64 p-3 space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-foreground">
                    {locale === "en" ? "Filter by Designation:" : "পদবি অনুযায়ী ফিল্টার:"}
                  </div>
                  <Select
                    value={designationFilter}
                    onValueChange={(val) => {
                      setDesignationFilter(val ?? "all");
                      setPage(1);
                    }}
                  >
                    <SelectTrigger className="w-full text-xs h-8">
                      <SelectValue placeholder={locale === "en" ? "All Designations" : "সকল পদবি"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{locale === "en" ? "All Designations" : "সকল পদবি"}</SelectItem>
                      <SelectItem value="none">{locale === "en" ? "Ansar (No designation)" : "আনসার (পদবি নেই)"}</SelectItem>
                      {designations.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.nameBn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {designationFilter !== "all" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs text-muted-foreground h-7"
                    onClick={() => {
                      setDesignationFilter("all");
                      setPage(1);
                    }}
                  >
                    {locale === "en" ? "Reset Filter" : "ফিল্টার রিসেট"}
                  </Button>
                )}
              </PopoverContent>
            </Popover>

            <Button
              variant="outline"
              size="icon"
              onClick={() =>
                loadPeople(page, debouncedSearch, filterChip, designationFilter, pageSize)
              }
              disabled={isPending}
              title={locale === "en" ? "Refresh list" : "রিফ্রেশ করুন"}
              className="h-8 w-8 rounded-md shrink-0 active:scale-[0.96] transition-transform"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isPending ? "animate-spin" : ""}`} />
              <span className="sr-only">রিফ্রেশ</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Directory Table and Floating Bulk Action Container */}
      <div className={`flex-1 min-h-0 flex flex-col relative transition-opacity duration-150 ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
        <PeopleTable
          items={items}
          page={page}
          pageSize={pageSize}
          filter={filterChip}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onToggleSelectAll={handleToggleSelectAll}
          canEdit={canEdit}
          canArchive={canArchive}
          onView={handleViewClick}
          onEdit={handleEditClick}
          onArchive={handleArchiveClick}
          departmentPrefix={departmentPrefix}
          onBadgeUpdated={handleBadgeUpdated}
          designations={designations}
          activeGroups={activeGroups}
          onPersonUpdated={handlePersonFieldOptimisticUpdate}
        />

        {/* Floating Bulk Action Bar (Docked just above the pinned pagination bar) */}
        {selectedIds.length > 0 && (
          <div className="absolute bottom-3 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-md animate-in fade-in slide-in-from-bottom-2 duration-150">
            <div className="flex items-center gap-2">
              <Badge variant="default" className="text-xs tabular-nums">
                {locale === "en" ? `${enToBnDigits(selectedIds.length)} selected` : `${enToBnDigits(selectedIds.length)} জন নির্বাচিত`}
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedIds([])}
                className="text-xs text-muted-foreground h-7 active:scale-[0.96] transition-transform"
              >
                {locale === "en" ? "Clear selection" : "নির্বাচন বাতিল"}
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportCsv(true)}
                disabled={isBulkExporting}
                className="h-8 text-xs active:scale-[0.96] transition-transform"
              >
                {isBulkExporting ? (
                  <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5 mr-1.5" />
                )}
                {locale === "en" ? "Export Selected" : "নির্বাচিত রপ্তানি"}
              </Button>

              {canEdit && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="sm" className="h-8 text-xs gap-1.5 active:scale-[0.96] transition-transform">
                        <Users className="h-3.5 w-3.5" />
                        {locale === "en" ? "Assign to Group" : "গ্রুপে দিন"}
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end" className="w-60 max-h-64 overflow-y-auto">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="text-xs text-muted-foreground">
                        {locale === "en" ? "Select Group" : "গ্রুপ নির্বাচন করুন"}
                      </DropdownMenuLabel>
                      {activeGroups.map((g) => (
                        <DropdownMenuItem
                          key={g.id}
                          onClick={() => handleBulkAssign(g.id, g.leaderName)}
                          className="text-xs"
                        >
                          {locale === "en" ? "Leader: " : "লিডার: "}{g.leaderName} {g.leaderBadge ? `(${g.leaderBadge})` : ""}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkClearBadgesOpen(true)}
                  className="h-8 text-xs text-destructive hover:bg-destructive/10 border-destructive/30 active:scale-[0.96] transition-transform"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  {locale === "en" ? "Clear Badges" : "ব্যাজ মুছুন"}
                </Button>
              )}

              {canArchive && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkArchiveOpen(true)}
                  className="h-8 text-xs text-destructive hover:bg-destructive/10 border-destructive/30 active:scale-[0.96] transition-transform"
                >
                  <Archive className="h-3.5 w-3.5 mr-1.5" />
                  {locale === "en" ? "Archive" : "আর্কাইভ"}
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Pinned Pagination Bar & Page Size Control */}
      {total > 0 && (
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-border py-1.5 px-3 bg-card/40 rounded-b-md mt-0.5">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="text-sm text-muted-foreground">
              {locale === "en" ? (
                <>
                  Page <span className="font-medium tabular-nums">{enToBnDigits(page)}</span> of{" "}
                  <span className="font-medium tabular-nums">{enToBnDigits(Math.max(1, totalPages))}</span> (Total{" "}
                  <span className="font-medium tabular-nums">{enToBnDigits(total)}</span> persons)
                </>
              ) : (
                <>
                  পৃষ্ঠা <span className="font-medium tabular-nums">{enToBnDigits(page)}</span> /{" "}
                  <span className="font-medium tabular-nums">{enToBnDigits(Math.max(1, totalPages))}</span> (মোট{" "}
                  <span className="font-medium tabular-nums">{enToBnDigits(total)}</span> জন)
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">{locale === "en" ? "Per page:" : "প্রতি পেজে:"}</span>
              <div className="w-28">
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    if (!val) return;
                    const newSize = Number(val);
                    setPageSize(newSize);
                    setPage(1);
                  }}
                  disabled={isPending}
                >
                  <SelectTrigger className="h-8 w-full">
                    <SelectValue placeholder={pageSize >= 5000 ? (locale === "en" ? "All" : "সবগুলো") : String(pageSize)} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">২৫</SelectItem>
                    <SelectItem value="50">৫০</SelectItem>
                    <SelectItem value="100">১০০</SelectItem>
                    <SelectItem value="200">২০০</SelectItem>
                    <SelectItem value="5000">{locale === "en" ? "All" : "সবগুলো"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPage((prev) => Math.max(1, prev - 1));
              }}
              disabled={page <= 1 || isPending}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> {locale === "en" ? "Previous" : "পূর্ববর্তী"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setPage((prev) => Math.min(totalPages, prev + 1));
              }}
              disabled={page >= totalPages || isPending}
            >
              {locale === "en" ? "Next" : "পরবর্তী"} <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Slide-over Create / Edit Form */}
      <PersonSheetForm
        person={editingPerson}
        designations={designations}
        activeGroups={activeGroups}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onSuccess={handleSuccess}
        departmentPrefix={departmentPrefix}
      />

      {/* Centered Spotlight Person Dossier Modal (Inline Edit + Group Allocation) */}
      <PersonPanel
        person={selectedPerson}
        open={panelOpen}
        onOpenChange={(isOpen) => {
          setPanelOpen(isOpen);
          if (!isOpen) {
            setSelectedPerson(null);
            if (typeof window !== "undefined") {
              const currentUrl = new URL(window.location.href);
              if (currentUrl.searchParams.has("person")) {
                currentUrl.searchParams.delete("person");
                const newQuery = currentUrl.searchParams.toString();
                router.replace(newQuery ? `/people?${newQuery}` : "/people", { scroll: false });
              }
            }
          }
        }}
        activeGroups={activeGroups}
        designations={designations}
        departmentPrefix={departmentPrefix}
        canEdit={canEdit}
        canArchive={canArchive}
        onPersonUpdated={handleSuccess}
        onPersonFieldOptimisticUpdate={handlePersonFieldOptimisticUpdate}
        currentIndex={currentPersonIndex}
        totalItemsInList={items.length}
        onNavigatePrev={handleNavigatePrevPerson}
        onNavigateNext={handleNavigateNextPerson}
      />

      {/* Single Person Archive Confirmation Dialog */}
      <PersonArchiveDialog
        person={archivingPerson}
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        onSuccess={handleSuccess}
      />

      {/* Bulk Archive Confirmation Dialog */}
      <AlertDialog open={bulkArchiveOpen} onOpenChange={setBulkArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>একাধিক আনসার আর্কাইভ করুন</AlertDialogTitle>
            <AlertDialogDescription>
              আপনি কি নিশ্চিতভাবে নির্বাচিত {enToBnDigits(selectedIds.length)} জন আনসারকে আর্কাইভ করতে চান?
              এদের সক্রিয় তালিকা ও গ্রুপ থেকে সরানো হবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkArchiving}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleBulkArchiveConfirm();
              }}
              disabled={isBulkArchiving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isBulkArchiving ? "আর্কাইভ হচ্ছে..." : "আর্কাইভ করুন"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Clear Badges Confirmation Dialog */}
      <AlertDialog open={bulkClearBadgesOpen} onOpenChange={setBulkClearBadgesOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base sm:text-lg">
              নির্বাচিত আনসারদের ব্যাজ নম্বর মুছবেন?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs sm:text-sm">
              আপনি {enToBnDigits(selectedIds.length)} জন নির্বাচিত আনসারের ব্যাজ নম্বর মুছে ফেলতে যাচ্ছেন। এর ফলে তাদের ব্যাজ নম্বর ফাঁকা হয়ে যাবে।
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkClearingBadges}>বাতিল</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleBulkClearBadgesConfirm();
              }}
              disabled={isBulkClearingBadges}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
            >
              {isBulkClearingBadges ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  মুছা হচ্ছে...
                </>
              ) : (
                "হ্যাঁ, ব্যাজ মুছুন"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
