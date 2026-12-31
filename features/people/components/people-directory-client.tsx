"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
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
  UserMinus,
  Archive,
  Trash2,
  Hash,
  Loader2,
  Download,
  Rows3,
  AlignJustify,
} from "lucide-react";
import { useTableDensity } from "@/lib/use-table-density";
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
import { SmartBadgeAssignDialog } from "@/features/groups/components/smart-badge-assign-dialog";
import {
  getPeopleAction,
  getPersonAction,
  bulkArchivePeopleAction,
  bulkClearPeopleBadgesAction,
  exportPeopleCsvAction,
} from "../actions/people-actions";
import {
  addMembersToGroupAction,
  bulkRemoveMembersFromGroupsAction,
} from "@/features/groups/actions/group-actions";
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

  // Bulk remove from group dialog
  const [bulkRemoveGroupOpen, setBulkRemoveGroupOpen] = useState(false);
  const [isBulkRemovingGroup, setIsBulkRemovingGroup] = useState(false);

  // Bulk archive dialog
  const [bulkArchiveOpen, setBulkArchiveOpen] = useState(false);
  const [isBulkArchiving, setIsBulkArchiving] = useState(false);

  // Bulk clear badges dialog
  const [bulkClearBadgesOpen, setBulkClearBadgesOpen] = useState(false);
  const [isBulkClearingBadges, setIsBulkClearingBadges] = useState(false);

  // Bulk assign badges dialog
  const [bulkAssignBadgesOpen, setBulkAssignBadgesOpen] = useState(false);

  const selectedBadgeRows = useMemo(() => {
    if (selectedIds.length === 0) return [];
    const selectedSet = new Set(selectedIds);
    return items
      .filter((item) => selectedSet.has(item.id))
      .map((item) => ({
        personId: item.id,
        name: item.fullName,
        badgeNo: item.badgeNoOriginal,
        membershipRole: item.designationNameBn ?? undefined,
      }));
  }, [items, selectedIds]);
  const [isExporting, setIsExporting] = useState(false);
  const [isBulkExporting, setIsBulkExporting] = useState(false);
  const { density, toggleDensity } = useTableDensity("comfortable");

  // Restore saved people directory preferences when URL has no explicit query params
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (
      params.has("filter") ||
      params.has("q") ||
      params.has("designation") ||
      params.has("pageSize")
    ) {
      return;
    }
    try {
      const raw = window.localStorage.getItem("cpds-people-prefs");
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        filterChip?: string;
        pageSize?: number;
      };
      if (
        saved.filterChip === "archived" ||
        saved.filterChip === "unassigned" ||
        saved.filterChip === "no-badge" ||
        saved.filterChip === "duplicate-badge"
      ) {
        setFilterChip(saved.filterChip);
      }
      if (
        typeof saved.pageSize === "number" &&
        [25, 50, 100, 5000].includes(saved.pageSize)
      ) {
        setPageSize(saved.pageSize);
      }
    } catch {
      // Ignore invalid localStorage payload
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        "cpds-people-prefs",
        JSON.stringify({ filterChip, pageSize })
      );
    } catch {
      // Ignore storage errors
    }
  }, [filterChip, pageSize]);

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

  async function handleBulkRemoveFromGroupConfirm() {
    if (selectedIds.length === 0) return;
    setIsBulkRemovingGroup(true);
    try {
      const res = await bulkRemoveMembersFromGroupsAction({
        personIds: selectedIds,
      });
      if (!res.success) {
        toast.error(res.error || "গ্রুপ থেকে সরাতে ব্যর্থ হয়েছে।");
        return;
      }

      const count = res.data?.count ?? 0;
      const skippedLeaderCount = res.data?.skippedLeaderCount ?? 0;
      const skippedUnassignedCount = res.data?.skippedUnassignedCount ?? 0;

      if (count > 0) {
        const skipNotes: string[] = [];
        if (skippedLeaderCount > 0) {
          skipNotes.push(
            locale === "en"
              ? `${skippedLeaderCount} leader(s) skipped`
              : `${enToBnDigits(skippedLeaderCount)} জন গ্রুপ লিডার বাদ`
          );
        }
        if (skippedUnassignedCount > 0) {
          skipNotes.push(
            locale === "en"
              ? `${skippedUnassignedCount} unassigned skipped`
              : `${enToBnDigits(skippedUnassignedCount)} জন গ্রুপবিহীন বাদ`
          );
        }
        const suffix = skipNotes.length > 0 ? ` (${skipNotes.join(", ")})` : "";
        toast.success(
          locale === "en"
            ? `Removed ${count} member(s) from their groups${suffix}`
            : `${enToBnDigits(count)} জন আনসারকে গ্রুপ থেকে সরানো হয়েছে${suffix}`
        );
      } else {
        toast.error(
          locale === "en"
            ? "No selected members could be removed from a group."
            : "নির্বাচিত কোনো আনসারকে গ্রুপ থেকে সরানো সম্ভব হয়নি (গ্রুপ লিডার বা গ্রুপবিহীন)।"
        );
      }
      setSelectedIds([]);
      setBulkRemoveGroupOpen(false);
      handleSuccess();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "একটি ত্রুটি ঘটেছে।");
    } finally {
      setIsBulkRemovingGroup(false);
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
        locale === "en" ? "CSV exported" : "CSV ফাইল ডাউনলোড হয়েছে"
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
            <h1 className="text-xl sm:text-2xl font-semibold text-foreground text-balance">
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

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExportCsv(false)}
            disabled={isExporting}
          >
            {isExporting ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Download className="size-3.5 text-muted-foreground" />
            )}
            {locale === "en" ? "Export CSV" : "এক্সপোর্ট CSV"}
          </Button>

          <Button
            variant="outline"
            size="sm"
            render={<Link href="/imports/new" />}
            nativeButton={false}
          >
            <FileSpreadsheet className="size-3.5 text-muted-foreground" />
            {locale === "en" ? "Import from File" : "ফাইল থেকে আনুন"}
          </Button>

          {canCreate && (
            <Button size="sm" onClick={handleCreateClick}>
              <Plus className="size-3.5" />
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
              className="pl-9 h-9 text-base sm:text-sm"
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

              const isSelectedChip = filterChip === chip.key;
              return (
                <Button
                  key={chip.key}
                  variant={isSelectedChip ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => {
                    setFilterChip(chip.key);
                    setPage(1);
                  }}
                  className={
                    isSelectedChip
                      ? "border-foreground/25 bg-secondary text-foreground font-semibold"
                      : "text-muted-foreground hover:text-foreground font-normal"
                  }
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
                    className={
                      designationFilter !== "all"
                        ? "border-foreground/25 font-semibold"
                        : "text-muted-foreground font-normal"
                    }
                  >
                    <SlidersHorizontal className="size-3.5" />
                    {locale === "en" ? "More Filters" : "আরও ফিল্টার"}
                    {designationFilter !== "all" && (
                      <span className="size-1.5 rounded-full bg-primary" />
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
              size="icon-sm"
              onClick={toggleDensity}
              aria-pressed={density === "compact"}
              aria-label={
                density === "compact"
                  ? locale === "en"
                    ? "Switch to comfortable row height"
                    : "স্বাভাবিক সারির উচ্চতায় যান"
                  : locale === "en"
                    ? "Switch to compact row height"
                    : "কমপ্যাক্ট সারির উচ্চতায় যান"
              }
              title={
                density === "compact"
                  ? locale === "en"
                    ? "Comfortable rows (46px)"
                    : "স্বাভাবিক সারি"
                  : locale === "en"
                    ? "Compact rows (36px)"
                    : "কমপ্যাক্ট সারি"
              }
              className="shrink-0"
            >
              {density === "compact" ? (
                <Rows3 className="size-3.5" />
              ) : (
                <AlignJustify className="size-3.5" />
              )}
            </Button>

            <Button
              variant="outline"
              size="icon-sm"
              onClick={() =>
                loadPeople(page, debouncedSearch, filterChip, designationFilter, pageSize)
              }
              disabled={isPending}
              title={locale === "en" ? "Refresh list" : "রিফ্রেশ করুন"}
              className="shrink-0"
            >
              <RefreshCw className={`size-3.5 ${isPending ? "animate-spin" : ""}`} />
              <span className="sr-only">রিফ্রেশ</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Unified Rounded Table + Docked Pagination Frame */}
      <div className={`flex-1 min-h-0 flex flex-col rounded-xl border border-border bg-card overflow-hidden relative transition-opacity duration-150 ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
        <PeopleTable
          items={items}
          page={page}
          pageSize={pageSize}
          filter={filterChip}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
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
          density={density}
        />

        {/* Floating Bulk Action Bar */}
        {selectedIds.length > 0 && (() => {
          const visibleIdSet = new Set(items.map((i) => i.id));
          const onPageCount = selectedIds.filter((id) => visibleIdSet.has(id)).length;
          const offPageCount = selectedIds.length - onPageCount;
          return (
          <div className="absolute bottom-14 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-popover px-4 py-2.5 shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-150">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="default" className="tabular-nums">
                {locale === "en" ? `${enToBnDigits(selectedIds.length)} selected` : `${enToBnDigits(selectedIds.length)} জন নির্বাচিত`}
              </Badge>
              {offPageCount > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {locale === "en"
                    ? `(${onPageCount} visible)`
                    : `(${enToBnDigits(onPageCount)} জন দৃশ্যমান)`}
                </span>
              )}
              <Button
                variant="ghost"
                size="xs"
                onClick={() => setSelectedIds([])}
                className="text-muted-foreground"
              >
                {locale === "en" ? "Clear selection" : "নির্বাচন বাতিল"}
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportCsv(true)}
                disabled={isBulkExporting}
              >
                {isBulkExporting ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Download className="size-3.5" />
                )}
                {locale === "en" ? "Export Selected" : "নির্বাচিত রপ্তানি"}
              </Button>

              {canEdit && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="sm">
                        <Users className="size-3.5" />
                        {locale === "en" ? "Assign to Group" : "গ্রুপে দিন"}
                      </Button>
                    }
                  />
                  <DropdownMenuContent align="end" className="w-60 max-h-64 overflow-y-auto">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel>
                        {locale === "en" ? "Select Group" : "গ্রুপ নির্বাচন করুন"}
                      </DropdownMenuLabel>
                      {activeGroups.map((g) => (
                        <DropdownMenuItem
                          key={g.id}
                          onClick={() => handleBulkAssign(g.id, g.leaderName)}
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
                  onClick={() => setBulkRemoveGroupOpen(true)}
                  className="text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <UserMinus className="size-3.5" />
                  {locale === "en" ? "Remove from Group" : "গ্রুপ থেকে সরান"}
                </Button>
              )}

              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkAssignBadgesOpen(true)}
                >
                  <Hash className="size-3.5" />
                  {locale === "en" ? "Assign Badges" : "ব্যাজ দিন"}
                </Button>
              )}

              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkClearBadgesOpen(true)}
                  className="text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <Trash2 className="size-3.5" />
                  {locale === "en" ? "Clear Badges" : "ব্যাজ মুছুন"}
                </Button>
              )}

              {canArchive && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkArchiveOpen(true)}
                  className="text-destructive hover:bg-destructive/10 border-destructive/30"
                >
                  <Archive className="size-3.5" />
                  {locale === "en" ? "Archive" : "আর্কাইভ"}
                </Button>
              )}
            </div>
          </div>
          );
        })()}

        {/* Docked Pagination Footer inside the Table Card */}
        {total > 0 && (
          <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 border-t border-border py-2 px-3.5 bg-muted/25">
            <div className="flex items-center gap-4 flex-wrap">
              <div className="text-[13px] text-muted-foreground">
                {locale === "en" ? (
                  <>
                    Page <span className="font-medium tabular-nums text-foreground">{enToBnDigits(page)}</span> of{" "}
                    <span className="font-medium tabular-nums text-foreground">{enToBnDigits(Math.max(1, totalPages))}</span> (Total{" "}
                    <span className="font-medium tabular-nums text-foreground">{enToBnDigits(total)}</span> persons)
                  </>
                ) : (
                  <>
                    পৃষ্ঠা <span className="font-medium tabular-nums text-foreground">{enToBnDigits(page)}</span> /{" "}
                    <span className="font-medium tabular-nums text-foreground">{enToBnDigits(Math.max(1, totalPages))}</span> (মোট{" "}
                    <span className="font-medium tabular-nums text-foreground">{enToBnDigits(total)}</span> জন)
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-muted-foreground whitespace-nowrap">
                  {locale === "en" ? "Per page:" : "প্রতি পেজে:"}
                </span>
                <div className="w-24">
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
                    <SelectTrigger size="sm" className="w-full text-xs">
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

            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setPage((prev) => Math.max(1, prev - 1));
                }}
                disabled={page <= 1 || isPending}
              >
                <ChevronLeft className="size-3.5" /> {locale === "en" ? "Previous" : "পূর্ববর্তী"}
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setPage((prev) => Math.min(totalPages, prev + 1));
                }}
                disabled={page >= totalPages || isPending}
              >
                {locale === "en" ? "Next" : "পরবর্তী"} <ChevronRight className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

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

      {/* Bulk Remove from Group Confirmation Dialog */}
      <AlertDialog open={bulkRemoveGroupOpen} onOpenChange={setBulkRemoveGroupOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {locale === "en"
                ? `Remove ${selectedIds.length} member(s) from their groups`
                : `${enToBnDigits(selectedIds.length)} জন আনসারকে গ্রুপ থেকে সরান`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {locale === "en"
                ? `Selected members will be removed from their current groups. Group leaders and unassigned personnel will be skipped automatically. You can re-assign them at any time.`
                : `নির্বাচিত আনসারদের বর্তমান গ্রুপ থেকে অপসারণ করা হবে। গ্রুপ লিডার ও গ্রুপবিহীন সদস্যদের স্বয়ংক্রিয়ভাবে বাদ রাখা হবে। প্রয়োজন হলে পরে পুনরায় গ্রুপে যুক্ত করা যাবে।`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkRemovingGroup}>
              {t.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleBulkRemoveFromGroupConfirm();
              }}
              disabled={isBulkRemovingGroup}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 gap-1.5"
            >
              {isBulkRemovingGroup ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t.dossier.removing}
                </>
              ) : locale === "en" ? (
                `Remove ${selectedIds.length} from Group`
              ) : (
                `${enToBnDigits(selectedIds.length)} জনকে সরান`
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Archive Confirmation Dialog */}
      <AlertDialog open={bulkArchiveOpen} onOpenChange={setBulkArchiveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {enToBnDigits(selectedIds.length)} জন আনসার আর্কাইভ করুন
            </AlertDialogTitle>
            <AlertDialogDescription>
              নির্বাচিত {enToBnDigits(selectedIds.length)} জন আনসার সক্রিয় তালিকা ও গ্রুপ থেকে সরে যাবেন। পরে আর্কাইভ ফিল্টার থেকে পুনরায় সক্রিয় করা যাবে।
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
              {isBulkArchiving ? "আর্কাইভ হচ্ছে…" : `${enToBnDigits(selectedIds.length)} জন আর্কাইভ করুন`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Clear Badges Confirmation Dialog */}
      <AlertDialog open={bulkClearBadgesOpen} onOpenChange={setBulkClearBadgesOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base sm:text-lg">
              {enToBnDigits(selectedIds.length)} জনের ব্যাজ নম্বর মুছুন
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs sm:text-sm">
              নির্বাচিত {enToBnDigits(selectedIds.length)} জন আনসারের ব্যাজ নম্বর ফাঁকা হয়ে যাবে। এই পরিবর্তন পূর্বাবস্থায় ফেরানো যাবে না।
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
                  মুছা হচ্ছে…
                </>
              ) : (
                `${enToBnDigits(selectedIds.length)} জনের ব্যাজ মুছুন`
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bulk Assign Badges Dialog */}
      <SmartBadgeAssignDialog
        open={bulkAssignBadgesOpen}
        onOpenChange={setBulkAssignBadgesOpen}
        rows={selectedBadgeRows}
        defaultPrefix={departmentPrefix}
        onSuccess={() => {
          setSelectedIds([]);
          handleSuccess();
        }}
      />
    </div>
  );
}
