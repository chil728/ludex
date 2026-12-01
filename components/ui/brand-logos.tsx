"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export type BrandLogoName =
  | "typescript"
  | "react"
  | "nextjs"
  | "tailwind"
  | "nodejs"
  | "socketio"
  | "motion"
  | "css"
  | "github"
  | "instagram";

export interface BrandLogoProps extends React.SVGProps<SVGSVGElement> {
  name: BrandLogoName;
  size?: number;
}

export function BrandLogo({
  name,
  size = 16,
  className,
  ...props
}: BrandLogoProps) {
  const shared = cn("inline-block shrink-0 align-middle", className);

  switch (name) {
    case "typescript":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <rect width="24" height="24" rx="4" fill="#3178C6" />
          <path
            d="M11.3 12.6H8.8V20H6.6v-7.4H4.1v-1.8h7.2v1.8Zm8.4 5.2c0 1.6-1.3 2.5-3.4 2.5-1.4 0-2.7-.4-3.5-1v-2c.8.6 2 1.1 3.2 1.1 1 0 1.5-.3 1.5-.9 0-.6-.5-.9-1.8-1.3-1.8-.6-2.9-1.4-2.9-3 0-1.6 1.3-2.6 3.3-2.6 1.2 0 2.3.3 3 .8v1.9c-.8-.5-1.8-.8-2.8-.8-.9 0-1.4.3-1.4.8 0 .6.4.8 1.6 1.2 2 .7 3.2 1.4 3.2 3.3Z"
            fill="#FFFFFF"
          />
        </svg>
      );

    case "react":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <circle cx="12" cy="12" r="2.1" fill="#61DAFB" />
          <g fill="none" stroke="#61DAFB" strokeWidth="1.35">
            <ellipse cx="12" cy="12" rx="10" ry="4.2" />
            <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(60 12 12)" />
            <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(120 12 12)" />
          </g>
        </svg>
      );

    case "nextjs":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <circle cx="12" cy="12" r="10.5" fill="currentColor" />
          <path
            d="M8.5 16.5V8.2l8.9 11.2M15.6 8.2v5.4"
            fill="none"
            stroke="var(--background)"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "tailwind":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <path
            d="M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.15 14.5 6 12 6ZM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.09 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.15 9.5 12 7 12Z"
            fill="#38BDF8"
          />
        </svg>
      );

    case "nodejs":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <path
            d="M12 2.2 20.5 7.1v9.8L12 21.8 3.5 16.9V7.1L12 2.2Z"
            fill="#5FA04E"
          />
          <path
            d="M12 7.2c-2.65 0-4.8 2.15-4.8 4.8s2.15 4.8 4.8 4.8 4.8-2.15 4.8-4.8-2.15-4.8-4.8-4.8Zm0 2.2a2.6 2.6 0 1 1 0 5.2 2.6 2.6 0 0 1 0-5.2Z"
            fill="#FFFFFF"
            fillOpacity="0.92"
          />
        </svg>
      );

    case "socketio":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <circle cx="12" cy="12" r="10.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M13.4 6.2 7.8 12.6h4.2l-1.4 5.2 5.6-6.4H12l1.4-5.2Z" fill="currentColor" />
        </svg>
      );

    case "motion":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <rect width="24" height="24" rx="5" fill="#F5D90A" />
          <path d="M5 17.5 9.2 6.5h2.6L9.4 13l4.6-6.5h2.8L12.6 17.5h-2.5l2.3-6.2-4.6 6.2H5Zm11.2 0 1.8-4.6h2.2l-1.8 4.6h-2.2Z" fill="#141415" />
        </svg>
      );

    case "css":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <path d="M4.2 3h15.6l-1.4 15.8L12 21l-6.4-2.2L4.2 3Z" fill="#264DE4" />
          <path d="M12 4.6v14.8l5.1-1.7 1.1-13.1H12Z" fill="#2965F1" />
          <path d="M7.6 8.2h8.8l-.2 2.1H7.8l-.2-2.1Zm.4 3.6h8l-.4 4.2-3.6 1.1-3.6-1.1-.2-2.2h2l.1 1 1.7.5 1.7-.5.2-1.4H8.1l-.1-1.6Z" fill="#FFFFFF" />
        </svg>
      );

    case "github":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <path
            fill="currentColor"
            d="M12 2C6.48 2 2 6.58 2 12.26c0 4.54 2.87 8.39 6.84 9.75.5.09.68-.22.68-.49 0-.24-.01-1.04-.01-1.88-2.78.62-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.07 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.84c.85 0 1.7.12 2.5.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.63 1.03 2.75 0 3.94-2.34 4.81-4.57 5.06.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.25 10.25 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"
          />
        </svg>
      );

    case "instagram":
      return (
        <svg viewBox="0 0 24 24" width={size} height={size} className={shared} aria-hidden="true" {...props}>
          <path
            fill="currentColor"
            d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2Zm-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6Zm9.65 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
          />
        </svg>
      );
  }
}
