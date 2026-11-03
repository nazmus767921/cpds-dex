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

  // Sync internal state when prop changes from outside
  useEffect(() => {
    setCurrentVal(value ?? "");
  }, [value]);

  // Auto-focus and select text when entering edit mode
  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = currentVal.trim();
    const prevTrimmed = (value ?? "").trim();

    // If no change, just exit
    if (trimmed === prevTrimmed) {
      setIsEditing(false);
      return;
    }

    startTransition(async () => {
      const res = await updatePersonInlineFieldAction({
        personId,
        field,
        value: trimmed.length > 0 ? trimmed : null,
      });

      if (res.success) {
        toast.success("তথ্য সফলভাবে হালনাগাদ হয়েছে");
        setIsEditing(false);
        const savedVal = res.updatedValue ?? null;
        setCurrentVal(savedVal ?? "");
        onSuccess?.(savedVal);
      } else {
        toast.error(res.error || "সংরক্ষণ করতে ব্যর্থ হয়েছে");
        setCurrentVal(value ?? "");
        setIsEditing(false);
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
    }
  };

  if (!canEdit) {
    return (
      <span className={className}>
        {renderValue ? renderValue(value) : value || placeholder}
      </span>
    );
  }

  if (isEditing) {
    return (
      <div className="relative inline-flex items-center w-full min-w-[70px]">
        <Input
          ref={inputRef}
          type="text"
          value={currentVal}
          disabled={isPending}
          onChange={(e) => setCurrentVal(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className={cn(
            "h-7 text-xs px-2 py-0 border-primary shadow-xs focus-visible:ring-1 bg-background text-foreground",
            align === "center" && "text-center",
            align === "right" && "text-right",
            inputClassName
          )}
        />
        {isPending && (
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none">
            <Loader2 className="size-3 animate-spin text-primary" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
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
        "group/inline-cell relative rounded px-1.5 py-0.5 cursor-pointer transition-colors duration-150",
        "hover:bg-muted/80 hover:ring-1 hover:ring-border/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        align === "center" && "text-center",
        align === "right" && "text-right",
        className
      )}
      title="সম্পাদনা করতে ক্লিক করুন"
    >
      <span className={cn(!value && "text-muted-foreground italic")}>
        {renderValue ? renderValue(value) : value || placeholder}
      </span>
      <Pencil className="size-2.5 text-muted-foreground/0 group-hover/inline-cell:text-muted-foreground/60 transition-opacity ml-1 inline-block -translate-y-0.5" />
    </div>
  );
}
