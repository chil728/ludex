"use client";

import * as React from "react";
import { io, type Socket } from "socket.io-client";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import {
  Activity,
  ChevronDown,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Monitor,
  Moon,
  RefreshCw,
  RotateCw,
  Sun,
  Wifi,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import {
  AnalogStick,
  AnalogTrigger,
  Dpad,
  FaceCluster,
  ShoulderBumper,
  Touchpad,
} from "@/components/controller";
import type { DpadDirection } from "@/components/controller/buttons/dpad";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import {
  getOrientedDimensions,
  type DeckProfile,
  type DeckWidget,
  type StarterTemplateId,
} from "@/lib/profile-types";
import type {
  CtrlProfilePayload,
  SlotAssignPayload,
  SlotId,
} from "@/lib/socket-types";
import {
  buildClientStarterWidgets,
  buildFallbackDeckProfile,
} from "@/lib/starter-layouts";
import { cn } from "@/lib/utils";

const AXIS_INTERVAL_MS = 10; // ~100 Hz cap
const IMU_INTERVAL_MS = 16; // ~60 Hz cap
const EASE = [0.22, 1, 0.36, 1] as const;

const DPAD_CODE_MAP: Record<DpadDirection, string> = {
  u: "DPAD_UP",
  d: "DPAD_DOWN",
  l: "DPAD_LEFT",
  r: "DPAD_RIGHT",
};

const LAYOUT_PRESETS: Array<{ id: StarterTemplateId; label: string }> = [
  { id: "dual", label: "Dual Stick" },
  { id: "gamepad", label: "Gamepad" },
  { id: "arcade", label: "Arcade" },
  { id: "motion", label: "Motion" },
];

type ConnectionState =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "relay-offline"
  | "paused"
  | "full";

function isLightHex(hex: string): boolean {
  const cleaned = hex.replace("#", "").trim();
  if (cleaned.length !== 6) return false;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

function LiveActionButton({
  widget,
  onBtn,
}: {
  widget: DeckWidget;
  onBtn: (id: string, pressed: boolean) => void;
}) {
  const [down, setDown] = React.useState(false);
  const shape = widget.config.shape ?? "circle";
  const radius = shape === "squircle" ? "14px" : "50%";
  const code = widget.config.buttonCode || widget.label;
  const activeColor = widget.color || "#D63F26";
  const idleSurface = widget.surfaceColor || "var(--card)";

  const setPressed = (next: boolean) => {
    setDown(next);
    if (next && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(10);
      } catch {}
    }
    onBtn(code, next);
  };

  return (
    <motion.button
      type="button"
      aria-label={`${widget.label} action button`}
      aria-pressed={down}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(true);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setPressed(false);
      }}
      onPointerCancel={() => setPressed(false)}
      animate={{ y: down ? 3 : 0, scale: down ? 0.96 : 1 }}
      transition={{ duration: 0.08, ease: EASE }}
      style={{
        width: widget.size,
        height: widget.size,
        borderRadius: radius,
        borderColor: activeColor,
        backgroundColor: down ? activeColor : idleSurface,
        color: down ? "#FFFFFF" : "var(--foreground)",
        boxShadow: down
          ? "none"
          : "0 4px 0 var(--border), inset 0 0 0 3px var(--well)",
        touchAction: "none",
      }}
      className="grid cursor-pointer place-items-center border-[1.5px] px-1 font-mono text-sm font-medium select-none outline-none"
    >
      <span className="max-w-full truncate leading-none">{code}</span>
    </motion.button>
  );
}

function LiveSystemPill({
  widget,
  onBtn,
}: {
  widget: DeckWidget;
  onBtn: (id: string, pressed: boolean) => void;
}) {
  const [down, setDown] = React.useState(false);
  const w = widget.width ?? 64;
  const h = widget.height ?? 24;
  const code = widget.config.buttonCode || widget.label;
  const activeColor = widget.color || "#D63F26";
  const idleSurface = widget.surfaceColor || "var(--card)";

  const setPressed = (next: boolean) => {
    setDown(next);
    if (next && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(8);
      } catch {}
    }
    onBtn(code, next);
  };

  return (
    <motion.button
      type="button"
      aria-label={`${widget.label} system button`}
      aria-pressed={down}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        setPressed(true);
      }}
      onPointerUp={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
        setPressed(false);
      }}
      onPointerCancel={() => setPressed(false)}
      animate={{ y: down ? 2 : 0, scale: down ? 0.97 : 1 }}
      transition={{ duration: 0.08, ease: EASE }}
      style={{
        width: w,
        height: h,
        borderColor: down ? activeColor : "var(--hairline-strong)",
        backgroundColor: down ? activeColor : idleSurface,
        color: down ? "#FFFFFF" : "var(--foreground)",
        boxShadow: down ? "none" : "0 2px 0 var(--border)",
        touchAction: "none",
      }}
      className="inline-flex cursor-pointer items-center justify-center rounded-full border-[1.5px] px-2 font-mono text-[10px] font-medium tracking-wide select-none outline-none"
    >
      <span className="truncate leading-none">{code}</span>
    </motion.button>
  );
}

function LiveDpadWidget({
  widget,
  onBtn,
}: {
  widget: DeckWidget;
  onBtn: (id: string, pressed: boolean) => void;
}) {
  const prevDirsRef = React.useRef<Set<DpadDirection>>(new Set());

  return (
    <Dpad
      size={widget.size}
      diagonals={widget.config.diagonals ?? true}
      onDirectionChange={(dirs) => {
        const nextSet = new Set(dirs);
        const prevSet = prevDirsRef.current;

        for (const dir of prevSet) {
          if (!nextSet.has(dir)) {
            onBtn(DPAD_CODE_MAP[dir], false);
          }
        }
        for (const dir of nextSet) {
          if (!prevSet.has(dir)) {
            onBtn(DPAD_CODE_MAP[dir], true);
          }
        }
        prevDirsRef.current = nextSet;
      }}
    />
  );
}

function LiveWidgetNode({
  widget,
  onBtn,
  onAxis,
}: {
  widget: DeckWidget;
  onBtn: (id: string, pressed: boolean) => void;
  onAxis: (id: string, x: number, y: number) => void;
}) {
  switch (widget.type) {
    case "analog-stick": {
      const side = widget.config.side ?? "L";
      const capSize = Math.max(28, Math.round(widget.size * 0.44));
      const rawDz = widget.config.deadzone ?? 10;
      const deadzonePct = rawDz > 0 && rawDz <= 1 ? Math.round(rawDz * 100) : rawDz;
      return (
        <AnalogStick
          side={side}
          wellSize={widget.size}
          capSize={capSize}
          deadzone={deadzonePct}
          onChange={(nx, ny) => onAxis(side === "R" ? "RS" : "LS", nx, ny)}
          onClickIn={(pressed) =>
            onBtn(widget.config.buttonCode || `${side}3`, pressed)
          }
        />
      );
    }

    case "dpad":
      return <LiveDpadWidget widget={widget} onBtn={onBtn} />;

    case "face-cluster": {
      const layout = widget.config.layout ?? "marks";
      const btnSize = widget.size;
      const spread =
        layout === "arcade"
          ? Math.round(btnSize * 2.45)
          : Math.round(btnSize * 2.85);
      return (
        <FaceCluster
          layout={layout}
          tinted={widget.config.tinted ?? true}
          shape={widget.config.shape ?? "circle"}
          btnSize={btnSize}
          spread={spread}
          onButtonToggle={(lbl, pressed) => onBtn(lbl, pressed)}
        />
      );
    }

    case "analog-trigger": {
      const trigId = widget.config.triggerId ?? "L2";
      const w = widget.width ?? 88;
      const h = widget.height ?? 40;
      return (
        <AnalogTrigger
          id={trigId}
          width={w}
          height={h}
          compact={h < 38}
          onPull={(val) => onAxis(trigId, val, 0)}
        />
      );
    }

    case "shoulder-bumper": {
      const bumperId = widget.config.bumperId ?? "L1";
      const w = widget.width ?? 88;
      const h = widget.height ?? 34;
      return (
        <ShoulderBumper
          id={bumperId}
          contour={widget.config.contour ?? "left"}
          width={w}
          height={h}
          onToggle={(id, pressed) => onBtn(id, pressed)}
        />
      );
    }

    case "touchpad": {
      const w = widget.width ?? 176;
      const h = widget.height ?? 96;
      return (
        <Touchpad
          width={w}
          height={h}
          onTouchEvent={(ev) => {
            if (ev.type === "press") {
              onBtn("TOUCHPAD", true);
              if (ev.nx !== undefined && ev.ny !== undefined) {
                onAxis("TOUCH", ev.nx, ev.ny);
              }
            } else if (
              ev.type === "move" &&
              ev.nx !== undefined &&
              ev.ny !== undefined
            ) {
              onAxis("TOUCH", ev.nx, ev.ny);
            } else if (ev.type === "swipe" && ev.dir) {
              onBtn(`SWIPE_${ev.dir}`, true);
              window.setTimeout(() => onBtn(`SWIPE_${ev.dir}`, false), 90);
            } else if (ev.type === "release") {
              onBtn("TOUCHPAD", false);
              onAxis("TOUCH", 0, 0);
            }
          }}
        />
      );
    }

    case "action-button":
      return <LiveActionButton widget={widget} onBtn={onBtn} />;

    case "system-pill":
      return <LiveSystemPill widget={widget} onBtn={onBtn} />;
  }
}

export interface PhoneControllerProps {
  room: string;
}

export function PhoneController({ room }: PhoneControllerProps) {
  const cleanRoom = React.useMemo(
    () => room.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16) || "LOCAL",
    [room]
  );

  const [savedProfile, setSavedProfile] = React.useState<DeckProfile | null>(null);
  const [profile, setProfile] = React.useState<DeckProfile>(() =>
    buildFallbackDeckProfile(cleanRoom, "dual")
  );
  const [activePreset, setActivePreset] = React.useState<"saved" | StarterTemplateId>("dual");
  const [profileSource, setProfileSource] = React.useState<
    "loading" | "saved" | "fallback" | "host"
  >("loading");

  const [connectionState, setConnectionState] =
    React.useState<ConnectionState>("connecting");
  const [connectionHint, setConnectionHint] = React.useState<string | null>(null);
  const [transport, setTransport] = React.useState<string>("—");
  const [slot, setSlot] = React.useState<SlotId | null>(null);
  const [rtt, setRtt] = React.useState<number | null>(null);
  const [relayPaused, setRelayPaused] = React.useState(false);
  const [reconnectNonce, setReconnectNonce] = React.useState(0);

  // Controllable navbar & display settings
  const [panelOpen, setPanelOpen] = React.useState(false);
  const [navbarHidden, setNavbarHidden] = React.useState(false);
  const [theme, setTheme] = React.useState<"dark" | "light">("dark");
  const [themeOverride, setThemeOverride] = React.useState(false);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [wakeLockActive, setWakeLockActive] = React.useState(false);
  const [imuEnabled, setImuEnabled] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [layoutSynced, setLayoutSynced] = React.useState(false);
  const syncFlashTimerRef = React.useRef<number | null>(null);

  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = React.useState({ width: 0, height: 0 });
  const [viewportHeight, setViewportHeight] = React.useState<number | null>(null);

  const socketRef = React.useRef<Socket | null>(null);
  const wakeLockRef = React.useRef<{ release: () => Promise<void> } | null>(null);
  const lastAxisSentRef = React.useRef<Map<string, number>>(new Map());
  const pendingAxisRef = React.useRef<Map<string, { x: number; y: number }>>(new Map());
  const axisFlushTimerRef = React.useRef<number | null>(null);
  const pingSeqRef = React.useRef(0);
  const pingSentAtRef = React.useRef<Map<number, number>>(new Map());
  const lastRttRef = React.useRef<number | null>(null);

  // Sync initial theme from document
  React.useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
    setThemeOverride(true);
  }, []);

  // Lock document scroll & track exact visual viewport height (critical in mobile landscape)
  React.useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyOverscroll = document.body.style.overscrollBehavior;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";

    const syncViewport = () => {
      const vv = window.visualViewport;
      const measured = Math.floor(vv ? vv.height : window.innerHeight);
      if (measured > 0) {
        setViewportHeight(measured);
      }
    };

    syncViewport();
    window.addEventListener("resize", syncViewport);
    window.addEventListener("orientationchange", syncViewport);
    window.visualViewport?.addEventListener("resize", syncViewport);

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.overscrollBehavior = prevBodyOverscroll;
      window.removeEventListener("resize", syncViewport);
      window.removeEventListener("orientationchange", syncViewport);
      window.visualViewport?.removeEventListener("resize", syncViewport);
    };
  }, []);

  // Measure viewport canvas
  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    window.addEventListener("orientationchange", updateSize);
    window.visualViewport?.addEventListener("resize", updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener("orientationchange", updateSize);
      window.visualViewport?.removeEventListener("resize", updateSize);
    };
  }, [navbarHidden, viewportHeight]);

  // Load saved profile for this room code if one exists in profiles/
  React.useEffect(() => {
    let active = true;
    setProfileSource("loading");

    fetch(`/api/rooms/${encodeURIComponent(cleanRoom)}/profile`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { profile?: DeckProfile | null } | null) => {
        if (!active) return;
        if (data?.profile) {
          setSavedProfile(data.profile);
          setProfile(data.profile);
          setActivePreset("saved");
          setProfileSource("saved");
        } else {
          setSavedProfile(null);
          setProfile(buildFallbackDeckProfile(cleanRoom, "dual"));
          setActivePreset("dual");
          setProfileSource("fallback");
        }
      })
      .catch(() => {
        if (!active) return;
        setSavedProfile(null);
        setProfile(buildFallbackDeckProfile(cleanRoom, "dual"));
        setActivePreset("dual");
        setProfileSource("fallback");
      });

    return () => {
      active = false;
    };
  }, [cleanRoom]);

  const checkRelayHealth = React.useCallback(async () => {
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as { relayActive?: boolean };
      return Boolean(data.relayActive);
    } catch {
      return null;
    }
  }, []);

  // Connect Socket.IO relay (WebSocket-first with automatic polling fallback)
  React.useEffect(() => {
    if (relayPaused) {
      setConnectionState("paused");
      setTransport("—");
      setSlot(null);
      setRtt(null);
      setConnectionHint("Connection paused by controller.");
      return;
    }

    let disposed = false;
    setConnectionState("connecting");
    setConnectionHint(null);

    void checkRelayHealth().then((relayActive) => {
      if (disposed) return;
      if (relayActive === false) {
        setConnectionState("relay-offline");
        setConnectionHint(
          "The host is running plain Next.js without Socket.IO. Restart the host server with npm run dev."
        );
      }
    });

    const tokenKey = `ludex.token.${cleanRoom}`;
    // Over self-signed LAN HTTPS, start with polling (which reuses the browser's
    // accepted TLS session with zero wss:// rejection errors) and upgrade to
    // WebSocket automatically when the browser allows it. Over HTTP, start WebSocket-first.
    const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
    const socket = io({
      autoConnect: false,
      transports: isHttps ? ["polling", "websocket"] : ["websocket", "polling"],
      tryAllTransports: true,
      upgrade: true,
      timeout: 5000,
      reconnection: true,
      reconnectionDelay: 450,
      reconnectionDelayMax: 2500,
    });
    socketRef.current = socket;

    // Defer connect by one tick so React dev StrictMode double-mount never
    // opens and immediately aborts a half-open WebSocket handshake.
    const connectTimer = window.setTimeout(() => {
      if (!disposed) socket.connect();
    }, 0);

    const registerCtrl = () => {
      let savedToken: string | undefined;
      try {
        savedToken = window.sessionStorage.getItem(tokenKey) || undefined;
      } catch {
        savedToken = undefined;
      }
      socket.emit("register", {
        role: "ctrl",
        room: cleanRoom,
        ...(savedToken ? { token: savedToken } : {}),
      });
    };

    const syncTransport = () => {
      const name = socket.io.engine?.transport?.name;
      if (name === "websocket") setTransport("WebSocket");
      else if (name === "polling") setTransport("HTTP polling");
    };

    socket.on("connect", () => {
      if (disposed) return;
      syncTransport();
      socket.io.engine?.on("upgrade", syncTransport);
      setConnectionHint(null);
      setConnectionState("connecting");
      registerCtrl();
    });

    socket.on("connect_error", () => {
      if (disposed) return;
      void checkRelayHealth().then((relayActive) => {
        if (disposed) return;
        if (relayActive === false) {
          setConnectionState("relay-offline");
          setConnectionHint(
            "The host is running without the Socket.IO relay. Stop the old server and run npm run dev."
          );
        } else {
          setConnectionState("reconnecting");
          setConnectionHint(
            "Unable to reach the Socket.IO relay on this host. Check Wi-Fi or retry the connection."
          );
        }
      });
    });

    socket.on("slot:assign", (payload: SlotAssignPayload) => {
      if (disposed) return;
      setSlot(payload.slot);
      setConnectionState("connected");
      setConnectionHint(null);
      syncTransport();
      try {
        window.sessionStorage.setItem(tokenKey, payload.token);
      } catch {}

      if (payload.schema && Array.isArray(payload.schema.widgets)) {
        setSavedProfile(payload.schema);
        setProfile(payload.schema);
        setActivePreset("saved");
        setProfileSource("host");
      } else if (
        payload.profile === "gamepad" ||
        payload.profile === "arcade" ||
        payload.profile === "motion"
      ) {
        setProfile((prev) =>
          prev.id.startsWith("fallback-")
            ? buildFallbackDeckProfile(cleanRoom, payload.profile as StarterTemplateId)
            : prev
        );
      }
    });

    socket.on("slot:full", () => {
      if (disposed) return;
      setSlot(null);
      setConnectionState("full");
      setConnectionHint("All four player slots in this room are currently occupied.");
    });

    socket.on("ctrl:profile", (payload: CtrlProfilePayload) => {
      if (disposed) return;
      const triggerSyncFlash = () => {
        setLayoutSynced(true);
        if (syncFlashTimerRef.current !== null) {
          window.clearTimeout(syncFlashTimerRef.current);
        }
        syncFlashTimerRef.current = window.setTimeout(() => {
          setLayoutSynced(false);
          syncFlashTimerRef.current = null;
        }, 1600);
      };

      if (payload.schema && Array.isArray(payload.schema.widgets)) {
        setSavedProfile(payload.schema);
        setProfile(payload.schema);
        setActivePreset("saved");
        setProfileSource("host");
        triggerSyncFlash();
        return;
      }
      if (
        payload.profile === "dual" ||
        payload.profile === "gamepad" ||
        payload.profile === "arcade" ||
        payload.profile === "motion"
      ) {
        const nextPreset = payload.profile as StarterTemplateId;
        setActivePreset(nextPreset);
        setProfile((prev) => ({
          ...prev,
          widgets: buildClientStarterWidgets(nextPreset, prev.accentColor),
        }));
        setProfileSource("host");
        triggerSyncFlash();
      }
    });

    socket.on("fb:haptic", (payload: { pattern?: number[] }) => {
      if (
        typeof navigator !== "undefined" &&
        "vibrate" in navigator &&
        Array.isArray(payload?.pattern)
      ) {
        try {
          navigator.vibrate(payload.pattern);
        } catch {}
      }
    });

    socket.on("net:pong", (payload: { id?: number }) => {
      if (typeof payload?.id !== "number") return;
      const sentAt = pingSentAtRef.current.get(payload.id);
      if (sentAt !== undefined) {
        pingSentAtRef.current.delete(payload.id);
        const measured = Math.max(1, Math.round(performance.now() - sentAt));
        lastRttRef.current = measured;
        setRtt(measured);
      }
    });

    socket.on("disconnect", () => {
      if (disposed) return;
      setTransport("—");
      setConnectionState((prev) =>
        prev === "relay-offline" || prev === "paused" ? prev : "reconnecting"
      );
    });

    const pingInterval = window.setInterval(() => {
      if (!socket.connected) return;
      const id = ++pingSeqRef.current;
      pingSentAtRef.current.set(id, performance.now());
      if (pingSentAtRef.current.size > 8) {
        const oldest = pingSentAtRef.current.keys().next().value;
        if (oldest !== undefined) pingSentAtRef.current.delete(oldest);
      }
      socket.emit("net:ping", {
        id,
        ...(lastRttRef.current !== null ? { rtt: lastRttRef.current } : {}),
      });
    }, 2000);

    const handleReset = () => {
      if (socket.connected) {
        socket.emit("input:reset");
      }
    };

    const handleVisibility = () => {
      if (document.hidden) handleReset();
    };

    window.addEventListener("blur", handleReset);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposed = true;
      window.clearTimeout(connectTimer);
      window.clearInterval(pingInterval);
      window.removeEventListener("blur", handleReset);
      document.removeEventListener("visibilitychange", handleVisibility);
      if (axisFlushTimerRef.current !== null) {
        window.clearTimeout(axisFlushTimerRef.current);
      }
      if (syncFlashTimerRef.current !== null) {
        window.clearTimeout(syncFlashTimerRef.current);
      }
      if (socket.connected || socket.active) {
        socket.disconnect();
      }
      socketRef.current = null;
    };
  }, [cleanRoom, relayPaused, reconnectNonce, checkRelayHealth]);

  const handleManualReconnect = () => {
    setRelayPaused(false);
    setReconnectNonce((n) => n + 1);
  };

  // Immediate discrete button emission
  const emitBtn = React.useCallback((id: string, pressed: boolean) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    socket.emit("input:btn", {
      id,
      pressed,
      t: Date.now(),
    });
  }, []);

  // Latched and rate-capped continuous axis emission (60–100 Hz)
  const emitAxis = React.useCallback((id: string, x: number, y: number) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;

    const now = performance.now();
    const lastSent = lastAxisSentRef.current.get(id) ?? 0;
    const isNeutral = Math.abs(x) < 0.001 && Math.abs(y) < 0.001;

    if (isNeutral || now - lastSent >= AXIS_INTERVAL_MS) {
      pendingAxisRef.current.delete(id);
      lastAxisSentRef.current.set(id, now);
      socket.emit("input:axis", {
        id,
        x: Number(x.toFixed(3)),
        y: Number(y.toFixed(3)),
        t: Date.now(),
      });
      return;
    }

    pendingAxisRef.current.set(id, { x, y });
    if (axisFlushTimerRef.current === null) {
      axisFlushTimerRef.current = window.setTimeout(() => {
        axisFlushTimerRef.current = null;
        const s = socketRef.current;
        if (!s || !s.connected) return;
        const flushNow = performance.now();
        for (const [axisId, coords] of pendingAxisRef.current.entries()) {
          lastAxisSentRef.current.set(axisId, flushNow);
          s.emit("input:axis", {
            id: axisId,
            x: Number(coords.x.toFixed(3)),
            y: Number(coords.y.toFixed(3)),
            t: Date.now(),
          });
        }
        pendingAxisRef.current.clear();
      }, AXIS_INTERVAL_MS);
    }
  }, []);

  // IMU sensor streaming when enabled
  React.useEffect(() => {
    if (!imuEnabled) return;
    let lastSent = 0;

    const onOrientation = (ev: DeviceOrientationEvent) => {
      const now = performance.now();
      if (now - lastSent < IMU_INTERVAL_MS) return;
      lastSent = now;

      const socket = socketRef.current;
      if (!socket || !socket.connected) return;
      socket.emit("input:imu", {
        euler: {
          alpha: Number((ev.alpha ?? 0).toFixed(2)),
          beta: Number((ev.beta ?? 0).toFixed(2)),
          gamma: Number((ev.gamma ?? 0).toFixed(2)),
        },
        t: Date.now(),
      });
    };

    window.addEventListener("deviceorientation", onOrientation);
    return () => {
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, [imuEnabled]);

  const handleToggleImu = async () => {
    if (imuEnabled) {
      setImuEnabled(false);
      setNotice(null);
      return;
    }

    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      setNotice("Motion sensors are unavailable in this browser.");
      return;
    }

    if (!window.isSecureContext) {
      setNotice("Open the HTTPS pairing link to enable motion sensors.");
      return;
    }

    const OrientationEventCtor = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<"granted" | "denied">;
    };

    if (typeof OrientationEventCtor?.requestPermission === "function") {
      try {
        const result = await OrientationEventCtor.requestPermission();
        if (result !== "granted") {
          setNotice("Motion sensor access was denied by the browser.");
          return;
        }
      } catch {
        setNotice("Motion sensor permission could not be requested.");
        return;
      }
    }

    setNotice(null);
    setImuEnabled(true);
  };

  const handleToggleWakeLock = async () => {
    if (wakeLockActive && wakeLockRef.current) {
      await wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
      setWakeLockActive(false);
      return;
    }

    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) {
      setNotice("Screen wake lock requires HTTPS on a supported mobile browser.");
      return;
    }

    try {
      const sentinel = await nav.wakeLock.request("screen");
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      setNotice(null);
    } catch {
      setWakeLockActive(false);
      setNotice("Screen wake lock was blocked by the browser.");
    }
  };

  const handleToggleFullscreen = async () => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void>;
    };
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
    };

    const activeFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);

    if (activeFs) {
      try {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } catch {}
      setIsFullscreen(false);
      setNavbarHidden(false);
      return;
    }

    const canRequest =
      typeof root.requestFullscreen === "function" ||
      typeof root.webkitRequestFullscreen === "function";

    if (canRequest) {
      try {
        if (root.requestFullscreen) await root.requestFullscreen();
        else if (root.webkitRequestFullscreen) await root.webkitRequestFullscreen();
        setIsFullscreen(true);
        setPanelOpen(false);
        return;
      } catch {
        // Fall through to collapsible deck view on mobile Safari
      }
    }

    // Fallback for iOS Safari where native Fullscreen API is unavailable on phones
    setPanelOpen(false);
    setNavbarHidden((prev) => !prev);
  };

  React.useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(doc.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    document.addEventListener("webkitfullscreenchange", onFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange);
      document.removeEventListener("webkitfullscreenchange", onFsChange);
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  const applyStarterPreset = (template: StarterTemplateId) => {
    setActivePreset(template);
    setProfile((prev) => ({
      ...prev,
      widgets: buildClientStarterWidgets(template, prev.accentColor || "#D63F26"),
    }));
  };

  const restoreSavedProfile = () => {
    if (!savedProfile) return;
    setActivePreset("saved");
    setProfile(savedProfile);
  };

  const toggleOrientation = () => {
    setProfile((prev) => ({
      ...prev,
      orientation: prev.orientation === "landscape" ? "portrait" : "landscape",
    }));
  };

  const oriented = getOrientedDimensions(profile.device, profile.orientation);
  const screenW = oriented.logicalWidth;
  const screenH = oriented.logicalHeight;
  const scale =
    stageSize.width > 0 && stageSize.height > 0
      ? Math.max(
          0.25,
          Math.min(
            (stageSize.width - 12) / screenW,
            (stageSize.height - 12) / screenH,
            1.35
          )
        )
      : 0.5;

  const visibleWidgets = profile.widgets.filter((w) => !w.hidden);
  const effectiveBackdrop = themeOverride
    ? theme === "light"
      ? "#FAFAFA"
      : "#141415"
    : profile.canvasBackground;
  const lightBackdrop = themeOverride
    ? theme === "light"
    : isLightHex(profile.canvasBackground);

  const deckThemeVars: React.CSSProperties = lightBackdrop
    ? ({
        "--background": effectiveBackdrop,
        "--card": "#FFFFFF",
        "--well": "#E8EAEE",
        "--foreground": "#171717",
        "--muted-foreground": "#525252",
        "--border": "rgba(23, 23, 23, 0.11)",
        "--hairline-strong": "rgba(23, 23, 23, 0.2)",
      } as React.CSSProperties)
    : ({
        "--background": effectiveBackdrop,
        "--card": "#1B1B1E",
        "--well": "#252529",
        "--foreground": "#EDEDED",
        "--muted-foreground": "#A1A1A6",
        "--border": "rgba(237, 237, 237, 0.1)",
        "--hairline-strong": "rgba(237, 237, 237, 0.19)",
      } as React.CSSProperties);

  const statusText =
    layoutSynced && connectionState === "connected"
      ? "Synced"
      : connectionState === "connected"
        ? "Connected"
        : connectionState === "relay-offline"
          ? "Relay offline"
          : connectionState === "paused"
            ? "Paused"
            : connectionState === "full"
              ? "Room full"
              : connectionState === "reconnecting"
                ? "Reconnecting"
                : "Connecting";

  const isExpandedFullscreen = isFullscreen || navbarHidden;

  return (
    <MotionConfig reducedMotion="user">
      <div
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className="phone-controller-root fixed inset-0 flex w-full flex-col overflow-hidden bg-background text-foreground select-none"
        style={{
          height: viewportHeight ? `${viewportHeight}px` : "100dvh",
          maxHeight: viewportHeight ? `${viewportHeight}px` : "100dvh",
        }}
      >
        {/* Controllable Top Hardware Navbar */}
        {!navbarHidden && (
          <header
            className="relative z-30 flex min-h-10 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 py-1"
            style={{
              touchAction: "manipulation",
              paddingTop: "max(4px, env(safe-area-inset-top))",
              paddingLeft: "max(12px, env(safe-area-inset-left))",
              paddingRight: "max(12px, env(safe-area-inset-right))",
            }}
          >
            {/* Interactive Status & Session Toggle */}
            <button
              type="button"
              onClick={() => setPanelOpen((prev) => !prev)}
              aria-expanded={panelOpen}
              aria-label="Open connection and deck controls"
              className={cn(
                "inline-flex h-9 min-w-0 items-center gap-2 rounded-[8px] border px-2 text-left transition-colors duration-150",
                panelOpen
                  ? "border-primary bg-well text-foreground"
                  : "border-transparent bg-transparent hover:border-border hover:bg-well"
              )}
            >
              <Keycap
                size="sm"
                className={cn(
                  slot && connectionState === "connected"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                )}
              >
                {slot ?? "—"}
              </Keycap>

              <Keycap size="sm">{cleanRoom}</Keycap>

              <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                {connectionState === "connected" ? (
                  <Wifi className="size-3.5 shrink-0 text-primary" strokeWidth={1.5} />
                ) : (
                  <WifiOff className="size-3.5 shrink-0 text-text-tertiary" strokeWidth={1.5} />
                )}
                <span className="truncate font-medium text-foreground">
                  {statusText}
                </span>
              </span>

              <ChevronDown
                className={cn(
                  "size-3.5 shrink-0 text-text-tertiary transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  panelOpen && "rotate-180"
                )}
                strokeWidth={1.5}
              />
            </button>

            {/* Quick Hardware Controls */}
            <div className="flex shrink-0 items-center gap-1">
              <span className="hidden px-1.5 font-mono text-xs text-muted-foreground tabular sm:inline">
                {rtt !== null && connectionState === "connected" ? `${rtt} ms` : "—"}
              </span>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={toggleTheme}
                aria-label={
                  theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
                }
                title={theme === "dark" ? "Light theme" : "Dark theme"}
              >
                {theme === "dark" ? (
                  <Sun className="size-4" strokeWidth={1.5} />
                ) : (
                  <Moon className="size-4" strokeWidth={1.5} />
                )}
              </Button>

              <Button
                type="button"
                variant={imuEnabled ? "default" : "ghost"}
                size="icon-sm"
                onClick={() => void handleToggleImu()}
                aria-label="Toggle motion sensors"
                aria-pressed={imuEnabled}
                title="Motion sensors"
              >
                <Activity className="size-4" strokeWidth={1.5} />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={toggleOrientation}
                aria-label="Rotate deck layout"
                title="Rotate deck layout"
              >
                <RotateCw className="size-4" strokeWidth={1.5} />
              </Button>

              <Button
                type="button"
                variant={isExpandedFullscreen ? "secondary" : "ghost"}
                size="icon-sm"
                onClick={() => void handleToggleFullscreen()}
                aria-label={isExpandedFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                title={isExpandedFullscreen ? "Exit fullscreen" : "Fullscreen"}
              >
                {isExpandedFullscreen ? (
                  <Minimize2 className="size-4" strokeWidth={1.5} />
                ) : (
                  <Maximize2 className="size-4" strokeWidth={1.5} />
                )}
              </Button>
            </div>
          </header>
        )}

        {/* Minimal Floating Restore Control When Navbar Is Hidden */}
        {navbarHidden && (
          <div
            className="fixed top-2 right-2 z-40 flex items-center gap-1.5"
            style={{
              touchAction: "manipulation",
              top: "max(8px, env(safe-area-inset-top))",
              right: "max(8px, env(safe-area-inset-right))",
            }}
          >
            <button
              type="button"
              onClick={() => setNavbarHidden(false)}
              aria-label="Show controller navigation bar"
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-hairline-strong bg-card/90 px-2.5 text-xs text-foreground backdrop-blur-xs transition-colors duration-150 hover:bg-well"
            >
              <Keycap
                size="sm"
                className={cn(
                  slot && connectionState === "connected"
                    ? "border-primary bg-primary text-primary-foreground"
                    : "text-muted-foreground"
                )}
              >
                {slot ?? "—"}
              </Keycap>
              <Eye className="size-3.5 text-muted-foreground" strokeWidth={1.5} />
            </button>
          </div>
        )}

        {/* Session Status & Deck Control Panel */}
        <AnimatePresence>
          {panelOpen && !navbarHidden && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: EASE }}
              className="absolute top-12 right-3 left-3 z-40 mx-auto max-w-[440px] rounded-[12px] border border-hairline-strong bg-card p-4 text-card-foreground"
              style={{
                touchAction: "manipulation",
                top: "calc(52px + env(safe-area-inset-top))",
              }}
            >
              <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    Session controls
                  </span>
                  <Keycap size="sm">{cleanRoom}</Keycap>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setPanelOpen(false)}
                  aria-label="Close session controls"
                >
                  <X className="size-4" strokeWidth={1.5} />
                </Button>
              </div>

              {/* Connection Diagnostics & Actions */}
              <div className="mt-3 space-y-3 border-b border-border pb-3">
                <div className="grid grid-cols-3 gap-2 rounded-[8px] border border-border bg-well p-2.5 text-xs">
                  <div>
                    <div className="text-text-tertiary">Status</div>
                    <div className="mt-0.5 font-medium text-foreground">{statusText}</div>
                  </div>
                  <div>
                    <div className="text-text-tertiary">Transport</div>
                    <div className="mt-0.5 font-mono text-foreground">{transport}</div>
                  </div>
                  <div>
                    <div className="text-text-tertiary">Latency</div>
                    <div className="mt-0.5 font-mono text-foreground tabular">
                      {rtt !== null && connectionState === "connected" ? `${rtt} ms` : "—"}
                    </div>
                  </div>
                </div>

                {connectionHint && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {connectionHint}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="default"
                    size="sm"
                    onClick={handleManualReconnect}
                  >
                    <RefreshCw className="size-3.5" strokeWidth={1.5} />
                    <span>Reconnect</span>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setRelayPaused((prev) => !prev)}
                  >
                    {relayPaused ? (
                      <Wifi className="size-3.5" strokeWidth={1.5} />
                    ) : (
                      <WifiOff className="size-3.5" strokeWidth={1.5} />
                    )}
                    <span>{relayPaused ? "Resume link" : "Pause link"}</span>
                  </Button>
                </div>
              </div>

              {/* Layout Preset Selector */}
              <div className="mt-3 space-y-2 border-b border-border pb-3">
                <div className="text-xs text-muted-foreground">Controller layout</div>
                <div className="flex flex-wrap gap-1.5">
                  {savedProfile && (
                    <Button
                      type="button"
                      variant={activePreset === "saved" ? "default" : "outline"}
                      size="sm"
                      onClick={restoreSavedProfile}
                      className="h-8 px-2.5 text-xs"
                    >
                      {savedProfile.name}
                    </Button>
                  )}
                  {LAYOUT_PRESETS.map((preset) => (
                    <Button
                      key={preset.id}
                      type="button"
                      variant={activePreset === preset.id ? "default" : "outline"}
                      size="sm"
                      onClick={() => applyStarterPreset(preset.id)}
                      className="h-8 px-2.5 text-xs"
                    >
                      {preset.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Display & Hardware Toggles */}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleTheme}
                  className="justify-start"
                >
                  {theme === "dark" ? (
                    <Sun className="size-3.5" strokeWidth={1.5} />
                  ) : (
                    <Moon className="size-3.5" strokeWidth={1.5} />
                  )}
                  <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>
                </Button>

                <Button
                  type="button"
                  variant={isExpandedFullscreen ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => void handleToggleFullscreen()}
                  className="justify-start"
                >
                  {isExpandedFullscreen ? (
                    <Minimize2 className="size-3.5" strokeWidth={1.5} />
                  ) : (
                    <Maximize2 className="size-3.5" strokeWidth={1.5} />
                  )}
                  <span>{isExpandedFullscreen ? "Exit fullscreen" : "Fullscreen"}</span>
                </Button>

                <Button
                  type="button"
                  variant={wakeLockActive ? "secondary" : "outline"}
                  size="sm"
                  onClick={() => void handleToggleWakeLock()}
                  className="justify-start"
                >
                  <Zap className="size-3.5" strokeWidth={1.5} />
                  <span>{wakeLockActive ? "Wake lock on" : "Keep awake"}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setPanelOpen(false);
                    setNavbarHidden(true);
                  }}
                  className="justify-start"
                >
                  <EyeOff className="size-3.5" strokeWidth={1.5} />
                  <span>Hide navbar</span>
                </Button>
              </div>

              <div className="mt-3 border-t border-border pt-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      if (document.fullscreenElement) {
                        await document.exitFullscreen();
                      }
                    } catch {}
                    window.location.href = "/console";
                  }}
                  className="w-full justify-center"
                >
                  <Monitor className="size-3.5" strokeWidth={1.5} />
                  <span>Open host console</span>
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Inline Relay / Sensor Notice Bar */}
        {(notice || connectionState === "relay-offline") && !navbarHidden && (
          <div
            className="flex items-center justify-between gap-3 border-b border-border bg-well px-3 py-2 text-xs text-muted-foreground"
            style={{ touchAction: "manipulation" }}
          >
            <span className="min-w-0 flex-1 truncate">
              {notice ||
                "Socket.IO relay offline. Restart host with npm run dev to stream inputs."}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              {connectionState === "relay-offline" && (
                <button
                  type="button"
                  onClick={handleManualReconnect}
                  className="font-medium text-primary hover:underline"
                >
                  Retry
                </button>
              )}
              {notice && (
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="text-foreground hover:underline"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* Interactive Controller Deck */}
        <main
          ref={stageRef}
          onPointerDown={() => {
            if (panelOpen) setPanelOpen(false);
          }}
          className="relative min-h-0 min-w-0 flex-1 overflow-hidden"
          style={{
            backgroundColor: effectiveBackdrop,
            touchAction: "none",
            paddingBottom: "env(safe-area-inset-bottom)",
            paddingLeft: "env(safe-area-inset-left)",
            paddingRight: "env(safe-area-inset-right)",
            ...deckThemeVars,
          }}
        >
          <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
          {connectionState === "full" ? (
            <div
              className="mx-4 max-w-[340px] rounded-[12px] border border-hairline-strong bg-card p-5 text-center"
              style={{ touchAction: "manipulation" }}
            >
              <p className="text-sm font-medium text-foreground">
                Room {cleanRoom} has four active controllers
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Disconnect one player slot on the host computer or pair using another room code.
              </p>
              <div className="mt-4 flex justify-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleManualReconnect}
                >
                  <RefreshCw className="size-3.5" strokeWidth={1.5} />
                  <span>Try again</span>
                </Button>
              </div>
            </div>
          ) : visibleWidgets.length === 0 && profileSource !== "loading" ? (
            <div
              className="mx-4 max-w-[380px] rounded-[12px] border border-hairline-strong bg-card p-5 text-center"
              style={{ touchAction: "manipulation" }}
            >
              <p className="text-sm font-medium text-foreground">
                {profile.name} has no controls placed yet
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                Add widgets in the host workbench and save, or load a starter layout on this phone now.
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => applyStarterPreset("dual")}
                >
                  Load Dual Stick
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyStarterPreset("gamepad")}
                >
                  Load Gamepad
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyStarterPreset("arcade")}
                >
                  Load Arcade
                </Button>
              </div>
            </div>
          ) : (
            <div
              className="relative shrink-0"
              style={{
                width: screenW,
                height: screenH,
                transform: `scale(${scale})`,
                transformOrigin: "center center",
                touchAction: "none",
              }}
            >
              {visibleWidgets.map((widget) => (
                <div
                  key={widget.id}
                  style={{
                    position: "absolute",
                    left: `${widget.x}%`,
                    top: `${widget.y}%`,
                    transform: "translate(-50%, -50%)",
                    opacity: widget.opacity ?? 1,
                    touchAction: "none",
                  }}
                >
                  <LiveWidgetNode
                    widget={widget}
                    onBtn={emitBtn}
                    onAxis={emitAxis}
                  />
                </div>
              ))}
            </div>
          )}
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
