"use client";

import { useState } from "react";
import { toast } from "sonner";

import { ImportUploadStep } from "./import-upload-step";
import { ImportMappingStep } from "./import-mapping-step";
import { ImportPreviewStep, type PreviewRowData } from "./import-preview-step";
import { ImportResultsStep } from "./import-results-step";
import type { ColumnMapping } from "@/domain/imports/column-mapper";
import type { BatchValidationSummary } from "@/domain/imports/row-validator";
import {
  getBatchRowsAction,
  validateBatchMappingAction,
} from "../actions/import-actions";
import { CheckIcon, SpinnerIcon } from "@/lib/icons";
import { useI18n } from "@/lib/i18n";

type WizardStep = 1 | 2 | 3 | 4;

interface StepIndicator {
  step: WizardStep;
  label: string;
}

export function ImportWizard() {
  const { t } = useI18n();
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);

  const steps: StepIndicator[] = [
    { step: 1, label: t.imports.step1 },
    { step: 2, label: t.imports.step2 },
    { step: 3, label: t.imports.step3 },
    { step: 4, label: t.imports.step4 },
  ];
  const [batchId, setBatchId] = useState<string | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    name: null,
    ansar_id: null,
    code_no: null,
    phone: null,
    badge_no_original: null,
    father_name: null,
    mother_name: null,
    designation_name: null,
  });
  const [availableHeaders, setAvailableHeaders] = useState<string[]>([]);
  const [validationSummary, setValidationSummary] = useState<BatchValidationSummary | null>(null);
  const [previewRows, setPreviewRows] = useState<PreviewRowData[]>([]);
  const [committedCount, setCommittedCount] = useState<number>(0);
  const [isAutoValidating, setIsAutoValidating] = useState(false);

  const handleStaged = async (data: {
    batchId: string;
    detectedMapping: ColumnMapping;
    unmappedHeaders: string[];
    missingRequiredFields: string[];
    filename: string;
  }) => {
    setBatchId(data.batchId);
    setMapping(data.detectedMapping);

    // Extract headers that were mapped or unmapped
    const allHeaders = Array.from(
      new Set([
        ...Object.values(data.detectedMapping).filter((v): v is string => Boolean(v)),
        ...data.unmappedHeaders,
      ])
    );
    setAvailableHeaders(allHeaders);

    // P-4: If all required fields (name, ansar_id) were auto-mapped, skip directly to step 3
    const hasRequiredFields = data.missingRequiredFields.length === 0;

    if (hasRequiredFields) {
      setIsAutoValidating(true);
      try {
        const res = await validateBatchMappingAction(
          data.batchId,
          data.detectedMapping
        );
        if (res.success && res.summary) {
          await handleValidated(res.summary, data.detectedMapping, data.batchId);
          setIsAutoValidating(false);
          return;
        }
      } catch {
        // Fall back to mapping step if automatic validation fails
      }
      setIsAutoValidating(false);
    }

    setCurrentStep(2);
  };

  const handleValidated = async (
    summary: BatchValidationSummary,
    updatedMapping: ColumnMapping,
    explicitBatchId?: string
  ) => {
    setValidationSummary(summary);
    setMapping(updatedMapping);

    const activeBatchId = explicitBatchId || batchId;
    if (activeBatchId) {
      let rowsRes: Awaited<ReturnType<typeof getBatchRowsAction>> | null = null;
      try {
        rowsRes = await getBatchRowsAction(activeBatchId);
      } catch (err) {
        console.error("Failed to load batch rows:", err);
        toast.error("প্রিভিউ তথ্য লোড করার সময় ত্রুটি হয়েছে");
      }
      if (rowsRes && rowsRes.success && rowsRes.rows) {
        setPreviewRows(
          (rowsRes.rows as Array<{
            id: string;
            rowNumber: number;
            mappedPayload: PreviewRowData["mappedPayload"];
            validationState: PreviewRowData["validationState"];
            issues: PreviewRowData["issues"];
            resolutionAction: string;
          }>).map((r) => ({
            id: r.id,
            rowNumber: r.rowNumber,
            mappedPayload: r.mappedPayload,
            validationState: r.validationState,
            issues: r.issues,
            resolutionAction: r.resolutionAction,
          }))
        );
      }
    }

    setCurrentStep(3);
  };

  const handleCommitted = (count: number) => {
    setCommittedCount(count);
    setCurrentStep(4);
  };

  const handleReset = () => {
    setCurrentStep(1);
    setBatchId(null);
    setValidationSummary(null);
    setPreviewRows([]);
    setCommittedCount(0);
    setIsAutoValidating(false);
  };

  return (
    <div className="space-y-8">
      {/* Step Wizard Progress Bar */}
      <div className="flex items-center justify-between max-w-2xl mx-auto py-2">
        {steps.map((s, index) => {
          const isDone = currentStep > s.step;
          const isCurrent = currentStep === s.step;

          return (
            <div key={s.step} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-sm transition-colors ${
                    isDone
                      ? "bg-primary text-primary-foreground"
                      : isCurrent
                      ? "bg-primary/20 text-primary border-2 border-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isDone ? <CheckIcon className="h-4 w-4" /> : s.step}
                </div>
                <span
                  className={`text-xs mt-1.5 font-medium ${
                    isCurrent ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`h-0.5 w-12 sm:w-20 mx-2 mb-4 transition-colors ${
                    isDone ? "bg-primary" : "bg-muted"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {isAutoValidating && (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <SpinnerIcon className="h-8 w-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-muted-foreground">
            {t.imports.autoValidatingMsg}
          </p>
        </div>
      )}

      {/* Step Views */}
      {!isAutoValidating && currentStep === 1 && (
        <ImportUploadStep onStaged={handleStaged} />
      )}

      {!isAutoValidating && currentStep === 2 && batchId && (
        <ImportMappingStep
          batchId={batchId}
          initialMapping={mapping}
          availableHeaders={availableHeaders}
          onValidated={handleValidated}
          onBack={() => setCurrentStep(1)}
        />
      )}

      {!isAutoValidating && currentStep === 3 && batchId && validationSummary && (
        <ImportPreviewStep
          batchId={batchId}
          summary={validationSummary}
          rows={previewRows}
          onCommitted={handleCommitted}
          onBack={() => setCurrentStep(2)}
          onCancelled={handleReset}
        />
      )}

      {!isAutoValidating && currentStep === 4 && batchId && (
        <ImportResultsStep
          committedRows={committedCount}
          batchId={batchId}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
