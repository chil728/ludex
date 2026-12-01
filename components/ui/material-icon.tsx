"use client";

import * as React from "react";
import { MATERIAL_SYMBOL_PATHS, type MaterialSymbolName } from "@/lib/material-symbols";
import { cn } from "@/lib/utils";

export interface MaterialIconProps extends React.SVGProps<SVGSVGElement> {
  name: MaterialSymbolName;
  size?: number;
}

export function MaterialIcon({
  name,
  size = 18,
  className,
  ...props
}: MaterialIconProps) {
  const body = MATERIAL_SYMBOL_PATHS[name];

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden={props["aria-label"] ? undefined : true}
      focusable="false"
      className={cn("inline-block shrink-0 align-middle", className)}
      dangerouslySetInnerHTML={{ __html: body }}
      {...props}
    />
  );
}
