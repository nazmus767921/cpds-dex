"use client";

import Link from "next/link";
import { CheckCircle2, Users, FileSpreadsheet, PlusCircle } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface ImportResultsStepProps {
  committedRows: number;
  batchId: string;
  onReset: () => void;
}

export function ImportResultsStep({
  committedRows,
  batchId,
  onReset,
}: ImportResultsStepProps) {
  return (
    <div className="space-y-6 max-w-xl mx-auto py-8">
      <Card className="text-center">
        <CardHeader className="pb-4">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/50 flex items-center justify-center mb-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400" />
          </div>
          <CardTitle className="text-2xl">ইম্পোর্ট সফলভাবে সম্পন্ন হয়েছে!</CardTitle>
          <CardDescription>
            CSV ফাইল থেকে যাচাইকৃত আনসারদের তথ্য সফলভাবে ডাটাবেজে সংরক্ষণ করা হয়েছে।
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="p-4 rounded-lg bg-muted/50 border inline-block min-w-[200px]">
            <span className="text-xs text-muted-foreground uppercase tracking-wider block font-semibold mb-1">
              যুক্তকৃত মোট আনসার
            </span>
            <span className="text-4xl font-extrabold text-foreground tabular-nums">
              {committedRows}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/people"
              className={buttonVariants({ variant: "default", className: "w-full sm:w-auto" })}
            >
              <Users className="h-4 w-4 mr-2" />
              ব্যক্তি তালিকায় যান
            </Link>

            <Link
              href={`/imports/${batchId}`}
              className={buttonVariants({ variant: "outline", className: "w-full sm:w-auto" })}
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              ব্যাচ বিস্তারিত দেখুন
            </Link>

            <Button
              type="button"
              variant="ghost"
              onClick={onReset}
              className="w-full sm:w-auto"
            >
              <PlusCircle className="h-4 w-4 mr-2" />
              নতুন ইম্পোর্ট
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
