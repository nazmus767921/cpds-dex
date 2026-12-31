import * as React from "react";
import Link from "next/link";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
    icon?: LucideIcon;
  };
  secondaryAction?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
  children?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  secondaryAction,
  children,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex min-h-[180px] flex-col items-center justify-center rounded-lg border border-border bg-muted/20 p-6 text-center",
        className
      )}
    >
      {Icon && (
        <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground">
          <Icon className="size-4.5 stroke-[1.75]" aria-hidden="true" />
        </div>
      )}
      <h3 className="text-sm sm:text-base font-semibold text-foreground">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-sm text-xs sm:text-[13px] text-muted-foreground leading-relaxed text-pretty">
          {description}
        </p>
      )}
      {(action || secondaryAction || children) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {action &&
            (action.href ? (
              <Button
                render={<Link href={action.href} />}
                nativeButton={false}
                size="sm"
              >
                {action.icon && <action.icon className="size-3.5" aria-hidden="true" />}
                {action.label}
              </Button>
            ) : (
              <Button size="sm" onClick={action.onClick}>
                {action.icon && <action.icon className="size-3.5" aria-hidden="true" />}
                {action.label}
              </Button>
            ))}
          {secondaryAction &&
            (secondaryAction.href ? (
              <Button
                render={<Link href={secondaryAction.href} />}
                nativeButton={false}
                variant="outline"
                size="sm"
              >
                {secondaryAction.label}
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={secondaryAction.onClick}>
                {secondaryAction.label}
              </Button>
            ))}
          {children}
        </div>
      )}
    </div>
  );
}
