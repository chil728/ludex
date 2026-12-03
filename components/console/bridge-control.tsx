"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ExternalLink,
  Gamepad2,
  Keyboard,
  Power,
  RefreshCw,
  Tv,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import type { BridgeMode, BridgeStatus } from "@/lib/socket-types";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;
const TV_GAMEPAD_FEATURE = 0x100;
const TV_STATUS = {
  connecting: "Connecting to the TV",
  needs_code: "Enter the code shown on the TV",
  pairing: "Checking the pairing code",
  connected: "Connected to the TV",
  reconnecting: "Reconnecting to the TV",
  error: "Could not connect to the TV",
};

export interface BridgeControlProps {
  roomCode: string;
}

export function BridgeControl({ roomCode }: BridgeControlProps) {
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<BridgeStatus | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [scope, setScope] = React.useState<"room" | "all">("room");
  const [tvSelected, setTvSelected] = React.useState(false);
  const [tvHost, setTvHost] = React.useState<string | null>(null);
  const [tvCode, setTvCode] = React.useState("");
  const [requestError, setRequestError] = React.useState<string | null>(null);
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

  const postBridge = async (request: object) => {
    setBusy(true);
    setRequestError(null);
    try {
      const res = await fetch("/api/bridge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const data = (await res.json()) as BridgeStatus | { error: string };
      if ("error" in data) {
        setRequestError(data.error);
        return false;
      }
      setStatus(data);
      return res.ok;
    } catch {
      setRequestError("The Ludex server did not respond. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const applyMode = (nextMode: Exclude<BridgeMode, "androidtv">, nextScope: "room" | "all" = scope) => {
    setTvSelected(false);
    setTvCode("");
    return postBridge({ mode: nextMode, room: nextScope === "all" ? "*" : cleanRoom });
  };

  const handleToggleScope = (nextScope: "room" | "all") => {
    setScope(nextScope);
    if (status && status.mode !== "off" && status.mode !== "androidtv") {
      void applyMode(status.mode, nextScope);
    }
  };

  const activeMode: BridgeMode = status?.mode ?? "off";
  const tv = status?.room === cleanRoom ? status.androidTv : null;
  const offeredFeatures = tv?.offeredFeatures;
  const showTv = tvSelected || activeMode === "androidtv";
  const isActive = activeMode === "androidtv" ? tv?.state === "connected" :
    activeMode !== "off" && Boolean(status?.running);
  const caps = status?.capabilities;
  const tvAddress = tvHost ?? tv?.host ?? "";
  const pendingTv = tv?.state === "connecting" || tv?.state === "pairing";
  const errorMessage = requestError || (showTv && tv?.message) || status?.lastError;

  React.useEffect(() => {
    if (!open || activeMode !== "androidtv" || busy) return;
    const timer = window.setInterval(() => void fetchStatus(), 800);
    return () => window.clearInterval(timer);
  }, [activeMode, busy, fetchStatus, open]);

  const buttonLabel =
    activeMode === "xbox"
      ? "Xbox 360"
      : activeMode === "kbm"
        ? "Key + Mouse"
        : activeMode === "androidtv"
          ? "Android TV"
          : "Input";

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant={isActive ? "secondary" : "outline"}
        size="sm"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Configure input output"
        className={cn(isActive && "border-primary text-foreground")}
      >
        {activeMode === "kbm" ? (
          <Keyboard className="size-3.5 text-primary" strokeWidth={1.5} />
        ) : activeMode === "androidtv" ? (
          <Tv className="size-3.5" strokeWidth={1.5} />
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
            className="absolute top-11 right-0 z-50 w-[340px] max-w-[calc(100vw-2rem)] rounded-[12px] border border-hairline-strong bg-card p-4 text-card-foreground"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">
                  Input bridge
                </span>
                <Keycap size="sm">{scope === "all" && !showTv ? "ALL" : cleanRoom}</Keycap>
              </div>

              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  onClick={() => void postBridge({ action: "check" })}
                  aria-label="Re-check dependencies"
                  title="Re-check dependencies"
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
              <div className="grid grid-cols-2 gap-1 rounded-[8px] border border-border bg-well p-1">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void applyMode("off")}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150",
                    activeMode === "off" && !showTv
                      ? "bg-card text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Power className="size-3.5" strokeWidth={1.5} />
                  <span>Off</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void applyMode("xbox")}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150",
                    activeMode === "xbox" && !showTv
                      ? "bg-primary text-primary-foreground"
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
                    activeMode === "kbm" && !showTv
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Keyboard className="size-3.5" strokeWidth={1.5} />
                  <span>Key + Mouse</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={showTv}
                  onClick={() => {
                    setTvSelected(true);
                    setRequestError(null);
                  }}
                  className={cn(
                    "inline-flex h-8 items-center justify-center gap-1.5 rounded-[6px] text-xs font-medium transition-colors duration-150",
                    showTv ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Tv className="size-3.5" strokeWidth={1.5} />
                  <span>Android TV</span>
                </button>
              </div>
            </div>

            {showTv ? (
              <div className="mt-4 space-y-3 border-t border-border pt-3">
                <form className="space-y-1" onSubmit={(event) => {
                  event.preventDefault();
                  setTvCode("");
                  void postBridge({ mode: "androidtv", room: cleanRoom, host: tvAddress.trim() });
                }}>
                  <label htmlFor="ludex-tv-address" className="block text-xs text-muted-foreground">TV IP address</label>
                  <div className="flex gap-2">
                    <input
                      id="ludex-tv-address"
                      autoComplete="off"
                      spellCheck={false}
                      value={tvAddress}
                      onChange={(event) => setTvHost(event.target.value)}
                      className="min-w-0 flex-1 rounded-[8px] border border-border bg-well px-2 font-mono text-xs"
                    />
                    <Button type="submit" size="sm" disabled={busy || pendingTv || !tvAddress.trim() || caps?.androidTvInstalled === false}>
                      {tv?.state === "connected" ? "Reconnect" : tv?.state === "needs_code" ? "Get new code" : "Connect TV"}
                    </Button>
                  </div>
                </form>
                {caps?.androidTvInstalled === false && (
                  <p className="text-xs text-muted-foreground">
                    Run <code className="break-words">python -m pip install -r server/requirements-android-tv.txt</code>, then re-check dependencies.
                  </p>
                )}
                {tv && (
                  <div role="status" className="space-y-1 text-xs text-muted-foreground">
                    <p>{TV_STATUS[tv.state]}</p>
                    {typeof offeredFeatures === "number" && (
                      <p className="flex flex-wrap justify-between gap-x-2">
                        <span>{offeredFeatures & TV_GAMEPAD_FEATURE ? "TV advertises gamepad input" : "Gamepad input unavailable"}</span>
                        <code className="font-mono tabular-nums">Configure 0x{offeredFeatures.toString(16).toUpperCase()}</code>
                      </p>
                    )}
                  </div>
                )}
                {activeMode === "androidtv" && status?.room !== cleanRoom && (
                  <p className="text-xs text-muted-foreground">The TV input is assigned to room {status?.room}.</p>
                )}
                {tv?.state === "needs_code" && (
                  <form className="space-y-1" onSubmit={(event) => {
                    event.preventDefault();
                    void postBridge({ action: "tv:code", room: cleanRoom, code: tvCode });
                    setTvCode("");
                  }}>
                    <label htmlFor="ludex-tv-code" className="block text-xs text-muted-foreground">Pairing code</label>
                    <div className="flex gap-2">
                      <input
                        id="ludex-tv-code"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        maxLength={6}
                        value={tvCode}
                        onChange={(event) => setTvCode(event.target.value.toUpperCase())}
                        className="min-w-0 flex-1 rounded-[8px] border border-border bg-well px-2 font-mono text-xs"
                      />
                      <Button type="submit" size="sm" disabled={busy || !/^[0-9A-F]{6}$/.test(tvCode)}>Pair TV</Button>
                    </div>
                  </form>
                )}
                <dl className="grid grid-cols-2 gap-x-2 gap-y-1 border-t border-border pt-3 text-xs">
                  <dt className="text-muted-foreground">D-pad or left stick</dt><dd>Navigate</dd>
                  <dt className="text-muted-foreground">A / Cross</dt><dd>Confirm</dd>
                  <dt className="text-muted-foreground">B / Circle</dt><dd>Back</dd>
                  <dt className="text-muted-foreground">Select / Share</dt><dd>Home</dd>
                  <dt className="text-muted-foreground">Start / Options</dt><dd>Play / pause</dd>
                </dl>
              </div>
            ) : (
            <>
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
            </div>

            {/* Mode Summary */}
            <div className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
              {activeMode === "xbox" ? (
                <span>
                  Emulates native XInput controllers for Steam, Xbox App, emulators, and browser Gamepad API games. Press F9 on PC anytime to pause or resume input.
                </span>
              ) : activeMode === "kbm" ? (
                <span>
                  LS sends WASD, RS or Touchpad moves the mouse, A presses Space, R2 clicks left, L2 clicks right, and L1/R1 scroll. Press F9 on PC anytime to pause and free the cursor.
                </span>
              ) : (
                <span>
                  Select Xbox 360 for native controller games and web games, or Key + Mouse for keyboard-only games like Minecraft Java.
                </span>
              )}
            </div>
            </>
            )}
            {errorMessage && (
              <p role="alert" className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-foreground">
                {errorMessage}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
