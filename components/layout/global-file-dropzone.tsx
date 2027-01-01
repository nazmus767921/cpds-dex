"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

import { setPendingImportFile } from "@/features/imports/lib/pending-import-file";
import { UploadCloudIcon } from "@/lib/icons";

export function GlobalFileDropzone() {
  const router = useRouter();
  const pathname = usePathname();
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    let dragCounter = 0;

    const handleDragEnter = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer?.types.includes("Files")) {
        dragCounter++;
        setIsDragging(true);
      }
    };

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = "copy";
      }
    };

    const handleDragLeave = (e: DragEvent) => {
      e.preventDefault();
      dragCounter--;
      if (dragCounter <= 0) {
        dragCounter = 0;
        setIsDragging(false);
      }
    };

    const handleDrop = (e: DragEvent) => {
      const alreadyHandled = e.defaultPrevented;
      e.preventDefault();
      dragCounter = 0;
      setIsDragging(false);

      if (alreadyHandled) return;

      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        const file = files[0];
        const ext = file.name.split(".").pop()?.toLowerCase();
        if (ext === "csv" || ext === "xlsx" || ext === "xls") {
          setPendingImportFile(file);
          if (pathname !== "/imports/new") {
            router.push("/imports/new");
          }
        }
      }
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, [router, pathname]);

  if (!isDragging) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/95 border-2 border-dashed border-primary pointer-events-none select-none">
      <div className="bg-card border border-border p-6 rounded-lg shadow-lg flex flex-col items-center gap-3 text-center max-w-sm">
        <div className="size-11 rounded-lg bg-muted border border-border text-primary flex items-center justify-center">
          <UploadCloudIcon className="size-5" aria-hidden="true" />
        </div>
        <h3 className="font-semibold text-base text-foreground">
          ফাইল ড্রপ করে ইম্পোর্ট করুন
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          CSV অথবা Excel ফাইল ছেড়ে দিলে স্বয়ংক্রিয়ভাবে ইম্পোর্ট উইজার্ড চালু হবে
        </p>
      </div>
    </div>
  );
}
