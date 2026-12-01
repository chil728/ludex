"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import { QrCode } from "@/components/ui/qr-code";
import { cn } from "@/lib/utils";

export interface PairingCardProps {
  room?: string;
  host?: string;
  port?: string;
  qrSize?: number;
  showUrl?: boolean;
  showCopy?: boolean;
  radius?: number;
  className?: string;
}

export function PairingCard({
  room = "A7K2",
  host = "192.168.1.42",
  port = "8443",
  qrSize = 120,
  showUrl = true,
  showCopy = true,
  radius = 12,
  className,
}: PairingCardProps) {
  const [copied, setCopied] = React.useState(false);
  const code = room.trim() || "LOCAL";
  const url = `https://${host.trim() || "192.168.1.42"}:${port.trim() || "8443"}/c/${code}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      style={{ borderRadius: `${radius}px` }}
      className={cn(
        "flex w-full max-w-[360px] flex-col gap-4 border border-border bg-card p-5",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-foreground">Room {code}</span>
        {showCopy && (
          <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
            <MaterialIcon name={copied ? "check" : "content-copy-outline"} size={14} />
            <span>{copied ? "Copied" : "Copy URL"}</span>
          </Button>
        )}
      </div>

      <div className="flex items-center gap-4">
        <div
          style={{ width: qrSize, height: qrSize }}
          className="flex shrink-0 items-center justify-center rounded-[8px] border border-border bg-[#FFFFFF] p-2"
        >
          <QrCode
            value={url}
            size={Math.max(64, qrSize - 16)}
            level="M"
            label={`Pairing QR for ${url}`}
            className="size-full"
          />
        </div>
        {showUrl && (
          <span className="font-mono text-xs break-all text-muted-foreground">
            {url}
          </span>
        )}
      </div>
    </div>
  );
}
