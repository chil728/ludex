"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ExternalLink,
  Gamepad2,
  Keyboard,
  Power,
  RefreshCw,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import type { BridgeMode, BridgeStatus } from "@/lib/socket-types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

export interface BridgeControlProps {
  roomCode: string;
}

export function BridgeControl({ roomCode }: BridgeControlProps) {
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<BridgeStatus | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [scope, setScope] = React.useState<"room" | "all">("room");
  const containerRef = React.useRef<HTMLDivElement | null>(null);

  const cleanRoom = roomCode.trim().toUpperCase() || "LOCAL";

  const fetchStatus = React.useCallback(async (refresh = false) => {
    try {
      const res = await fetch(refresh ? "/api/bridge?refresh=1" : "/api/bridge", {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as BridgeStatus;
      setStatus(data);
    } catch {
      // Keep previous status
    }
  }, []);

  React.useEffect(() => {
    void fetchStatus(false);
  }, [fetchStatus]);

  React.useEffect(() => {
    if (!open) return;
    void fetchStatus(false);

    const onPointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, fetchStatus]);

  const applyMode = async (nextMode: BridgeMode, nextScope: "room" | "all" = scope) => {
    setBusy(true);
    try {
      const res = await fetch("/api/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: nextMode,
          room: nextScope === "all" ? "*" : cleanRoom,
        }),
      });
      const data = (await res.json()) as BridgeStatus;
      setStatus(data);
    } catch {
      // Ignore network error
    } finally {
      setBusy(false);
    }
  };

  const handleRecheck = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check" }),
      });
      if (res.ok) {
        const data = (await res.json()) as BridgeStatus;
        setStatus(data);
      }
    } catch {
      // Ignore error
    } finally {
      setBusy(false);
    }
  };

  const handleToggleScope = (nextScope: "room" | "all") => {
    setScope(nextScope);
    if (status && status.mode !== "off") {
      void applyMode(status.mode, nextScope);
    }
  };

  const activeMode: BridgeMode = status?.mode ?? "off";
  const isActive = activeMode !== "off" && Boolean(status?.running);
  const caps = status?.capabilities;
  const isMac = caps?.platform === "darwin";
  const isWindows = !caps?.platform || caps.platform === "win32";
  const panelTitle = isMac
    ? "macOS input bridge"
    : isWindows
      ? "Windows input bridge"
      : "PC input bridge";

  const buttonLabel =
    activeMode === "xbox"
      ? "Xbox 360"
      : activeMode === "kbm"
        ? "Key + Mouse"
        : "PC Input";

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant={isActive ? "secondary" : "outline"}
        size="sm"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Configure OS input bridge"
        className={cn(isActive && "border-primary text-foreground")}
      >
        {activeMode === "kbm" ? (
          <Keyboard className="size-3.5 text-primary" strokeWidth={1.5} />
        ) : (
          <Gamepad2
            className={cn("size-3.5", isActive ? "text-primary" : "text-muted-foreground")}
            strokeWidth={1.5}
          />
        )}
        <span>{buttonLabel}</span>
      </Button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16, ease: EASE }}
            className="absolute top-11 right-0 z-50 w-[340px] rounded-[12px] border border-hairline-strong bg-card p-4 text-card-foreground"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  {panelTitle}
                </span>
                <Keycap size="sm">{scope === "all" ? "ALL" : cleanRoom}</Keycap>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  onClick={() => void handleRecheck()}
                  aria-label="Re-check drivers"
                  title="Re-check drivers"
                >
                  <RefreshCw className="size-3.5" strokeWidth={1.5} />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setOpen(false)}
                  aria-label="Close input bridge panel"
                >
                  <X className="size-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>

            {/* Mode Selector */}
            <div className="mt-3 space-y-2">
              <div className="text-xs text-muted-foreground">Output mode</div>
              <div className="grid grid-cols-3 gap-1.5 rounded-[8px] border border-border bg-well p-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void applyMode("off")}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150",
                    activeMode === "off"
                      ? "bg-card text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Power className="size-3.5" strokeWidth={1.5} />
                  <span>Off</span>
                </button>
                <button
                  type="button"
                  disabled={busy || isMac}
                  title={isMac ? "Virtual Xbox 360 driver requires Windows (ViGEmBus)" : undefined}
                  onClick={() => void applyMode("xbox")}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150",
                    activeMode === "xbox"
                      ? "bg-primary text-primary-foreground"
                      : isMac
                        ? "cursor-not-allowed text-text-tertiary opacity-50"
                        : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Gamepad2 className="size-3.5" strokeWidth={1.5} />
                  <span>Xbox 360</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void applyMode("kbm")}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150",
                    activeMode === "kbm"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Keyboard className="size-3.5" strokeWidth={1.5} />
                  <span>Key + Mouse</span>
                </button>
              </div>
            </div>

            {/* Room Scope */}
            <div className="mt-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">Listen scope</span>
              <div className="inline-flex rounded-[8px] border border-border bg-well p-0.5">
                <button
                  type="button"
                  onClick={() => handleToggleScope("room")}
                  className={cn(
                    "h-6 rounded-[6px] px-2 font-mono text-[11px] transition-colors duration-150",
                    scope === "room"
                      ? "bg-card text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cleanRoom}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleScope("all")}
                  className={cn(
                    "h-6 rounded-[6px] px-2 text-[11px] transition-colors duration-150",
                    scope === "all"
                      ? "bg-card text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  All rooms
                </button>
              </div>
            </div>

            {/* Driver & Runtime Readiness */}
            <div className="mt-3 space-y-1.5 rounded-[8px] border border-border bg-well p-3 text-xs">
              {isMac ? (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">macOS Key + Mouse</span>
                    <span className="font-mono text-foreground">
                      {caps?.kbmReady ? "Ready" : "Unavailable"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Accessibility permission</span>
                    <span
                      className={cn(
                        "font-mono",
                        caps?.accessibilityTrusted ? "text-foreground" : "text-primary"
                      )}
                    >
                      {caps?.accessibilityTrusted ? "Granted" : "Required"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Xbox 360 (ViGEmBus)</span>
                    <span className="font-mono text-text-tertiary">Windows only</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Xbox 360 driver (ViGEmBus)</span>
                    {caps?.vigemReady ? (
                      <span className="font-mono text-foreground">Ready</span>
                    ) : (
                      <a
                        href="https://github.com/nefarius/ViGEmBus/releases/latest"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        <span>Install driver</span>
                        <ExternalLink className="size-3" strokeWidth={1.5} />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Python vgamepad</span>
                    <span className="font-mono text-foreground">
                      {caps?.vgamepadInstalled ? "Installed" : "Missing"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Windows SendInput</span>
                    <span className="font-mono text-foreground">
                      {caps?.kbmReady ? "Ready" : "Unavailable"}
                    </span>
                  </div>
                </>
              )}
            </div>

            {isMac && caps?.accessibilityTrusted === false && (
              <p className="mt-3 rounded-[8px] border border-hairline-strong bg-well px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                Allow Terminal (or your IDE) under System Settings -&gt; Privacy &amp; Security -&gt; Accessibility so macOS accepts keyboard and mouse input, then click Re-check.
              </p>
            )}

            {status?.lastError && (
              <p className="mt-3 rounded-[8px] border border-hairline-strong bg-well px-3 py-2 text-xs leading-relaxed text-muted-foreground">
                {status.lastError}
              </p>
            )}

            {/* Mode Summary */}
            <div className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
              {activeMode === "xbox" ? (
                <span>
                  Emulates native XInput controllers for Steam, Xbox App, emulators, and browser Gamepad API games. Press F9 on PC anytime to pause or resume input.
                </span>
              ) : activeMode === "kbm" ? (
                <span>
                  LS sends WASD, RS or Touchpad moves the mouse, A presses Space, R2 clicks left, L2 clicks right, and L1/R1 scroll. Press F9 anytime to pause and free the cursor.
                </span>
              ) : isMac ? (
                <span>
                  Select Key + Mouse to drive macOS games and browser games with native CoreGraphics input (no extra Python packages required).
                </span>
              ) : (
                <span>
                  Select Xbox 360 for native controller games and web games, or Key + Mouse for keyboard-only games like Minecraft Java.
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
