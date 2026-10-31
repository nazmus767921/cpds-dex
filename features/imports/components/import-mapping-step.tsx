"use client";

import { useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  TARGET_FIELD_DEFINITIONS,
  type ColumnMapping,
  type TargetPersonField,
} from "@/domain/imports/column-mapper";
import { validateBatchMappingAction } from "../actions/import-actions";
import type { BatchValidationSummary } from "@/domain/imports/row-validator";

interface ImportMappingStepProps {
  batchId: string;
  initialMapping: ColumnMapping;
  availableHeaders: string[];
  onValidated: (summary: BatchValidationSummary, mapping: ColumnMapping) => void;
  onBack: () => void;
}

export function ImportMappingStep({
  batchId,
  initialMapping,
  availableHeaders,
  onValidated,
  onBack,
}: ImportMappingStepProps) {
  const [mapping, setMapping] = useState<ColumnMapping>({ ...initialMapping });
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectChange = (field: TargetPersonField, selectedHeader: string) => {
    setMapping((prev) => ({
      ...prev,
      [field]: selectedHeader === "__none__" ? null : selectedHeader,
    }));
  };

  const missingRequired = TARGET_FIELD_DEFINITIONS.filter(
    (def) => def.required && !mapping[def.field]
  );

  const handleValidate = async () => {
    if (missingRequired.length > 0) {
      setError(`আবশ্যকীয় ফিল্ডসমূহ পূরণ করুন: ${missingRequired.map((f) => f.label_bn).join(", ")}`);
      return;
    }

    setIsValidating(true);
    setError(null);

    const res = await validateBatchMappingAction(batchId, mapping);
    setIsValidating(false);

    if (!res.success || !res.summary) {
      setError(res.error || "ডেটা যাচাইকরণ ব্যর্থ হয়েছে");
      return;
    }

    onValidated(res.summary, mapping);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>কলাম ম্যাপিং নির্ধারণ করুন</CardTitle>
          <CardDescription>
            CSV ফাইলের কোন কলামটি ডেটাবেজের কোন তথ্যের সাথে যুক্ত হবে তা মিলিয়ে নিন। নাম ও আনসার আইডি কলাম নির্বাচন করা বাধ্যতামূলক।
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>ত্রুটি</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/3">সিস্টেম ফিল্ড</TableHead>
                  <TableHead className="w-1/4">অবস্থা</TableHead>
                  <TableHead className="w-5/12">CSV ফাইলের কলাম</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TARGET_FIELD_DEFINITIONS.map((def) => {
                  const currentValue = mapping[def.field] || "__none__";
                  const isMapped = currentValue !== "__none__";

                  return (
                    <TableRow key={def.field}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{def.label_bn}</span>
                          <span className="text-xs text-muted-foreground">{def.label_en}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {def.required ? (
                          <Badge variant={isMapped ? "default" : "destructive"}>
                            {isMapped ? "ম্যাপ করা হয়েছে" : "বাধ্যতামূলক"}
                          </Badge>
                        ) : (
                          <Badge variant="outline">
                            {isMapped ? "ম্যাপ করা হয়েছে" : "ঐচ্ছিক"}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <select
                          className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          value={currentValue}
                          onChange={(e) => handleSelectChange(def.field, e.target.value)}
                        >
                          <option value="__none__">-- নির্বাচন করুন --</option>
                          {availableHeaders.map((header) => (
                            <option key={header} value={header}>
                              {header}
                            </option>
                          ))}
                        </select>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              disabled={isValidating}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              পূর্ববর্তী
            </Button>

            <Button
              type="button"
              disabled={isValidating || missingRequired.length > 0}
              onClick={handleValidate}
            >
              {isValidating ? "যাচাই করা হচ্ছে..." : "পরবর্তী: প্রিভিউ ও ফলাফল"}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
