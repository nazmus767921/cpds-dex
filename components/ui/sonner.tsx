"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  ErrorOctagonIcon,
  SpinnerIcon,
} from "@/lib/icons";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group font-sans"
      icons={{
        success: (
          <CheckCircleIcon filled className="size-4 text-[var(--status-success-dot)]" />
        ),
        info: <InfoIcon filled className="size-4 text-[var(--status-info-dot)]" />,
        warning: (
          <WarningIcon filled className="size-4 text-[var(--status-warning-dot)]" />
        ),
        error: <ErrorOctagonIcon filled className="size-4 text-destructive" />,
        loading: <SpinnerIcon className="size-4 animate-spin text-primary" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-lg)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "cn-toast border border-border bg-popover text-popover-foreground shadow-lg rounded-lg text-[13px]",
          description: "text-muted-foreground text-xs",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
