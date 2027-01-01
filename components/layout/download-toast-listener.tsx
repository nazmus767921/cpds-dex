"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FileCheckIcon, FolderOpenIcon, ExternalLinkIcon } from "@/lib/icons";

export function DesktopDownloadListener() {
  useEffect(() => {
    if (typeof window === "undefined" || !window.cpdsDesktop) return;

    const cleanup = window.cpdsDesktop.onDownloadCompleted((data) => {
      const { fileName, savedPath } = data;

      toast.success(
        <div className="flex flex-col gap-1.5 w-full">
          <div className="font-semibold text-xs sm:text-sm flex items-center gap-1.5 text-foreground">
            <FileCheckIcon className="size-4 text-[var(--status-success)] shrink-0" />
            <span className="truncate">{fileName} সংরক্ষিত হয়েছে</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
            <Button
              size="xs"
              variant="outline"
              className="gap-1.5 h-7 text-xs font-medium cursor-pointer"
              onClick={() => {
                void window.cpdsDesktop?.openPath(savedPath);
              }}
            >
              <ExternalLinkIcon className="size-3" />
              <span>ফাইল খুলুন</span>
            </Button>
            <Button
              size="xs"
              variant="ghost"
              className="gap-1.5 h-7 text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
              onClick={() => {
                void window.cpdsDesktop?.showItemInFolder(savedPath);
              }}
            >
              <FolderOpenIcon className="size-3" />
              <span>ফোল্ডারে দেখুন</span>
            </Button>
          </div>
        </div>,
        {
          duration: 10000,
        }
      );
    });

    return cleanup;
  }, []);

  return null;
}
