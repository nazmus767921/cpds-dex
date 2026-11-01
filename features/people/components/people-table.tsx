"use client";

import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye, Edit, Archive, Users, UserPlus } from "lucide-react";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import type { PersonItem } from "./person-panel";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";
import { EmptyState } from "@/components/ui/empty-state";

interface PeopleTableProps {
  items: PersonItem[];
  page: number;
  pageSize: number;
  filter?: string;
  selectedIds?: string[];
  onToggleSelect?: (id: string) => void;
  onToggleSelectAll?: () => void;
  canEdit: boolean;
  canArchive: boolean;
  onView: (person: PersonItem) => void;
  onEdit: (person: PersonItem) => void;
  onArchive: (person: PersonItem) => void;
}

export function PeopleTable({
  items,
  page,
  pageSize,
  filter = "all",
  selectedIds = [],
  onToggleSelect,
  onToggleSelectAll,
  canEdit,
  canArchive,
  onView,
  onEdit,
  onArchive,
}: PeopleTableProps) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="কোনো সদস্য পাওয়া যায়নি"
        description="অনুসন্ধানের ফিল্টার পরিবর্তন করুন অথবা নতুন সদস্য নিবন্ধন করুন।"
        action={
          canEdit
            ? {
                label: "নতুন সদস্য নিবন্ধন",
                href: "/people?action=new",
                icon: UserPlus,
              }
            : undefined
        }
        secondaryAction={{
          label: "ফাইল থেকে তালিকা আনুন",
          href: "/imports/new",
        }}
      />
    );
  }

  const showStatusColumn = filter === "archived" || filter === "all";
  const allSelected = items.length > 0 && items.every((i) => selectedIds.includes(i.id));

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            {onToggleSelect && (
              <TableHead className="w-10 text-center">
                <Checkbox
                  checked={allSelected}
                  onCheckedChange={onToggleSelectAll}
                  aria-label="সকল সদস্য নির্বাচন করুন"
                />
              </TableHead>
            )}
            <TableHead className="w-14 text-center font-semibold">ক্র. নং</TableHead>
            <TableHead className="min-w-44 font-semibold">নাম</TableHead>
            <TableHead className="min-w-36 font-semibold">পদবি</TableHead>
            <TableHead className="min-w-24 font-semibold">ব্যাজ নং</TableHead>
            <TableHead className="min-w-48 font-semibold">গ্রুপ</TableHead>
            <TableHead className="min-w-32 font-semibold">মোবাইল নং</TableHead>
            {showStatusColumn && (
              <TableHead className="min-w-24 text-center font-semibold">অবস্থা</TableHead>
            )}
            <TableHead className="w-16 text-center font-semibold">
              <span className="sr-only">আরও অপশন</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((person, index) => {
            const serialNo = (page - 1) * pageSize + index + 1;
            const isArchived = person.status === "archived";
            const isSelected = selectedIds.includes(person.id);
            const isTopRole =
              person.designationCategory === "deputy_head" ||
              person.designationCategory === "assistant_deputy_head";

            return (
              <TableRow
                key={person.id}
                onClick={() => onView(person)}
                className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                  isArchived ? "opacity-60 bg-muted/20" : ""
                } ${isSelected ? "bg-primary/5" : ""}`}
              >
                {onToggleSelect && (
                  <TableCell
                    className="text-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => onToggleSelect(person.id)}
                      aria-label={`${person.fullName} নির্বাচন করুন`}
                    />
                  </TableCell>
                )}

                <TableCell className="text-center font-mono tabular-nums text-muted-foreground">
                  {enToBnDigits(serialNo)}
                </TableCell>

                <TableCell className="font-medium text-foreground">
                  <div className="flex flex-col">
                    <span>{person.fullName}</span>
                    {person.ansarId && (
                      <span className="font-mono text-[11px] text-muted-foreground uppercase">
                        {person.ansarId}
                      </span>
                    )}
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-medium">
                      {person.designationNameBn ?? "সাধারণ সদস্য"}
                    </span>
                    {person.badgeTypeLabel && (
                      <Badge
                        variant="outline"
                        className={`text-xs px-1.5 py-0 ${getBadgeColorClass(person.badgeTypeLabel)}`}
                      >
                        {person.badgeTypeLabel}
                      </Badge>
                    )}
                  </div>
                </TableCell>

                <TableCell className="font-mono font-semibold text-foreground">
                  {person.badgeNoOriginal || "—"}
                </TableCell>

                <TableCell onClick={(e) => e.stopPropagation()}>
                  {person.activeGroup ? (
                    person.activeGroup.isLeader ? (
                      <Link
                        href={`/groups/${person.activeGroup.groupId}`}
                        className="inline-flex items-center gap-1.5 hover:underline font-medium text-xs text-primary group"
                      >
                        <Badge
                          variant="outline"
                          className="text-xs bg-primary/10 text-primary border-primary/20 font-semibold"
                        >
                          লিডার
                        </Badge>
                        <span className="font-mono text-muted-foreground group-hover:text-primary">
                          ({person.badgeNoOriginal || "—"})
                        </span>
                      </Link>
                    ) : (
                      <Link
                        href={`/groups/${person.activeGroup.groupId}`}
                        className="inline-flex items-center gap-1.5 hover:underline text-xs text-foreground group"
                      >
                        <Users className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
                        <span className="font-medium group-hover:text-primary">
                          {person.activeGroup.leaderName}
                        </span>
                        {person.activeGroup.leaderBadge && (
                          <span className="font-mono text-xs text-muted-foreground">
                            ({person.activeGroup.leaderBadge})
                          </span>
                        )}
                        {person.activeGroup.role === "assistant_group_leader" && (
                          <Badge variant="secondary" className="text-[10px] px-1 py-0 h-4">
                            সহকারী
                          </Badge>
                        )}
                      </Link>
                    )
                  ) : isTopRole ? (
                    <span className="text-xs text-muted-foreground italic">
                      শীর্ষ পদ
                    </span>
                  ) : (
                    <span className="inline-flex items-center text-xs text-muted-foreground bg-muted/60 px-2 py-0.5 rounded-full">
                      গ্রুপ নেই
                    </span>
                  )}
                </TableCell>

                <TableCell className="font-mono text-sm text-foreground">
                  {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
                </TableCell>

                {showStatusColumn && (
                  <TableCell className="text-center">
                    <Badge
                      variant={isArchived ? "secondary" : "default"}
                      className={
                        isArchived
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20"
                      }
                    >
                      {isArchived ? "আর্কাইভ" : "সক্রিয়"}
                    </Badge>
                  </TableCell>
                )}

                <TableCell
                  className="text-center"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-8 w-8 p-0"
                          aria-label="আরও অপশন"
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuGroup>
                        <DropdownMenuLabel className="text-xs text-muted-foreground">
                          অপশন
                        </DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => onView(person)}>
                          <Eye className="h-4 w-4 mr-2" />
                          বিস্তারিত দেখুন
                        </DropdownMenuItem>
                        {canEdit && (
                          <DropdownMenuItem onClick={() => onEdit(person)}>
                            <Edit className="h-4 w-4 mr-2" />
                            সম্পাদনা
                          </DropdownMenuItem>
                        )}
                        {canArchive && (
                          <>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => onArchive(person)}
                              className={
                                isArchived
                                  ? ""
                                  : "text-destructive focus:text-destructive"
                              }
                            >
                              <Archive className="h-4 w-4 mr-2" />
                              {isArchived ? "সক্রিয় করুন" : "আর্কাইভ"}
                            </DropdownMenuItem>
                          </>
                        )}
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
