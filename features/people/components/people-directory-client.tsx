"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EXIT_SUBTLE, SPRING_SNAPPY } from "@/lib/motion";

import { useEscapeClearSelection } from "@/hooks/use-range-selection";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  AddIcon,
  SearchIcon,
  RefreshIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SpreadsheetIcon,
  FilterSlidersIcon,
  MembersIcon,
  UserRemoveIcon,
  ArchiveIcon,
  DeleteIcon,
  HashIcon,
  SpinnerIcon,
  DownloadIcon,
  CloseIcon,
  UndoIcon,
  CheckIcon,
  ChevronDownIcon,
} from "@/lib/icons";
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
  CommandSeparator,
} from "@/components/ui/command";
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
import { RouteIssueStrip } from "@/features/issues/components/route-issue-strip";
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
import { bnToEnDigits } from "@/domain/people/badge-sorter";
import { useI18n } from "@/lib/i18n";
import type {
  PeopleFilterType,
  PeopleMissingFieldType,
  PeoplePhoneFilterType,
  PeopleSortByType,
  PeopleSortOrderType,
} from "../schemas/people-schemas";
import type { PeopleFilterCounts } from "../services/people-service";

interface PeopleDirectoryClientProps {
  initialItems: PersonItem[];
  initialTotal: number;
  initialPage: number;
  initialPageSize: number;
  initialTotalPages: number;
  initialFilterCounts?: PeopleFilterCounts;
  designations: DesignationOption[];
  activeGroups: GroupOptionSummary[];
  initialFilter?: PeopleFilterType;
  initialSearch?: string;
  initialPersonId?: string;
  initialDesignation?: string;
  initialGroup?: string;
  initialPhoneFilter?: PeoplePhoneFilterType;
  initialMissingFilter?: PeopleMissingFieldType[];
  initialSortBy?: PeopleSortByType;
  initialSortOrder?: PeopleSortOrderType;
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

const MISSING_INFO_OPTIONS: Array<{
  key: PeopleMissingFieldType;
  labelBn: string;
  labelEn: string;
}> = [
  { key: "any", labelBn: "যেকোনো তথ্য নেই", labelEn: "Any missing info" },
  { key: "badge", labelBn: "ব্যাজ নম্বর", labelEn: "Badge No" },
  { key: "ansarId", labelBn: "আনসার আইডি", labelEn: "Ansar ID" },
  { key: "codeNo", labelBn: "কোড নম্বর", labelEn: "Code No" },
  { key: "phone", labelBn: "মোবাইল নম্বর", labelEn: "Phone" },
  { key: "fatherName", labelBn: "পিতার নাম", labelEn: "Father's Name" },
  { key: "motherName", labelBn: "মাতার নাম", labelEn: "Mother's Name" },
];

export function PeopleDirectoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialPageSize,
  initialTotalPages,
  initialFilterCounts,
  designations,
  activeGroups,
  initialFilter = "all",
  initialSearch = "",
  initialPersonId,
  initialDesignation = "all",
  initialGroup = "all",
  initialPhoneFilter = "all",
  initialMissingFilter = [],
  initialSortBy = "hierarchy",
  initialSortOrder = "asc",
  canCreate,
  canEdit,
  canArchive,
  defaultOpenCreate = false,
  departmentPrefix = "১৬/",
}: PeopleDirectoryClientProps) {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const { locale, t } = useI18n();
  const [items, setItems] = useState<PersonItem[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize || 5000);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [filterCounts, setFilterCounts] = useState<PeopleFilterCounts | null>(
    initialFilterCounts ?? null
  );

  const [searchInput, setSearchInput] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [filterChip, setFilterChip] = useState<PeopleFilterType>(initialFilter);
  const [designationFilter, setDesignationFilter] = useState(initialDesignation);
  const [groupFilter, setGroupFilter] = useState(initialGroup);
  const [groupFilterOpen, setGroupFilterOpen] = useState(false);
  const [phoneFilter, setPhoneFilter] = useState<PeoplePhoneFilterType>(initialPhoneFilter);
  const [missingFilter, setMissingFilter] = useState<PeopleMissingFieldType[]>(initialMissingFilter);
  const [sortBy, setSortBy] = useState<PeopleSortByType>(initialSortBy);
  const [sortOrder, setSortOrder] = useState<PeopleSortOrderType>(initialSortOrder);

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

  const hasOverlayOpen =
    sheetOpen ||
    panelOpen ||
    archiveOpen ||
    bulkRemoveGroupOpen ||
    bulkArchiveOpen ||
    bulkClearBadgesOpen ||
    bulkAssignBadgesOpen;

  useEscapeClearSelection(selectedIds.length > 0 && !hasOverlayOpen, () =>
    setSelectedIds([])
  );

  // Restore saved people directory preferences when URL has no explicit query params
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (
      params.has("filter") ||
      params.has("q") ||
      params.has("designation") ||
      params.has("group") ||
      params.has("phone") ||
      params.has("missing") ||
      params.has("sort") ||
      params.has("order") ||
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

  // Sync URL parameters (?filter=, ?q=, ?person=, ?page=, ?pageSize=, ?designation=, ?group=, ?phone=, ?sort=, ?order=)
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
    if (groupFilter && groupFilter !== "all") {
      params.set("group", groupFilter);
    }
    if (phoneFilter && phoneFilter !== "all") {
      params.set("phone", phoneFilter);
    }
    if (missingFilter.length > 0) {
      params.set("missing", missingFilter.join(","));
    }
    if (sortBy && sortBy !== "hierarchy") {
      params.set("sort", sortBy);
      if (sortOrder === "desc") {
        params.set("order", sortOrder);
      }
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
  }, [
    filterChip,
    debouncedSearch,
    designationFilter,
    groupFilter,
    phoneFilter,
    missingFilter,
    sortBy,
    sortOrder,
    panelOpen,
    selectedPerson,
    page,
    pageSize,
  ]);

  // Fetch people on search, filter, sort, page, or pageSize change (skip initial mount since server already rendered initialItems)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    loadPeople(
      page,
      debouncedSearch,
      filterChip,
      designationFilter,
      pageSize,
      groupFilter,
      phoneFilter,
      sortBy,
      sortOrder,
      missingFilter
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, filterChip, designationFilter, groupFilter, phoneFilter, missingFilter, sortBy, sortOrder, pageSize]);

  function loadPeople(
    targetPage: number,
    query = debouncedSearch,
    filter = filterChip,
    designation = designationFilter,
    targetPageSize = pageSize,
    group = groupFilter,
    phone = phoneFilter,
    targetSortBy = sortBy,
    targetSortOrder = sortOrder,
    targetMissing = missingFilter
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
          groupId: group === "all" ? undefined : group,
          phoneFilter: phone,
          missing: targetMissing,
          sortBy: targetSortBy,
          sortOrder: targetSortOrder,
        });

        setItems(res.items as PersonItem[]);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.totalPages);
        if (res.filterCounts) {
          setFilterCounts(res.filterCounts);
        }
      } catch (err) {
        console.error("Failed to load people:", err);
        toast.error("আনসার তালিকা লোড করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
      } finally {
        window.dispatchEvent(new CustomEvent("top-bar-done"));
      }
    });
  }

  function toggleMissingField(field: PeopleMissingFieldType) {
    setMissingFilter((prev) => {
      if (field === "any") {
        return prev.includes("any") ? [] : ["any"];
      }
      const withoutAny = prev.filter((f) => f !== "any");
      if (withoutAny.includes(field)) {
        return withoutAny.filter((f) => f !== field);
      }
      return [...withoutAny, field];
    });
    setPage(1);
  }

  function handleResetAdvancedFilters() {
    setDesignationFilter("all");
    setGroupFilter("all");
    setPhoneFilter("all");
    setMissingFilter([]);
    setSortBy("hierarchy");
    setSortOrder("asc");
    setPage(1);
  }

  function handleResetAllFilters() {
    setSearchInput("");
    setDebouncedSearch("");
    setFilterChip("all");
    setDesignationFilter("all");
    setGroupFilter("all");
    setPhoneFilter("all");
    setMissingFilter([]);
    setSortBy("hierarchy");
    setSortOrder("asc");
    setPage(1);
  }

  const activeAdvancedFilterCount =
    (designationFilter !== "all" ? 1 : 0) +
    (groupFilter !== "all" ? 1 : 0) +
    (phoneFilter !== "all" ? 1 : 0) +
    (missingFilter.length > 0 ? 1 : 0) +
    (sortBy !== "hierarchy" ? 1 : 0);

  const hasAnyActiveFilter =
    filterChip !== "all" ||
    searchInput.trim().length > 0 ||
    activeAdvancedFilterCount > 0;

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
    if ("designationId" in patch) {
      router.refresh();
    }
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
    router.refresh();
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
        groupId: groupFilter !== "all" ? groupFilter : undefined,
        phoneFilter,
        missing: missingFilter,
        sortBy,
        sortOrder,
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
    <div className="flex-1 flex flex-col min-h-0 md:h-full relative">
      {/* Unified Fused Command Sheet: Header + SearchIcon/Filters + Hairline Grid + Docked Footer */}
      <div className="command-sheet flex-1 min-h-0 flex flex-col relative">
        {/* Strip 1: Header with Title, Count & Actions */}
        <div className="command-sheet-header shrink-0">
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 min-w-0">
            <h1 className="text-base sm:text-[17px] font-semibold text-foreground leading-snug">
              {locale === "en" ? "Ansar" : "আনসার"}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {locale === "en" ? `${enToBnDigits(total)} total` : `মোট ${enToBnDigits(total)} জন`}
            </Badge>
            <span className="hidden lg:inline text-xs text-muted-foreground">
              {locale === "en"
                ? "· Search, register, and organize division Ansar"
                : "· খুঁজুন, নিবন্ধন করুন ও গ্রুপে বণ্টন করুন"}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExportCsv(false)}
              disabled={isExporting}
            >
              {isExporting ? (
                <SpinnerIcon className="size-3.5 animate-spin" />
              ) : (
                <DownloadIcon className="size-3.5 text-muted-foreground" />
              )}
              {locale === "en" ? "Export CSV" : "এক্সপোর্ট CSV"}
            </Button>

            <Button
              variant="outline"
              size="sm"
              render={<Link href="/imports/new" />}
              nativeButton={false}
            >
              <SpreadsheetIcon className="size-3.5 text-muted-foreground" />
              {locale === "en" ? "Import from File" : "ফাইল থেকে আনুন"}
            </Button>

            {canCreate && (
              <Button size="sm" onClick={handleCreateClick}>
                <AddIcon className="size-3.5" />
                {locale === "en" ? "New Ansar" : "নতুন আনসার"}
              </Button>
            )}
          </div>
        </div>

        {/* Contextual Route Issue Strip (zero noise when clean) */}
        <RouteIssueStrip scope="people" className="shrink-0" />

        {/* Strip 2: Fused SearchIcon & Quick Filter Toolbar */}
        <div className="command-sheet-toolbar shrink-0">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between w-full">
            {/* SearchIcon box */}
            <div className="relative flex-1 sm:max-w-xs">
              <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                data-page-search="primary"
                aria-keyshortcuts="Control+F"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={locale === "en" ? "Search by name, ID, phone, badge..." : "নাম, আনসার আইডি, মোবাইল, ব্যাজ..."}
                aria-label={locale === "en" ? "Search Ansar" : "আনসার খুঁজুন"}
                className="pl-8 pr-8 h-8 text-base sm:text-sm bg-card"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setPage(1);
                  }}
                  aria-label={locale === "en" ? "Clear search" : "খোঁজা মুছুন"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CloseIcon className="size-3.5" />
                </button>
              )}
            </div>

            {/* Quick Filter Chips + More Filters + Refresh */}
            <div className="flex items-center gap-1 overflow-x-auto p-1 -m-1">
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

                const chipCount = filterCounts
                  ? chip.key === "all"
                    ? filterCounts.all
                    : chip.key === "unassigned"
                    ? filterCounts.unassigned
                    : chip.key === "no-badge"
                    ? filterCounts.noBadge
                    : chip.key === "duplicate-badge"
                    ? filterCounts.duplicateBadge
                    : filterCounts.archived
                  : null;

                const isSelectedChip = filterChip === chip.key;
                const formattedCount =
                  chipCount !== null
                    ? locale === "en"
                      ? String(chipCount)
                      : enToBnDigits(chipCount)
                    : null;

                return (
                  <Button
                    key={chip.key}
                    variant={isSelectedChip ? "secondary" : "outline"}
                    size="sm"
                    aria-pressed={isSelectedChip}
                    onClick={() => {
                      setFilterChip(chip.key);
                      setPage(1);
                    }}
                    className={
                      isSelectedChip
                        ? "border-foreground/25 bg-secondary text-foreground font-semibold gap-1.5 shrink-0"
                        : "text-muted-foreground hover:text-foreground font-normal gap-1.5 shrink-0"
                    }
                  >
                    <span>{chipLabel}</span>
                    {formattedCount !== null && (
                      <span
                        className={`font-mono text-[11px] tabular-nums leading-none ${
                          isSelectedChip
                            ? "text-foreground/80"
                            : "text-muted-foreground"
                        }`}
                      >
                        {formattedCount}
                      </span>
                    )}
                  </Button>
                );
              })}

              {/* Advanced filters & sort popover ("আরও ফিল্টার") */}
              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      variant={activeAdvancedFilterCount > 0 ? "secondary" : "outline"}
                      size="sm"
                      className={
                        activeAdvancedFilterCount > 0
                          ? "border-foreground/25 text-foreground font-semibold gap-1.5 shrink-0"
                          : "text-muted-foreground hover:text-foreground font-normal gap-1.5 shrink-0"
                      }
                    >
                      <FilterSlidersIcon className="size-3.5" />
                      <span>{locale === "en" ? "More Filters" : "আরও ফিল্টার"}</span>
                      {activeAdvancedFilterCount > 0 && (
                        <Badge
                          variant="default"
                          className="h-4 min-w-4 px-1 text-[10px] leading-none font-mono tabular-nums"
                        >
                          {locale === "en"
                            ? activeAdvancedFilterCount
                            : enToBnDigits(activeAdvancedFilterCount)}
                        </Badge>
                      )}
                    </Button>
                  }
                />
                <PopoverContent align="end" className="w-76 max-h-[80vh] overflow-y-auto p-3 space-y-3">
                  <div className="flex items-center justify-between border-b border-border pb-2">
                    <span className="text-xs font-semibold text-foreground">
                      {locale === "en" ? "Filters & Sorting" : "ফিল্টার ও সাজানো"}
                    </span>
                    {activeAdvancedFilterCount > 0 && (
                      <Button
                        variant="ghost"
                        size="xs"
                        className="h-6 px-1.5 text-xs text-muted-foreground hover:text-foreground"
                        onClick={handleResetAdvancedFilters}
                      >
                        <UndoIcon className="size-3" />
                        {locale === "en" ? "Reset" : "রিসেট"}
                      </Button>
                    )}
                  </div>

                  {/* Designation */}
                  <div className="space-y-1">
                    <label
                      htmlFor="people-filter-designation"
                      className="text-xs font-medium text-foreground"
                    >
                      {locale === "en" ? "Designation" : "পদবি"}
                    </label>
                    <Select
                      value={designationFilter}
                      onValueChange={(val) => {
                        setDesignationFilter(val ?? "all");
                        setPage(1);
                      }}
                    >
                      <SelectTrigger id="people-filter-designation" className="w-full text-xs h-8">
                        <SelectValue placeholder={locale === "en" ? "All Designations" : "সকল পদবি"} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          {locale === "en" ? "All Designations" : "সকল পদবি"}
                        </SelectItem>
                        <SelectItem value="none">
                          {locale === "en" ? "Ansar (No designation)" : "আনসার (পদবি নেই)"}
                        </SelectItem>
                        {designations.map((d) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.nameBn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Group */}
                  <div className="space-y-1">
                    <label
                      htmlFor="people-filter-group"
                      className="text-xs font-medium text-foreground"
                    >
                      {locale === "en" ? "Group" : "গ্রুপ"}
                    </label>
                    <Popover open={groupFilterOpen} onOpenChange={setGroupFilterOpen}>
                      <PopoverTrigger
                        render={
                          <Button
                            id="people-filter-group"
                            type="button"
                            variant="outline"
                            role="combobox"
                            aria-expanded={groupFilterOpen}
                            className="w-full justify-between gap-2 h-8 rounded-md border border-input bg-card px-3 text-xs font-normal text-foreground text-left transition-[color,border-color] duration-150 outline-none hover:bg-muted/30 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 min-w-0"
                          >
                            <span className="truncate">
                              {groupFilter === "all"
                                ? locale === "en"
                                  ? "All Groups"
                                  : "সকল গ্রুপ"
                                : groupFilter === "assigned"
                                  ? locale === "en"
                                    ? "Assigned to a group"
                                    : "গ্রুপে যুক্ত"
                                  : groupFilter === "unassigned"
                                    ? locale === "en"
                                      ? "Not in any group"
                                      : "গ্রুপবিহীন"
                                    : (() => {
                                        const selected = activeGroups.find(
                                          (g) => g.id === groupFilter
                                        );
                                        if (!selected) {
                                          return locale === "en"
                                            ? "All Groups"
                                            : "সকল গ্রুপ";
                                        }
                                        return `${selected.leaderName}${selected.leaderBadge ? ` (${selected.leaderBadge})` : ""}`;
                                      })()}
                            </span>
                            <ChevronDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
                          </Button>
                        }
                      />
                      <PopoverContent
                        align="start"
                        side="bottom"
                        sideOffset={4}
                        className="w-(--anchor-width) min-w-64 p-0 gap-0 overflow-hidden rounded-lg border border-border/70 bg-popover shadow-[0_8px_24px_-4px_rgba(12,18,15,0.12),0_2px_6px_-2px_rgba(12,18,15,0.05)] dark:shadow-[0_12px_28px_-4px_rgba(0,0,0,0.48),0_4px_8px_-2px_rgba(0,0,0,0.3)]"
                      >
                        <Command
                          filter={(value, search) => {
                            const normalizedSearch = search.trim().toLowerCase();
                            if (!normalizedSearch) return 1;
                            const enDigitsSearch = bnToEnDigits(normalizedSearch);
                            const bnDigitsSearch = enToBnDigits(normalizedSearch);
                            const lowerValue = value.toLowerCase();
                            if (
                              lowerValue.includes(normalizedSearch) ||
                              lowerValue.includes(enDigitsSearch) ||
                              lowerValue.includes(bnDigitsSearch)
                            ) {
                              return 1;
                            }
                            return 0;
                          }}
                        >
                          <CommandInput
                            placeholder={
                              locale === "en"
                                ? "Search group or badge..."
                                : "গ্রুপ বা ব্যাজ দিয়ে খুঁজুন..."
                            }
                            className="h-9 text-base sm:text-xs"
                          />
                          <CommandList className="max-h-60 scroll-py-1">
                            <CommandEmpty className="py-6 text-center text-xs text-muted-foreground">
                              {locale === "en"
                                ? "No groups found"
                                : "কোনো গ্রুপ পাওয়া যায়নি"}
                            </CommandEmpty>
                            <CommandGroup>
                              <CommandItem
                                value="all all groups সকল গ্রুপ"
                                onSelect={() => {
                                  setGroupFilter("all");
                                  setPage(1);
                                  setGroupFilterOpen(false);
                                }}
                                className="flex items-center justify-between text-xs py-1.5 px-2.5 cursor-pointer"
                              >
                                <span>
                                  {locale === "en" ? "All Groups" : "সকল গ্রুপ"}
                                </span>
                                {groupFilter === "all" && (
                                  <CheckIcon className="size-3.5 text-primary shrink-0" />
                                )}
                              </CommandItem>
                              <CommandItem
                                value="assigned assigned to a group গ্রুপে যুক্ত"
                                onSelect={() => {
                                  setGroupFilter("assigned");
                                  setPage(1);
                                  setGroupFilterOpen(false);
                                }}
                                className="flex items-center justify-between text-xs py-1.5 px-2.5 cursor-pointer"
                              >
                                <span>
                                  {locale === "en"
                                    ? "Assigned to a group"
                                    : "গ্রুপে যুক্ত"}
                                </span>
                                {groupFilter === "assigned" && (
                                  <CheckIcon className="size-3.5 text-primary shrink-0" />
                                )}
                              </CommandItem>
                              <CommandItem
                                value="unassigned not in any group গ্রুপবিহীন"
                                onSelect={() => {
                                  setGroupFilter("unassigned");
                                  setPage(1);
                                  setGroupFilterOpen(false);
                                }}
                                className="flex items-center justify-between text-xs py-1.5 px-2.5 cursor-pointer"
                              >
                                <span>
                                  {locale === "en"
                                    ? "Not in any group"
                                    : "গ্রুপবিহীন"}
                                </span>
                                {groupFilter === "unassigned" && (
                                  <CheckIcon className="size-3.5 text-primary shrink-0" />
                                )}
                              </CommandItem>
                            </CommandGroup>
                            {activeGroups.length > 0 && (
                              <>
                                <CommandSeparator />
                                <CommandGroup>
                                  {activeGroups.map((g) => {
                                    const badge = g.leaderBadge ?? "";
                                    const searchValue = `${g.leaderName} ${badge} ${bnToEnDigits(badge)} ${enToBnDigits(badge)} ${g.id}`;
                                    return (
                                      <CommandItem
                                        key={g.id}
                                        value={searchValue}
                                        onSelect={() => {
                                          setGroupFilter(g.id);
                                          setPage(1);
                                          setGroupFilterOpen(false);
                                        }}
                                        className="flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 cursor-pointer"
                                      >
                                        <span className="flex items-center gap-1.5 min-w-0 truncate">
                                          <span className="truncate text-foreground">
                                            {g.leaderName}
                                          </span>
                                          {g.leaderBadge && (
                                            <span className="shrink-0 font-mono tabular-nums text-[11px] text-muted-foreground">
                                              ({g.leaderBadge})
                                            </span>
                                          )}
                                        </span>
                                        {groupFilter === g.id && (
                                          <CheckIcon className="size-3.5 text-primary shrink-0" />
                                        )}
                                      </CommandItem>
                                    );
                                  })}
                                </CommandGroup>
                              </>
                            )}
                          </CommandList>
                        </Command>
                      </PopoverContent>
                    </Popover>
                  </div>

                  {/* Phone */}
                  <div className="space-y-1">
                    <label
                      htmlFor="people-filter-phone"
                      className="text-xs font-medium text-foreground"
                    >
                      {locale === "en" ? "Phone Number" : "মোবাইল নম্বর"}
                    </label>
                    <Select
                      value={phoneFilter}
                      onValueChange={(val) => {
                        setPhoneFilter((val as PeoplePhoneFilterType) ?? "all");
                        setPage(1);
                      }}
                    >
                      <SelectTrigger id="people-filter-phone" className="w-full text-xs h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">
                          {locale === "en" ? "All Ansar" : "সবাই"}
                        </SelectItem>
                        <SelectItem value="with-phone">
                          {locale === "en" ? "Has phone number" : "মোবাইল নম্বর আছে"}
                        </SelectItem>
                        <SelectItem value="no-phone">
                          {locale === "en" ? "Missing phone number" : "মোবাইল নম্বর নেই"}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Missing Info (multi-select OR) */}
                  <div className="space-y-1.5 border-t border-border pt-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-foreground">
                        {locale === "en" ? "Missing Info" : "তথ্য অসম্পূর্ণ"}
                      </span>
                      {missingFilter.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setMissingFilter([]);
                            setPage(1);
                          }}
                          className="text-[11px] text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm px-1"
                        >
                          {locale === "en" ? "Clear" : "মুছুন"}
                        </button>
                      )}
                    </div>
                    <div className="space-y-1">
                      {MISSING_INFO_OPTIONS.map((option) => {
                        const checked = missingFilter.includes(option.key);
                        const optionCount = filterCounts?.missingCounts?.[option.key] ?? null;
                        const inputId = `people-missing-${option.key}`;
                        return (
                          <label
                            key={option.key}
                            htmlFor={inputId}
                            className={`flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs cursor-pointer transition-colors hover:bg-muted/60 ${
                              option.key === "any" ? "border-b border-border/60 pb-1.5 mb-1 rounded-b-none" : ""
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Checkbox
                                id={inputId}
                                checked={checked}
                                onCheckedChange={() => toggleMissingField(option.key)}
                              />
                              <span
                                className={
                                  checked
                                    ? "font-medium text-foreground"
                                    : "text-foreground/90"
                                }
                              >
                                {locale === "en" ? option.labelEn : option.labelBn}
                              </span>
                            </span>
                            {optionCount !== null && (
                              <span className="font-mono text-[11px] tabular-nums text-muted-foreground shrink-0">
                                {locale === "en"
                                  ? optionCount
                                  : enToBnDigits(optionCount)}
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sort By & Order */}
                  <div className="space-y-1 border-t border-border pt-2.5">
                    <label
                      htmlFor="people-sort-by"
                      className="text-xs font-medium text-foreground"
                    >
                      {locale === "en" ? "Sort by" : "সাজানোর ক্রম"}
                    </label>
                    <div className="flex items-center gap-1.5">
                      <Select
                        value={sortBy}
                        onValueChange={(val) => {
                          const nextSort = (val as PeopleSortByType) ?? "hierarchy";
                          setSortBy(nextSort);
                          if (nextSort === "hierarchy") {
                            setSortOrder("asc");
                          }
                          setPage(1);
                        }}
                      >
                        <SelectTrigger id="people-sort-by" className="flex-1 text-xs h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hierarchy">
                            {locale === "en" ? "Hierarchy (Default)" : "পদক্রম (ডিফল্ট)"}
                          </SelectItem>
                          <SelectItem value="badge">
                            {locale === "en" ? "Badge Number" : "ব্যাজ নম্বর"}
                          </SelectItem>
                          <SelectItem value="name">
                            {locale === "en" ? "Name" : "নাম"}
                          </SelectItem>
                          <SelectItem value="created_at">
                            {locale === "en" ? "Date Added" : "যুক্ত হওয়ার তারিখ"}
                          </SelectItem>
                        </SelectContent>
                      </Select>

                      <Select
                        value={sortOrder}
                        disabled={sortBy === "hierarchy"}
                        onValueChange={(val) => {
                          setSortOrder((val as PeopleSortOrderType) ?? "asc");
                          setPage(1);
                        }}
                      >
                        <SelectTrigger
                          aria-label={locale === "en" ? "Sort direction" : "ক্রম দিক"}
                          className="w-24 text-xs h-8"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="asc">
                            {locale === "en" ? "Asc" : "ঊর্ধ্বক্রম"}
                          </SelectItem>
                          <SelectItem value="desc">
                            {locale === "en" ? "Desc" : "অধঃক্রম"}
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              {hasAnyActiveFilter && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetAllFilters}
                  title={locale === "en" ? "Reset all filters" : "সব ফিল্টার রিসেট করুন"}
                  className="text-muted-foreground hover:text-foreground gap-1 shrink-0"
                >
                  <UndoIcon className="size-3.5" />
                  <span className="hidden xl:inline">
                    {locale === "en" ? "Reset" : "রিসেট"}
                  </span>
                </Button>
              )}

              <Button
                variant="outline"
                size="icon-sm"
                onClick={() =>
                  loadPeople(
                    page,
                    debouncedSearch,
                    filterChip,
                    designationFilter,
                    pageSize,
                    groupFilter,
                    phoneFilter,
                    sortBy,
                    sortOrder
                  )
                }
                disabled={isPending}
                aria-label={locale === "en" ? "Refresh list" : "তালিকা রিফ্রেশ করুন"}
                title={locale === "en" ? "Refresh list" : "রিফ্রেশ করুন"}
                className="shrink-0"
              >
                <RefreshIcon className={`size-3.5 ${isPending ? "animate-spin" : ""}`} />
              </Button>
            </div>
        </div>
      </div>

      {/* Table Grid Area inside the Command Sheet */}
      <div className={`flex-1 min-h-0 flex flex-col bg-card overflow-hidden relative transition-opacity duration-150 ${isPending ? "opacity-60 pointer-events-none" : ""}`}>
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
        />

        {/* Floating Bulk Action Bar */}
        <AnimatePresence>
          {selectedIds.length > 0 && (() => {
            const visibleIdSet = new Set(items.map((i) => i.id));
            const onPageCount = selectedIds.filter((id) => visibleIdSet.has(id)).length;
            const offPageCount = selectedIds.length - onPageCount;
            return (
            <motion.div
              key="people-bulk-action-bar"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                transition: prefersReducedMotion ? { duration: 0 } : SPRING_SNAPPY,
              }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0, y: 8, scale: 0.98, transition: EXIT_SUBTLE }
              }
              className="absolute bottom-12 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-popover px-3 py-2 shadow-lg"
            >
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
                className="text-muted-foreground gap-1.5"
              >
                {locale === "en" ? "Clear selection" : "নির্বাচন বাতিল"}
                <kbd className="hidden sm:inline-flex h-4 items-center rounded-sm border border-border bg-muted/60 px-1 font-mono text-[11px] leading-none text-muted-foreground">
                  Esc
                </kbd>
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
                  <SpinnerIcon className="size-3.5 animate-spin" />
                ) : (
                  <DownloadIcon className="size-3.5" />
                )}
                {locale === "en" ? "Export Selected" : "নির্বাচিত রপ্তানি"}
              </Button>

              {canEdit && (
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button size="sm">
                        <MembersIcon className="size-3.5" />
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
                  <UserRemoveIcon className="size-3.5" />
                  {locale === "en" ? "Remove from Group" : "গ্রুপ থেকে সরান"}
                </Button>
              )}

              {canEdit && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setBulkAssignBadgesOpen(true)}
                >
                  <HashIcon className="size-3.5" />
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
                  <DeleteIcon className="size-3.5" />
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
                  <ArchiveIcon className="size-3.5" />
                  {locale === "en" ? "Archive" : "আর্কাইভ"}
                </Button>
              )}
            </div>
          </motion.div>
          );
        })()}
        </AnimatePresence>

        {/* Docked Pagination Footer inside the Table Card */}
        {total > 0 && (
          <div className="command-sheet-footer shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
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
                <ChevronLeftIcon className="size-3.5" /> {locale === "en" ? "Previous" : "পূর্ববর্তী"}
              </Button>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setPage((prev) => Math.min(totalPages, prev + 1));
                }}
                disabled={page >= totalPages || isPending}
              >
                {locale === "en" ? "Next" : "পরবর্তী"} <ChevronRightIcon className="size-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>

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

      {/* Single Person ArchiveIcon Confirmation Dialog */}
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
                ? `Selected members will be removed from their current groups. Group leaders and unassigned Ansar will be skipped automatically. You can re-assign them at any time.`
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
                  <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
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

      {/* Bulk ArchiveIcon Confirmation Dialog */}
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
                  <SpinnerIcon className="h-3.5 w-3.5 animate-spin" />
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
