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
import { useI18n } from "@/lib/i18n";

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
  const { t, locale } = useI18n();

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
      setError(`আবশ্যকীয় তথ্যগুলো মিলিয়ে নিন: ${missingRequired.map((f) => f.label_bn).join(", ")}`);
      return;
    }

    setIsValidating(true);
    setError(null);

    const res = await validateBatchMappingAction(batchId, mapping);
    setIsValidating(false);

    if (!res.success || !res.summary) {
      setError(res.error || "ডেটা যাচাইকরণ ব্যর্থ হয়েছে");
      return;
    }

    onValidated(res.summary, mapping);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <Card className="shadow-none border border-border">
        <CardHeader>
          <CardTitle>{t.imports.mappingStepTitle}</CardTitle>
          <CardDescription>
            {t.imports.mappingStepDesc}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>{locale === "en" ? "Error" : "ত্রুটি"}</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="border rounded-md overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-1/3">{t.imports.colRequiredField}</TableHead>
                  <TableHead className="w-1/4">{t.imports.colStatus}</TableHead>
                  <TableHead className="w-5/12">{t.imports.colFileColumn}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {TARGET_FIELD_DEFINITIONS.map((def) => {
                  const currentValue = mapping[def.field] || "__none__";
                  const isMapped = currentValue !== "__none__";

                  return (
                    <TableRow key={def.field}>
                      <TableCell className="font-medium">
                        <span>{locale === "en" ? def.label_en : def.label_bn}</span>
                      </TableCell>
                      <TableCell>
                        {def.required ? (
                          <Badge variant={isMapped ? "default" : "destructive"}>
                            {isMapped ? t.imports.statusMapped : t.imports.statusRequired}
                          </Badge>
                        ) : (
                          <Badge variant="outline">
                            {isMapped ? t.imports.statusMapped : t.imports.statusOptional}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <select
                          className="w-full h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          value={currentValue}
                          onChange={(e) => handleSelectChange(def.field, e.target.value)}
                        >
                          <option value="__none__">{t.imports.selectPlaceholder}</option>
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
              className="active:scale-[0.96] transition-transform"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              {locale === "en" ? "Previous" : "পূর্ববর্তী"}
            </Button>

            <Button
              type="button"
              disabled={isValidating || missingRequired.length > 0}
              onClick={handleValidate}
              className="active:scale-[0.96] transition-transform"
            >
              {isValidating ? t.imports.validatingState : (locale === "en" ? "Next: Preview & Results" : "পরবর্তী: প্রিভিউ ও ফলাফল")}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
