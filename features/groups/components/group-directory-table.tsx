"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Search,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Plus,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { GroupListItem } from "../services/group-service";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { EmptyState } from "@/components/ui/empty-state";

interface GroupDirectoryTableProps {
  groups: GroupListItem[];
  initialFilter?: string;
}

const FILTER_CHIPS = [
  { key: "all", label: "সব" },
  { key: "needs-assistant", label: "সহকারী নেই" },
  { key: "empty", label: "সদস্য নেই" },
] as const;

export function GroupDirectoryTable({
  groups,
  initialFilter = "all",
}: GroupDirectoryTableProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterChip, setFilterChip] = useState<string>(
    FILTER_CHIPS.some((c) => c.key === initialFilter) ? initialFilter : "all"
  );

  // Sync URL when filter changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (filterChip && filterChip !== "all") {
      params.set("filter", filterChip);
    }
    const query = params.toString();
    router.replace(query ? `/groups?${query}` : "/groups", { scroll: false });
  }, [filterChip, router]);

  const needingAssistantCount = groups.filter((g) => !g.assistantLeader).length;
  const emptyCount = groups.filter((g) => g.memberCount === 0).length;

  const filteredGroups = groups.filter((g) => {
    // 1. Filter chip condition
    if (filterChip === "needs-assistant" && g.assistantLeader) {
      return false;
    }
    if (filterChip === "empty" && g.memberCount > 0) {
      return false;
    }

    // 2. Search term
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();

    const leaderMatch =
      g.leader.fullName.toLowerCase().includes(term) ||
      (g.leader.ansarId && g.leader.ansarId.toLowerCase().includes(term)) ||
      (g.leader.badgeNoOriginal &&
        g.leader.badgeNoOriginal.toLowerCase().includes(term)) ||
      (g.leader.phone && g.leader.phone.includes(term));

    const assistantMatch =
      Boolean(
        g.assistantLeader &&
          (g.assistantLeader.fullName.toLowerCase().includes(term) ||
            (g.assistantLeader.badgeNoOriginal &&
              g.assistantLeader.badgeNoOriginal.toLowerCase().includes(term)))
      );

    const slugMatch = g.computedExportSlug.toLowerCase().includes(term);

    return leaderMatch || assistantMatch || slugMatch;
  });

  return (
    <div className="space-y-4">
      {/* Search, Filter Chips, and Summary Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="লিডার, সহকারী বা ব্যাজ দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9 text-xs sm:text-sm"
          />
        </div>

        {/* Quick Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {FILTER_CHIPS.map((chip) => (
            <Button
              key={chip.key}
              variant={filterChip === chip.key ? "default" : "outline"}
              size="sm"
              onClick={() => setFilterChip(chip.key)}
              className={`h-8 text-xs whitespace-nowrap rounded-full px-3 ${
                filterChip === chip.key
                  ? ""
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {chip.label}
              {chip.key === "needs-assistant" && needingAssistantCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500/20 text-amber-800 dark:text-amber-300 font-mono">
                  {enToBnDigits(needingAssistantCount)}
                </span>
              )}
              {chip.key === "empty" && emptyCount > 0 && (
                <span className="ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] bg-destructive/20 text-destructive font-mono">
                  {enToBnDigits(emptyCount)}
                </span>
              )}
            </Button>
          ))}
        </div>
      </div>

      {/* Summary line */}
      <div className="text-xs text-muted-foreground flex items-center gap-2">
        <span>
          মোট <strong>{enToBnDigits(groups.length)}</strong>টি গ্রুপ
        </span>
        <span>•</span>
        <span>
          <strong>{enToBnDigits(needingAssistantCount)}</strong>টি গ্রুপে সহকারী নেই
        </span>
        <span>•</span>
        <span>
          <strong>{enToBnDigits(emptyCount)}</strong>টি গ্রুপে সদস্য নেই
        </span>
      </div>

      {/* Directory Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">ক্র.</TableHead>
                <TableHead>গ্রুপ লিডার</TableHead>
                <TableHead>সহকারী</TableHead>
                <TableHead className="text-center">সদস্য সংখ্যা</TableHead>
                <TableHead className="text-center">অবস্থা</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredGroups.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="p-4 text-center text-muted-foreground"
                  >
                    <EmptyState
                      icon={Layers}
                      title="কোনো গ্রুপ পাওয়া যায়নি"
                      description={
                        filterChip === "all"
                          ? "এখনো কোনো গ্রুপ তৈরি করা হয়নি। প্রথম গ্রুপ তৈরি করুন।"
                          : "নির্বাচিত ফিল্টারে কোনো গ্রুপ পাওয়া যায়নি।"
                      }
                      action={{
                        label: "নতুন গ্রুপ তৈরি করুন",
                        href: "/groups?action=new",
                        icon: Plus,
                      }}
                      secondaryAction={
                        filterChip !== "all"
                          ? {
                              label: "সব গ্রুপ দেখুন",
                              onClick: () => setFilterChip("all"),
                            }
                          : undefined
                      }
                      className="border-0 shadow-none py-6"
                    />
                  </TableCell>
                </TableRow>
              ) : (
                filteredGroups.map((group, index) => {
                  const hasAssistant = Boolean(group.assistantLeader);
                  const isReady = hasAssistant && group.memberCount > 0;

                  return (
                    <TableRow
                      key={group.id}
                      role="link"
                      tabIndex={0}
                      onClick={() => router.push(`/groups/${group.id}`)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          router.push(`/groups/${group.id}`);
                        }
                      }}
                      className="hover:bg-muted/50 cursor-pointer transition-colors"
                    >
                      <TableCell className="text-center font-medium text-xs text-muted-foreground font-mono">
                        {enToBnDigits(index + 1)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">
                            {group.leader.fullName}
                          </span>
                          {group.leader.badgeNoOriginal && (
                            <Badge
                              variant="outline"
                              className="font-mono text-xs bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                            >
                              {group.leader.badgeNoOriginal}
                            </Badge>
                          )}
                        </div>
                        {(group.leader.ansarId || group.leader.phone) && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {group.leader.ansarId
                              ? `আইডি: ${group.leader.ansarId}`
                              : ""}
                            {group.leader.phone ? ` • ${group.leader.phone}` : ""}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {hasAssistant ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-foreground text-sm">
                              {group.assistantLeader?.fullName}
                            </span>
                            {group.assistantLeader?.badgeNoOriginal && (
                              <Badge variant="outline" className="text-xs font-mono">
                                {group.assistantLeader.badgeNoOriginal}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Badge
                              variant="destructive"
                              className="bg-destructive/15 text-destructive border-destructive/20 gap-1 text-xs"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              নেই
                            </Badge>
                            <Link
                              href={`/groups/${group.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs text-primary underline hover:text-primary/80 font-medium"
                            >
                              নির্ধারণ করুন
                            </Link>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          variant={group.memberCount === 0 ? "outline" : "secondary"}
                          className={`font-mono text-xs ${
                            group.memberCount === 0
                              ? "border-amber-500/40 text-amber-700 dark:text-amber-400"
                              : ""
                          }`}
                        >
                          {enToBnDigits(group.memberCount)} জন
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {isReady ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            প্রস্তুত
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            ঠিক করা দরকার
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
