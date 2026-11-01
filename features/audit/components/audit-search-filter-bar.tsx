"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Search, RotateCcw } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const ENTITY_OPTIONS = [
  { value: "", label: "সকল এনটিটি (All Entities)" },
  { value: "person", label: "ব্যক্তি (person)" },
  { value: "group", label: "গ্রুপ (group)" },
  { value: "group_membership", label: "গ্রুপ সদস্যপদ (group_membership)" },
  { value: "report_run", label: "প্রতিবেদন (report_run)" },
  { value: "import_batch", label: "আমদানি ব্যাচ (import_batch)" },
  { value: "user", label: "ব্যবহারকারী (user)" },
  { value: "designation", label: "পদবি (designation)" },
];

export function AuditSearchFilterBar() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSearch = searchParams.get("search") || "";
  const currentEntity = searchParams.get("entityType") || "";

  const [searchTerm, setSearchTerm] = useState(currentSearch);
  const [entityType, setEntityType] = useState(currentEntity);

  const applyFilters = (newSearch: string, newEntity: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newSearch.trim()) {
      params.set("search", newSearch.trim());
    } else {
      params.delete("search");
    }

    if (newEntity) {
      params.set("entityType", newEntity);
    } else {
      params.delete("entityType");
    }

    startTransition(() => {
      router.replace(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applyFilters(searchTerm, entityType);
  };

  const handleEntityChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const nextVal = e.target.value;
    setEntityType(nextVal);
    applyFilters(searchTerm, nextVal);
  };

  const handleReset = () => {
    setSearchTerm("");
    setEntityType("");
    startTransition(() => {
      router.replace(pathname);
    });
  };

  const hasActiveFilters = Boolean(currentSearch || currentEntity);

  return (
    <form
      onSubmit={handleSearchSubmit}
      className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-card p-3 rounded-lg border border-border"
    >
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          type="search"
          placeholder="অ্যাকশন, এনটিটি আইডি, নাম বা ইমেইল খুঁজুন..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-9 h-9 text-xs sm:text-sm"
        />
      </div>

      <div className="w-full sm:w-56">
        <select
          value={entityType}
          onChange={handleEntityChange}
          className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-xs text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {ENTITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <Button
          type="submit"
          variant="secondary"
          size="sm"
          disabled={isPending}
          className="h-9 text-xs font-medium"
        >
          {isPending ? "খোঁজা হচ্ছে..." : "অনুসন্ধান"}
        </Button>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="h-9 px-2 text-xs text-muted-foreground hover:text-foreground"
            title="ফিল্টার রিসেট করুন"
          >
            <RotateCcw className="size-3.5 mr-1" />
            রিসেট
          </Button>
        )}
      </div>
    </form>
  );
}
