"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ImportUploadStep } from "./import-upload-step";
import { ImportMappingStep } from "./import-mapping-step";
import { ImportPreviewStep, type PreviewRowData } from "./import-preview-step";
import { ImportResultsStep } from "./import-results-step";
import type { ColumnMapping } from "@/domain/imports/column-mapper";
import type { BatchValidationSummary } from "@/domain/imports/row-validator";
import { getBatchRowsAction } from "../actions/import-actions";

type WizardStep = 1 | 2 | 3 | 4;

interface StepIndicator {
  step: WizardStep;
  label: string;
}

const STEPS: StepIndicator[] = [
  { step: 1, label: "ফাইল আপলোড" },
  { step: 2, label: "কলাম ম্যাপিং" },
  { step: 3, label: "প্রিভিউ ও যাচাই" },
  { step: 4, label: "সম্পন্ন" },
];

export function ImportWizard() {
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [filename, setFilename] = useState<string>("");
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

  const handleStaged = (data: {
    batchId: string;
    detectedMapping: ColumnMapping;
    unmappedHeaders: string[];
    missingRequiredFields: string[];
    filename: string;
  }) => {
    setBatchId(data.batchId);
    setMapping(data.detectedMapping);
    setFilename(data.filename);

    // Extract headers that were mapped or unmapped
    const allHeaders = Array.from(
      new Set([
        ...Object.values(data.detectedMapping).filter((v): v is string => Boolean(v)),
        ...data.unmappedHeaders,
      ])
    );
    setAvailableHeaders(allHeaders);
    setCurrentStep(2);
  };

  const handleValidated = async (summary: BatchValidationSummary, updatedMapping: ColumnMapping) => {
    setValidationSummary(summary);
    setMapping(updatedMapping);

    if (batchId) {
      const rowsRes = await getBatchRowsAction(batchId);
      if (rowsRes.success && rowsRes.rows) {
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
    setFilename("");
    setValidationSummary(null);
    setPreviewRows([]);
    setCommittedCount(0);
  };

  return (
    <div className="space-y-8">
      {/* Step Wizard Progress Bar */}
      <div className="flex items-center justify-between max-w-2xl mx-auto py-2">
        {STEPS.map((s, index) => {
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
                  {isDone ? <Check className="h-4 w-4" /> : s.step}
                </div>
                <span
                  className={`text-xs mt-1.5 font-medium ${
                    isCurrent ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {index < STEPS.length - 1 && (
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

      {/* Step Views */}
      {currentStep === 1 && <ImportUploadStep onStaged={handleStaged} />}

      {currentStep === 2 && batchId && (
        <ImportMappingStep
          batchId={batchId}
          initialMapping={mapping}
          availableHeaders={availableHeaders}
          onValidated={handleValidated}
          onBack={() => setCurrentStep(1)}
        />
      )}

      {currentStep === 3 && batchId && validationSummary && (
        <ImportPreviewStep
          batchId={batchId}
          summary={validationSummary}
          rows={previewRows}
          onCommitted={handleCommitted}
          onBack={() => setCurrentStep(2)}
          onCancelled={handleReset}
        />
      )}

      {currentStep === 4 && batchId && (
        <ImportResultsStep
          committedRows={committedCount}
          batchId={batchId}
          onReset={handleReset}
        />
      )}
    </div>
  );
}
