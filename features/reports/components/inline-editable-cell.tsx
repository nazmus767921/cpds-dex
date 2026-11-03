"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Pencil } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  updatePersonInlineFieldAction,
  type InlineEditableField,
} from "@/features/people/actions/inline-update-action";

interface InlineEditableCellProps {
  personId: string;
  field: InlineEditableField;
  value: string | null;
  canEdit?: boolean;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  align?: "left" | "center" | "right";
  onSuccess?: (newValue: string | null) => void;
  renderValue?: (value: string | null) => React.ReactNode;
}

export function InlineEditableCell({
  personId,
  field,
  value,
  canEdit = false,
  className,
  inputClassName,
  placeholder = "—",
  align = "left",
  onSuccess,
  renderValue,
}: InlineEditableCellProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [currentVal, setCurrentVal] = useState<string>(value ?? "");
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const isSavingRef = useRef(false);

  // Sync internal state when prop changes from outside
  useEffect(() => {
    if (!isEditing) {
      setCurrentVal(value ?? "");
    }
  }, [value, isEditing]);

  // Auto-focus and select text when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    if (isSavingRef.current) return;
    const trimmed = currentVal.trim();
    const prevTrimmed = (value ?? "").trim();

    setIsEditing(false);

    // If no change, just exit
    if (trimmed === prevTrimmed) {
      return;
    }

    isSavingRef.current = true;
    startTransition(async () => {
      try {
        const res = await updatePersonInlineFieldAction({
          personId,
          field,
          value: trimmed.length > 0 ? trimmed : null,
        });

        if (res.success) {
          const savedVal = res.updatedValue ?? null;
          setCurrentVal(savedVal ?? "");
          onSuccess?.(savedVal);
        } else {
          toast.error(res.error || "সংরক্ষণ করতে ব্যর্থ হয়েছে");
          setCurrentVal(value ?? "");
        }
      } finally {
        isSavingRef.current = false;
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      e.preventDefault();
      setCurrentVal(value ?? "");
      setIsEditing(false);
    } else if (e.key === "Tab") {
      e.preventDefault();
      handleSave();

      const direction = e.shiftKey ? -1 : 1;
      const currentWrapper = inputRef.current?.closest(
        "[data-inline-cell-wrapper]"
      );
      const table = inputRef.current?.closest("table");
      if (table && currentWrapper) {
        const allWrappers = Array.from(
          table.querySelectorAll<HTMLElement>("[data-inline-cell-wrapper]")
        );
        const currentIndex = allWrappers.indexOf(currentWrapper as HTMLElement);
        const targetIndex = currentIndex + direction;
        if (targetIndex >= 0 && targetIndex < allWrappers.length) {
          const targetWrapper = allWrappers[targetIndex];
          requestAnimationFrame(() => {
            const trigger =
              targetWrapper.querySelector<HTMLElement>(
                "[data-inline-editable='true']"
              ) || targetWrapper;
            trigger.click();
          });
        }
      }
    }
  };

  if (!canEdit) {
    return (
      <span className={cn("inline-flex items-center h-7 text-xs", className)}>
        {renderValue ? renderValue(value) : value || placeholder}
      </span>
    );
  }

  if (isEditing) {
    return (
      <div
        data-inline-cell-wrapper="true"
        className="relative flex items-center h-7 w-full min-w-0"
      >
        <Input
          ref={inputRef}
          type="text"
          value={currentVal}
          disabled={isPending}
          onChange={(e) => setCurrentVal(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-7 text-xs px-2 py-0 border-primary shadow-2xs ring-1 ring-primary/40 focus-visible:ring-1 focus-visible:ring-primary bg-background text-foreground w-full min-w-0 font-inherit",
            align === "center" && "text-center",
            align === "right" && "text-right",
            inputClassName
          )}
        />
        {isPending && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
            <Loader2 className="size-3 animate-spin text-primary" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-inline-cell-wrapper="true"
      data-inline-editable="true"
      role="button"
      tabIndex={0}
      onClick={() => setIsEditing(true)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          setIsEditing(true);
        }
      }}
      className={cn(
        "group/inline-cell relative flex items-center h-7 w-full min-w-0 rounded border border-transparent px-2 text-xs cursor-pointer select-none transition-colors duration-150",
        "hover:bg-muted/80 hover:border-border/80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary",
        align === "center" && "justify-center text-center",
        align === "right" && "justify-end text-right",
        align === "left" && "justify-start text-left",
        className
      )}
      title="সম্পাদনা করতে ক্লিক করুন"
    >
      <span
        className={cn(
          "truncate min-w-0",
          !currentVal && "text-muted-foreground italic"
        )}
      >
        {renderValue ? renderValue(currentVal) : currentVal || placeholder}
      </span>
      {isPending ? (
        <Loader2 className="size-2.5 shrink-0 animate-spin text-primary ml-1.5" />
      ) : (
        <Pencil className="size-2.5 shrink-0 text-muted-foreground/0 group-hover/inline-cell:text-muted-foreground/60 transition-opacity ml-1.5" />
      )}
    </div>
  );
}
