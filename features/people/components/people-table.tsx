"use client";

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye, Edit, Archive, RefreshCw } from "lucide-react";
import { getBadgeColorClass } from "@/lib/badge-colors";
import { formatBangladeshiPhone } from "@/domain/people/phone";
import type { PersonItem } from "./person-details-dialog";
import { enToBnDigits } from "@/domain/reports/badge-type-mapper";

interface PeopleTableProps {
  items: PersonItem[];
  page: number;
  pageSize: number;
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
  canEdit,
  canArchive,
  onView,
  onEdit,
  onArchive,
}: PeopleTableProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-md border border-dashed p-8 text-center">
        <p className="text-base font-medium text-foreground">
          কোনো সদস্য পাওয়া যায়নি
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          অনুসন্ধানের মান পরিবর্তন করুন অথবা নতুন সদস্য যোগ করুন।
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-md border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="w-14 text-center font-semibold">ক্র. নং</TableHead>
            <TableHead className="min-w-44 font-semibold">নাম</TableHead>
            <TableHead className="min-w-36 font-semibold">পদবি</TableHead>
            <TableHead className="min-w-24 font-semibold">ব্যাজ নং</TableHead>
            <TableHead className="min-w-32 font-semibold">আনসার আইডি</TableHead>
            <TableHead className="min-w-32 font-semibold">মোবাইল নং</TableHead>
            <TableHead className="min-w-24 text-center font-semibold">অবস্থা</TableHead>
            <TableHead className="w-16 text-center font-semibold">
              <span className="sr-only">আরও অপশন</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((person, index) => {
            const serialNo = (page - 1) * pageSize + index + 1;
            const isArchived = person.status === "archived";

            return (
              <TableRow
                key={person.id}
                className={isArchived ? "opacity-60 bg-muted/20" : undefined}
              >
                <TableCell className="text-center font-mono tabular-nums text-muted-foreground">
                  {enToBnDigits(serialNo)}
                </TableCell>
                <TableCell className="font-medium text-foreground">
                  {person.fullName}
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
                <TableCell className="font-mono text-sm uppercase text-foreground">
                  {person.ansarId || "—"}
                </TableCell>
                <TableCell className="font-mono text-sm text-foreground">
                  {person.phone ? formatBangladeshiPhone(person.phone) : "—"}
                </TableCell>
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
                <TableCell className="text-center">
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
                          <Eye className="mr-2 h-4 w-4" /> বিস্তারিত
                        </DropdownMenuItem>
                        {canEdit && (
                          <DropdownMenuItem onClick={() => onEdit(person)}>
                            <Edit className="mr-2 h-4 w-4" /> সম্পাদনা
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuGroup>
                      {canArchive && (
                        <>
                          <DropdownMenuSeparator />
                          <DropdownMenuGroup>
                            <DropdownMenuItem
                              onClick={() => onArchive(person)}
                              className={isArchived ? "text-primary" : "text-destructive"}
                            >
                              {isArchived ? (
                                <>
                                  <RefreshCw className="mr-2 h-4 w-4" /> ফিরিয়ে আনুন
                                </>
                              ) : (
                                <>
                                  <Archive className="mr-2 h-4 w-4" /> আর্কাইভ
                                </>
                              )}
                            </DropdownMenuItem>
                          </DropdownMenuGroup>
                        </>
                      )}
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
