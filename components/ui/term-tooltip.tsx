"use client";

import * as React from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface TermTooltipProps {
  children: React.ReactNode;
  title?: string;
  description: string;
  className?: string;
  underline?: boolean;
}

export function TermTooltip({
  children,
  title,
  description,
  className,
  underline = true,
}: TermTooltipProps) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className={cn(
            "inline-flex cursor-help items-center outline-none focus-visible:rounded-[3px] focus-visible:ring-2 focus-visible:ring-ring",
            underline &&
              "underline decoration-dotted decoration-muted-foreground/60 underline-offset-4 transition-colors duration-150 hover:text-foreground hover:decoration-foreground/70",
            className
          )}
        >
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" align="center">
        {title && (
          <div className="mb-0.5 font-medium text-foreground">{title}</div>
        )}
        <p className="text-muted-foreground">{description}</p>
      </TooltipContent>
    </Tooltip>
  );
}
