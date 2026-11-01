"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Users,
  Search,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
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

interface GroupDirectoryTableProps {
  groups: GroupListItem[];
}

export function GroupDirectoryTable({ groups }: GroupDirectoryTableProps) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredGroups = groups.filter((g) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const leaderMatch =
      g.leader.fullName.toLowerCase().includes(term) ||
      (g.leader.ansarId && g.leader.ansarId.toLowerCase().includes(term)) ||
      (g.leader.badgeNoOriginal &&
        g.leader.badgeNoOriginal.toLowerCase().includes(term)) ||
      (g.leader.phone && g.leader.phone.includes(term));

    const assistantMatch =
      g.assistantLeader &&
      (g.assistantLeader.fullName.toLowerCase().includes(term) ||
        (g.assistantLeader.badgeNoOriginal &&
          g.assistantLeader.badgeNoOriginal.toLowerCase().includes(term)));

    const slugMatch = g.computedExportSlug.toLowerCase().includes(term);

    return leaderMatch || assistantMatch || slugMatch;
  });

  return (
    <div className="space-y-4">
      {/* Search and summary */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="লিডার, সহকারী লিডার বা স্লাগ দিয়ে খুঁজুন..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>মোট সক্রিয় গ্রুপ: </span>
          <Badge variant="secondary" className="font-semibold text-foreground">
            {groups.length} টি
          </Badge>
        </div>
      </div>

      {/* Directory Table */}
      <Card>
        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">ক্র.</TableHead>
                <TableHead>গ্রুপ লিডার</TableHead>
                <TableHead>লিডার ব্যাজ</TableHead>
                <TableHead>সহকারী গ্রুপ লিডার</TableHead>
                <TableHead className="text-center">সদস্য সংখ্যা</TableHead>
                <TableHead>এক্সপোর্ট স্লাগ</TableHead>
                <TableHead className="text-center">রিপোর্ট প্রস্তুতি</TableHead>
                <TableHead className="text-right">অ্যাকশন</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredGroups.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="h-32 text-center text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Users className="h-8 w-8 text-muted-foreground/50" />
                      <p>কোনো গ্রুপ পাওয়া যায়নি।</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredGroups.map((group, index) => {
                  const hasAssistant = Boolean(group.assistantLeader);

                  return (
                    <TableRow key={group.id} className="hover:bg-muted/40">
                      <TableCell className="text-center font-medium text-xs text-muted-foreground">
                        {index + 1}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">
                            {group.leader.fullName}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {group.leader.ansarId ? `আইডি: ${group.leader.ansarId}` : ""}
                            {group.leader.phone ? ` • ${group.leader.phone}` : ""}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {group.leader.badgeNoOriginal ? (
                          <Badge
                            variant="outline"
                            className="font-mono bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30"
                          >
                            {group.leader.badgeNoOriginal}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {hasAssistant ? (
                          <div className="flex flex-col">
                            <span className="font-medium text-foreground text-sm">
                              {group.assistantLeader?.fullName}
                            </span>
                            {group.assistantLeader?.badgeNoOriginal && (
                              <span className="text-xs text-muted-foreground font-mono">
                                ব্যাজ: {group.assistantLeader.badgeNoOriginal}
                              </span>
                            )}
                          </div>
                        ) : (
                          <Badge
                            variant="destructive"
                            className="bg-destructive/15 text-destructive border-destructive/20 gap-1 hover:bg-destructive/20"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            নির্ধারিত হয়নি
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant="secondary" className="font-mono">
                          {group.memberCount} জন
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <code className="text-xs bg-muted px-2 py-0.5 rounded text-foreground font-mono">
                          {group.computedExportSlug}
                        </code>
                        {group.exportSlugOverride && (
                          <span className="ml-1 text-[10px] text-primary font-medium">
                            (কাস্টম)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {hasAssistant ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            প্রস্তুত
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 font-medium">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            অসম্পূর্ণ
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/groups/${group.id}`}>
                          <Button size="sm" variant="outline" className="gap-1.5">
                            <span>রোস্টার পরিচালনা</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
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
