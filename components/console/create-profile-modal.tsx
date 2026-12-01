"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FoldHorizontal,
  LayoutGrid,
  Palette,
  Ruler,
  Search,
  SlidersHorizontal,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { DeviceThumbnail } from "@/components/console/device-thumbnail";
import {
  DEVICE_BRANDS,
  DEVICE_CATALOG,
  createCustomDevice,
  searchDevices,
} from "@/lib/device-catalog";
import {
  getOrientedDimensions,
  type DeckProfile,
  type DeckWidget,
  type DeviceCategory,
  type DeviceOrientation,
  type DeviceSpec,
  type StarterTemplateId,
} from "@/lib/profile-types";
import { cn } from "@/lib/utils";

type WizardStep = "device" | "details";
type DeviceScope = "all" | "phone" | "tablet" | "foldable" | "custom";
type DetailSection = "identity" | "layout" | "style";

const EASE = [0.22, 1, 0.36, 1] as const;

const DEVICE_SCOPES: Array<{
  id: DeviceScope;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: "all", label: "All devices", icon: LayoutGrid },
  { id: "phone", label: "Phones", icon: Smartphone },
  { id: "tablet", label: "Tablets", icon: Tablet },
  { id: "foldable", label: "Foldables", icon: FoldHorizontal },
  { id: "custom", label: "Custom size", icon: Ruler },
];

const DETAIL_SECTIONS: Array<{
  id: DetailSection;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { id: "identity", label: "General", icon: SlidersHorizontal },
  { id: "layout", label: "Starter layout", icon: LayoutGrid },
  { id: "style", label: "Appearance", icon: Palette },
];

const STARTER_DECKS: Array<{ id: StarterTemplateId; label: string }> = [
  { id: "dual", label: "Dual stick" },
  { id: "gamepad", label: "Gamepad" },
  { id: "arcade", label: "Arcade" },
  { id: "motion", label: "Motion" },
  { id: "blank", label: "Blank" },
];

const ACCENT_SWATCHES = [
  { hex: "#D63F26", label: "Signal Vermilion" },
  { hex: "#3B82C4", label: "Instrument Cobalt" },
  { hex: "#D4881F", label: "Machined Amber" },
  { hex: "#15803D", label: "Forest Green" },
  { hex: "#EDEDED", label: "Anodized Silver" },
] as const;

const CANVAS_SWATCHES = [
  { hex: "#0F0F10", label: "Obsidian" },
  { hex: "#141415", label: "Graphite" },
  { hex: "#19191B", label: "Slate" },
  { hex: "#232325", label: "Carbon" },
  { hex: "#F2F3F5", label: "Alabaster" },
] as const;

const CUSTOM_PRESETS = [
  { label: "1080p", width: 1080, height: 1920, radius: 24 },
  { label: "800p", width: 800, height: 1280, radius: 18 },
  { label: "1600p", width: 1600, height: 2560, radius: 22 },
] as const;

function buildPreviewWidgets(
  template: StarterTemplateId,
  accent: string
): DeckWidget[] {
  const base = (
    id: string,
    type: DeckWidget["type"],
    x: number,
    y: number,
    size: number,
    extra: Partial<DeckWidget> = {}
  ): DeckWidget => ({
    id,
    type,
    label: id,
    x,
    y,
    size,
    color: accent,
    opacity: 1,
    config: {},
    ...extra,
  });

  switch (template) {
    case "dual":
      return [
        base("l2", "analog-trigger", 14, 14, 40, { width: 88, height: 34 }),
        base("l1", "shoulder-bumper", 16, 26, 34, { width: 84, height: 28 }),
        base("r2", "analog-trigger", 86, 14, 40, { width: 88, height: 34 }),
        base("r1", "shoulder-bumper", 84, 26, 34, { width: 84, height: 28 }),
        base("pad", "touchpad", 50, 24, 96, { width: 160, height: 78 }),
        base("ls", "analog-stick", 22, 66, 112),
        base("rs", "analog-stick", 60, 74, 108),
        base("fc", "face-cluster", 84, 58, 44),
      ];
    case "gamepad":
      return [
        base("l1", "shoulder-bumper", 16, 16, 34, { width: 86, height: 30 }),
        base("r1", "shoulder-bumper", 84, 16, 34, { width: 86, height: 30 }),
        base("dp", "dpad", 20, 56, 118),
        base("ls", "analog-stick", 38, 74, 98),
        base("fc", "face-cluster", 80, 56, 46),
        base("s1", "system-pill", 44, 22, 24, { width: 54, height: 20 }),
        base("s2", "system-pill", 56, 22, 24, { width: 54, height: 20 }),
      ];
    case "arcade":
      return [
        base("dp", "dpad", 22, 56, 136),
        base("fc", "face-cluster", 76, 54, 54, { config: { layout: "arcade" } }),
        base("b1", "action-button", 64, 72, 52),
        base("b2", "action-button", 86, 36, 52),
        base("s1", "system-pill", 50, 16, 24, { width: 64, height: 22 }),
      ];
    case "motion":
      return [
        base("l2", "analog-trigger", 16, 18, 42, { width: 96, height: 42 }),
        base("r2", "analog-trigger", 84, 18, 42, { width: 96, height: 42 }),
        base("pad", "touchpad", 50, 52, 112, { width: 190, height: 108 }),
        base("a1", "action-button", 20, 68, 60),
        base("a2", "action-button", 80, 68, 60),
      ];
    default:
      return [];
  }
}

function getDefaultDevice(): DeviceSpec {
  return (
    DEVICE_CATALOG.find((d) => d.id === "iphone-16-pro") ?? DEVICE_CATALOG[0]
  );
}

function formatDeviceTitle(device: DeviceSpec): string {
  if (
    device.brand === "Custom" ||
    device.model.toLowerCase().startsWith(device.brand.toLowerCase())
  ) {
    return device.model;
  }
  return `${device.brand} ${device.model}`;
}

export interface CreateProfileModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (profile: DeckProfile) => void;
}

export function CreateProfileModal({
  open,
  onClose,
  onCreated,
}: CreateProfileModalProps) {
  const [step, setStep] = React.useState<WizardStep>("device");
  const [detailSection, setDetailSection] =
    React.useState<DetailSection>("identity");

  // Step 1: Device selection state
  const [query, setQuery] = React.useState("");
  const [scope, setScope] = React.useState<DeviceScope>("all");
  const [brandFilter, setBrandFilter] = React.useState<string>("All");
  const [selectedDevice, setSelectedDevice] =
    React.useState<DeviceSpec>(getDefaultDevice);

  // Custom dimensions
  const [customLabel, setCustomLabel] = React.useState("Custom Display");
  const [customWidth, setCustomWidth] = React.useState(1200);
  const [customHeight, setCustomHeight] = React.useState(2600);
  const [customRadius, setCustomRadius] = React.useState(36);

  // Step 2: Details state
  const [profileName, setProfileName] = React.useState("");
  const [orientation, setOrientation] =
    React.useState<DeviceOrientation>("landscape");
  const [starterDeck, setStarterDeck] =
    React.useState<StarterTemplateId>("dual");
  const [accentColor, setAccentColor] = React.useState("#D63F26");
  const [canvasBackground, setCanvasBackground] = React.useState("#141415");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isCustomMode = scope === "custom";

  const customDevice = React.useMemo(
    () =>
      createCustomDevice(customWidth, customHeight, customRadius, customLabel),
    [customWidth, customHeight, customRadius, customLabel]
  );

  const activeDevice = isCustomMode ? customDevice : selectedDevice;
  const activeOriented = getOrientedDimensions(activeDevice, orientation);

  const scopeCounts = React.useMemo(
    () => ({
      all: DEVICE_CATALOG.length,
      phone: DEVICE_CATALOG.filter((d) => d.category === "phone").length,
      tablet: DEVICE_CATALOG.filter((d) => d.category === "tablet").length,
      foldable: DEVICE_CATALOG.filter((d) => d.category === "foldable").length,
    }),
    []
  );

  const filteredDevices = React.useMemo(() => {
    if (isCustomMode) return [];
    const categoryArg: DeviceCategory | undefined =
      scope === "all" ? undefined : scope;
    return searchDevices(
      query,
      brandFilter === "All" ? undefined : brandFilter,
      categoryArg
    );
  }, [query, brandFilter, scope, isCustomMode]);

  const previewWidgets = React.useMemo(
    () => buildPreviewWidgets(starterDeck, accentColor),
    [starterDeck, accentColor]
  );

  React.useEffect(() => {
    if (!open) return;
    setStep("device");
    setDetailSection("identity");
    setError(null);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !submitting) {
        event.preventDefault();
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, submitting]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (step === "device") {
      setStep("details");
      return;
    }
    if (submitting) return;

    const resolvedName =
      profileName.trim() || `${activeDevice.model} Deck`;

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: resolvedName,
          device: activeDevice,
          orientation,
          template: starterDeck,
          accentColor,
          canvasBackground,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data?.profile) {
        throw new Error(data?.error || "Unable to create profile");
      }
      setProfileName("");
      onCreated(data.profile);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create profile"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-profile-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE }}
            onClick={() => {
              if (!submitting) onClose();
            }}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />

          <motion.form
            onSubmit={(e) => void handleSubmit(e)}
            initial={{ opacity: 0, y: 10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="relative z-10 flex h-[min(800px,90vh)] w-[min(1220px,95vw)] flex-col overflow-hidden rounded-[16px] border border-hairline-strong bg-card text-card-foreground"
          >
            {/* Top Header with Horizontal Step Timeline */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 border-b border-border px-7 py-5">
              <h2
                id="create-profile-modal-title"
                className="text-base font-medium tracking-[-0.01em] text-foreground"
              >
                New profile
              </h2>

              {/* Horizontal Row Step Timeline */}
              <nav aria-label="Create steps" className="flex items-center">
                <button
                  type="button"
                  onClick={() => setStep("device")}
                  aria-current={step === "device" ? "step" : undefined}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2.5 rounded-[8px] px-3 py-1.5 text-sm font-medium transition-colors duration-150",
                    step === "device"
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-[4px] border transition-colors duration-150",
                      step === "device"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-primary bg-well text-primary"
                    )}
                  >
                    {step === "details" ? (
                      <Check className="size-3" strokeWidth={2.2} />
                    ) : (
                      <span className="size-1.5 rounded-[1px] bg-current" />
                    )}
                  </span>
                  <span>Select Device</span>
                </button>

                {/* Connecting Timeline Track */}
                <div
                  aria-hidden="true"
                  className="mx-2 h-px w-14 overflow-hidden bg-hairline-strong sm:w-28"
                >
                  <div
                    className={cn(
                      "h-full bg-primary transition-[width] duration-200",
                      step === "details" ? "w-full" : "w-0"
                    )}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setStep("details")}
                  aria-current={step === "details" ? "step" : undefined}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2.5 rounded-[8px] px-3 py-1.5 text-sm font-medium transition-colors duration-150",
                    step === "details"
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-[4px] border transition-colors duration-150",
                      step === "details"
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-hairline-strong bg-well text-text-tertiary"
                    )}
                  >
                    <span className="size-1.5 rounded-[1px] bg-current" />
                  </span>
                  <span>Details</span>
                </button>
              </nav>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={submitting}
                  onClick={onClose}
                  aria-label="Close modal"
                >
                  <X className="size-4" strokeWidth={1.6} />
                </Button>
              </div>
            </div>

            {/* Body: In-Window Sidebar + Main Content Stage */}
            <div className="min-h-0 flex-1 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                {step === "device" ? (
                  <motion.div
                    key="step-device"
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="flex h-full min-h-0 flex-col md:flex-row"
                  >
                    {/* Step 1 In-Window Sidebar */}
                    <aside className="flex shrink-0 flex-col justify-between gap-6 overflow-y-auto border-b border-border bg-background/60 p-5 md:w-[244px] md:border-r md:border-b-0">
                      <div className="space-y-6">
                        {/* Category Nav */}
                        <div className="space-y-1">
                          {DEVICE_SCOPES.map((item) => {
                            const Icon = item.icon;
                            const active = scope === item.id;
                            const count =
                              item.id === "custom" ? null : scopeCounts[item.id];
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setScope(item.id);
                                  if (item.id === "custom") setQuery("");
                                }}
                                className={cn(
                                  "flex h-9 w-full cursor-pointer items-center justify-between rounded-[8px] px-3 text-sm transition-colors duration-150",
                                  active
                                    ? "border border-hairline-strong bg-card font-medium text-foreground"
                                    : "border border-transparent text-muted-foreground hover:bg-well hover:text-foreground"
                                )}
                              >
                                <span className="flex items-center gap-2.5">
                                  <Icon className="size-4 shrink-0" strokeWidth={1.6} />
                                  <span>{item.label}</span>
                                </span>
                                {count !== null && (
                                  <span className="font-mono text-[11px] text-text-tertiary tabular">
                                    {count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Brands Nav */}
                        {!isCustomMode && (
                          <div className="space-y-0.5 border-t border-border pt-4">
                            <span className="block px-3 pb-1.5 text-xs font-medium text-text-tertiary">
                              Brand
                            </span>
                            {DEVICE_BRANDS.map((brand) => {
                              const active = brandFilter === brand;
                              return (
                                <button
                                  key={brand}
                                  type="button"
                                  onClick={() => setBrandFilter(brand)}
                                  className={cn(
                                    "flex h-7 w-full cursor-pointer items-center justify-between rounded-[6px] px-3 text-[13px] transition-colors duration-150",
                                    active
                                      ? "bg-well font-medium text-foreground"
                                      : "text-muted-foreground hover:bg-well/60 hover:text-foreground"
                                  )}
                                >
                                  <span>{brand}</span>
                                  {active && (
                                    <span className="size-1.5 rounded-[1px] bg-primary" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </aside>

                    {/* Step 1 Main Device Catalog Stage */}
                    <div className="flex min-h-0 flex-1 flex-col">
                      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-7 py-4">
                        {!isCustomMode ? (
                          <div className="relative max-w-[420px] flex-1">
                            <Search
                              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-tertiary"
                              strokeWidth={1.6}
                            />
                            <input
                              type="search"
                              value={query}
                              onChange={(e) => setQuery(e.target.value)}
                              placeholder="Search model or pixels"
                              aria-label="Search devices"
                              className="h-10 w-full rounded-[8px] border border-border bg-well pr-9 pl-10 text-sm text-foreground placeholder:text-text-tertiary outline-none transition-colors focus:border-primary"
                            />
                            {query && (
                              <button
                                type="button"
                                onClick={() => setQuery("")}
                                aria-label="Clear search"
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-text-tertiary hover:text-foreground"
                              >
                                <X className="size-3.5" strokeWidth={1.6} />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm font-medium text-foreground">
                            Custom dimensions
                          </span>
                        )}

                        <div className="flex items-center gap-4">
                          <SegmentedControl
                            ariaLabel="Device orientation"
                            compact
                            value={orientation}
                            onChange={setOrientation}
                            options={[
                              { value: "landscape", label: "Landscape" },
                              { value: "portrait", label: "Portrait" },
                            ]}
                          />
                          {!isCustomMode && (
                            <span className="font-mono text-xs text-text-tertiary tabular">
                              {filteredDevices.length}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-7">
                        {isCustomMode ? (
                          <div className="mx-auto grid max-w-[780px] grid-cols-1 items-center gap-10 py-4 lg:grid-cols-12">
                            <div className="flex flex-col items-center justify-center gap-4 rounded-[14px] border border-border bg-deep p-8 lg:col-span-5">
                              <DeviceThumbnail
                                device={customDevice}
                                orientation={orientation}
                                size={184}
                                active
                              />
                              <span className="font-mono text-xs text-foreground tabular">
                                {activeOriented.widthPx} × {activeOriented.heightPx} px
                              </span>
                            </div>

                            <div className="space-y-5 lg:col-span-7">
                              <div className="space-y-1.5">
                                <label
                                  htmlFor="custom-label"
                                  className="block text-xs font-medium text-muted-foreground"
                                >
                                  Name
                                </label>
                                <input
                                  id="custom-label"
                                  type="text"
                                  value={customLabel}
                                  onChange={(e) => setCustomLabel(e.target.value)}
                                  className="h-10 w-full rounded-[8px] border border-border bg-well px-3.5 text-sm text-foreground outline-none focus:border-primary"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor="custom-w"
                                    className="block text-xs font-medium text-muted-foreground"
                                  >
                                    Width (px)
                                  </label>
                                  <input
                                    id="custom-w"
                                    type="number"
                                    min={320}
                                    max={8192}
                                    value={customWidth}
                                    onChange={(e) =>
                                      setCustomWidth(Number(e.target.value) || 320)
                                    }
                                    className="h-10 w-full rounded-[8px] border border-border bg-well px-3.5 font-mono text-sm text-foreground tabular outline-none focus:border-primary"
                                  />
                                </div>
                                <div className="space-y-1.5">
                                  <label
                                    htmlFor="custom-h"
                                    className="block text-xs font-medium text-muted-foreground"
                                  >
                                    Height (px)
                                  </label>
                                  <input
                                    id="custom-h"
                                    type="number"
                                    min={320}
                                    max={8192}
                                    value={customHeight}
                                    onChange={(e) =>
                                      setCustomHeight(Number(e.target.value) || 320)
                                    }
                                    className="h-10 w-full rounded-[8px] border border-border bg-well px-3.5 font-mono text-sm text-foreground tabular outline-none focus:border-primary"
                                  />
                                </div>
                              </div>

                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <label
                                    htmlFor="custom-r"
                                    className="text-xs font-medium text-muted-foreground"
                                  >
                                    Corner radius
                                  </label>
                                  <span className="font-mono text-xs text-foreground tabular">
                                    {customRadius} px
                                  </span>
                                </div>
                                <input
                                  id="custom-r"
                                  type="range"
                                  min={0}
                                  max={80}
                                  step={2}
                                  value={customRadius}
                                  onChange={(e) =>
                                    setCustomRadius(Number(e.target.value))
                                  }
                                  className="h-2 w-full cursor-pointer accent-primary"
                                />
                              </div>

                              <div className="flex flex-wrap gap-2 pt-2">
                                {CUSTOM_PRESETS.map((preset) => (
                                  <Button
                                    key={preset.label}
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => {
                                      setCustomWidth(preset.width);
                                      setCustomHeight(preset.height);
                                      setCustomRadius(preset.radius);
                                    }}
                                  >
                                    <span>{preset.label}</span>
                                    <span className="font-mono text-[11px] text-text-tertiary tabular">
                                      {preset.height}×{preset.width}
                                    </span>
                                  </Button>
                                ))}
                              </div>
                            </div>
                          </div>
                        ) : filteredDevices.length === 0 ? (
                          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-4 text-center">
                            <p className="text-sm text-muted-foreground">
                              No matching devices
                            </p>
                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setQuery("");
                                  setBrandFilter("All");
                                  setScope("all");
                                }}
                              >
                                Reset
                              </Button>
                              <Button
                                type="button"
                                variant="default"
                                size="sm"
                                onClick={() => setScope("custom")}
                              >
                                Custom size
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredDevices.map((device) => {
                              const selected = selectedDevice.id === device.id;
                              const oriented = getOrientedDimensions(
                                device,
                                orientation
                              );
                              return (
                                <button
                                  key={device.id}
                                  type="button"
                                  aria-pressed={selected}
                                  onClick={() => setSelectedDevice(device)}
                                  onDoubleClick={() => {
                                    setSelectedDevice(device);
                                    setStep("details");
                                  }}
                                  className={cn(
                                    "group flex cursor-pointer flex-col gap-3 rounded-[12px] border p-3.5 text-left transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                                    selected
                                      ? "border-primary bg-well"
                                      : "border-border bg-background hover:border-hairline-strong"
                                  )}
                                >
                                  <div className="flex h-[92px] w-full items-center justify-center rounded-[8px] border border-border bg-deep">
                                    <DeviceThumbnail
                                      device={device}
                                      orientation={orientation}
                                      size={78}
                                      active={selected}
                                    />
                                  </div>

                                  <div className="min-w-0 space-y-1">
                                    <div className="truncate text-[13px] font-medium text-foreground">
                                      {formatDeviceTitle(device)}
                                    </div>
                                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground tabular">
                                      <span>
                                        {oriented.widthPx} × {oriented.heightPx}
                                      </span>
                                      <span className="text-text-tertiary">
                                        {device.aspectLabel}
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="step-details"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 8 }}
                    transition={{ duration: 0.16, ease: EASE }}
                    className="flex h-full min-h-0 flex-col md:flex-row"
                  >
                    {/* Step 2 In-Window Configuration Sections Sidebar */}
                    <aside className="flex shrink-0 flex-col justify-between gap-6 border-b border-border bg-background/60 p-5 md:w-[244px] md:border-r md:border-b-0">
                      <div className="space-y-1">
                        {DETAIL_SECTIONS.map((sec) => {
                          const Icon = sec.icon;
                          const active = detailSection === sec.id;
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => setDetailSection(sec.id)}
                              className={cn(
                                "flex h-10 w-full cursor-pointer items-center gap-3 rounded-[8px] px-3 text-sm transition-colors duration-150",
                                active
                                  ? "border border-hairline-strong bg-card font-medium text-foreground"
                                  : "border border-transparent text-muted-foreground hover:bg-well hover:text-foreground"
                              )}
                            >
                              <Icon className="size-4 shrink-0" strokeWidth={1.6} />
                              <span>{sec.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Selected Device Compact Summary */}
                      <div className="space-y-3 rounded-[10px] border border-border bg-card p-3.5">
                        <div className="min-w-0 space-y-0.5">
                          <div className="truncate text-xs font-medium text-foreground">
                            {formatDeviceTitle(activeDevice)}
                          </div>
                          <div className="font-mono text-[11px] text-muted-foreground tabular">
                            {activeOriented.widthPx} × {activeOriented.heightPx} px
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setStep("device")}
                          className="h-7 w-full text-xs"
                        >
                          Change device
                        </Button>
                      </div>
                    </aside>

                    {/* Step 2 Main Stage: Spacious Preview + Active Section Controls */}
                    <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-12">
                      {/* Controls Column */}
                      <div className="flex flex-col justify-center gap-7 p-8 sm:p-10 lg:col-span-7">
                        {detailSection === "identity" && (
                          <div className="max-w-[460px] space-y-7">
                            <div className="space-y-2">
                              <label
                                htmlFor="create-profile-name"
                                className="block text-xs font-medium text-muted-foreground"
                              >
                                Profile name
                              </label>
                              <input
                                id="create-profile-name"
                                type="text"
                                autoFocus
                                value={profileName}
                                onChange={(e) => setProfileName(e.target.value)}
                                placeholder={`${activeDevice.model} Deck`}
                                className="h-11 w-full rounded-[8px] border border-hairline-strong bg-well px-3.5 text-sm text-foreground placeholder:text-text-tertiary outline-none transition-colors focus:border-primary"
                              />
                            </div>

                            <div className="space-y-2">
                              <span className="block text-xs font-medium text-muted-foreground">
                                Orientation
                              </span>
                              <SegmentedControl
                                ariaLabel="Profile orientation"
                                fullWidth
                                value={orientation}
                                onChange={setOrientation}
                                options={[
                                  { value: "landscape", label: "Landscape" },
                                  { value: "portrait", label: "Portrait" },
                                ]}
                              />
                            </div>

                            <div className="grid grid-cols-3 divide-x divide-border rounded-[10px] border border-border bg-well py-3.5 text-center font-mono text-xs tabular">
                              <div className="px-2">
                                <div className="text-foreground">
                                  {activeOriented.widthPx}×{activeOriented.heightPx}
                                </div>
                                <div className="mt-0.5 text-[10px] text-text-tertiary">
                                  Pixels
                                </div>
                              </div>
                              <div className="px-2">
                                <div className="text-foreground">
                                  {activeOriented.logicalWidth}×{activeOriented.logicalHeight}
                                </div>
                                <div className="mt-0.5 text-[10px] text-text-tertiary">
                                  Viewport
                                </div>
                              </div>
                              <div className="px-2">
                                <div className="text-foreground">
                                  {activeDevice.aspectLabel}
                                </div>
                                <div className="mt-0.5 text-[10px] text-text-tertiary">
                                  @{activeDevice.dpr}x
                                </div>
                              </div>
                            </div>
                          </div>
                        )}

                        {detailSection === "layout" && (
                          <div
                            role="radiogroup"
                            aria-label="Starter layout"
                            className="grid grid-cols-2 gap-4 sm:grid-cols-3"
                          >
                            {STARTER_DECKS.map((deck) => {
                              const active = starterDeck === deck.id;
                              const miniWidgets = buildPreviewWidgets(
                                deck.id,
                                accentColor
                              );
                              return (
                                <button
                                  key={deck.id}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setStarterDeck(deck.id)}
                                  className={cn(
                                    "flex cursor-pointer flex-col items-center gap-3 rounded-[12px] border p-4 transition-colors duration-150",
                                    active
                                      ? "border-primary bg-well"
                                      : "border-border bg-background hover:border-hairline-strong"
                                  )}
                                >
                                  <div className="flex h-[84px] w-full items-center justify-center rounded-[8px] border border-border bg-deep">
                                    <DeviceThumbnail
                                      device={activeDevice}
                                      orientation={orientation}
                                      size={76}
                                      widgets={miniWidgets}
                                      active={active}
                                    />
                                  </div>
                                  <span className="text-xs font-medium text-foreground">
                                    {deck.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {detailSection === "style" && (
                          <div className="max-w-[460px] space-y-8">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-muted-foreground">
                                  Accent
                                </span>
                                <span className="font-mono text-xs text-text-tertiary tabular">
                                  {accentColor}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-3">
                                {ACCENT_SWATCHES.map((swatch) => {
                                  const active = accentColor === swatch.hex;
                                  return (
                                    <button
                                      key={swatch.hex}
                                      type="button"
                                      aria-label={swatch.label}
                                      aria-pressed={active}
                                      onClick={() => setAccentColor(swatch.hex)}
                                      style={{ backgroundColor: swatch.hex }}
                                      className={cn(
                                        "flex size-9 cursor-pointer items-center justify-center rounded-full border border-hairline-strong transition-transform duration-150",
                                        active &&
                                          "ring-2 ring-foreground ring-offset-2 ring-offset-card"
                                      )}
                                    >
                                      {active && (
                                        <Check
                                          className={cn(
                                            "size-4",
                                            swatch.hex === "#EDEDED"
                                              ? "text-[#171717]"
                                              : "text-white"
                                          )}
                                          strokeWidth={2}
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-medium text-muted-foreground">
                                  Canvas surface
                                </span>
                                <span className="font-mono text-xs text-text-tertiary tabular">
                                  {canvasBackground}
                                </span>
                              </div>
                              <div className="grid grid-cols-5 gap-2.5">
                                {CANVAS_SWATCHES.map((swatch) => {
                                  const active =
                                    canvasBackground === swatch.hex;
                                  return (
                                    <button
                                      key={swatch.hex}
                                      type="button"
                                      aria-pressed={active}
                                      onClick={() =>
                                        setCanvasBackground(swatch.hex)
                                      }
                                      className={cn(
                                        "flex cursor-pointer flex-col items-center gap-2 rounded-[8px] border p-2.5 transition-colors duration-150",
                                        active
                                          ? "border-primary bg-well"
                                          : "border-border bg-background hover:border-hairline-strong"
                                      )}
                                    >
                                      <span
                                        style={{ backgroundColor: swatch.hex }}
                                        className="size-6 rounded-[6px] border border-hairline-strong"
                                      />
                                      <span className="text-[11px] text-muted-foreground">
                                        {swatch.label}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}

                        {error && (
                          <div
                            role="alert"
                            className="rounded-[8px] border border-destructive bg-well px-3.5 py-2.5 text-xs text-foreground"
                          >
                            {error}
                          </div>
                        )}
                      </div>

                      {/* Live Visual Hardware Preview Stage */}
                      <div className="flex flex-col items-center justify-center gap-5 border-t border-border bg-deep p-8 lg:col-span-5 lg:border-t-0 lg:border-l">
                        <DeviceThumbnail
                          device={activeDevice}
                          orientation={orientation}
                          size={224}
                          widgets={previewWidgets}
                          active
                        />
                        <div className="space-y-1 text-center">
                          <div className="text-sm font-medium text-foreground">
                            {profileName.trim() || `${activeDevice.model} Deck`}
                          </div>
                          <div className="font-mono text-xs text-muted-foreground tabular">
                            {activeOriented.widthPx} × {activeOriented.heightPx} px
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-4 border-t border-border px-7 py-4">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">
                  {formatDeviceTitle(activeDevice)}
                </span>
                <span className="h-3.5 w-px bg-border" aria-hidden="true" />
                <span className="font-mono text-text-tertiary tabular">
                  {activeOriented.widthPx} × {activeOriented.heightPx} px
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                {step === "details" ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={submitting}
                      onClick={() => setStep("device")}
                    >
                      <ChevronLeft className="size-4" strokeWidth={1.6} />
                      <span>Back</span>
                    </Button>
                    <Button type="submit" variant="default" disabled={submitting}>
                      {submitting ? "Creating..." : "Create"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onClose}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" variant="default">
                      <span>Details</span>
                      <ChevronRight className="size-4" strokeWidth={1.6} />
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
