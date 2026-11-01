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
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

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
  const [pageSize, setPageSize] = useState(initialPageSize || 50);
  const [totalPages, setTotalPages] = useState(initialTotalPages);

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [designationFilter, setDesignationFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"active" | "archived" | "all">("active");

  const [isPending, startTransition] = useTransition();

  // Modals state
  const [sheetOpen, setSheetOpen] = useState(defaultOpenCreate);
  const [editingPerson, setEditingPerson] = useState<PersonItem | null>(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedPerson, setSelectedPerson] = useState<PersonItem | null>(null);

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archivingPerson, setArchivingPerson] = useState<PersonItem | null>(null);

  // Clear query param without triggering re-render cascades
  useEffect(() => {
    if (defaultOpenCreate) {
      router.replace("/people", { scroll: false });
    }
  }, [defaultOpenCreate, router]);

  // Debounce search input (350ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch people on search or filter change
  useEffect(() => {
    loadPeople(page, debouncedSearch, designationFilter, statusFilter, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, designationFilter, statusFilter, pageSize]);

  function loadPeople(
    targetPage: number,
    query = debouncedSearch,
    designation = designationFilter,
    status = statusFilter,
    targetPageSize = pageSize
  ) {
    startTransition(async () => {
      try {
        const res = await getPeopleAction({
          page: targetPage,
          pageSize: targetPageSize,
          search: query || undefined,
          designationId: designation === "all" ? undefined : designation,
          status: status,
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
    loadPeople(page, debouncedSearch, designationFilter, statusFilter, pageSize);
  }

  return (
    <div className="space-y-6">
      {/* Header with Title and Add Button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              সদস্য
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums text-xs">
              মোট: {enToBnDigits(total)} জন
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            এখানে সদস্য খুঁজুন, নতুন সদস্য নিবন্ধন করুন ও তথ্য পরিচালনা করুন।
          </p>
        </div>

        {canCreate && (
          <Button onClick={handleCreateClick} className="gap-2">
            <Plus className="h-4 w-4" />
            নতুন সদস্য যোগ করুন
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
                <SelectItem value="archived">আর্কাইভ</SelectItem>
                <SelectItem value="all">সকল রেকর্ড</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={() => loadPeople(page, debouncedSearch, designationFilter, statusFilter, pageSize)}
            disabled={isPending}
            title="রিফ্রেশ করুন"
          >
            <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`} />
            <span className="sr-only">রিফ্রেশ</span>
          </Button>
        </div>
      </div>

      {/* Directory Table */}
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
              পৃষ্ঠা <span className="font-medium tabular-nums">{enToBnDigits(page)}</span> /{" "}
              <span className="font-medium tabular-nums">{enToBnDigits(Math.max(1, totalPages))}</span> (মোট{" "}
              <span className="font-medium tabular-nums">{enToBnDigits(total)}</span> জন)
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
