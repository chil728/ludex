"use client";

import * as React from "react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

export interface QrCodeProps {
  value: string;
  size?: number;
  level?: "L" | "M" | "Q" | "H";
  label?: string;
  className?: string;
}

interface QrVectorData {
  count: number;
  path: string;
}

function buildQrVector(value: string, level: "L" | "M" | "Q" | "H"): QrVectorData {
  const safeValue = value.trim() || " ";
  const qr = QRCode.create(safeValue, { errorCorrectionLevel: level });
  const { size, data } = qr.modules;
  const segments: string[] = [];

  for (let row = 0; row < size; row++) {
    let col = 0;
    while (col < size) {
      if (data[row * size + col]) {
        const start = col;
        while (col < size && data[row * size + col]) {
          col++;
        }
        segments.push(`M${start},${row}h${col - start}v1h-${col - start}z`);
      } else {
        col++;
      }
    }
  }

  return { count: size, path: segments.join("") };
}

export function QrCode({
  value,
  size = 196,
  level = "M",
  label,
  className,
}: QrCodeProps) {
  const vector = React.useMemo(() => buildQrVector(value, level), [value, level]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${vector.count} ${vector.count}`}
      shapeRendering="crispEdges"
      role="img"
      aria-label={label ?? `QR code for ${value}`}
      className={cn("block text-[#171717]", className)}
    >
      <path d={vector.path} fill="currentColor" />
    </svg>
  );
}
