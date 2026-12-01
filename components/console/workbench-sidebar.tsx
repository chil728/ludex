"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Plus,
  Search,
  Trash2,
  Unlock,
  X,
} from "lucide-react";
import {
  DpadGlyph,
  FaceGlyph,
  ShoulderGlyph,
  StickGlyph,
  TouchpadGlyph,
} from "@/components/controller";
import type { ContextMenuState } from "@/components/console/workbench-context-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type {
  DeckWidget,
  DeckWidgetConfig,
  DeckWidgetType,
} from "@/lib/profile-types";
import { cn } from "@/lib/utils";

export const WIDGET_MIME_TYPE = "application/x-ludex-widget";

export type SidebarViewMode = "list" | "item";

export type WidgetPaletteCategory =
  | "Movement"
  | "Action"
  | "Shoulders"
  | "Surface & System";

export interface WidgetPaletteTemplate {
  key: string;
  category: WidgetPaletteCategory;
  title: string;
  type: DeckWidgetType;
  defaultLabel: string;
  size: number;
  width?: number;
  height?: number;
  config: DeckWidgetConfig;
}

export const WIDGET_PALETTE: WidgetPaletteTemplate[] = [
  {
    key: "analog-stick-l",
    category: "Movement",
    title: "Analog Stick L",
    type: "analog-stick",
    defaultLabel: "Left Stick",
    size: 108,
    config: { side: "L", deadzone: 10, buttonCode: "L3" },
  },
  {
    key: "analog-stick-r",
    category: "Movement",
    title: "Analog Stick R",
    type: "analog-stick",
    defaultLabel: "Right Stick",
    size: 108,
    config: { side: "R", deadzone: 10, buttonCode: "R3" },
  },
  {
    key: "dpad-8way",
    category: "Movement",
    title: "8-Way D-Pad",
    type: "dpad",
    defaultLabel: "D-Pad",
    size: 116,
    config: { diagonals: true, buttonCode: "DPAD" },
  },
  {
    key: "face-cluster-marks",
    category: "Action",
    title: "Face Cluster",
    type: "face-cluster",
    defaultLabel: "Face Cluster",
    size: 44,
    config: {
      layout: "marks",
      tinted: true,
      shape: "circle",
      buttonCode: "FACE",
    },
  },
  {
    key: "face-cluster-arcade",
    category: "Action",
    title: "Arcade Pair",
    type: "face-cluster",
    defaultLabel: "Arcade Pair",
    size: 52,
    config: {
      layout: "arcade",
      tinted: true,
      shape: "circle",
      buttonCode: "ARCADE",
    },
  },
  {
    key: "action-button-a",
    category: "Action",
    title: "Action Button",
    type: "action-button",
    defaultLabel: "Action A",
    size: 54,
    config: { shape: "circle", buttonCode: "A" },
  },
  {
    key: "analog-trigger-l2",
    category: "Shoulders",
    title: "Trigger L2",
    type: "analog-trigger",
    defaultLabel: "Trigger L2",
    size: 88,
    width: 88,
    height: 40,
    config: { triggerId: "L2", buttonCode: "L2" },
  },
  {
    key: "analog-trigger-r2",
    category: "Shoulders",
    title: "Trigger R2",
    type: "analog-trigger",
    defaultLabel: "Trigger R2",
    size: 88,
    width: 88,
    height: 40,
    config: { triggerId: "R2", buttonCode: "R2" },
  },
  {
    key: "shoulder-bumper-l1",
    category: "Shoulders",
    title: "Shoulder L1",
    type: "shoulder-bumper",
    defaultLabel: "Shoulder L1",
    size: 88,
    width: 88,
    height: 34,
    config: { contour: "left", bumperId: "L1", buttonCode: "L1" },
  },
  {
    key: "shoulder-bumper-r1",
    category: "Shoulders",
    title: "Shoulder R1",
    type: "shoulder-bumper",
    defaultLabel: "Shoulder R1",
    size: 88,
    width: 88,
    height: 34,
    config: { contour: "right", bumperId: "R1", buttonCode: "R1" },
  },
  {
    key: "touchpad",
    category: "Surface & System",
    title: "Touchpad",
    type: "touchpad",
    defaultLabel: "Touchpad",
    size: 176,
    width: 176,
    height: 96,
    config: { buttonCode: "PAD" },
  },
  {
    key: "system-pill-start",
    category: "Surface & System",
    title: "System Pill",
    type: "system-pill",
    defaultLabel: "Start",
    size: 64,
    width: 64,
    height: 24,
    config: { buttonCode: "START" },
  },
];

const CATEGORY_ORDER: WidgetPaletteCategory[] = [
  "Movement",
  "Action",
  "Shoulders",
  "Surface & System",
];

export function createWidgetFromTemplate(
  template: WidgetPaletteTemplate,
  x: number,
  y: number,
  accentColor: string
): DeckWidget {
  const uid = `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: uid,
    type: template.type,
    label: template.defaultLabel,
    x: Math.max(4, Math.min(96, Math.round(x))),
    y: Math.max(4, Math.min(96, Math.round(y))),
    size: template.size,
    ...(template.width !== undefined ? { width: template.width } : {}),
    ...(template.height !== undefined ? { height: template.height } : {}),
    color: accentColor || "#D63F26",
    opacity: 1,
    config: { ...template.config },
  };
}

function PalettePreviewGlyph({
  template,
  size = 28,
}: {
  template: WidgetPaletteTemplate;
  size?: number;
}) {
  switch (template.type) {
    case "analog-stick":
      return <StickGlyph side={template.config.side ?? "L"} size={size} />;
    case "dpad":
      return <DpadGlyph size={size} />;
    case "face-cluster":
      if (template.config.layout === "arcade") {
        return (
          <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
            <circle
              cx="10.5"
              cy="16"
              r="6.2"
              fill="var(--card)"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <circle
              cx="22"
              cy="16"
              r="6.2"
              fill="var(--card)"
              stroke="#D63F26"
              strokeWidth="1.6"
            />
          </svg>
        );
      }
      return <FaceGlyph markKey="S" size={size} tinted />;
    case "action-button":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <circle
            cx="16"
            cy="16"
            r="10.5"
            fill="var(--card)"
            stroke="currentColor"
            strokeWidth="1.7"
          />
          <text
            x="16"
            y="20"
            textAnchor="middle"
            fontFamily="var(--font-mono)"
            fontSize="11"
            fontWeight="500"
            fill="currentColor"
          >
            A
          </text>
        </svg>
      );
    case "analog-trigger":
      return (
        <ShoulderGlyph
          label={template.config.triggerId ?? "L2"}
          size={size}
        />
      );
    case "shoulder-bumper":
      return (
        <ShoulderGlyph
          label={template.config.bumperId ?? "L1"}
          size={size}
        />
      );
    case "touchpad":
      return <TouchpadGlyph size={size} />;
    case "system-pill":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
          <rect
            x="4"
            y="10.5"
            width="24"
            height="11"
            rx="5.5"
            fill="var(--card)"
            stroke="currentColor"
            strokeWidth="1.6"
          />
          <line
            x1="11"
            y1="16"
            x2="21"
            y2="16"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}

function getWidgetShortTag(widget: DeckWidget): string {
  switch (widget.type) {
    case "analog-stick":
      return `Stick ${widget.config.side ?? "L"}`;
    case "dpad":
      return "D-Pad";
    case "face-cluster":
      return widget.config.layout === "arcade" ? "Arcade" : "Cluster";
    case "analog-trigger":
      return widget.config.triggerId ?? "L2";
    case "shoulder-bumper":
      return widget.config.bumperId ?? "L1";
    case "touchpad":
      return "Pad";
    case "action-button":
      return widget.config.buttonCode || "Btn";
    case "system-pill":
      return widget.config.buttonCode || "Pill";
  }
}

export interface ActivePaletteDrag {
  template: WidgetPaletteTemplate;
  clientX: number;
  clientY: number;
  altKey: boolean;
}

export interface WorkbenchSidebarProps {
  width: number;
  viewMode: SidebarViewMode;
  onChangeViewMode: (mode: SidebarViewMode) => void;
  widgets: DeckWidget[];
  selectedWidgetIds: string[];
  mode: "edit" | "test";
  onAddWidget: (template: WidgetPaletteTemplate) => void;
  onStartDragTemplate: (
    template: WidgetPaletteTemplate,
    clientX: number,
    clientY: number,
    altKey: boolean
  ) => void;
  onSelectWidget: (id: string, additive?: boolean) => void;
  onToggleLockWidget: (id: string) => void;
  onToggleHiddenWidget: (id: string) => void;
  onDuplicateWidget: (id: string) => void;
  onDeleteWidget: (id: string) => void;
  onOpenContextMenu: (menu: ContextMenuState) => void;
}

export function WorkbenchSidebar({
  width,
  viewMode,
  onChangeViewMode,
  widgets,
  selectedWidgetIds,
  mode,
  onAddWidget,
  onStartDragTemplate,
  onSelectWidget,
  onToggleLockWidget,
  onToggleHiddenWidget,
  onDuplicateWidget,
  onDeleteWidget,
  onOpenContextMenu,
}: WorkbenchSidebarProps) {
  const [query, setQuery] = React.useState("");
  const [layersOpen, setLayersOpen] = React.useState(true);
  const suppressClickRef = React.useRef(false);
  const viewSwitchId = React.useId();

  const beginItemPointerDown = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>, item: WidgetPaletteTemplate) => {
      if (e.button !== 0) return;
      const startX = e.clientX;
      const startY = e.clientY;
      const pointerId = e.pointerId;
      let started = false;

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (!started && Math.hypot(ev.clientX - startX, ev.clientY - startY) >= 5) {
          started = true;
          suppressClickRef.current = true;
          cleanup();
          onStartDragTemplate(item, ev.clientX, ev.clientY, ev.altKey);
        }
      };

      const onEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onEnd);
        window.removeEventListener("pointercancel", onEnd);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onEnd);
      window.addEventListener("pointercancel", onEnd);
    },
    [onStartDragTemplate]
  );

  const normalizedQuery = query.trim().toLowerCase();
  const selectedSet = React.useMemo(
    () => new Set(selectedWidgetIds),
    [selectedWidgetIds]
  );

  const groupedTemplates = React.useMemo(() => {
    return CATEGORY_ORDER.map((category) => {
      const items = WIDGET_PALETTE.filter((item) => {
        if (item.category !== category) return false;
        if (!normalizedQuery) return true;
        return (
          item.title.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          item.type.toLowerCase().includes(normalizedQuery)
        );
      });
      return { category, items };
    }).filter((group) => group.items.length > 0);
  }, [normalizedQuery]);

  // Display top-most layer first
  const orderedLayers = React.useMemo(() => [...widgets].reverse(), [widgets]);
  const itemGridCols = width >= 332 ? "grid-cols-3" : "grid-cols-2";

  return (
    <aside
      aria-label="Hardware controls library"
      style={{ width }}
      className="flex h-full shrink-0 flex-col overflow-hidden bg-card"
    >
      {/* Library header, view toggle, and filter */}
      <div className="shrink-0 border-b border-border px-3 py-3">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-foreground">
            Controls
          </span>

          {/* List / Item view toggle */}
          <div
            role="group"
            aria-label="Controls view layout"
            className="inline-flex items-center gap-0.5 rounded-[8px] border border-border bg-well p-0.5"
          >
            {(
              [
                { value: "list", label: "List view", icon: List },
                { value: "item", label: "Item view", icon: LayoutGrid },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = viewMode === opt.value;
              return (
                <Tooltip key={opt.value}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      aria-label={opt.label}
                      aria-pressed={active}
                      onClick={() => onChangeViewMode(opt.value)}
                      className={cn(
                        "relative z-0 inline-flex size-6 items-center justify-center rounded-[5px] transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        active
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={viewSwitchId}
                          transition={{
                            duration: 0.18,
                            ease: [0.22, 1, 0.36, 1],
                          }}
                          className="absolute inset-0 -z-10 rounded-[5px] border border-hairline-strong bg-card"
                        />
                      )}
                      <Icon className="size-3.5" strokeWidth={1.5} />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="bottom" sideOffset={6}>
                    {opt.label}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-text-tertiary"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter controls"
            aria-label="Filter hardware controls"
            className="h-8 w-full rounded-[8px] border border-border bg-well pl-8 pr-7 text-xs text-foreground placeholder:text-text-tertiary transition-colors duration-150 outline-none focus:border-hairline-strong"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear filter"
              className="absolute top-1/2 right-1.5 inline-flex size-5 -translate-y-1/2 items-center justify-center rounded-[4px] text-text-tertiary transition-colors hover:text-foreground"
            >
              <X className="size-3" strokeWidth={1.5} />
            </button>
          )}
        </div>
      </div>

      {/* Draggable widget catalog */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {groupedTemplates.length === 0 ? (
          <div className="rounded-[8px] border border-border bg-well px-3 py-4 text-center text-xs text-muted-foreground">
            No controls match that filter.
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={viewMode}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              {groupedTemplates.map((group) => (
                <div key={group.category}>
                  <div className="mb-1.5 px-1 text-xs font-medium text-muted-foreground">
                    {group.category}
                  </div>

                  {viewMode === "list" ? (
                    <div className="space-y-1">
                      {group.items.map((item) => (
                        <div
                          key={item.key}
                          role="button"
                          tabIndex={0}
                          onPointerDown={(e) => beginItemPointerDown(e, item)}
                          onClick={() => {
                            if (suppressClickRef.current) {
                              suppressClickRef.current = false;
                              return;
                            }
                            onAddWidget(item);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onAddWidget(item);
                            }
                          }}
                          aria-label={`Add or drag ${item.title} to device screen`}
                          className="group flex h-10 cursor-grab items-center justify-between gap-2 rounded-[8px] border border-transparent px-1.5 transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] select-none outline-none hover:border-border hover:bg-well focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98] active:cursor-grabbing"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex size-7 shrink-0 items-center justify-center rounded-[6px] border border-border bg-background text-foreground">
                              <PalettePreviewGlyph template={item} size={22} />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-[13px] leading-tight font-medium text-foreground">
                                {item.title}
                              </div>
                              <div className="font-mono text-[10px] text-text-tertiary tabular">
                                {item.width && item.height
                                  ? `${item.width} × ${item.height}`
                                  : `${item.size} px`}
                              </div>
                            </div>
                          </div>

                          <button
                            type="button"
                            tabIndex={-1}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddWidget(item);
                            }}
                            aria-label={`Place ${item.title} at screen center`}
                            className="inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] border border-transparent text-text-tertiary transition-colors duration-150 group-hover:border-border group-hover:bg-card group-hover:text-foreground hover:border-hairline-strong"
                          >
                            <Plus className="size-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className={cn("grid gap-2", itemGridCols)}>
                      {group.items.map((item) => (
                        <div
                          key={item.key}
                          role="button"
                          tabIndex={0}
                          onPointerDown={(e) => beginItemPointerDown(e, item)}
                          onClick={() => {
                            if (suppressClickRef.current) {
                              suppressClickRef.current = false;
                              return;
                            }
                            onAddWidget(item);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onAddWidget(item);
                            }
                          }}
                          aria-label={`Add or drag ${item.title} to device screen`}
                          className="group relative flex cursor-grab flex-col items-center rounded-[8px] border border-border bg-background p-2 text-center transition-[background-color,border-color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] select-none outline-none hover:border-hairline-strong hover:bg-well focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.975] active:cursor-grabbing"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 right-1.5 inline-flex size-4 items-center justify-center rounded-[4px] bg-card text-muted-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100"
                          >
                            <Plus className="size-3" strokeWidth={1.5} />
                          </span>

                          <div className="flex h-12 w-full items-center justify-center rounded-[6px] bg-well text-foreground transition-colors duration-150 group-hover:bg-card">
                            <PalettePreviewGlyph template={item} size={32} />
                          </div>

                          <span className="mt-1.5 w-full truncate text-xs font-medium text-foreground">
                            {item.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Collapsible Placed layers section */}
      <div className="shrink-0 border-t border-border bg-background/60">
        <button
          type="button"
          onClick={() => setLayersOpen((prev) => !prev)}
          aria-expanded={layersOpen}
          className="flex h-10 w-full items-center justify-between px-3 text-left transition-colors hover:bg-well/70"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-foreground">
            {layersOpen ? (
              <ChevronDown
                className="size-3.5 text-muted-foreground"
                strokeWidth={1.5}
              />
            ) : (
              <ChevronRight
                className="size-3.5 text-muted-foreground"
                strokeWidth={1.5}
              />
            )}
            <Layers
              className="size-3.5 text-muted-foreground"
              strokeWidth={1.5}
            />
            <span>Layers</span>
          </span>
          <span className="font-mono text-[11px] text-text-tertiary tabular">
            {widgets.length}
          </span>
        </button>

        <AnimatePresence initial={false}>
          {layersOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden border-t border-border"
            >
              <div className="max-h-[212px] overflow-y-auto px-2 py-2">
                {orderedLayers.length === 0 ? (
                  <div className="px-2 py-3 text-center text-xs text-text-tertiary">
                    Drag a control or click any module above to place it.
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    {orderedLayers.map((widget) => {
                      const selected =
                        mode === "edit" && selectedSet.has(widget.id);
                      return (
                        <div
                          key={widget.id}
                          role="button"
                          tabIndex={0}
                          onClick={(e) => onSelectWidget(widget.id, e.shiftKey)}
                          onContextMenu={(e) => {
                            if (mode !== "edit") return;
                            e.preventDefault();
                            if (!selectedSet.has(widget.id)) {
                              onSelectWidget(widget.id, false);
                            }
                            onOpenContextMenu({
                              x: e.clientX,
                              y: e.clientY,
                              target: "widget",
                              widgetId: widget.id,
                            });
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onSelectWidget(widget.id, e.shiftKey);
                            }
                          }}
                          className={cn(
                            "group flex h-8 items-center justify-between gap-2 rounded-[6px] border px-2 text-xs transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            selected
                              ? "border-hairline-strong bg-well text-foreground"
                              : "border-transparent text-muted-foreground hover:bg-well/60 hover:text-foreground",
                            widget.hidden && "opacity-55"
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-2 shrink-0 rounded-full border border-hairline-strong"
                              style={{ backgroundColor: widget.color }}
                              aria-hidden="true"
                            />
                            <span className="truncate font-medium">
                              {widget.label}
                            </span>
                          </div>

                          <div className="flex shrink-0 items-center gap-0.5">
                            {!widget.locked && !widget.hidden && (
                              <span className="font-mono text-[10px] text-text-tertiary tabular group-hover:hidden">
                                {getWidgetShortTag(widget)}
                              </span>
                            )}

                            <button
                              type="button"
                              title={widget.hidden ? "Show" : "Hide"}
                              aria-label={
                                widget.hidden
                                  ? `Show ${widget.label}`
                                  : `Hide ${widget.label}`
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleHiddenWidget(widget.id);
                              }}
                              className={cn(
                                "size-5 items-center justify-center rounded-[4px] transition-colors hover:bg-card hover:text-foreground",
                                widget.hidden
                                  ? "inline-flex text-primary"
                                  : "hidden text-muted-foreground group-hover:inline-flex"
                              )}
                            >
                              {widget.hidden ? (
                                <EyeOff className="size-3" strokeWidth={1.5} />
                              ) : (
                                <Eye className="size-3" strokeWidth={1.5} />
                              )}
                            </button>

                            <button
                              type="button"
                              title={widget.locked ? "Unlock" : "Lock"}
                              aria-label={
                                widget.locked
                                  ? `Unlock ${widget.label}`
                                  : `Lock ${widget.label}`
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLockWidget(widget.id);
                              }}
                              className={cn(
                                "size-5 items-center justify-center rounded-[4px] transition-colors hover:bg-card hover:text-foreground",
                                widget.locked
                                  ? "inline-flex text-primary"
                                  : "hidden text-muted-foreground group-hover:inline-flex"
                              )}
                            >
                              {widget.locked ? (
                                <Lock className="size-3" strokeWidth={1.5} />
                              ) : (
                                <Unlock className="size-3" strokeWidth={1.5} />
                              )}
                            </button>

                            <button
                              type="button"
                              title="Duplicate"
                              aria-label={`Duplicate ${widget.label}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateWidget(widget.id);
                              }}
                              className="hidden size-5 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-card hover:text-foreground group-hover:inline-flex"
                            >
                              <Copy className="size-3" strokeWidth={1.5} />
                            </button>

                            <button
                              type="button"
                              title="Delete"
                              aria-label={`Delete ${widget.label}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteWidget(widget.id);
                              }}
                              className="hidden size-5 items-center justify-center rounded-[4px] text-muted-foreground transition-colors hover:bg-card hover:text-destructive group-hover:inline-flex"
                            >
                              <Trash2 className="size-3" strokeWidth={1.5} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
