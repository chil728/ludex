"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Lock,
  RotateCcw,
  Trash2,
  Unlock,
} from "lucide-react";
import { DeviceThumbnail } from "@/components/console/device-thumbnail";
import type { AlignmentAction } from "@/components/console/workbench-context-menu";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  getOrientedDimensions,
  type DeckProfile,
  type DeckWidget,
  type DeckWidgetConfig,
  type DeckWidgetType,
  type DeviceCameraStyle,
} from "@/lib/profile-types";
import { cn } from "@/lib/utils";

export type InspectorTab = "customize" | "device";

const ACCENT_PRESETS = [
  "#D63F26",
  "#3B82C4",
  "#15803D",
  "#D4881F",
  "#EDEDED",
  "#171717",
] as const;

const SURFACE_PRESETS = [
  "#19191B",
  "#232325",
  "#2C3036",
  "#F2F3F5",
  "#FFFFFF",
] as const;

const CANVAS_BACKDROP_PRESETS = [
  "#0F0F10",
  "#141415",
  "#19191B",
  "#1E2228",
  "#F2F3F5",
  "#FAFAFA",
] as const;

const WIDGET_TYPE_LABELS: Record<DeckWidgetType, string> = {
  "analog-stick": "Analog Stick",
  dpad: "8-Way D-Pad",
  "face-cluster": "Face Cluster",
  "analog-trigger": "Analog Trigger",
  "shoulder-bumper": "Shoulder Bumper",
  touchpad: "Touchpad",
  "action-button": "Action Button",
  "system-pill": "System Pill",
};

const CAMERA_STYLE_LABELS: Record<DeviceCameraStyle, string> = {
  "dynamic-island": "Dynamic Island",
  notch: "Top notch",
  "punch-hole": "Punch hole",
  bezel: "Bezel camera",
  none: "Edge to edge",
};

const RECTANGULAR_TYPES = new Set<DeckWidgetType>([
  "analog-trigger",
  "shoulder-bumper",
  "touchpad",
  "system-pill",
]);

function getDimensionRanges(type: DeckWidgetType) {
  switch (type) {
    case "analog-stick":
      return { sizeMin: 72, sizeMax: 168, wMin: 72, wMax: 168, hMin: 72, hMax: 168 };
    case "dpad":
      return { sizeMin: 80, sizeMax: 176, wMin: 80, wMax: 176, hMin: 80, hMax: 176 };
    case "face-cluster":
      return { sizeMin: 32, sizeMax: 68, wMin: 32, wMax: 68, hMin: 32, hMax: 68 };
    case "action-button":
      return { sizeMin: 36, sizeMax: 104, wMin: 36, wMax: 104, hMin: 36, hMax: 104 };
    case "analog-trigger":
      return { sizeMin: 64, sizeMax: 160, wMin: 56, wMax: 164, hMin: 28, hMax: 76 };
    case "shoulder-bumper":
      return { sizeMin: 64, sizeMax: 160, wMin: 56, wMax: 164, hMin: 24, hMax: 64 };
    case "touchpad":
      return { sizeMin: 120, sizeMax: 300, wMin: 100, wMax: 320, hMin: 60, hMax: 180 };
    case "system-pill":
      return { sizeMin: 48, sizeMax: 120, wMin: 44, wMax: 132, hMin: 20, hMax: 44 };
  }
}

function normalizeHex(input: string, fallback: string): string {
  const cleaned = input.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned.toUpperCase();
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) return `#${cleaned.toUpperCase()}`;
  return fallback;
}

function ColorField({
  label,
  value,
  fallbackColor,
  presets,
  allowClear = false,
  onChange,
  onClear,
}: {
  label: string;
  value: string;
  fallbackColor: string;
  presets: readonly string[];
  allowClear?: boolean;
  onChange: (hex: string) => void;
  onClear?: () => void;
}) {
  const [draftHex, setDraftHex] = React.useState(value);

  React.useEffect(() => {
    setDraftHex(value);
  }, [value]);

  const pickerValue = /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallbackColor;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">{label}</span>
        {allowClear && value && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-well hover:text-foreground"
          >
            <RotateCcw className="size-3" strokeWidth={1.5} />
            <span>Reset</span>
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {presets.map((hex) => {
          const active = value.toUpperCase() === hex.toUpperCase();
          return (
            <button
              key={hex}
              type="button"
              onClick={() => onChange(hex)}
              aria-label={`${label} ${hex}`}
              aria-pressed={active}
              style={{ backgroundColor: hex }}
              className={cn(
                "size-6 shrink-0 rounded-[6px] border transition-transform duration-150 active:scale-[0.95]",
                active
                  ? "border-primary ring-2 ring-primary/40"
                  : "border-hairline-strong hover:scale-105"
              )}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <label className="relative inline-flex size-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-[6px] border border-hairline-strong bg-well">
          <input
            type="color"
            value={pickerValue}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            aria-label={`Choose ${label.toLowerCase()}`}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
          <span
            className="size-5 rounded-[4px] border border-hairline-strong"
            style={{ backgroundColor: pickerValue }}
          />
        </label>

        <input
          type="text"
          value={draftHex}
          placeholder={allowClear ? "Default surface" : fallbackColor}
          onChange={(e) => {
            const next = e.target.value;
            setDraftHex(next);
            if (/^#[0-9a-fA-F]{6}$/.test(next.trim())) {
              onChange(next.trim().toUpperCase());
            }
          }}
          onBlur={() => {
            if (!draftHex.trim() && allowClear && onClear) {
              onClear();
              return;
            }
            const normalized = normalizeHex(draftHex, value || fallbackColor);
            setDraftHex(normalized);
            if (normalized !== value) onChange(normalized);
          }}
          aria-label={`${label} hex value`}
          className="h-8 min-w-0 flex-1 rounded-[6px] border border-border bg-well px-2.5 font-mono text-xs text-foreground tabular placeholder:text-text-tertiary outline-none focus:border-hairline-strong"
        />
      </div>
    </div>
  );
}

function NumberSliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange: (next: number) => void;
  onCommit: () => void;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={min}
            max={max}
            step={step}
            value={Math.round(value)}
            onChange={(e) => {
              const parsed = Number(e.target.value);
              if (Number.isNaN(parsed)) return;
              onChange(Math.max(min, Math.min(max, parsed)));
            }}
            onBlur={onCommit}
            aria-label={label}
            className="h-6 w-14 rounded-[4px] border border-border bg-well px-1.5 text-right font-mono text-xs text-foreground tabular outline-none focus:border-hairline-strong"
          />
          <span className="w-4 font-mono text-[11px] text-text-tertiary">
            {unit}
          </span>
        </div>
      </div>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[Math.max(min, Math.min(max, value))]}
        onValueChange={([v]) => onChange(v)}
        onValueCommit={onCommit}
      />
    </div>
  );
}

function AlignmentStrip({
  onAlign,
  onMirror,
}: {
  onAlign: (alignment: AlignmentAction) => void;
  onMirror: () => void;
}) {
  const buttons: Array<{
    key: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
  }> = [
    {
      key: "left",
      label: "Align left",
      icon: <AlignStartVertical className="size-3.5" strokeWidth={1.5} />,
      onClick: () => onAlign("left"),
    },
    {
      key: "center-x",
      label: "Center horizontally",
      icon: <AlignCenterVertical className="size-3.5" strokeWidth={1.5} />,
      onClick: () => onAlign("center-x"),
    },
    {
      key: "right",
      label: "Align right",
      icon: <AlignEndVertical className="size-3.5" strokeWidth={1.5} />,
      onClick: () => onAlign("right"),
    },
    {
      key: "top",
      label: "Align top",
      icon: <AlignStartHorizontal className="size-3.5" strokeWidth={1.5} />,
      onClick: () => onAlign("top"),
    },
    {
      key: "center-y",
      label: "Center vertically",
      icon: <AlignCenterHorizontal className="size-3.5" strokeWidth={1.5} />,
      onClick: () => onAlign("center-y"),
    },
    {
      key: "bottom",
      label: "Align bottom",
      icon: <AlignEndHorizontal className="size-3.5" strokeWidth={1.5} />,
      onClick: () => onAlign("bottom"),
    },
    {
      key: "mirror",
      label: "Mirror across center",
      icon: <FlipHorizontal2 className="size-3.5" strokeWidth={1.5} />,
      onClick: onMirror,
    },
  ];

  return (
    <div className="grid grid-cols-7 gap-1 rounded-[8px] border border-border bg-well p-1">
      {buttons.map((btn) => (
        <Tooltip key={btn.key}>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={btn.label}
              onClick={btn.onClick}
              className="inline-flex h-7 items-center justify-center rounded-[5px] text-muted-foreground transition-colors duration-100 hover:bg-card hover:text-foreground active:scale-[0.96]"
            >
              {btn.icon}
            </button>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={6}>
            {btn.label}
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

export interface WorkbenchInspectorProps {
  width: number;
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  profile: DeckProfile;
  selectedWidgets: DeckWidget[];
  onUpdateWidget: (
    id: string,
    patch: Partial<DeckWidget>,
    recordHistory?: boolean
  ) => void;
  onBatchUpdateWidgets: (
    updates: Array<{ id: string; patch: Partial<DeckWidget> }>,
    recordHistory?: boolean
  ) => void;
  onUpdateWidgetConfig: (
    id: string,
    configPatch: Partial<DeckWidgetConfig>,
    recordHistory?: boolean
  ) => void;
  onDuplicateWidgets: (ids: string[]) => void;
  onDeleteWidgets: (ids: string[]) => void;
  onToggleLockWidgets: (ids: string[]) => void;
  onToggleHiddenWidgets: (ids: string[]) => void;
  onAlignWidgets: (alignment: AlignmentAction) => void;
  onMirrorWidgets: (ids: string[]) => void;
  onUpdateProfile: (
    patch: Partial<DeckProfile>,
    recordHistory?: boolean
  ) => void;
  onApplyAccentToAll: (color: string) => void;
  onClearAllWidgets: () => void;
  onCommitHistory: () => void;
}

export function WorkbenchInspector({
  width,
  activeTab,
  onChangeTab,
  profile,
  selectedWidgets,
  onUpdateWidget,
  onBatchUpdateWidgets,
  onUpdateWidgetConfig,
  onDuplicateWidgets,
  onDeleteWidgets,
  onToggleLockWidgets,
  onToggleHiddenWidgets,
  onAlignWidgets,
  onMirrorWidgets,
  onUpdateProfile,
  onApplyAccentToAll,
  onClearAllWidgets,
  onCommitHistory,
}: WorkbenchInspectorProps) {
  const [confirmClear, setConfirmClear] = React.useState(false);

  const selectedWidget =
    selectedWidgets.length === 1 ? selectedWidgets[0] : null;
  const isMulti = selectedWidgets.length > 1;
  const selectedIds = React.useMemo(
    () => selectedWidgets.map((w) => w.id),
    [selectedWidgets]
  );

  React.useEffect(() => {
    setConfirmClear(false);
  }, [selectedWidget?.id, profile.widgets.length, activeTab]);

  const oriented = getOrientedDimensions(profile.device, profile.orientation);

  return (
    <aside
      aria-label="Workbench inspector"
      style={{ width }}
      className="flex h-full shrink-0 flex-col overflow-hidden bg-card"
    >
      {/* Top 2-Tab Switcher: Customization / Device Info */}
      <div className="shrink-0 border-b border-border px-3 py-2.5">
        <SegmentedControl<InspectorTab>
          compact
          fullWidth
          ariaLabel="Inspector panel"
          value={activeTab}
          onChange={onChangeTab}
          options={[
            { value: "customize", label: "Customization" },
            { value: "device", label: "Device Info" },
          ]}
        />
      </div>

      {/* Scrollable Tab Body */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        <AnimatePresence mode="wait" initial={false}>
          {activeTab === "device" ? (
            <motion.div
              key="tab-device"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="divide-y divide-border"
            >
              {/* Hardware preview stage */}
              <section className="space-y-3 pb-4">
                <div className="relative flex h-[116px] items-center justify-center rounded-[10px] border border-border bg-deep px-4">
                  <DeviceThumbnail
                    device={profile.device}
                    orientation={profile.orientation}
                    width={184}
                    height={92}
                    widgets={profile.widgets}
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <Keycap size="sm">{profile.roomCode}</Keycap>
                  </div>
                </div>

                <div>
                  <div className="text-xs text-text-tertiary">
                    {profile.device.brand}
                  </div>
                  <h2 className="truncate text-sm font-medium text-foreground">
                    {profile.device.model}
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-[8px] border border-border bg-well/60 p-3 text-xs">
                  <span className="text-text-tertiary">Resolution</span>
                  <span className="text-right font-mono text-foreground tabular">
                    {oriented.widthPx} × {oriented.heightPx}
                  </span>

                  <span className="text-text-tertiary">Viewport</span>
                  <span className="text-right font-mono text-foreground tabular">
                    {oriented.logicalWidth} × {oriented.logicalHeight} pt
                  </span>

                  <span className="text-text-tertiary">Pixel ratio</span>
                  <span className="text-right font-mono text-foreground tabular">
                    {profile.device.dpr}x DPR
                  </span>

                  <span className="text-text-tertiary">Aspect</span>
                  <span className="text-right font-mono text-foreground tabular">
                    {profile.device.aspectLabel}
                  </span>

                  <span className="text-text-tertiary">Cutout</span>
                  <span className="text-right text-foreground">
                    {CAMERA_STYLE_LABELS[profile.device.camera]}
                  </span>

                  <span className="text-text-tertiary">Corner radius</span>
                  <span className="text-right font-mono text-foreground tabular">
                    {profile.device.cornerRadius} px
                  </span>
                </div>
              </section>

              {/* Orientation */}
              <section className="space-y-2.5 py-4">
                <div className="text-xs font-medium text-muted-foreground">
                  Orientation
                </div>
                <SegmentedControl
                  compact
                  fullWidth
                  ariaLabel="Device orientation"
                  value={profile.orientation}
                  onChange={(orientation) =>
                    onUpdateProfile({ orientation }, true)
                  }
                  options={[
                    { value: "landscape", label: "Landscape" },
                    { value: "portrait", label: "Portrait" },
                  ]}
                />
              </section>

              {/* Drafting guides */}
              <section className="space-y-3 py-4">
                <div className="text-xs font-medium text-muted-foreground">
                  Drafting guides
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-foreground">Snap to grid</span>
                  <Switch
                    checked={profile.gridSnap}
                    onCheckedChange={(gridSnap) =>
                      onUpdateProfile({ gridSnap }, true)
                    }
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-foreground">Safe area guide</span>
                  <Switch
                    checked={profile.safeAreaVisible}
                    onCheckedChange={(safeAreaVisible) =>
                      onUpdateProfile({ safeAreaVisible }, true)
                    }
                  />
                </div>
              </section>
            </motion.div>
          ) : (
            <motion.div
              key={
                selectedWidget
                  ? `tab-custom-${selectedWidget.id}`
                  : isMulti
                    ? "tab-custom-multi"
                    : "tab-custom-deck"
              }
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
            >
              {selectedWidget ? (
                /* Single Selected Control Customization */
                <div className="divide-y divide-border">
                  {/* Selected control header */}
                  <div className="space-y-3 pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-medium text-foreground">
                          {WIDGET_TYPE_LABELS[selectedWidget.type]}
                        </h2>
                        <p className="font-mono text-[11px] text-text-tertiary tabular">
                          {Math.round(selectedWidget.x)}%,{" "}
                          {Math.round(selectedWidget.y)}%
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                onToggleHiddenWidgets([selectedWidget.id])
                              }
                              aria-label={
                                selectedWidget.hidden
                                  ? "Show control"
                                  : "Hide control"
                              }
                              className={cn(
                                selectedWidget.hidden && "text-primary"
                              )}
                            >
                              {selectedWidget.hidden ? (
                                <EyeOff className="size-3.5" strokeWidth={1.5} />
                              ) : (
                                <Eye className="size-3.5" strokeWidth={1.5} />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" sideOffset={6}>
                            {selectedWidget.hidden ? "Show" : "Hide"}
                          </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                onToggleLockWidgets([selectedWidget.id])
                              }
                              aria-label={
                                selectedWidget.locked
                                  ? "Unlock control"
                                  : "Lock control"
                              }
                              className={cn(
                                selectedWidget.locked && "text-primary"
                              )}
                            >
                              {selectedWidget.locked ? (
                                <Lock className="size-3.5" strokeWidth={1.5} />
                              ) : (
                                <Unlock className="size-3.5" strokeWidth={1.5} />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" sideOffset={6}>
                            {selectedWidget.locked ? "Unlock" : "Lock"}
                          </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                onDuplicateWidgets([selectedWidget.id])
                              }
                              aria-label="Duplicate selected control"
                            >
                              <Copy className="size-3.5" strokeWidth={1.5} />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" sideOffset={6}>
                            Duplicate
                          </TooltipContent>
                        </Tooltip>

                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              onClick={() =>
                                onDeleteWidgets([selectedWidget.id])
                              }
                              aria-label="Delete selected control"
                              className="hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" strokeWidth={1.5} />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent side="top" sideOffset={6}>
                            Delete
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>

                    <AlignmentStrip
                      onAlign={onAlignWidgets}
                      onMirror={() => onMirrorWidgets([selectedWidget.id])}
                    />
                  </div>

                  {/* Identity & binding */}
                  <section className="space-y-3 py-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Identity
                    </div>
                    <div className="space-y-2.5">
                      <label className="block space-y-1">
                        <span className="text-xs text-muted-foreground">
                          Label
                        </span>
                        <input
                          type="text"
                          value={selectedWidget.label}
                          onChange={(e) =>
                            onUpdateWidget(
                              selectedWidget.id,
                              { label: e.target.value },
                              false
                            )
                          }
                          onBlur={onCommitHistory}
                          className="h-8 w-full rounded-[6px] border border-border bg-well px-2.5 text-xs text-foreground outline-none focus:border-hairline-strong"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-xs text-muted-foreground">
                          Binding / Code
                        </span>
                        <input
                          type="text"
                          value={selectedWidget.config.buttonCode ?? ""}
                          onChange={(e) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { buttonCode: e.target.value },
                              false
                            )
                          }
                          onBlur={onCommitHistory}
                          placeholder="A, L1, START"
                          className="h-8 w-full rounded-[6px] border border-border bg-well px-2.5 font-mono text-xs text-foreground placeholder:text-text-tertiary outline-none focus:border-hairline-strong"
                        />
                      </label>
                    </div>
                  </section>

                  {/* Position */}
                  <section className="space-y-3 py-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Position
                    </div>
                    <NumberSliderField
                      label="X (%)"
                      value={selectedWidget.x}
                      min={4}
                      max={96}
                      unit="%"
                      onChange={(x) =>
                        onUpdateWidget(selectedWidget.id, { x }, false)
                      }
                      onCommit={onCommitHistory}
                    />
                    <NumberSliderField
                      label="Y (%)"
                      value={selectedWidget.y}
                      min={4}
                      max={96}
                      unit="%"
                      onChange={(y) =>
                        onUpdateWidget(selectedWidget.id, { y }, false)
                      }
                      onCommit={onCommitHistory}
                    />
                  </section>

                  {/* Dimensions */}
                  <section className="space-y-3 py-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Dimensions
                    </div>
                    {(() => {
                      const ranges = getDimensionRanges(selectedWidget.type);
                      const isRect = RECTANGULAR_TYPES.has(selectedWidget.type);
                      return isRect ? (
                        <>
                          <NumberSliderField
                            label="Width"
                            value={selectedWidget.width ?? selectedWidget.size}
                            min={ranges.wMin}
                            max={ranges.wMax}
                            unit="px"
                            onChange={(nextW) =>
                              onUpdateWidget(
                                selectedWidget.id,
                                { width: nextW, size: nextW },
                                false
                              )
                            }
                            onCommit={onCommitHistory}
                          />
                          <NumberSliderField
                            label="Height"
                            value={selectedWidget.height ?? 40}
                            min={ranges.hMin}
                            max={ranges.hMax}
                            unit="px"
                            onChange={(nextH) =>
                              onUpdateWidget(
                                selectedWidget.id,
                                { height: nextH },
                                false
                              )
                            }
                            onCommit={onCommitHistory}
                          />
                        </>
                      ) : (
                        <NumberSliderField
                          label="Size"
                          value={selectedWidget.size}
                          min={ranges.sizeMin}
                          max={ranges.sizeMax}
                          unit="px"
                          onChange={(size) =>
                            onUpdateWidget(selectedWidget.id, { size }, false)
                          }
                          onCommit={onCommitHistory}
                        />
                      );
                    })()}
                  </section>

                  {/* Appearance */}
                  <section className="space-y-4 py-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Appearance
                    </div>

                    <ColorField
                      label="Active color"
                      value={selectedWidget.color}
                      fallbackColor="#D63F26"
                      presets={ACCENT_PRESETS}
                      onChange={(color) =>
                        onUpdateWidget(selectedWidget.id, { color }, true)
                      }
                    />

                    <ColorField
                      label="Surface tint"
                      value={selectedWidget.surfaceColor ?? ""}
                      fallbackColor="#19191B"
                      presets={SURFACE_PRESETS}
                      allowClear
                      onChange={(surfaceColor) =>
                        onUpdateWidget(selectedWidget.id, { surfaceColor }, true)
                      }
                      onClear={() =>
                        onUpdateWidget(
                          selectedWidget.id,
                          { surfaceColor: undefined },
                          true
                        )
                      }
                    />

                    <NumberSliderField
                      label="Opacity"
                      value={Math.round(selectedWidget.opacity * 100)}
                      min={40}
                      max={100}
                      unit="%"
                      onChange={(pct) =>
                        onUpdateWidget(
                          selectedWidget.id,
                          { opacity: Number((pct / 100).toFixed(2)) },
                          false
                        )
                      }
                      onCommit={onCommitHistory}
                    />
                  </section>

                  {/* Widget-specific options */}
                  {selectedWidget.type === "analog-stick" && (
                    <section className="space-y-3 py-4">
                      <div className="text-xs font-medium text-muted-foreground">
                        Stick options
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">Side</span>
                        <SegmentedControl
                          compact
                          fullWidth
                          ariaLabel="Analog stick side"
                          value={selectedWidget.config.side ?? "L"}
                          onChange={(side) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              {
                                side,
                                buttonCode: side === "L" ? "L3" : "R3",
                              },
                              true
                            )
                          }
                          options={[
                            { value: "L", label: "Left (L)" },
                            { value: "R", label: "Right (R)" },
                          ]}
                        />
                      </div>
                      <NumberSliderField
                        label="Deadzone"
                        value={selectedWidget.config.deadzone ?? 10}
                        min={0}
                        max={28}
                        unit="%"
                        onChange={(deadzone) =>
                          onUpdateWidgetConfig(
                            selectedWidget.id,
                            { deadzone },
                            false
                          )
                        }
                        onCommit={onCommitHistory}
                      />
                    </section>
                  )}

                  {selectedWidget.type === "dpad" && (
                    <section className="space-y-3 py-4">
                      <div className="text-xs font-medium text-muted-foreground">
                        Directional options
                      </div>
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-foreground">
                          8-way diagonals
                        </span>
                        <Switch
                          checked={selectedWidget.config.diagonals ?? true}
                          onCheckedChange={(diagonals) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { diagonals },
                              true
                            )
                          }
                        />
                      </div>
                    </section>
                  )}

                  {selectedWidget.type === "face-cluster" && (
                    <section className="space-y-3 py-4">
                      <div className="text-xs font-medium text-muted-foreground">
                        Cluster options
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">
                          Layout
                        </span>
                        <div className="grid grid-cols-2 gap-1 rounded-[8px] border border-border bg-well p-1">
                          {(
                            [
                              { value: "marks", label: "Marks" },
                              { value: "abxy", label: "ABXY" },
                              { value: "bayx", label: "BAYX" },
                              { value: "arcade", label: "Arcade" },
                            ] as const
                          ).map((opt) => {
                            const active =
                              (selectedWidget.config.layout ?? "marks") ===
                              opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  onUpdateWidgetConfig(
                                    selectedWidget.id,
                                    { layout: opt.value },
                                    true
                                  )
                                }
                                className={cn(
                                  "h-7 rounded-[4px] text-xs font-medium transition-colors duration-150",
                                  active
                                    ? "border border-hairline-strong bg-card text-foreground"
                                    : "border border-transparent text-muted-foreground hover:text-foreground"
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">
                          Shape
                        </span>
                        <SegmentedControl
                          compact
                          fullWidth
                          ariaLabel="Face button shape"
                          value={selectedWidget.config.shape ?? "circle"}
                          onChange={(shape) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { shape },
                              true
                            )
                          }
                          options={[
                            { value: "circle", label: "Circle" },
                            { value: "squircle", label: "Squircle" },
                          ]}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="text-xs text-foreground">
                          Hardware tint
                        </span>
                        <Switch
                          checked={selectedWidget.config.tinted ?? true}
                          onCheckedChange={(tinted) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { tinted },
                              true
                            )
                          }
                        />
                      </div>
                    </section>
                  )}

                  {selectedWidget.type === "action-button" && (
                    <section className="space-y-3 py-4">
                      <div className="text-xs font-medium text-muted-foreground">
                        Button options
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">
                          Shape
                        </span>
                        <SegmentedControl
                          compact
                          fullWidth
                          ariaLabel="Action button shape"
                          value={selectedWidget.config.shape ?? "circle"}
                          onChange={(shape) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { shape },
                              true
                            )
                          }
                          options={[
                            { value: "circle", label: "Circle" },
                            { value: "squircle", label: "Squircle" },
                          ]}
                        />
                      </div>
                    </section>
                  )}

                  {selectedWidget.type === "analog-trigger" && (
                    <section className="space-y-3 py-4">
                      <div className="text-xs font-medium text-muted-foreground">
                        Trigger options
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">
                          Trigger ID
                        </span>
                        <SegmentedControl
                          compact
                          fullWidth
                          ariaLabel="Analog trigger identifier"
                          value={selectedWidget.config.triggerId ?? "L2"}
                          onChange={(triggerId) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { triggerId, buttonCode: triggerId },
                              true
                            )
                          }
                          options={[
                            { value: "L2", label: "L2" },
                            { value: "R2", label: "R2" },
                          ]}
                        />
                      </div>
                    </section>
                  )}

                  {selectedWidget.type === "shoulder-bumper" && (
                    <section className="space-y-3 py-4">
                      <div className="text-xs font-medium text-muted-foreground">
                        Shoulder options
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">
                          Bumper ID
                        </span>
                        <SegmentedControl
                          compact
                          fullWidth
                          ariaLabel="Shoulder bumper identifier"
                          value={selectedWidget.config.bumperId ?? "L1"}
                          onChange={(bumperId) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { bumperId, buttonCode: bumperId },
                              true
                            )
                          }
                          options={[
                            { value: "L1", label: "L1" },
                            { value: "R1", label: "R1" },
                          ]}
                        />
                      </div>

                      <div className="space-y-1.5">
                        <span className="text-xs text-muted-foreground">
                          Contour
                        </span>
                        <SegmentedControl
                          compact
                          fullWidth
                          ariaLabel="Shoulder contour side"
                          value={selectedWidget.config.contour ?? "left"}
                          onChange={(contour) =>
                            onUpdateWidgetConfig(
                              selectedWidget.id,
                              { contour },
                              true
                            )
                          }
                          options={[
                            { value: "left", label: "Left" },
                            { value: "right", label: "Right" },
                          ]}
                        />
                      </div>
                    </section>
                  )}
                </div>
              ) : isMulti ? (
                /* Multi-Select Bulk Customization */
                <div className="divide-y divide-border">
                  <div className="space-y-3 pb-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-medium text-foreground">
                          {selectedWidgets.length} controls selected
                        </h2>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onToggleLockWidgets(selectedIds)}
                          aria-label="Toggle lock for selected controls"
                        >
                          <Lock className="size-3.5" strokeWidth={1.5} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDuplicateWidgets(selectedIds)}
                          aria-label="Duplicate selected controls"
                        >
                          <Copy className="size-3.5" strokeWidth={1.5} />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDeleteWidgets(selectedIds)}
                          aria-label="Delete selected controls"
                          className="hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" strokeWidth={1.5} />
                        </Button>
                      </div>
                    </div>

                    <AlignmentStrip
                      onAlign={onAlignWidgets}
                      onMirror={() => onMirrorWidgets(selectedIds)}
                    />
                  </div>

                  <section className="space-y-4 py-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Shared appearance
                    </div>
                    <ColorField
                      label="Active color"
                      value={selectedWidgets[0]?.color ?? "#D63F26"}
                      fallbackColor="#D63F26"
                      presets={ACCENT_PRESETS}
                      onChange={(color) =>
                        onBatchUpdateWidgets(
                          selectedIds.map((id) => ({ id, patch: { color } })),
                          true
                        )
                      }
                    />
                    <NumberSliderField
                      label="Opacity"
                      value={Math.round(
                        (selectedWidgets[0]?.opacity ?? 1) * 100
                      )}
                      min={40}
                      max={100}
                      unit="%"
                      onChange={(pct) =>
                        onBatchUpdateWidgets(
                          selectedIds.map((id) => ({
                            id,
                            patch: { opacity: Number((pct / 100).toFixed(2)) },
                          })),
                          false
                        )
                      }
                      onCommit={onCommitHistory}
                    />
                  </section>
                </div>
              ) : (
                /* Deck Surface & Global Customization */
                <div className="divide-y divide-border">
                  <section className="space-y-4 pb-4">
                    <div className="text-xs font-medium text-muted-foreground">
                      Deck surface
                    </div>

                    <ColorField
                      label="Canvas backdrop"
                      value={profile.canvasBackground}
                      fallbackColor="#141415"
                      presets={CANVAS_BACKDROP_PRESETS}
                      onChange={(canvasBackground) =>
                        onUpdateProfile({ canvasBackground }, true)
                      }
                    />

                    <div className="space-y-2">
                      <ColorField
                        label="Global deck accent"
                        value={profile.accentColor}
                        fallbackColor="#D63F26"
                        presets={ACCENT_PRESETS}
                        onChange={(accentColor) =>
                          onUpdateProfile({ accentColor }, true)
                        }
                      />
                      {profile.widgets.length > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            onApplyAccentToAll(profile.accentColor)
                          }
                          className="w-full text-xs"
                        >
                          Apply accent to all controls
                        </Button>
                      )}
                    </div>
                  </section>

                  <section className="py-4">
                    {!confirmClear ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={profile.widgets.length === 0}
                        onClick={() => setConfirmClear(true)}
                        className="w-full text-xs text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" strokeWidth={1.5} />
                        <span>Clear all controls</span>
                      </Button>
                    ) : (
                      <div className="space-y-2 rounded-[8px] border border-border bg-well p-3">
                        <p className="text-xs text-foreground">
                          Remove all {profile.widgets.length} controls from this
                          deck?
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="default"
                            size="sm"
                            onClick={() => {
                              onClearAllWidgets();
                              setConfirmClear(false);
                            }}
                            className="flex-1 text-xs"
                          >
                            Confirm clear
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirmClear(false)}
                            className="flex-1 text-xs"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
