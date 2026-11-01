"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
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
import { PeopleTable } from "./people-table";
import {
  PersonSheetForm,
  type DesignationOption,
} from "./person-sheet-form";
import {
  PersonDetailsDialog,
  type PersonItem,
} from "./person-details-dialog";
import { PersonArchiveDialog } from "./person-archive-dialog";
import { getPeopleAction } from "../actions/people-actions";

interface PeopleDirectoryClientProps {
  initialItems: PersonItem[];
  initialTotal: number;
  initialPage: number;
  initialPageSize: number;
  initialTotalPages: number;
  designations: DesignationOption[];
  canCreate: boolean;
  canEdit: boolean;
  canArchive: boolean;
  defaultOpenCreate?: boolean;
}

export function PeopleDirectoryClient({
  initialItems,
  initialTotal,
  initialPage,
  initialPageSize,
  initialTotalPages,
  designations,
  canCreate,
  canEdit,
  canArchive,
  defaultOpenCreate = false,
}: PeopleDirectoryClientProps) {
  const router = useRouter();
  const [items, setItems] = useState<PersonItem[]>(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [page, setPage] = useState(initialPage);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [totalPages, setTotalPages] = useState(initialTotalPages);

  // Search & Filters
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"active" | "archived" | "all">("active");

  const [isPending, startTransition] = useTransition();

  // Modals state
  const [sheetOpen, setSheetOpen] = useState(defaultOpenCreate);
  const [editingPerson, setEditingPerson] = useState<PersonItem | null>(null);

  useEffect(() => {
    if (defaultOpenCreate) {
      router.replace("/people", { scroll: false });
    }
  }, [defaultOpenCreate, router]);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<PersonItem | null>(null);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivingPerson, setArchivingPerson] = useState<PersonItem | null>(null);

  // Debounce search input by 300ms
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Query executor
  async function loadPeople(
    currentPage: number = page,
    currentSearch: string = debouncedSearch,
    currentDesignation: string = designationFilter,
    currentStatus: "active" | "archived" | "all" = statusFilter,
    currentPageSize: number = pageSize
  ) {
    startTransition(async () => {
      try {
        const res = await getPeopleAction({
          page: currentPage,
          pageSize: currentPageSize,
          search: currentSearch || undefined,
          designationId: currentDesignation === "all" ? undefined : currentDesignation,
          status: currentStatus,
          sortBy: "hierarchy",
          sortOrder: "asc",
        });

        setItems(res.items as PersonItem[]);
        setTotal(res.total);
        setPage(res.page);
        setTotalPages(res.totalPages);
      } catch (err) {
        console.error("Failed to load people:", err);
      }
    });
  }

  // Trigger load when filters or search change
  useEffect(() => {
    loadPeople(1, debouncedSearch, designationFilter, statusFilter);
  }, [debouncedSearch, designationFilter, statusFilter]);

  function handleCreateClick() {
    setEditingPerson(null);
    setSheetOpen(true);
  }

  function handleEditClick(person: PersonItem) {
    setEditingPerson(person);
    setSheetOpen(true);
  }

  function handleViewClick(person: PersonItem) {
    setSelectedPerson(person);
    setDetailsOpen(true);
  }

  function handleArchiveClick(person: PersonItem) {
    setArchivingPerson(person);
    setArchiveOpen(true);
  }

  function handleSuccess() {
    loadPeople(page, debouncedSearch, designationFilter, statusFilter);
  }

  return (
    <div className="space-y-6">
      {/* Header with Title and Add Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              ব্যক্তি তালিকা
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              মোট: {total}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            কেন্দ্রীয় ব্যক্তি ডাটাবেজ অনুসন্ধান, ফিল্টারিং এবং তথ্য ব্যবস্থাপনা।
          </p>
        </div>

        {canCreate && (
          <Button onClick={handleCreateClick} className="gap-2">
            <Plus className="h-4 w-4" />
            নতুন ব্যক্তি যোগ করুন
          </Button>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="নাম, আনসার আইডি, মোবাইল, ব্যাজ..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Designation filter */}
          <div className="w-48">
            <Select
              value={designationFilter}
              onValueChange={(val) => {
                setDesignationFilter(val ?? "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="সকল পদবি" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">সকল পদবি</SelectItem>
                <SelectItem value="none">সাধারণ সদস্য (পদবি নেই)</SelectItem>
                {designations.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.nameBn}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status filter */}
          <div className="w-36">
            <Select
              value={statusFilter}
              onValueChange={(val) => {
                setStatusFilter((val as "active" | "archived" | "all") ?? "active");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="অবস্থা" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">সক্রিয়</SelectItem>
                <SelectItem value="archived">আর্কাইভড</SelectItem>
                <SelectItem value="all">সকল রেকর্ড</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={() => loadPeople(page, debouncedSearch, designationFilter, statusFilter)}
            disabled={isPending}
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* People Table */}
      <PeopleTable
        items={items}
        page={page}
        pageSize={pageSize}
        canEdit={canEdit}
        canArchive={canArchive}
        onView={handleViewClick}
        onEdit={handleEditClick}
        onArchive={handleArchiveClick}
      />

      {/* Pagination Bar & Page Size Control */}
      {total > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-border pt-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div className="text-sm text-muted-foreground">
              পৃষ্ঠা <span className="font-medium tabular-nums">{page}</span> এর{" "}
              <span className="font-medium tabular-nums">{Math.max(1, totalPages)}</span> (মোট{" "}
              <span className="font-medium tabular-nums">{total}</span> জন)
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground whitespace-nowrap">প্রতি পেজে:</span>
              <div className="w-24">
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => {
                    const newSize = Number(val);
                    setPageSize(newSize);
                    setPage(1);
                    loadPeople(1, debouncedSearch, designationFilter, statusFilter, newSize);
                  }}
                  disabled={isPending}
                >
                  <SelectTrigger className="h-8 w-full">
                    <SelectValue placeholder={String(pageSize)} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">২৫</SelectItem>
                    <SelectItem value="50">৫০</SelectItem>
                    <SelectItem value="100">১০০</SelectItem>
                    <SelectItem value="200">২০০</SelectItem>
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
                const prev = Math.max(1, page - 1);
                setPage(prev);
                loadPeople(prev);
              }}
              disabled={page <= 1 || isPending}
            >
              <ChevronLeft className="h-4 w-4 mr-1" /> পূর্ববর্তী
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const next = Math.min(totalPages, page + 1);
                setPage(next);
                loadPeople(next);
              }}
              disabled={page >= totalPages || isPending}
            >
              পরবর্তী <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Slide-over Create / Edit Form */}
      <PersonSheetForm
        person={editingPerson}
        designations={designations}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onSuccess={handleSuccess}
      />

      {/* View Details Dialog */}
      <PersonDetailsDialog
        person={selectedPerson}
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
      />

      {/* Archive Confirmation Dialog */}
      <PersonArchiveDialog
        person={archivingPerson}
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
