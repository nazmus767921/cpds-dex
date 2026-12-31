import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[4px] px-1.5 py-0.5 text-[11px] font-medium leading-[1.45] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground border border-transparent",
        secondary:
          "bg-secondary text-secondary-foreground border border-border/60",
        destructive:
          "bg-[var(--status-danger-bg)] text-[var(--status-danger)] border border-[var(--status-danger-border)]",
        warning:
          "bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--status-warning-border)]",
        success:
          "bg-[var(--status-success-bg)] text-[var(--status-success)] border border-[var(--status-success-border)]",
        info:
          "bg-[var(--status-info-bg)] text-[var(--status-info)] border border-[var(--status-info-border)]",
        outline:
          "border border-border bg-card text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
