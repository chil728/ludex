"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  CopyPlus,
  FlipHorizontal2,
  Hand,
  Lock,
  Maximize2,
  Minus,
  Plus,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  AnalogStick,
  AnalogTrigger,
  Dpad,
  FaceCluster,
  ShoulderBumper,
  Touchpad,
} from "@/components/controller";
import {
  WIDGET_MIME_TYPE,
  type ActivePaletteDrag,
  type WidgetPaletteTemplate,
} from "@/components/console/workbench-sidebar";
import type { ContextMenuState } from "@/components/console/workbench-context-menu";
import {
  getOrientedDimensions,
  type DeckProfile,
  type DeckWidget,
  type DeviceCameraStyle,
  type DeviceOrientation,
} from "@/lib/profile-types";
import { cn } from "@/lib/utils";

const RECTANGULAR_WIDGET_TYPES = new Set<DeckWidget["type"]>([
  "analog-trigger",
  "shoulder-bumper",
  "touchpad",
  "system-pill",
]);

const SNAP_THRESHOLD = 1.25;
const MIN_ZOOM = 0.4;
const MAX_ZOOM = 1.8;

type ResizeCorner = "nw" | "ne" | "sw" | "se";

function isLightHex(hex: string): boolean {
  const cleaned = hex.replace("#", "").trim();
  if (cleaned.length !== 6) return false;
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return false;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62;
}

function clampPercent(value: number): number {
  return Math.max(4, Math.min(96, value));
}

function snapToGrid(value: number, enabled: boolean): number {
  const clamped = clampPercent(value);
  if (!enabled) return Math.round(clamped * 10) / 10;
  return Math.max(4, Math.min(96, Math.round(clamped / 2) * 2));
}

export function getSizeBounds(type: DeckWidget["type"]): {
  minSize: number;
  maxSize: number;
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
} {
  switch (type) {
    case "analog-stick":
      return { minSize: 72, maxSize: 168, minW: 72, maxW: 168, minH: 72, maxH: 168 };
    case "dpad":
      return { minSize: 80, maxSize: 176, minW: 80, maxW: 176, minH: 80, maxH: 176 };
    case "face-cluster":
      return { minSize: 32, maxSize: 68, minW: 32, maxW: 68, minH: 32, maxH: 68 };
    case "action-button":
      return { minSize: 36, maxSize: 104, minW: 36, maxW: 104, minH: 36, maxH: 104 };
    case "analog-trigger":
      return { minSize: 64, maxSize: 160, minW: 56, maxW: 164, minH: 28, maxH: 76 };
    case "shoulder-bumper":
      return { minSize: 64, maxSize: 160, minW: 56, maxW: 164, minH: 24, maxH: 64 };
    case "touchpad":
      return { minSize: 120, maxSize: 300, minW: 100, maxW: 320, minH: 60, maxH: 180 };
    case "system-pill":
      return { minSize: 48, maxSize: 120, minW: 44, maxW: 132, minH: 20, maxH: 44 };
  }
}

/* Tactile custom renderer for Action Button */
function ActionButtonWidget({
  widget,
  onTestEvent,
}: {
  widget: DeckWidget;
  onTestEvent?: (label: string) => void;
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
    onTestEvent?.(`${code} ${next ? "DOWN" : "UP"}`);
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
      animate={{ y: down ? 3 : 0, scale: down ? 0.95 : 1 }}
      transition={{ duration: 0.08, ease: [0.22, 1, 0.36, 1] }}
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

/* Tactile custom renderer for System Pill */
function SystemPillWidget({
  widget,
  onTestEvent,
}: {
  widget: DeckWidget;
  onTestEvent?: (label: string) => void;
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
    onTestEvent?.(`${code} ${next ? "DOWN" : "UP"}`);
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
      animate={{ y: down ? 2 : 0, scale: down ? 0.96 : 1 }}
      transition={{ duration: 0.08, ease: [0.22, 1, 0.36, 1] }}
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

function DeviceCameraCutout({
  camera,
  orientation,
}: {
  camera: DeviceCameraStyle;
  orientation: DeviceOrientation;
}) {
  if (camera === "none" || camera === "bezel") return null;

  if (orientation === "landscape") {
    if (camera === "dynamic-island") {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[10px] z-30 flex h-[92px] w-[26px] -translate-y-1/2 flex-col items-center justify-end rounded-full bg-[#09090B] pb-2.5 ring-1 ring-white/10"
        >
          <span className="size-2.5 rounded-full bg-[#171A21] ring-1 ring-white/15" />
        </div>
      );
    }
    if (camera === "notch") {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-0 z-30 flex h-[126px] w-[24px] -translate-y-1/2 flex-col items-center justify-center gap-3 rounded-r-[14px] bg-[#09090B]"
        >
          <span className="h-8 w-1 rounded-full bg-white/12" />
          <span className="size-2 rounded-full bg-[#171A21] ring-1 ring-white/15" />
        </div>
      );
    }
    if (camera === "punch-hole") {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-[12px] z-30 size-3 -translate-y-1/2 rounded-full bg-[#09090B] ring-1 ring-white/15"
        />
      );
    }
  } else {
    if (camera === "dynamic-island") {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[10px] left-1/2 z-30 flex h-[26px] w-[92px] -translate-x-1/2 items-center justify-end rounded-full bg-[#09090B] pr-2.5 ring-1 ring-white/10"
        >
          <span className="size-2.5 rounded-full bg-[#171A21] ring-1 ring-white/15" />
        </div>
      );
    }
    if (camera === "notch") {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 z-30 flex h-[24px] w-[126px] -translate-x-1/2 items-center justify-center gap-3 rounded-b-[14px] bg-[#09090B]"
        >
          <span className="h-1 w-8 rounded-full bg-white/12" />
          <span className="size-2 rounded-full bg-[#171A21] ring-1 ring-white/15" />
        </div>
      );
    }
    if (camera === "punch-hole") {
      return (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[12px] left-1/2 z-30 size-3 -translate-x-1/2 rounded-full bg-[#09090B] ring-1 ring-white/15"
        />
      );
    }
  }

  return null;
}

function renderControlComponent(
  widget: DeckWidget,
  onTestEvent?: (label: string) => void
) {
  switch (widget.type) {
    case "analog-stick": {
      const side = widget.config.side ?? "L";
      const capSize = Math.max(28, Math.round(widget.size * 0.44));
      return (
        <AnalogStick
          side={side}
          wellSize={widget.size}
          capSize={capSize}
          deadzone={widget.config.deadzone ?? 10}
          onChange={(nx, ny) => {
            if (Math.hypot(nx, ny) < 0.01) {
              onTestEvent?.(`Stick ${side} Center`);
            } else {
              const sx = nx >= 0 ? `+${nx.toFixed(2)}` : nx.toFixed(2);
              const sy = ny >= 0 ? `+${ny.toFixed(2)}` : ny.toFixed(2);
              onTestEvent?.(`Stick ${side} ${sx}, ${sy}`);
            }
          }}
          onClickIn={(pressed) => {
            onTestEvent?.(
              `${widget.config.buttonCode || `${side}3`} ${pressed ? "DOWN" : "UP"}`
            );
          }}
        />
      );
    }
    case "dpad":
      return (
        <Dpad
          size={widget.size}
          diagonals={widget.config.diagonals ?? true}
          onDirectionChange={(dirs) => {
            if (!dirs.length) {
              onTestEvent?.("D-Pad Neutral");
            } else {
              const map: Record<string, string> = {
                u: "UP",
                d: "DOWN",
                l: "LEFT",
                r: "RIGHT",
              };
              onTestEvent?.(`D-Pad ${dirs.map((d) => map[d]).join("+")}`);
            }
          }}
        />
      );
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
          onButtonToggle={(lbl, pressed) => {
            onTestEvent?.(`${lbl} ${pressed ? "DOWN" : "UP"}`);
          }}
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
          onPull={(val) => {
            onTestEvent?.(`${trigId} ${Math.round(val * 100)}%`);
          }}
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
          onToggle={(id, pressed) => {
            onTestEvent?.(`${id} ${pressed ? "DOWN" : "UP"}`);
          }}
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
            if (ev.type === "swipe" && ev.dir) {
              onTestEvent?.(`Touchpad SWIPE ${ev.dir}`);
            } else if (ev.type === "press") {
              onTestEvent?.("Touchpad PRESS");
            } else if (
              ev.type === "move" &&
              ev.nx !== undefined &&
              ev.ny !== undefined
            ) {
              onTestEvent?.(`Touchpad ${ev.nx.toFixed(2)}, ${ev.ny.toFixed(2)}`);
            } else if (ev.type === "release") {
              onTestEvent?.("Touchpad Idle");
            }
          }}
        />
      );
    }
    case "action-button":
      return <ActionButtonWidget widget={widget} onTestEvent={onTestEvent} />;
    case "system-pill":
      return <SystemPillWidget widget={widget} onTestEvent={onTestEvent} />;
  }
}

export interface WorkbenchCanvasProps {
  profile: DeckProfile;
  mode: "edit" | "test";
  selectedWidgetIds: string[];
  lastTestEvent: string;
  fitViewSignal: number;
  contextMenuOpen: boolean;
  activePaletteDrag: ActivePaletteDrag | null;
  onEndPaletteDrag: () => void;
  onSelectWidgets: (ids: string[]) => void;
  onInspectWidget: (id: string) => void;
  onDropTemplate: (template: WidgetPaletteTemplate, x: number, y: number) => void;
  onBatchUpdateWidgets: (
    updates: Array<{ id: string; patch: Partial<DeckWidget> }>,
    recordHistory?: boolean
  ) => void;
  onDuplicateWidgets: (ids: string[], offset?: { x: number; y: number }) => DeckWidget[];
  onMirrorWidgets: (ids: string[]) => void;
  onToggleLockWidgets: (ids: string[]) => void;
  onDeleteWidgets: (ids: string[]) => void;
  onCommitHistory: () => void;
  onOpenContextMenu: (menu: ContextMenuState) => void;
  onTestEvent?: (label: string) => void;
}

export function WorkbenchCanvas({
  profile,
  mode,
  selectedWidgetIds,
  lastTestEvent,
  fitViewSignal,
  contextMenuOpen,
  activePaletteDrag,
  onEndPaletteDrag,
  onSelectWidgets,
  onInspectWidget,
  onDropTemplate,
  onBatchUpdateWidgets,
  onDuplicateWidgets,
  onMirrorWidgets,
  onToggleLockWidgets,
  onDeleteWidgets,
  onCommitHistory,
  onOpenContextMenu,
  onTestEvent,
}: WorkbenchCanvasProps) {
  const stageRef = React.useRef<HTMLDivElement | null>(null);
  const screenRef = React.useRef<HTMLDivElement | null>(null);

  const [zoomMode, setZoomMode] = React.useState<"fit" | "manual">("fit");
  const [manualZoom, setManualZoom] = React.useState(1);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [isSpaceHeld, setIsSpaceHeld] = React.useState(false);
  const [isPanning, setIsPanning] = React.useState(false);
  const [stageSize, setStageSize] = React.useState({ width: 960, height: 640 });

  const [dropPreview, setDropPreview] = React.useState<{
    x: number;
    y: number;
  } | null>(null);
  const [activeGuides, setActiveGuides] = React.useState<{
    x: number | null;
    y: number | null;
  }>({ x: null, y: null });
  const [hoveredWidgetId, setHoveredWidgetId] = React.useState<string | null>(
    null
  );
  const [activeInteraction, setActiveInteraction] = React.useState<
    "idle" | "drag" | "resize" | "marquee"
  >("idle");
  const [marquee, setMarquee] = React.useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const panStateRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const dragStateRef = React.useRef<{
    primaryId: string;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origins: Array<{ id: string; x: number; y: number }>;
    moved: boolean;
  } | null>(null);

  const resizeStateRef = React.useRef<{
    widgetId: string;
    type: DeckWidget["type"];
    corner: ResizeCorner;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origSize: number;
    origWidth: number;
    origHeight: number;
    moved: boolean;
  } | null>(null);

  const marqueeStateRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    additive: boolean;
    baseIds: string[];
    moved: boolean;
  } | null>(null);

  React.useEffect(() => {
    setZoomMode("fit");
    setPan({ x: 0, y: 0 });
  }, [fitViewSignal]);

  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      setStageSize({
        width: entry.contentRect.width,
        height: entry.contentRect.height,
      });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Spacebar pan mode
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.tagName === "BUTTON" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!e.repeat) {
        setIsSpaceHeld(true);
      }
      e.preventDefault();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        setIsSpaceHeld(false);
      }
    };
    const onBlur = () => setIsSpaceHeld(false);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, []);

  const oriented = getOrientedDimensions(profile.device, profile.orientation);
  const bezelPadding = profile.device.category === "tablet" ? 18 : 12;
  const screenW = oriented.logicalWidth;
  const screenH = oriented.logicalHeight;
  const outerW = screenW + bezelPadding * 2;
  const outerH = screenH + bezelPadding * 2;

  const fitScale = React.useMemo(() => {
    const availW = Math.max(220, stageSize.width - 72);
    const availH = Math.max(220, stageSize.height - 116);
    const raw = Math.min(availW / outerW, availH / outerH, 1.15);
    return Math.max(0.28, Number(raw.toFixed(3)));
  }, [stageSize.width, stageSize.height, outerW, outerH]);

  const effectiveScale = zoomMode === "fit" ? fitScale : manualZoom;

  const setZoomStep = React.useCallback(
    (delta: number) => {
      const base = zoomMode === "fit" ? fitScale : manualZoom;
      const next = Math.max(
        MIN_ZOOM,
        Math.min(MAX_ZOOM, Math.round((base + delta) * 20) / 20)
      );
      setZoomMode("manual");
      setManualZoom(next);
    },
    [zoomMode, fitScale, manualZoom]
  );

  // Ctrl/Cmd + Wheel zoom on stage
  React.useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const delta = -e.deltaY * 0.0016;
        setZoomMode("manual");
        setManualZoom((prev) => {
          const base = zoomMode === "fit" ? fitScale : prev;
          return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number((base + delta).toFixed(3))));
        });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomMode, fitScale]);

  const screenCornerRadius = Math.max(
    8,
    Math.min(profile.device.cornerRadius, Math.min(screenW, screenH) * 0.22)
  );
  const outerCornerRadius = screenCornerRadius + bezelPadding;
  const lightBackdrop = isLightHex(profile.canvasBackground);

  const screenThemeVars: React.CSSProperties = lightBackdrop
    ? ({
        "--background": profile.canvasBackground,
        "--card": "#FFFFFF",
        "--well": "#E8EAEE",
        "--foreground": "#171717",
        "--muted-foreground": "#525252",
        "--border": "rgba(23, 23, 23, 0.11)",
        "--hairline-strong": "rgba(23, 23, 23, 0.2)",
      } as React.CSSProperties)
    : ({
        "--background": profile.canvasBackground,
        "--card": "#1B1B1E",
        "--well": "#252529",
        "--foreground": "#EDEDED",
        "--muted-foreground": "#A1A1A6",
        "--border": "rgba(237, 237, 237, 0.1)",
        "--hairline-strong": "rgba(237, 237, 237, 0.19)",
      } as React.CSSProperties);

  const getScreenPercentFromClient = React.useCallback(
    (clientX: number, clientY: number) => {
      const rect = screenRef.current?.getBoundingClientRect();
      if (!rect || rect.width === 0 || rect.height === 0) {
        return { x: 50, y: 50 };
      }
      const rawX = ((clientX - rect.left) / rect.width) * 100;
      const rawY = ((clientY - rect.top) / rect.height) * 100;
      return { x: clampPercent(rawX), y: clampPercent(rawY) };
    },
    []
  );

  // Stage panning (Space + Drag or Middle mouse)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || (isSpaceHeld && e.button === 0)) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      panStateRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: pan.x,
        origPanY: pan.y,
      };
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ps = panStateRef.current;
    if (!ps || ps.pointerId !== e.pointerId) return;
    setPan({
      x: ps.origPanX + (e.clientX - ps.startX),
      y: ps.origPanY + (e.clientY - ps.startY),
    });
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ps = panStateRef.current;
    if (!ps || ps.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    panStateRef.current = null;
    setIsPanning(false);
  };

  // Drag-from-sidebar handlers with live placement reticle
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    const pt = getScreenPercentFromClient(e.clientX, e.clientY);
    const snappedX = snapToGrid(pt.x, profile.gridSnap);
    const snappedY = snapToGrid(pt.y, profile.gridSnap);
    setDropPreview((prev) =>
      prev && prev.x === snappedX && prev.y === snappedY
        ? prev
        : { x: snappedX, y: snappedY }
    );
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDropPreview(null);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDropPreview(null);
    const raw = e.dataTransfer.getData(WIDGET_MIME_TYPE);
    if (!raw) return;

    let template: WidgetPaletteTemplate;
    try {
      template = JSON.parse(raw) as WidgetPaletteTemplate;
    } catch {
      return;
    }

    const pt = getScreenPercentFromClient(e.clientX, e.clientY);
    onDropTemplate(
      template,
      snapToGrid(pt.x, profile.gridSnap),
      snapToGrid(pt.y, profile.gridSnap)
    );
  };

  // Marquee selection on empty device screen
  const handleScreenPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "edit" || e.button !== 0 || isSpaceHeld) return;
    e.stopPropagation();
    const rect = screenRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const startX = ((e.clientX - rect.left) / rect.width) * 100;
    const startY = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.setPointerCapture(e.pointerId);
    marqueeStateRef.current = {
      pointerId: e.pointerId,
      startX,
      startY,
      additive: e.shiftKey,
      baseIds: e.shiftKey ? selectedWidgetIds : [],
      moved: false,
    };
  };

  const handleScreenPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ms = marqueeStateRef.current;
    if (!ms || ms.pointerId !== e.pointerId) return;
    const rect = screenRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const curX = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const curY = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    if (!ms.moved && Math.hypot(curX - ms.startX, curY - ms.startY) < 1) return;
    ms.moved = true;
    setActiveInteraction("marquee");

    const minX = Math.min(ms.startX, curX);
    const maxX = Math.max(ms.startX, curX);
    const minY = Math.min(ms.startY, curY);
    const maxY = Math.max(ms.startY, curY);
    setMarquee({ x1: minX, y1: minY, x2: maxX, y2: maxY });

    const hitIds = profile.widgets
      .filter(
        (w) =>
          !w.hidden &&
          w.x >= minX &&
          w.x <= maxX &&
          w.y >= minY &&
          w.y <= maxY
      )
      .map((w) => w.id);

    const nextIds = ms.additive
      ? Array.from(new Set([...ms.baseIds, ...hitIds]))
      : hitIds;
    onSelectWidgets(nextIds);
  };

  const handleScreenPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ms = marqueeStateRef.current;
    if (!ms || ms.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const didMove = ms.moved;
    marqueeStateRef.current = null;
    setMarquee(null);
    setActiveInteraction("idle");
    if (!didMove && !ms.additive) {
      onSelectWidgets([]);
    }
  };

  // Widget drag + smart alignment guides + Alt-drag duplicate
  const handleWidgetPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    widget: DeckWidget
  ) => {
    if (mode !== "edit" || e.button !== 0 || isSpaceHeld) return;
    e.stopPropagation();
    e.preventDefault();

    let nextSelectedIds: string[];
    if (e.shiftKey) {
      nextSelectedIds = selectedWidgetIds.includes(widget.id)
        ? selectedWidgetIds.filter((id) => id !== widget.id)
        : [...selectedWidgetIds, widget.id];
      onSelectWidgets(nextSelectedIds);
      return;
    }

    if (selectedWidgetIds.includes(widget.id)) {
      nextSelectedIds = selectedWidgetIds;
    } else {
      nextSelectedIds = [widget.id];
      onSelectWidgets(nextSelectedIds);
    }

    if (widget.locked) return;

    // Alt + Drag duplicates selection cleanly in place
    let dragTargets = profile.widgets.filter(
      (w) => nextSelectedIds.includes(w.id) && !w.locked
    );
    let primaryId = widget.id;

    if (e.altKey && dragTargets.length > 0) {
      const copies = onDuplicateWidgets(
        dragTargets.map((w) => w.id),
        { x: 0, y: 0 }
      );
      if (copies.length > 0) {
        dragTargets = copies;
        primaryId = copies[0].id;
      }
    }

    if (dragTargets.length === 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      primaryId,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origins: dragTargets.map((w) => ({ id: w.id, x: w.x, y: w.y })),
      moved: false,
    };
  };

  const handleWidgetPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const rect = screenRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;

    const rawDx = ((e.clientX - drag.startClientX) / rect.width) * 100;
    const rawDy = ((e.clientY - drag.startClientY) / rect.height) * 100;
    if (!drag.moved && Math.hypot(rawDx, rawDy) < 0.25) return;
    if (!drag.moved) {
      drag.moved = true;
      setActiveInteraction("drag");
    }

    const primaryOrigin =
      drag.origins.find((o) => o.id === drag.primaryId) ?? drag.origins[0];
    const disableSnap = e.altKey;

    let targetX = clampPercent(primaryOrigin.x + rawDx);
    let targetY = clampPercent(primaryOrigin.y + rawDy);
    let guideX: number | null = null;
    let guideY: number | null = null;

    if (!disableSnap) {
      // Collect magnetic snap candidates: screen center + other visible widgets
      const draggedSet = new Set(drag.origins.map((o) => o.id));
      const xCandidates = [50];
      const yCandidates = [50];
      for (const other of profile.widgets) {
        if (draggedSet.has(other.id) || other.hidden) continue;
        xCandidates.push(other.x);
        yCandidates.push(other.y);
      }

      let bestXDist = SNAP_THRESHOLD;
      for (const cx of xCandidates) {
        const d = Math.abs(targetX - cx);
        if (d < bestXDist) {
          bestXDist = d;
          guideX = cx;
        }
      }

      let bestYDist = SNAP_THRESHOLD;
      for (const cy of yCandidates) {
        const d = Math.abs(targetY - cy);
        if (d < bestYDist) {
          bestYDist = d;
          guideY = cy;
        }
      }

      if (guideX !== null) {
        targetX = guideX;
      } else if (profile.gridSnap) {
        targetX = snapToGrid(targetX, true);
      } else {
        targetX = Math.round(targetX * 10) / 10;
      }

      if (guideY !== null) {
        targetY = guideY;
      } else if (profile.gridSnap) {
        targetY = snapToGrid(targetY, true);
      } else {
        targetY = Math.round(targetY * 10) / 10;
      }
    } else {
      targetX = Math.round(targetX * 10) / 10;
      targetY = Math.round(targetY * 10) / 10;
    }

    const appliedDx = targetX - primaryOrigin.x;
    const appliedDy = targetY - primaryOrigin.y;

    setActiveGuides({ x: guideX, y: guideY });
    onBatchUpdateWidgets(
      drag.origins.map((o) => ({
        id: o.id,
        patch: {
          x: clampPercent(Math.round((o.x + appliedDx) * 10) / 10),
          y: clampPercent(Math.round((o.y + appliedDy) * 10) / 10),
        },
      })),
      false
    );
  };

  const handleWidgetPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const didMove = drag.moved;
    dragStateRef.current = null;
    setActiveGuides({ x: null, y: null });
    setActiveInteraction("idle");
    if (didMove) {
      onCommitHistory();
    }
  };

  // 4-corner interactive resize handles
  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    widget: DeckWidget,
    corner: ResizeCorner
  ) => {
    if (mode !== "edit" || widget.locked) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setActiveInteraction("resize");
    resizeStateRef.current = {
      widgetId: widget.id,
      type: widget.type,
      corner,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origSize: widget.size,
      origWidth: widget.width ?? widget.size,
      origHeight: widget.height ?? Math.round(widget.size * 0.5),
      moved: false,
    };
  };

  const handleResizePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rs = resizeStateRef.current;
    if (!rs || rs.pointerId !== e.pointerId) return;
    const signX = rs.corner === "ne" || rs.corner === "se" ? 1 : -1;
    const signY = rs.corner === "sw" || rs.corner === "se" ? 1 : -1;
    const dx = ((e.clientX - rs.startClientX) / effectiveScale) * signX;
    const dy = ((e.clientY - rs.startClientY) / effectiveScale) * signY;
    if (!rs.moved && Math.hypot(dx, dy) < 1) return;
    rs.moved = true;

    const bounds = getSizeBounds(rs.type);
    if (RECTANGULAR_WIDGET_TYPES.has(rs.type)) {
      const nextW = Math.round(
        Math.max(bounds.minW, Math.min(bounds.maxW, rs.origWidth + dx * 2))
      );
      const nextH = Math.round(
        Math.max(bounds.minH, Math.min(bounds.maxH, rs.origHeight + dy * 2))
      );
      onBatchUpdateWidgets(
        [{ id: rs.widgetId, patch: { width: nextW, height: nextH, size: nextW } }],
        false
      );
    } else {
      const delta = (dx + dy) * 0.9;
      const nextSize = Math.round(
        Math.max(bounds.minSize, Math.min(bounds.maxSize, rs.origSize + delta))
      );
      onBatchUpdateWidgets([{ id: rs.widgetId, patch: { size: nextSize } }], false);
    }
  };

  const handleResizePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const rs = resizeStateRef.current;
    if (!rs || rs.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const didMove = rs.moved;
    resizeStateRef.current = null;
    setActiveInteraction("idle");
    if (didMove) {
      onCommitHistory();
    }
  };

  const visibleWidgets = profile.widgets.filter((w) => !w.hidden);
  const selectedSet = React.useMemo(
    () => new Set(selectedWidgetIds),
    [selectedWidgetIds]
  );
  const singleSelectedWidget =
    selectedWidgetIds.length === 1
      ? profile.widgets.find((w) => w.id === selectedWidgetIds[0]) ?? null
      : null;

  // Component-only drag preview from sidebar (snaps onto screen with live guides)
  const palettePreviewWidget = React.useMemo<DeckWidget | null>(() => {
    if (!activePaletteDrag) return null;
    const tpl = activePaletteDrag.template;
    return {
      id: "__drag_preview__",
      type: tpl.type,
      label: tpl.defaultLabel,
      x: 50,
      y: 50,
      size: tpl.size,
      ...(tpl.width !== undefined ? { width: tpl.width } : {}),
      ...(tpl.height !== undefined ? { height: tpl.height } : {}),
      color: profile.accentColor || "#D63F26",
      opacity: 0.94,
      config: { ...tpl.config },
    };
  }, [activePaletteDrag?.template, profile.accentColor]);

  const paletteDropState = React.useMemo<{
    overScreen: boolean;
    x: number;
    y: number;
    guideX: number | null;
    guideY: number | null;
  } | null>(() => {
    if (!activePaletteDrag) return null;
    const rect = screenRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { overScreen: false, x: 50, y: 50, guideX: null, guideY: null };
    }
    const pad = 16;
    const overScreen =
      activePaletteDrag.clientX >= rect.left - pad &&
      activePaletteDrag.clientX <= rect.right + pad &&
      activePaletteDrag.clientY >= rect.top - pad &&
      activePaletteDrag.clientY <= rect.bottom + pad;

    if (!overScreen) {
      return { overScreen: false, x: 50, y: 50, guideX: null, guideY: null };
    }

    let targetX = clampPercent(
      ((activePaletteDrag.clientX - rect.left) / rect.width) * 100
    );
    let targetY = clampPercent(
      ((activePaletteDrag.clientY - rect.top) / rect.height) * 100
    );
    let guideX: number | null = null;
    let guideY: number | null = null;

    if (!activePaletteDrag.altKey) {
      const xCandidates = [50, ...visibleWidgets.map((w) => w.x)];
      const yCandidates = [50, ...visibleWidgets.map((w) => w.y)];

      let bestXDist = SNAP_THRESHOLD;
      for (const cx of xCandidates) {
        const d = Math.abs(targetX - cx);
        if (d < bestXDist) {
          bestXDist = d;
          guideX = cx;
        }
      }

      let bestYDist = SNAP_THRESHOLD;
      for (const cy of yCandidates) {
        const d = Math.abs(targetY - cy);
        if (d < bestYDist) {
          bestYDist = d;
          guideY = cy;
        }
      }

      targetX =
        guideX !== null
          ? guideX
          : snapToGrid(targetX, profile.gridSnap);
      targetY =
        guideY !== null
          ? guideY
          : snapToGrid(targetY, profile.gridSnap);
    } else {
      targetX = Math.round(targetX * 10) / 10;
      targetY = Math.round(targetY * 10) / 10;
    }

    return { overScreen: true, x: targetX, y: targetY, guideX, guideY };
  }, [activePaletteDrag, visibleWidgets, profile.gridSnap]);

  const paletteDropRef = React.useRef(paletteDropState);
  paletteDropRef.current = paletteDropState;

  React.useEffect(() => {
    if (!activePaletteDrag) return;
    const handlePointerUp = () => {
      const latest = paletteDropRef.current;
      if (latest?.overScreen) {
        onDropTemplate(activePaletteDrag.template, latest.x, latest.y);
      }
      onEndPaletteDrag();
    };
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", onEndPaletteDrag);
    return () => {
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", onEndPaletteDrag);
    };
  }, [activePaletteDrag?.template, onDropTemplate, onEndPaletteDrag]);

  const effectiveGuideX = activeGuides.x ?? paletteDropState?.guideX ?? null;
  const effectiveGuideY = activeGuides.y ?? paletteDropState?.guideY ?? null;
  const isOverDropScreen = Boolean(dropPreview || paletteDropState?.overScreen);

  const isDirectTransform = isPanning || activeInteraction === "resize";

  return (
    <div
      ref={stageRef}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onClick={() => {
        if (mode === "edit" && !isPanning) onSelectWidgets([]);
      }}
      onContextMenu={(e) => {
        if (mode !== "edit") return;
        e.preventDefault();
        const pt = getScreenPercentFromClient(e.clientX, e.clientY);
        onOpenContextMenu({
          x: e.clientX,
          y: e.clientY,
          target: "canvas",
          canvasX: snapToGrid(pt.x, profile.gridSnap),
          canvasY: snapToGrid(pt.y, profile.gridSnap),
        });
      }}
      className={cn(
        "relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-deep p-6 select-none sm:p-10",
        isPanning
          ? "cursor-grabbing"
          : isSpaceHeld
            ? "cursor-grab"
            : "cursor-default"
      )}
    >
      {/* Subtle architectural drafting crosshairs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
      >
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-border" />
        <div className="absolute right-0 left-0 top-1/2 h-px bg-border" />
      </div>

      {/* Smoothly transformed device housing */}
      <motion.div
        animate={{
          x: pan.x,
          y: pan.y,
          scale: effectiveScale,
        }}
        transition={
          isDirectTransform
            ? { duration: 0 }
            : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
        }
        style={{
          width: outerW,
          height: outerH,
          borderRadius: outerCornerRadius,
          padding: bezelPadding,
          transformOrigin: "center center",
        }}
        className={cn(
          "relative shrink-0 border bg-[#1B1B1E] shadow-[0_24px_60px_rgba(0,0,0,0.34),0_2px_0_rgba(255,255,255,0.06)_inset] transition-[border-color] duration-150",
          isOverDropScreen ? "border-[#D63F26]" : "border-white/14"
        )}
      >
        {/* Hardware volume & power rails */}
        {profile.orientation === "landscape" ? (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-[2px] left-[22%] h-[2px] w-10 rounded-t bg-white/18"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-[2px] left-[32%] h-[2px] w-10 rounded-t bg-white/18"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[2px] left-[26%] h-[2px] w-14 rounded-b bg-white/18"
            />
          </>
        ) : (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[22%] -left-[2px] h-10 w-[2px] rounded-l bg-white/18"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[32%] -left-[2px] h-10 w-[2px] rounded-l bg-white/18"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-[26%] -right-[2px] h-14 w-[2px] rounded-r bg-white/18"
            />
          </>
        )}

        {/* Bezel-mounted camera lens */}
        {profile.device.camera === "bezel" && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute size-2.5 rounded-full bg-[#09090B] ring-1 ring-white/15",
              profile.orientation === "landscape"
                ? "top-1/2 left-[4px] -translate-y-1/2"
                : "top-[4px] left-1/2 -translate-x-1/2"
            )}
          />
        )}

        {/* Active Interactive Device Screen */}
        <div
          ref={screenRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onPointerDown={handleScreenPointerDown}
          onPointerMove={handleScreenPointerMove}
          onPointerUp={handleScreenPointerUp}
          onPointerCancel={handleScreenPointerUp}
          onClick={(e) => e.stopPropagation()}
          onContextMenu={(e) => {
            if (mode !== "edit") return;
            e.preventDefault();
            e.stopPropagation();
            const pt = getScreenPercentFromClient(e.clientX, e.clientY);
            onOpenContextMenu({
              x: e.clientX,
              y: e.clientY,
              target: "canvas",
              canvasX: snapToGrid(pt.x, profile.gridSnap),
              canvasY: snapToGrid(pt.y, profile.gridSnap),
            });
          }}
          style={{
            width: screenW,
            height: screenH,
            borderRadius: screenCornerRadius,
            backgroundColor: profile.canvasBackground,
            ...screenThemeVars,
          }}
          className={cn(
            "relative overflow-hidden transition-[box-shadow,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
            isOverDropScreen
              ? "ring-2 ring-[#D63F26] ring-inset"
              : "ring-1 ring-white/10 ring-inset"
          )}
        >
          {/* Alignment grid lines */}
          {profile.gridSnap && mode === "edit" && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage: lightBackdrop
                  ? "linear-gradient(to right, rgba(23,23,23,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(23,23,23,0.06) 1px, transparent 1px)"
                  : "linear-gradient(to right, rgba(237,237,237,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(237,237,237,0.05) 1px, transparent 1px)",
                backgroundSize: "10% 10%",
              }}
            >
              <div
                className="absolute top-0 bottom-0 left-1/2 w-px"
                style={{
                  backgroundColor: lightBackdrop
                    ? "rgba(23,23,23,0.12)"
                    : "rgba(237,237,237,0.1)",
                }}
              />
              <div
                className="absolute right-0 left-0 top-1/2 h-px"
                style={{
                  backgroundColor: lightBackdrop
                    ? "rgba(23,23,23,0.12)"
                    : "rgba(237,237,237,0.1)",
                }}
              />
            </div>
          )}

          {/* Safe-area guide */}
          {profile.safeAreaVisible && mode === "edit" && (
            <div
              aria-hidden="true"
              className={cn(
                "pointer-events-none absolute z-10 rounded-[14px] border border-dashed",
                profile.orientation === "landscape"
                  ? "inset-x-[36px] inset-y-[16px]"
                  : "inset-x-[16px] inset-y-[38px]"
              )}
              style={{
                borderColor: lightBackdrop
                  ? "rgba(23,23,23,0.22)"
                  : "rgba(237,237,237,0.2)",
              }}
            >
              <span
                className="absolute top-1.5 right-2.5 font-mono text-[9px] tabular"
                style={{
                  color: lightBackdrop
                    ? "rgba(23,23,23,0.45)"
                    : "rgba(237,237,237,0.4)",
                }}
              >
                Safe area
              </span>
            </div>
          )}

          {/* Magnetic smart alignment guides */}
          {mode === "edit" && effectiveGuideX !== null && (
            <div
              aria-hidden="true"
              style={{ left: `${effectiveGuideX}%` }}
              className="pointer-events-none absolute top-0 bottom-0 z-40 w-px bg-[#D63F26]"
            />
          )}
          {mode === "edit" && effectiveGuideY !== null && (
            <div
              aria-hidden="true"
              style={{ top: `${effectiveGuideY}%` }}
              className="pointer-events-none absolute right-0 left-0 z-40 h-px bg-[#D63F26]"
            />
          )}

          {/* Live component-only placement preview snapped inside screen */}
          {palettePreviewWidget && paletteDropState?.overScreen && (
            <div
              aria-hidden="true"
              style={{
                left: `${paletteDropState.x}%`,
                top: `${paletteDropState.y}%`,
                ...(palettePreviewWidget.color
                  ? ({ "--primary": palettePreviewWidget.color } as React.CSSProperties)
                  : {}),
              }}
              className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2 opacity-90"
            >
              <div className="pointer-events-none absolute -inset-2 rounded-[8px] border border-dashed border-[#D63F26]">
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[4px] bg-[#D63F26] px-1.5 py-0.5 font-mono text-[10px] font-medium text-white tabular">
                  {Math.round(paletteDropState.x)}%, {Math.round(paletteDropState.y)}%
                </div>
              </div>
              {renderControlComponent(palettePreviewWidget)}
            </div>
          )}

          {/* Fallback HTML5 drop reticle */}
          {dropPreview && mode === "edit" && !paletteDropState?.overScreen && (
            <div
              aria-hidden="true"
              style={{ left: `${dropPreview.x}%`, top: `${dropPreview.y}%` }}
              className="pointer-events-none absolute z-40 -translate-x-1/2 -translate-y-1/2"
            >
              <div className="flex size-12 items-center justify-center rounded-full border border-dashed border-[#D63F26] bg-[#D63F26]/10">
                <span className="size-1.5 rounded-full bg-[#D63F26]" />
              </div>
              <div className="mt-1 rounded-[4px] bg-[#D63F26] px-1.5 py-0.5 text-center font-mono text-[10px] font-medium text-white tabular">
                {Math.round(dropPreview.x)}%, {Math.round(dropPreview.y)}%
              </div>
            </div>
          )}

          {/* Marquee box selection overlay */}
          {marquee && mode === "edit" && (
            <div
              aria-hidden="true"
              style={{
                left: `${marquee.x1}%`,
                top: `${marquee.y1}%`,
                width: `${marquee.x2 - marquee.x1}%`,
                height: `${marquee.y2 - marquee.y1}%`,
              }}
              className="pointer-events-none absolute z-40 rounded-[4px] border border-[#D63F26] bg-[#D63F26]/12"
            />
          )}

          {/* Camera cutout */}
          <DeviceCameraCutout
            camera={profile.device.camera}
            orientation={profile.orientation}
          />

          {/* Empty deck hint */}
          {visibleWidgets.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-8 text-center">
              <div
                className="max-w-[260px] rounded-[10px] border border-dashed px-4 py-3 text-xs"
                style={{
                  borderColor: lightBackdrop
                    ? "rgba(23,23,23,0.18)"
                    : "rgba(237,237,237,0.16)",
                  color: lightBackdrop
                    ? "rgba(23,23,23,0.62)"
                    : "rgba(237,237,237,0.6)",
                }}
              >
                Drag controls from the left panel, click a module, or right-click
                here to place controls.
              </div>
            </div>
          )}

          {/* Placed hardware controls */}
          <AnimatePresence initial={false}>
            {visibleWidgets.map((widget, index) => {
              const selected = mode === "edit" && selectedSet.has(widget.id);
              const isSingleSelected =
                selected && selectedWidgetIds.length === 1;
              const hovered =
                mode === "edit" && hoveredWidgetId === widget.id && !selected;
              const isTrigger = widget.type === "analog-trigger";
              const isRect = RECTANGULAR_WIDGET_TYPES.has(widget.type);
              const widgetCssVars: React.CSSProperties = {
                opacity: widget.opacity,
                ...(widget.color
                  ? ({ "--primary": widget.color } as React.CSSProperties)
                  : {}),
                ...(widget.surfaceColor
                  ? ({
                      "--card": widget.surfaceColor,
                      ...(isTrigger ? { "--well": widget.surfaceColor } : {}),
                    } as React.CSSProperties)
                  : {}),
              };

              const isDraggingThis =
                activeInteraction === "drag" && selected;
              const isResizingThis =
                activeInteraction === "resize" && isSingleSelected;

              return (
                <motion.div
                  key={widget.id}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  onPointerEnter={() => setHoveredWidgetId(widget.id)}
                  onPointerLeave={() =>
                    setHoveredWidgetId((prev) =>
                      prev === widget.id ? null : prev
                    )
                  }
                  onPointerDown={
                    mode === "edit"
                      ? (e) => handleWidgetPointerDown(e, widget)
                      : undefined
                  }
                  onPointerMove={
                    mode === "edit" ? handleWidgetPointerMove : undefined
                  }
                  onPointerUp={
                    mode === "edit" ? handleWidgetPointerUp : undefined
                  }
                  onPointerCancel={
                    mode === "edit" ? handleWidgetPointerUp : undefined
                  }
                  onDoubleClick={(e) => {
                    if (mode !== "edit") return;
                    e.stopPropagation();
                    onSelectWidgets([widget.id]);
                    onInspectWidget(widget.id);
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                  }}
                  onContextMenu={(e) => {
                    if (mode !== "edit") return;
                    e.preventDefault();
                    e.stopPropagation();
                    if (!selectedSet.has(widget.id)) {
                      onSelectWidgets([widget.id]);
                    }
                    onOpenContextMenu({
                      x: e.clientX,
                      y: e.clientY,
                      target: "widget",
                      widgetId: widget.id,
                    });
                  }}
                  style={{
                    left: `${widget.x}%`,
                    top: `${widget.y}%`,
                    zIndex: selected ? 30 + index : 20 + index,
                    touchAction: "none",
                  }}
                  className={cn(
                    "absolute -translate-x-1/2 -translate-y-1/2",
                    mode === "edit"
                      ? widget.locked
                        ? "cursor-not-allowed"
                        : "cursor-grab active:cursor-grabbing"
                      : "cursor-default"
                  )}
                >
                  {/* Edit Mode hover & selection chrome */}
                  {mode === "edit" && (
                    <div
                      className={cn(
                        "pointer-events-none absolute -inset-2 rounded-[8px] border transition-colors duration-100",
                        selected
                          ? widget.locked
                            ? "border-dashed border-hairline-strong"
                            : "border-[#D63F26]"
                          : hovered
                            ? lightBackdrop
                              ? "border-black/25"
                              : "border-white/30"
                            : "border-transparent"
                      )}
                    >
                      {/* Top live HUD readout while dragging / resizing */}
                      {selected && (isDraggingThis || isResizingThis) && (
                        <div className="pointer-events-none absolute -top-7 left-1/2 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-[4px] bg-[#D63F26] px-2 py-0.5 font-mono text-[10px] font-medium text-white tabular shadow-[0_4px_12px_rgba(0,0,0,0.28)]">
                          {isResizingThis ? (
                            <span>
                              {isRect
                                ? `${Math.round(widget.width ?? widget.size)} × ${Math.round(widget.height ?? 40)}`
                                : `${Math.round(widget.size)} × ${Math.round(widget.size)}`}
                            </span>
                          ) : (
                            <span>
                              {Math.round(widget.x)}%, {Math.round(widget.y)}%
                            </span>
                          )}
                        </div>
                      )}

                      {/* Subtle locked indicator */}
                      {selected && widget.locked && (
                        <div className="pointer-events-none absolute -top-2.5 -right-2.5 inline-flex size-5 items-center justify-center rounded-full border border-hairline-strong bg-card text-muted-foreground">
                          <Lock className="size-2.5" strokeWidth={1.8} />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Floating micro-toolbar above single selected widget (idle only) */}
                  <AnimatePresence>
                    {isSingleSelected &&
                      activeInteraction === "idle" &&
                      !contextMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: 4, scale: 0.96 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 2, scale: 0.96 }}
                          transition={{
                            duration: 0.14,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => e.stopPropagation()}
                          className="absolute -top-11 left-1/2 z-50 flex -translate-x-1/2 items-center gap-0.5 rounded-[8px] border border-hairline-strong bg-popover p-0.5 text-popover-foreground shadow-[0_8px_22px_rgba(0,0,0,0.26)]"
                        >
                          <button
                            type="button"
                            title="Duplicate"
                            aria-label={`Duplicate ${widget.label}`}
                            onClick={() => onDuplicateWidgets([widget.id])}
                            className="inline-flex size-6 items-center justify-center rounded-[5px] text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
                          >
                            <CopyPlus className="size-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            type="button"
                            title="Mirror across center"
                            aria-label={`Mirror ${widget.label} across center`}
                            onClick={() => onMirrorWidgets([widget.id])}
                            className="inline-flex size-6 items-center justify-center rounded-[5px] text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
                          >
                            <FlipHorizontal2
                              className="size-3.5"
                              strokeWidth={1.5}
                            />
                          </button>
                          <button
                            type="button"
                            title={widget.locked ? "Unlock" : "Lock"}
                            aria-label={
                              widget.locked
                                ? `Unlock ${widget.label}`
                                : `Lock ${widget.label}`
                            }
                            onClick={() => onToggleLockWidgets([widget.id])}
                            className={cn(
                              "inline-flex size-6 items-center justify-center rounded-[5px] transition-colors hover:bg-well",
                              widget.locked
                                ? "text-primary"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            {widget.locked ? (
                              <Unlock className="size-3.5" strokeWidth={1.5} />
                            ) : (
                              <Lock className="size-3.5" strokeWidth={1.5} />
                            )}
                          </button>
                          <span
                            className="mx-0.5 h-3.5 w-px bg-border"
                            aria-hidden="true"
                          />
                          <button
                            type="button"
                            title="Delete"
                            aria-label={`Delete ${widget.label}`}
                            onClick={() => onDeleteWidgets([widget.id])}
                            className="inline-flex size-6 items-center justify-center rounded-[5px] text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" strokeWidth={1.5} />
                          </button>
                        </motion.div>
                      )}
                  </AnimatePresence>

                  {/* 4-corner interactive resize handles (single unlocked selected widget) */}
                  {isSingleSelected && !widget.locked && (
                    <>
                      {(
                        [
                          {
                            corner: "nw",
                            pos: "-top-[12px] -left-[12px]",
                            cursor: "cursor-nwse-resize",
                          },
                          {
                            corner: "ne",
                            pos: "-top-[12px] -right-[12px]",
                            cursor: "cursor-nesw-resize",
                          },
                          {
                            corner: "sw",
                            pos: "-bottom-[12px] -left-[12px]",
                            cursor: "cursor-nesw-resize",
                          },
                          {
                            corner: "se",
                            pos: "-bottom-[12px] -right-[12px]",
                            cursor: "cursor-nwse-resize",
                          },
                        ] as const
                      ).map((handle) => (
                        <button
                          key={handle.corner}
                          type="button"
                          aria-label={`Resize ${widget.label} (${handle.corner})`}
                          onPointerDown={(e) =>
                            handleResizePointerDown(e, widget, handle.corner)
                          }
                          onPointerMove={handleResizePointerMove}
                          onPointerUp={handleResizePointerUp}
                          onPointerCancel={handleResizePointerUp}
                          onClick={(e) => e.stopPropagation()}
                          className={cn(
                            "absolute z-40 size-3 rounded-[2px] border-[1.5px] border-[#D63F26] bg-card transition-transform duration-100 hover:scale-125",
                            handle.pos,
                            handle.cursor
                          )}
                        />
                      ))}
                    </>
                  )}

                  {/* Hardware control surface */}
                  <div
                    style={widgetCssVars}
                    className={cn(
                      mode === "edit"
                        ? "pointer-events-none"
                        : "pointer-events-auto"
                    )}
                  >
                    {renderControlComponent(widget, onTestEvent)}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Home indicator bar */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[6px] left-1/2 z-30 h-[4px] w-[112px] -translate-x-1/2 rounded-full"
            style={{
              backgroundColor: lightBackdrop
                ? "rgba(23,23,23,0.2)"
                : "rgba(237,237,237,0.22)",
            }}
          />
        </div>
      </motion.div>

      {/* Bottom floating zoom, pan & status bar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1.5 rounded-[10px] border border-hairline-strong bg-card px-2 py-1 shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
      >
        <div
          role="group"
          aria-label="Canvas zoom"
          className="flex items-center gap-0.5"
        >
          <button
            type="button"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => setZoomStep(-0.15)}
            className="inline-flex size-6 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
          >
            <Minus className="size-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            title="Reset zoom to 100%"
            onClick={() => {
              setZoomMode("manual");
              setManualZoom(1);
            }}
            className="h-6 min-w-[46px] rounded-[4px] px-1.5 font-mono text-[11px] font-medium text-foreground tabular transition-colors hover:bg-well"
          >
            {Math.round(effectiveScale * 100)}%
          </button>

          <button
            type="button"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => setZoomStep(0.15)}
            className="inline-flex size-6 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
          >
            <Plus className="size-3.5" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            title="Fit view (0)"
            aria-label="Fit view"
            aria-pressed={zoomMode === "fit" && pan.x === 0 && pan.y === 0}
            onClick={() => {
              setZoomMode("fit");
              setPan({ x: 0, y: 0 });
            }}
            className={cn(
              "ml-0.5 inline-flex h-6 items-center gap-1 rounded-[4px] border px-2 text-[11px] font-medium transition-colors",
              zoomMode === "fit" && pan.x === 0 && pan.y === 0
                ? "border-hairline-strong bg-well text-foreground"
                : "border-transparent text-muted-foreground hover:bg-well hover:text-foreground"
            )}
          >
            <Maximize2 className="size-3" strokeWidth={1.5} />
            <span>Fit</span>
          </button>
        </div>

        <span className="h-3.5 w-px bg-border" aria-hidden="true" />

        {isSpaceHeld ? (
          <div className="flex items-center gap-1.5 px-1.5 text-[11px] font-medium text-primary">
            <Hand className="size-3.5" strokeWidth={1.5} />
            <span>Pan</span>
          </div>
        ) : mode === "test" ? (
          <div className="flex items-center gap-2 px-1.5">
            <span className="text-[11px] text-muted-foreground">Input</span>
            <span className="min-w-[116px] font-mono text-[11px] font-medium text-foreground tabular">
              {lastTestEvent || "Idle"}
            </span>
          </div>
        ) : (
          <div className="max-w-[200px] truncate px-1.5 text-[11px] text-muted-foreground">
            {selectedWidgetIds.length > 1 ? (
              <span className="font-medium text-foreground">
                {selectedWidgetIds.length} selected
              </span>
            ) : singleSelectedWidget ? (
              <span className="font-mono tabular">
                {singleSelectedWidget.label} ({Math.round(singleSelectedWidget.x)}%,{" "}
                {Math.round(singleSelectedWidget.y)}%)
              </span>
            ) : (
              <span>
                {profile.widgets.length}{" "}
                {profile.widgets.length === 1 ? "control" : "controls"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Component-only floating drag ghost while dragging outside the device screen */}
      {activePaletteDrag &&
        palettePreviewWidget &&
        !paletteDropState?.overScreen && (
          <div
            aria-hidden="true"
            style={{
              left: activePaletteDrag.clientX,
              top: activePaletteDrag.clientY,
              transform: `translate(-50%, -50%) scale(${Math.min(1, Math.max(0.68, effectiveScale))})`,
              ...screenThemeVars,
              ...(palettePreviewWidget.color
                ? ({ "--primary": palettePreviewWidget.color } as React.CSSProperties)
                : {}),
            }}
            className="pointer-events-none fixed z-[100] opacity-95 drop-shadow-[0_12px_24px_rgba(0,0,0,0.28)]"
          >
            {renderControlComponent(palettePreviewWidget)}
          </div>
        )}
    </div>
  );
}
