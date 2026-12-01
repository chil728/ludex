"use client";

import * as React from "react";
import Link from "next/link";
import { motion, AnimatePresence, MotionConfig } from "motion/react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { MaterialIcon } from "@/components/ui/material-icon";
import { BrandLogo, type BrandLogoName } from "@/components/ui/brand-logos";
import { Keycap } from "@/components/ui/keycap";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { PairingCard } from "@/components/ui/pairing-card";
import { SlotTable } from "@/components/ui/slot-table";
import { RateReadout } from "@/components/ui/rate-readout";
import {
  AnalogStick,
  AnalogTrigger,
  ControllerSilhouette,
  Dpad,
  DpadGlyph,
  FACE_MARKS,
  FaceCluster,
  FaceGlyph,
  HardwareController,
  ShoulderBumper,
  ShoulderGlyph,
  StickClickGlyph,
  StickGlyph,
  Touchpad,
  TouchpadGlyph,
  type FaceMarkKey,
} from "@/components/controller";
import {
  DEFAULT_CONTROLLER_CONFIG,
  type ChassisFinishId,
  type ControlButtonId,
  type GlyphMode,
  type SignalTrimId,
  type StickVector,
  type TouchpadPoint,
} from "@/lib/controller-types";
import type { MaterialSymbolName } from "@/lib/material-symbols";
import { cn } from "@/lib/utils";

type ParamType = "segmented" | "range" | "boolean" | "text" | "accent";

interface ParamDef {
  key: string;
  label: string;
  type: ParamType;
  options?: Array<[string, string, MaterialSymbolName?]>;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
}

type ComponentState = Record<string, string | number | boolean>;

interface RegistryEntry {
  id: string;
  group: "Controller" | "Primitives" | "Surfaces" | "Pages";
  name: string;
  stack: BrandLogoName[];
  flushStage?: boolean;
  defaults: ComponentState;
  params: ParamDef[];
  code: (s: ComponentState) => string;
}

const ACCENT_SWATCHES = [
  { id: "vermilion", label: "Vermilion", hex: "#D63F26", fg: "#FFFFFF" },
  { id: "cobalt", label: "Cobalt", hex: "#1D4ED8", fg: "#FFFFFF" },
  { id: "forest", label: "Forest", hex: "#15803D", fg: "#FFFFFF" },
  { id: "ochre", label: "Ochre", hex: "#B45309", fg: "#FFFFFF" },
  { id: "ink", label: "Monochrome", hex: "ink", fg: "inv" },
] as const;

const GROUP_ICONS: Record<RegistryEntry["group"], MaterialSymbolName> = {
  Controller: "stadia-controller-outline",
  Primitives: "widgets-outline",
  Surfaces: "layers-outline",
  Pages: "devices-outline",
};

const SHARED_THEME_DEFAULTS: ComponentState = {
  _accent: "vermilion",
  _surface: "auto",
  _tokenRadius: "8",
};

const SHARED_THEME_PARAMS: ParamDef[] = [
  { key: "_accent", label: "Accent token", type: "accent" },
  {
    key: "_surface",
    label: "Stage surface",
    type: "segmented",
    options: [
      ["auto", "Auto"],
      ["light", "Light", "light-mode-outline"],
      ["dark", "Dark", "dark-mode-outline"],
    ],
  },
  {
    key: "_tokenRadius",
    label: "Base radius",
    type: "segmented",
    options: [
      ["4", "4px"],
      ["8", "8px"],
      ["12", "12px"],
    ],
  },
];

const REGISTRY: RegistryEntry[] = [
  /* ===================== CONTROLLER ===================== */
  {
    id: "hardware-controller",
    group: "Controller",
    name: "Hardware controller",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      finish: "obsidian",
      trim: "vermilion",
      glyphMode: "shapes",
      deadzone: 8,
      scale: 100,
      touchpadTracking: true,
      haptics: true,
      showKeyHints: false,
    },
    params: [
      {
        key: "finish",
        label: "Chassis finish",
        type: "segmented",
        options: [
          ["obsidian", "Obsidian"],
          ["graphite", "Graphite"],
          ["slate", "Slate"],
          ["alabaster", "Alabaster"],
        ],
      },
      {
        key: "trim",
        label: "Signal trim",
        type: "segmented",
        options: [
          ["vermilion", "Vermilion"],
          ["cobalt", "Cobalt"],
          ["amber", "Amber"],
          ["monochrome", "Silver"],
        ],
      },
      {
        key: "glyphMode",
        label: "Face legends",
        type: "segmented",
        options: [
          ["shapes", "Shapes"],
          ["abxy", "ABXY"],
        ],
      },
      { key: "deadzone", label: "Stick deadzone", type: "range", min: 0, max: 28, step: 2, unit: "%" },
      { key: "scale", label: "Deck scale", type: "range", min: 75, max: 115, step: 5, unit: "%" },
      { key: "touchpadTracking", label: "Touchpad tracking", type: "boolean" },
      { key: "haptics", label: "Haptic impulse", type: "boolean" },
      { key: "showKeyHints", label: "Key hints", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<HardwareController\n  config={{\n    ...DEFAULT_CONTROLLER_CONFIG,\n    finish: "${s.finish}",\n    trim: "${s.trim}",\n    glyphMode: "${s.glyphMode}",\n    deadzone: ${(Number(s.deadzone) / 100).toFixed(2)},\n    touchpadTracking: ${s.touchpadTracking},\n    haptics: ${s.haptics},\n    showKeyHints: ${s.showKeyHints},\n  }}\n  pressedButtons={pressedButtons}\n  leftStick={leftStick}\n  rightStick={rightStick}\n  touchpad={touchpad}\n  onButtonChange={handleButton}\n  onStickChange={handleStick}\n  onTouchpadChange={setTouchpad}\n/>`,
  },
  {
    id: "icon-sheet",
    group: "Controller",
    name: "Controller icons",
    stack: ["react", "typescript"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      size: 42,
      faceMode: "marks",
      tinted: true,
      pressed: false,
      stickAngle: 45,
    },
    params: [
      { key: "size", label: "Icon size", type: "range", min: 32, max: 64, step: 4, unit: "px" },
      {
        key: "faceMode",
        label: "Face style",
        type: "segmented",
        options: [
          ["marks", "Marks"],
          ["abxy", "ABXY"],
        ],
      },
      { key: "tinted", label: "Face tint", type: "boolean" },
      { key: "pressed", label: "Pressed state", type: "boolean" },
      { key: "stickAngle", label: "Stick angle", type: "range", min: 0, max: 315, step: 45, unit: "deg" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<FaceGlyph markKey="S" size={${s.size}} mode="${s.faceMode}" tinted={${s.tinted}} pressed={${s.pressed}} />\n<DpadGlyph active={["u", "r"]} size={${s.size}} />\n<StickGlyph side="L" size={${s.size}} angle={${s.stickAngle}} pressed={${s.pressed}} />\n<ShoulderGlyph label="L2" size={${s.size}} pressed={${s.pressed}} />\n<TouchpadGlyph dir="up" size={${Math.round(Number(s.size) * 1.25)}} />`,
  },
  {
    id: "analog-stick",
    group: "Controller",
    name: "Analog stick",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      side: "L",
      capLabel: "L",
      wellSize: 136,
      capSize: 58,
      deadzone: 10,
      ringWidth: 2.4,
      dirRing: true,
      crosshair: true,
      springReturn: true,
    },
    params: [
      { key: "side", label: "Stick", type: "segmented", options: [["L", "Left (L)"], ["R", "Right (R)"]] },
      { key: "capLabel", label: "Cap legend", type: "text" },
      { key: "wellSize", label: "Well size", type: "range", min: 96, max: 184, step: 8, unit: "px" },
      { key: "capSize", label: "Cap size", type: "range", min: 40, max: 76, step: 4, unit: "px" },
      { key: "deadzone", label: "Deadzone", type: "range", min: 0, max: 30, step: 5, unit: "%" },
      { key: "ringWidth", label: "Ring stroke", type: "range", min: 1, max: 4, step: 0.5, unit: "px" },
      { key: "dirRing", label: "Direction ring", type: "boolean" },
      { key: "crosshair", label: "Axis guide", type: "boolean" },
      { key: "springReturn", label: "Spring return", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<AnalogStick\n  side="${s.side}"\n  capLabel="${s.capLabel}"\n  wellSize={${s.wellSize}}\n  capSize={${s.capSize}}\n  deadzone={${s.deadzone}}\n  ringWidth={${s.ringWidth}}\n  dirRing={${s.dirRing}}\n  crosshair={${s.crosshair}}\n  springReturn={${s.springReturn}}\n/>`,
  },
  {
    id: "dpad",
    group: "Controller",
    name: "D-Pad",
    stack: ["react", "typescript"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      size: 144,
      diagonals: true,
      tiltDeg: 14,
      strokeWidth: 1.5,
    },
    params: [
      { key: "size", label: "Size", type: "range", min: 108, max: 196, step: 12, unit: "px" },
      { key: "diagonals", label: "8-way slide", type: "boolean" },
      { key: "tiltDeg", label: "3D tilt angle", type: "range", min: 0, max: 24, step: 2, unit: "deg" },
      { key: "strokeWidth", label: "Petal stroke", type: "range", min: 1, max: 3, step: 0.5, unit: "px" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<Dpad\n  size={${s.size}}\n  diagonals={${s.diagonals}}\n  tiltDeg={${s.tiltDeg}}\n  strokeWidth={${s.strokeWidth}}\n  onDirectionChange={handleDirs}\n/>`,
  },
  {
    id: "face-cluster",
    group: "Controller",
    name: "Face cluster",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      layout: "marks",
      tinted: true,
      btnSize: 52,
      spread: 156,
      shape: "circle",
      pressTravel: 3,
    },
    params: [
      {
        key: "layout",
        label: "Glyphs",
        type: "segmented",
        options: [
          ["marks", "Marks"],
          ["abxy", "ABXY"],
          ["bayx", "BAYX"],
          ["arcade", "Arcade 2"],
        ],
      },
      { key: "tinted", label: "Hardware tint", type: "boolean" },
      { key: "btnSize", label: "Button size", type: "range", min: 36, max: 68, step: 4, unit: "px" },
      { key: "spread", label: "Spread", type: "range", min: 120, max: 200, step: 8, unit: "px" },
      {
        key: "shape",
        label: "Shape",
        type: "segmented",
        options: [
          ["circle", "Circle"],
          ["squircle", "Square"],
        ],
      },
      { key: "pressTravel", label: "Press travel", type: "range", min: 1, max: 6, step: 1, unit: "px" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<FaceCluster\n  layout="${s.layout}"\n  tinted={${s.tinted}}\n  btnSize={${s.btnSize}}\n  spread={${s.spread}}\n  shape="${s.shape}"\n  pressTravel={${s.pressTravel}}\n/>`,
  },
  {
    id: "shoulders",
    group: "Controller",
    name: "Shoulders",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      analogTriggers: true,
      width: 104,
      height: 40,
      gap: 16,
      compactTrigger: false,
      showMenu: true,
    },
    params: [
      { key: "analogTriggers", label: "Analog L2 / R2", type: "boolean" },
      { key: "width", label: "Width", type: "range", min: 76, max: 144, step: 8, unit: "px" },
      { key: "height", label: "Height", type: "range", min: 32, max: 56, step: 4, unit: "px" },
      { key: "gap", label: "Spacing gap", type: "range", min: 8, max: 28, step: 4, unit: "px" },
      { key: "compactTrigger", label: "Hide % readout", type: "boolean" },
      { key: "showMenu", label: "Menu pills", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      s.analogTriggers
        ? `<AnalogTrigger id="L2" width={${s.width}} height={${Number(s.height) + 12}} compact={${s.compactTrigger}} />\n<ShoulderBumper id="L1" contour="left" width={${s.width}} height={${s.height}} />`
        : `<ShoulderBumper id="L1" contour="left" width={${s.width}} height={${s.height}} />`,
  },
  {
    id: "touchpad",
    group: "Controller",
    name: "Touchpad",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      width: 224,
      height: 124,
      showDots: true,
      enableSwipes: true,
      dotSize: 14,
    },
    params: [
      { key: "width", label: "Width", type: "range", min: 160, max: 320, step: 16, unit: "px" },
      { key: "height", label: "Height", type: "range", min: 92, max: 176, step: 8, unit: "px" },
      { key: "showDots", label: "Dot perforation", type: "boolean" },
      { key: "enableSwipes", label: "Swipe gestures", type: "boolean" },
      { key: "dotSize", label: "Reticle size", type: "range", min: 10, max: 22, step: 2, unit: "px" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<Touchpad\n  width={${s.width}}\n  height={${s.height}}\n  showDots={${s.showDots}}\n  enableSwipes={${s.enableSwipes}}\n  dotSize={${s.dotSize}}\n  onTouchEvent={handleTouch}\n/>`,
  },

  /* ===================== PRIMITIVES ===================== */
  {
    id: "button",
    group: "Primitives",
    name: "Button",
    stack: ["react", "typescript", "tailwind"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      variant: "default",
      size: "default",
      label: "Connect host",
      icon: "wifi",
      iconPos: "start",
      radius: 8,
      holdAction: false,
      holdMs: 650,
      disabled: false,
      fullWidth: false,
    },
    params: [
      {
        key: "variant",
        label: "Variant",
        type: "segmented",
        options: [
          ["default", "Primary"],
          ["outline", "Outline"],
          ["secondary", "Well"],
          ["ghost", "Ghost"],
        ],
      },
      {
        key: "size",
        label: "Size",
        type: "segmented",
        options: [
          ["sm", "Small"],
          ["default", "Default"],
          ["lg", "Touch"],
        ],
      },
      { key: "label", label: "Label", type: "text" },
      {
        key: "icon",
        label: "Icon",
        type: "segmented",
        options: [
          ["none", "None"],
          ["wifi", "Wi-Fi", "wifi"],
          ["restart-alt", "Sync", "restart-alt"],
          ["bolt-outline", "Pulse", "bolt-outline"],
          ["tune", "Tune", "tune"],
        ],
      },
      {
        key: "iconPos",
        label: "Icon side",
        type: "segmented",
        options: [
          ["start", "Left"],
          ["end", "Right"],
        ],
      },
      { key: "radius", label: "Radius", type: "range", min: 0, max: 20, step: 2, unit: "px" },
      { key: "holdAction", label: "Hold trigger", type: "boolean" },
      { key: "holdMs", label: "Hold duration", type: "range", min: 300, max: 1200, step: 50, unit: "ms" },
      { key: "disabled", label: "Disabled", type: "boolean" },
      { key: "fullWidth", label: "Full width", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<Button variant="${s.variant}" size="${s.size}" style={{ borderRadius: ${s.radius} }}${s.disabled ? " disabled" : ""}>\n  ${s.icon !== "none" && s.iconPos === "start" ? `<MaterialIcon name="${s.icon}" size={16} />\n  ` : ""}<span>${s.label}</span>${s.icon !== "none" && s.iconPos === "end" ? `\n  <MaterialIcon name="${s.icon}" size={16} />` : ""}\n</Button>`,
  },
  {
    id: "segmented",
    group: "Primitives",
    name: "Segmented",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      count: "3",
      labels: "Gamepad, Arcade, Motion, Custom",
      compact: false,
      radius: 8,
      fullWidth: false,
    },
    params: [
      { key: "count", label: "Options", type: "segmented", options: [["2", "2"], ["3", "3"], ["4", "4"]] },
      { key: "labels", label: "Labels (CSV)", type: "text" },
      { key: "compact", label: "Compact", type: "boolean" },
      { key: "radius", label: "Radius", type: "range", min: 4, max: 16, step: 2, unit: "px" },
      { key: "fullWidth", label: "Full width", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<SegmentedControl\n  options={options.slice(0, ${s.count})}\n  value={selected}\n  onChange={setSelected}\n  compact={${s.compact}}\n  radius={${s.radius}}\n  fullWidth={${s.fullWidth}}\n/>`,
  },
  {
    id: "switch",
    group: "Primitives",
    name: "Switch",
    stack: ["react", "typescript", "tailwind"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      checked: true,
      label: "Haptic feedback",
      disabled: false,
    },
    params: [
      { key: "checked", label: "Checked", type: "boolean" },
      { key: "label", label: "Caption", type: "text" },
      { key: "disabled", label: "Disabled", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<Switch checked={${s.checked}} onCheckedChange={setChecked}${s.disabled ? " disabled" : ""} />`,
  },
  {
    id: "slider",
    group: "Primitives",
    name: "Slider",
    stack: ["react", "typescript", "tailwind"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      value: 50,
      step: "5",
      width: 240,
      unit: "%",
      showReadout: true,
    },
    params: [
      { key: "value", label: "Value", type: "range", min: 0, max: 100, step: 1, unit: "%" },
      { key: "step", label: "Step", type: "segmented", options: [["1", "1"], ["5", "5"], ["10", "10"]] },
      {
        key: "unit",
        label: "Unit",
        type: "segmented",
        options: [
          ["%", "%"],
          ["Hz", "Hz"],
          ["ms", "ms"],
          ["px", "px"],
        ],
      },
      { key: "width", label: "Width", type: "range", min: 140, max: 360, step: 20, unit: "px" },
      { key: "showReadout", label: "Readout", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<Slider min={0} max={100} step={${s.step}} value={[${s.value}]} onValueChange={([v]) => setValue(v)} />`,
  },
  {
    id: "keycap",
    group: "Primitives",
    name: "Keycap",
    stack: ["react", "typescript", "motion"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      label: "P1",
      size: "lg",
      active: false,
      pressable: true,
      radius: 6,
    },
    params: [
      { key: "label", label: "Label", type: "text" },
      {
        key: "size",
        label: "Size",
        type: "segmented",
        options: [
          ["sm", "Small"],
          ["md", "Default"],
          ["lg", "Large"],
        ],
      },
      { key: "active", label: "Active", type: "boolean" },
      { key: "pressable", label: "Pressable", type: "boolean" },
      { key: "radius", label: "Radius", type: "range", min: 2, max: 14, step: 2, unit: "px" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<Keycap size="${s.size}" active={${s.active}} pressable={${s.pressable}} radius={${s.radius}}>${s.label}</Keycap>`,
  },

  /* ===================== SURFACES ===================== */
  {
    id: "pairing-card",
    group: "Surfaces",
    name: "Pairing card",
    stack: ["react", "typescript", "nodejs"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      room: "A7K2",
      host: "192.168.1.42",
      port: "8443",
      qrSize: 120,
      showUrl: true,
      showCopy: true,
    },
    params: [
      { key: "room", label: "Room code", type: "text" },
      { key: "host", label: "LAN IP", type: "text" },
      { key: "port", label: "HTTPS port", type: "text" },
      { key: "qrSize", label: "QR size", type: "range", min: 80, max: 168, step: 8, unit: "px" },
      { key: "showUrl", label: "Show URL", type: "boolean" },
      { key: "showCopy", label: "Copy action", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<PairingCard\n  room="${s.room}"\n  host="${s.host}"\n  port="${s.port}"\n  qrSize={${s.qrSize}}\n  radius={${s._tokenRadius}}\n  showUrl={${s.showUrl}}\n  showCopy={${s.showCopy}}\n/>`,
  },
  {
    id: "slot-table",
    group: "Surfaces",
    name: "Slot table",
    stack: ["react", "typescript", "socketio"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      total: "4",
      connected: "2",
      showProfile: true,
      showPulse: true,
      compact: false,
    },
    params: [
      { key: "total", label: "Slots", type: "segmented", options: [["2", "2"], ["4", "4"]] },
      {
        key: "connected",
        label: "Connected",
        type: "segmented",
        options: [
          ["0", "0"],
          ["1", "1"],
          ["2", "2"],
          ["4", "4"],
        ],
      },
      { key: "showProfile", label: "Profile column", type: "boolean" },
      { key: "showPulse", label: "Pulse action", type: "boolean" },
      { key: "compact", label: "Compact rows", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<SlotTable\n  total={${s.total}}\n  connected={${s.connected}}\n  showProfile={${s.showProfile}}\n  showPulse={${s.showPulse}}\n  compact={${s.compact}}\n  radius={${s._tokenRadius}}\n/>`,
  },
  {
    id: "rate-readout",
    group: "Surfaces",
    name: "Rate readout",
    stack: ["react", "typescript", "socketio"],
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      showMeter: true,
      ledCount: "12",
      showAxis: true,
      showCount: true,
      interactiveTap: true,
      width: 296,
    },
    params: [
      { key: "showMeter", label: "LED meter", type: "boolean" },
      { key: "ledCount", label: "LED segments", type: "segmented", options: [["8", "8"], ["12", "12"], ["16", "16"]] },
      { key: "showAxis", label: "Axis row", type: "boolean" },
      { key: "showCount", label: "Event count", type: "boolean" },
      { key: "interactiveTap", label: "Tap tester", type: "boolean" },
      { key: "width", label: "Width", type: "range", min: 220, max: 420, step: 20, unit: "px" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<RateReadout\n  showMeter={${s.showMeter}}\n  ledCount={${s.ledCount}}\n  showAxis={${s.showAxis}}\n  showCount={${s.showCount}}\n  interactiveTap={${s.interactiveTap}}\n  width={${s.width}}\n  radius={${s._tokenRadius}}\n/>`,
  },

  /* ===================== PAGES ===================== */
  {
    id: "host-console",
    group: "Pages",
    name: "Host console",
    stack: ["nextjs", "react", "socketio"],
    flushStage: true,
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      room: "A7K2",
      slots: "4",
      connected: "1",
      showViz: true,
      compactRows: false,
    },
    params: [
      { key: "room", label: "Room code", type: "text" },
      { key: "slots", label: "Slots", type: "segmented", options: [["2", "2"], ["4", "4"]] },
      { key: "connected", label: "Connected", type: "segmented", options: [["0", "0"], ["1", "1"], ["2", "2"], ["4", "4"]] },
      { key: "showViz", label: "Controller monitor", type: "boolean" },
      { key: "compactRows", label: "Compact rows", type: "boolean" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<HostConsolePreview\n  room="${s.room}"\n  slots={${s.slots}}\n  connected={${s.connected}}\n  showViz={${s.showViz}}\n  compactRows={${s.compactRows}}\n/>`,
  },
  {
    id: "phone-controller",
    group: "Pages",
    name: "Phone controller",
    stack: ["nextjs", "react", "motion"],
    flushStage: true,
    defaults: {
      ...SHARED_THEME_DEFAULTS,
      orientation: "landscape",
      profile: "gamepad",
      faceMode: "marks",
      tinted: true,
      slot: "P1",
      showShoulders: true,
      showTouchpad: true,
      stickSize: 104,
      btnSize: 44,
    },
    params: [
      {
        key: "orientation",
        label: "Orientation",
        type: "segmented",
        options: [
          ["landscape", "Landscape", "stay-current-landscape-outline"],
          ["portrait", "Portrait", "phone-android-outline"],
        ],
      },
      { key: "profile", label: "Profile", type: "segmented", options: [["gamepad", "Gamepad"], ["arcade", "Arcade"], ["motion", "Motion"]] },
      { key: "faceMode", label: "Face style", type: "segmented", options: [["marks", "Marks"], ["abxy", "ABXY"]] },
      { key: "tinted", label: "Face tint", type: "boolean" },
      { key: "slot", label: "Slot", type: "segmented", options: [["P1", "P1"], ["P2", "P2"], ["P3", "P3"], ["P4", "P4"]] },
      { key: "showShoulders", label: "Shoulders", type: "boolean" },
      { key: "showTouchpad", label: "Touchpad", type: "boolean" },
      { key: "stickSize", label: "Stick size", type: "range", min: 88, max: 136, step: 8, unit: "px" },
      { key: "btnSize", label: "Button size", type: "range", min: 36, max: 56, step: 4, unit: "px" },
      ...SHARED_THEME_PARAMS,
    ],
    code: (s) =>
      `<PhoneControllerPreview\n  orientation="${s.orientation}"\n  profile="${s.profile}"\n  faceMode="${s.faceMode}"\n  slot="${s.slot}"\n  showShoulders={${s.showShoulders}}\n  showTouchpad={${s.showTouchpad}}\n/>`,
  },
];

/* ============================================================================
   INTERACTIVE STAGE PREVIEWS
   ============================================================================ */

function HoldableButtonPreview({ state }: { state: ComponentState }) {
  const [status, setStatus] = React.useState<"Idle" | "Pressed" | "Holding" | "Triggered">("Idle");
  const [progress, setProgress] = React.useState(0);
  const rafRef = React.useRef<number | null>(null);

  const stopHold = React.useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    setProgress(0);
  }, []);

  React.useEffect(() => stopHold, [stopHold]);

  const holdAction = Boolean(state.holdAction);
  const holdMs = Number(state.holdMs || 650);
  const disabled = Boolean(state.disabled);
  const iconName = String(state.icon);
  const iconPos = String(state.iconPos || "start");

  return (
    <div className="flex w-full flex-col items-center justify-center gap-6">
      <div className="self-end">
        <Keycap active={status !== "Idle"}>{status}</Keycap>
      </div>
      <Button
        type="button"
        variant={state.variant as "default" | "outline" | "secondary" | "ghost"}
        size={state.size as "sm" | "default" | "lg"}
        disabled={disabled}
        style={{
          borderRadius: `${state.radius}px`,
          width: state.fullWidth ? "min(320px, 100%)" : undefined,
        }}
        className="relative overflow-hidden"
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          if (!holdAction) {
            setStatus("Pressed");
            return;
          }
          setStatus("Holding");
          const start = performance.now();
          const step = (now: number) => {
            const p = Math.min(1, (now - start) / holdMs);
            setProgress(p);
            if (p >= 1) {
              setStatus("Triggered");
              rafRef.current = null;
            } else {
              rafRef.current = requestAnimationFrame(step);
            }
          };
          rafRef.current = requestAnimationFrame(step);
        }}
        onPointerUp={() => {
          stopHold();
          setStatus("Idle");
        }}
        onPointerCancel={() => {
          stopHold();
          setStatus("Idle");
        }}
      >
        {holdAction && (
          <span
            aria-hidden="true"
            style={{ transform: `scaleX(${progress})` }}
            className="pointer-events-none absolute inset-0 origin-left bg-foreground/20"
          />
        )}
        {iconName !== "none" && iconPos === "start" && (
          <MaterialIcon name={iconName as MaterialSymbolName} size={16} />
        )}
        <span className="relative z-10">{String(state.label)}</span>
        {iconName !== "none" && iconPos === "end" && (
          <MaterialIcon name={iconName as MaterialSymbolName} size={16} />
        )}
      </Button>
    </div>
  );
}

function HeroControllerStagePreview({ state }: { state: ComponentState }) {
  const [pressed, setPressed] = React.useState<Set<ControlButtonId>>(() => new Set());
  const [leftStick, setLeftStick] = React.useState<StickVector>({ x: 0, y: 0 });
  const [rightStick, setRightStick] = React.useState<StickVector>({ x: 0, y: 0 });
  const [touchpad, setTouchpad] = React.useState<TouchpadPoint>({ active: false, x: 0, y: 0 });
  const [pulseKey, setPulseKey] = React.useState(0);

  const activeList = Array.from(pressed);
  const scaleFactor = Number(state.scale || 100) / 100;

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Keycap active={activeList.length > 0}>
          {activeList.length > 0 ? activeList.join("+") : "Idle"}
        </Keycap>
        <Keycap active={Math.hypot(leftStick.x, leftStick.y) > 0.02}>
          L {leftStick.x.toFixed(2)}, {leftStick.y.toFixed(2)}
        </Keycap>
        <Keycap active={Math.hypot(rightStick.x, rightStick.y) > 0.02}>
          R {rightStick.x.toFixed(2)}, {rightStick.y.toFixed(2)}
        </Keycap>
      </div>
      <div
        style={{ transform: `scale(${scaleFactor})`, transformOrigin: "center center" }}
        className="transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        <HardwareController
          config={{
            ...DEFAULT_CONTROLLER_CONFIG,
            finish: state.finish as ChassisFinishId,
            trim: state.trim as SignalTrimId,
            glyphMode: state.glyphMode as GlyphMode,
            deadzone: Number(state.deadzone) / 100,
            touchpadTracking: Boolean(state.touchpadTracking),
            haptics: Boolean(state.haptics),
            showKeyHints: Boolean(state.showKeyHints),
          }}
          pressedButtons={pressed}
          leftStick={leftStick}
          rightStick={rightStick}
          touchpad={touchpad}
          hapticPulseKey={pulseKey}
          onButtonChange={(id, down) => {
            setPressed((prev) => {
              const next = new Set(prev);
              if (down) next.add(id);
              else next.delete(id);
              return next;
            });
            if (down && Boolean(state.haptics)) {
              setPulseKey((k) => k + 1);
            }
          }}
          onStickChange={(side, vec) => {
            if (side === "L") setLeftStick(vec);
            else setRightStick(vec);
          }}
          onTouchpadChange={setTouchpad}
        />
      </div>
    </div>
  );
}

function HostConsoleStagePreview({ state }: { state: ComponentState }) {
  const [simButtons, setSimButtons] = React.useState<Record<string, boolean>>({});
  const code = String(state.room || "LOCAL");
  const showViz = Boolean(state.showViz);

  const setSim = (key: string, on: boolean) => {
    setSimButtons((prev) => ({ ...prev, [key]: on }));
  };

  return (
    <div className="w-full">
      <div className="flex h-11 items-center justify-between border-b border-border bg-background px-4 font-mono text-xs text-muted-foreground">
        <span>https://localhost:8443/</span>
        <span>Room {code}</span>
      </div>
      <div
        className={cn(
          "grid grid-cols-1 divide-y divide-border lg:divide-x lg:divide-y-0",
          showViz ? "lg:grid-cols-[240px_1fr_248px]" : "lg:grid-cols-[240px_1fr]"
        )}
      >
        <div className="flex flex-col items-center justify-center p-5">
          <PairingCard
            room={code}
            qrSize={112}
            showUrl={false}
            showCopy={false}
            className="border-0 bg-transparent p-0"
          />
          <span className="mt-2 text-center font-mono text-[11px] text-muted-foreground">
            192.168.1.42:8443/c/{code}
          </span>
        </div>

        <div className="p-5">
          <SlotTable
            total={Number(state.slots)}
            connected={Number(state.connected)}
            compact={Boolean(state.compactRows)}
            showProfile
            showPulse
            className="max-w-none border-0 bg-transparent p-0"
          />
        </div>

        {showViz && (
          <div className="flex flex-col items-center justify-center gap-4 p-5">
            <ControllerSilhouette buttons={simButtons} width={200} />
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {(["L1", "A", "B", "R1"] as const).map((k) => (
                <Keycap
                  key={k}
                  pressable
                  active={Boolean(simButtons[k])}
                  onPressChange={(on) => setSim(k, on)}
                >
                  {k}
                </Keycap>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PhoneControllerStagePreview({ state }: { state: ComponentState }) {
  const slot = String(state.slot);
  const [status, setStatus] = React.useState(slot);
  React.useEffect(() => setStatus(slot), [slot]);

  const orientation = String(state.orientation);
  const profile = String(state.profile);
  const faceMode = String(state.faceMode) as "marks" | "abxy";
  const tinted = Boolean(state.tinted);
  const stickSize = Number(state.stickSize);
  const btnSize = Number(state.btnSize);
  const capSize = Math.round(stickSize * 0.44);
  const spread = btnSize * 3 + 4;

  return (
    <div className="w-full">
      <div className="flex h-11 items-center justify-between border-b border-border bg-background px-4">
        <span className="font-mono text-xs text-muted-foreground">
          https://192.168.1.42:8443/c/A7K2
        </span>
        <Keycap active>{status}</Keycap>
      </div>
      <div className="grid place-items-center bg-well px-4 py-7">
        <div
          className={cn(
            "flex rounded-[30px] border border-hairline-strong bg-[#141415] p-3",
            orientation === "landscape"
              ? "h-[332px] w-full max-w-[660px]"
              : "h-[540px] w-[320px]"
          )}
        >
          <div className="flex flex-1 flex-col justify-between gap-3 rounded-[20px] border border-border bg-background p-4">
            {state.showShoulders ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <AnalogTrigger
                    id="L2"
                    width={52}
                    height={30}
                    compact
                    onPull={(v) => setStatus(v > 0.02 ? `L2 ${Math.round(v * 100)}%` : slot)}
                  />
                  <ShoulderBumper
                    id="L1"
                    contour="left"
                    width={52}
                    height={30}
                    onToggle={(id, down) => setStatus(down ? `${slot} ${id}` : slot)}
                  />
                </div>
                <Keycap active>{slot}</Keycap>
                <div className="flex items-center gap-1.5">
                  <ShoulderBumper
                    id="R1"
                    contour="right"
                    width={52}
                    height={30}
                    onToggle={(id, down) => setStatus(down ? `${slot} ${id}` : slot)}
                  />
                  <AnalogTrigger
                    id="R2"
                    width={52}
                    height={30}
                    compact
                    onPull={(v) => setStatus(v > 0.02 ? `R2 ${Math.round(v * 100)}%` : slot)}
                  />
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <Keycap active>{slot}</Keycap>
              </div>
            )}

            <div
              className={cn(
                "flex flex-1 items-center justify-between gap-4",
                orientation === "portrait" && "flex-col justify-evenly"
              )}
            >
              {profile === "motion" ? (
                <div className="mx-auto flex flex-col items-center gap-4">
                  <FaceCluster
                    layout="arcade"
                    tinted={tinted}
                    btnSize={btnSize + 10}
                    spread={btnSize * 2 + 24}
                    onButtonToggle={(lbl, down) => setStatus(down ? `${slot} ${lbl}` : slot)}
                  />
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setStatus(`${slot} RECENTRE`)}
                    >
                      <MaterialIcon name="restart-alt" size={14} />
                      <span>Recentre</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setStatus(`${slot} HOME`)}
                    >
                      <MaterialIcon name="home-outline" size={14} />
                      <span>Menu</span>
                    </Button>
                  </div>
                </div>
              ) : profile === "arcade" ? (
                <>
                  <Dpad
                    size={stickSize + 8}
                    diagonals
                    onDirectionChange={(dirs) =>
                      setStatus(dirs.length ? `${slot} ${dirs.join("").toUpperCase()}` : slot)
                    }
                  />
                  <FaceCluster
                    layout="arcade"
                    tinted={tinted}
                    btnSize={btnSize + 8}
                    spread={btnSize * 2 + 24}
                    onButtonToggle={(lbl, down) => setStatus(down ? `${slot} ${lbl}` : slot)}
                  />
                </>
              ) : (
                <>
                  <AnalogStick
                    side="L"
                    wellSize={stickSize}
                    capSize={capSize}
                    deadzone={8}
                    onChange={(nx, ny) =>
                      setStatus(
                        Math.hypot(nx, ny) > 0.02
                          ? `${nx.toFixed(2)}, ${ny.toFixed(2)}`
                          : slot
                      )
                    }
                    onClickIn={(on) => setStatus(on ? `${slot} L3` : slot)}
                  />
                  {Boolean(state.showTouchpad) && (
                    <div className="hidden flex-col items-center gap-2.5 sm:flex">
                      <Touchpad
                        width={126}
                        height={66}
                        onTouchEvent={(ev) => {
                          if (ev.type === "swipe" && ev.dir) setStatus(`${slot} ${ev.dir}`);
                          else if (ev.type === "press") setStatus(`${slot} PAD`);
                          else if (ev.type === "release") setStatus(slot);
                        }}
                      />
                      <div className="flex items-center gap-1.5">
                        <Keycap pressable onPressChange={(d) => setStatus(d ? `${slot} SHARE` : slot)}>
                          Share
                        </Keycap>
                        <Keycap pressable onPressChange={(d) => setStatus(d ? `${slot} OPT` : slot)}>
                          Opt
                        </Keycap>
                      </div>
                    </div>
                  )}
                  <FaceCluster
                    layout={faceMode === "marks" ? "marks" : "abxy"}
                    tinted={tinted}
                    btnSize={btnSize}
                    spread={spread}
                    onButtonToggle={(lbl, down) => setStatus(down ? `${slot} ${lbl}` : slot)}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   MAIN /ui WORKBENCH COMPONENT
   ============================================================================ */

export function UiWorkbench() {
  const [theme, setTheme] = React.useState<"dark" | "light">("dark");
  const [activeId, setActiveId] = React.useState<string>("hardware-controller");
  const [viewMode, setViewMode] = React.useState<"preview" | "code">("preview");
  const [search, setSearch] = React.useState("");
  const [sidebarOpen, setSidebarOpen] = React.useState(false);
  const [copiedTokens, setCopiedTokens] = React.useState(false);
  const [copiedCode, setCopiedCode] = React.useState(false);

  const [stateMap, setStateMap] = React.useState<Record<string, ComponentState>>(() => {
    const init: Record<string, ComponentState> = {};
    for (const entry of REGISTRY) {
      init[entry.id] = { ...entry.defaults };
    }
    return init;
  });

  // Live preview readouts
  const [segmentedVal, setSegmentedVal] = React.useState("opt-0");
  const [iconOut, setIconOut] = React.useState("—");
  const [stickOut, setStickOut] = React.useState({ xy: "0.00, 0.00", clicked: false });
  const [dpadOut, setDpadOut] = React.useState("—");
  const [faceOut, setFaceOut] = React.useState("—");
  const [shoulderOut, setShoulderOut] = React.useState("—");
  const [touchOut, setTouchOut] = React.useState("—");

  const activeEntry = REGISTRY.find((c) => c.id === activeId) ?? REGISTRY[0];
  const activeState = stateMap[activeEntry.id] ?? activeEntry.defaults;

  const updateParam = React.useCallback(
    (key: string, val: string | number | boolean) => {
      setStateMap((prev) => ({
        ...prev,
        [activeEntry.id]: {
          ...(prev[activeEntry.id] ?? activeEntry.defaults),
          [key]: val,
        },
      }));
    },
    [activeEntry]
  );

  // Sync page-level theme class
  React.useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  // Read hash on mount
  React.useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash && REGISTRY.some((c) => c.id === hash)) {
      setActiveId(hash);
    }
  }, []);

  // Compute scoped CSS variables for the currently selected component stage
  const resolvedSurface: "dark" | "light" =
    activeState._surface === "auto"
      ? theme
      : (activeState._surface as "dark" | "light");

  const stageScopedStyle = React.useMemo<React.CSSProperties>(() => {
    const sw =
      ACCENT_SWATCHES.find((a) => a.id === activeState._accent) ?? ACCENT_SWATCHES[0];
    const isDark = resolvedSurface === "dark";
    const primary = sw.hex === "ink" ? (isDark ? "#EDEDED" : "#171717") : sw.hex;
    const primaryFg = sw.hex === "ink" ? (isDark ? "#141415" : "#FFFFFF") : sw.fg;
    const radiusPx = `${activeState._tokenRadius || "8"}px`;

    const surfaceTokens: Record<string, string> = isDark
      ? {
          "--deep": "#0F0F10",
          "--background": "#141415",
          "--foreground": "#EDEDED",
          "--card": "#19191B",
          "--card-foreground": "#EDEDED",
          "--well": "#232325",
          "--muted": "#232325",
          "--muted-foreground": "#A1A1A6",
          "--text-tertiary": "#85858B",
          "--border": "rgba(237, 237, 237, 0.08)",
          "--hairline-strong": "rgba(237, 237, 237, 0.16)",
        }
      : {
          "--deep": "#ECEEF1",
          "--background": "#FAFAFA",
          "--foreground": "#171717",
          "--card": "#FFFFFF",
          "--card-foreground": "#171717",
          "--well": "#F2F3F5",
          "--muted": "#F2F3F5",
          "--muted-foreground": "#525252",
          "--text-tertiary": "#737373",
          "--border": "rgba(23, 23, 23, 0.09)",
          "--hairline-strong": "rgba(23, 23, 23, 0.16)",
        };

    return {
      ...surfaceTokens,
      "--primary": primary,
      "--primary-foreground": primaryFg,
      "--ring": primary,
      "--radius": radiusPx,
    } as React.CSSProperties;
  }, [activeState._accent, activeState._tokenRadius, resolvedSurface]);

  const handleSelect = (id: string) => {
    setActiveId(id);
    setSidebarOpen(false);
    window.history.replaceState(null, "", `#${id}`);
  };

  const handleReset = () => {
    setStateMap((prev) => ({
      ...prev,
      [activeEntry.id]: { ...activeEntry.defaults },
    }));
  };

  const handleCopyTokens = async () => {
    const entries = Object.entries(stageScopedStyle as Record<string, string>);
    const css = `/* ${activeEntry.name} tokens (${resolvedSurface}) */\n:root {\n${entries
      .map(([k, v]) => `  ${k}: ${v};`)
      .join("\n")}\n}`;
    try {
      await navigator.clipboard.writeText(css);
      setCopiedTokens(true);
      window.setTimeout(() => setCopiedTokens(false), 1200);
    } catch {}
  };

  const generatedCode = activeEntry.code(activeState);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(generatedCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1200);
    } catch {}
  };

  const groupedEntries = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups: Array<{ group: RegistryEntry["group"]; items: RegistryEntry[] }> = [];
    const order: Array<RegistryEntry["group"]> = [
      "Controller",
      "Primitives",
      "Surfaces",
      "Pages",
    ];
    for (const g of order) {
      const items = REGISTRY.filter(
        (item) =>
          item.group === g &&
          (!q || item.name.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
      );
      if (items.length) groups.push({ group: g, items });
    }
    return groups;
  }, [search]);

  const renderStage = () => {
    const s = activeState;
    const baseRadius = Number(s._tokenRadius || 8);

    switch (activeEntry.id) {
      case "button":
        return <HoldableButtonPreview state={s} />;

      case "segmented": {
        const raw = String(s.labels || "Gamepad, Arcade, Motion, Custom")
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean);
        const list = (raw.length ? raw : ["Gamepad", "Arcade", "Motion", "Custom"]).slice(
          0,
          Number(s.count)
        );
        const opts = list.map((label, i) => ({ value: `opt-${i}`, label }));
        const val = opts.some((o) => o.value === segmentedVal) ? segmentedVal : opts[0].value;
        return (
          <SegmentedControl
            options={opts}
            value={val}
            onChange={setSegmentedVal}
            compact={Boolean(s.compact)}
            radius={Number(s.radius)}
            fullWidth={Boolean(s.fullWidth)}
            className={s.fullWidth ? "max-w-[420px]" : undefined}
          />
        );
      }

      case "switch":
        return (
          <div className="flex w-full flex-col items-center gap-6">
            <div className="self-end">
              <Keycap active={Boolean(s.checked)}>{s.checked ? "ON" : "OFF"}</Keycap>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-3 text-sm text-foreground">
              <Switch
                checked={Boolean(s.checked)}
                disabled={Boolean(s.disabled)}
                onCheckedChange={(v) => updateParam("checked", v)}
              />
              <span>{String(s.label)}</span>
            </label>
          </div>
        );

      case "slider":
        return (
          <div className="flex items-center gap-4">
            <div style={{ width: Number(s.width) }}>
              <Slider
                min={0}
                max={100}
                step={Number(s.step)}
                value={[Number(s.value)]}
                onValueChange={([v]) => updateParam("value", v)}
              />
            </div>
            {Boolean(s.showReadout) && (
              <Keycap>
                {Number(s.value)}
                {String(s.unit)}
              </Keycap>
            )}
          </div>
        );

      case "keycap":
        return (
          <Keycap
            size={s.size as "sm" | "md" | "lg"}
            active={Boolean(s.active)}
            pressable={Boolean(s.pressable)}
            radius={Number(s.radius)}
          >
            {String(s.label)}
          </Keycap>
        );

      case "pairing-card":
        return (
          <PairingCard
            room={String(s.room)}
            host={String(s.host)}
            port={String(s.port)}
            qrSize={Number(s.qrSize)}
            radius={baseRadius + 4}
            showUrl={Boolean(s.showUrl)}
            showCopy={Boolean(s.showCopy)}
          />
        );

      case "slot-table":
        return (
          <SlotTable
            total={Number(s.total)}
            connected={Number(s.connected)}
            showProfile={Boolean(s.showProfile)}
            showPulse={Boolean(s.showPulse)}
            compact={Boolean(s.compact)}
            radius={baseRadius + 4}
          />
        );

      case "rate-readout":
        return (
          <RateReadout
            showMeter={Boolean(s.showMeter)}
            ledCount={Number(s.ledCount)}
            showAxis={Boolean(s.showAxis)}
            showCount={Boolean(s.showCount)}
            interactiveTap={Boolean(s.interactiveTap)}
            width={Number(s.width)}
            radius={baseRadius + 4}
          />
        );

      case "hardware-controller":
        return <HeroControllerStagePreview state={s} />;

      case "icon-sheet": {
        const sz = Number(s.size);
        const faceMode = s.faceMode as "marks" | "abxy";
        const tinted = Boolean(s.tinted);
        const pressed = Boolean(s.pressed);
        const angle = Number(s.stickAngle);
        const dpadStates: Array<{ label: string; dirs: Array<"u" | "d" | "l" | "r"> }> = [
          { label: "Neutral", dirs: [] },
          { label: "Up", dirs: ["u"] },
          { label: "Down", dirs: ["d"] },
          { label: "Left", dirs: ["l"] },
          { label: "Right", dirs: ["r"] },
          { label: "Up-R", dirs: ["u", "r"] },
          { label: "Down-L", dirs: ["d", "l"] },
        ];
        const stickStates: Array<{ label: string; side: "L" | "R"; angle: number | null }> = [
          { label: "L", side: "L", angle: null },
          { label: `L ${angle}deg`, side: "L", angle },
          { label: "R", side: "R", angle: null },
          { label: `R ${angle}deg`, side: "R", angle },
        ];
        const faceKeys: FaceMarkKey[] = ["N", "E", "S", "W"];
        const shoulders: Array<"L1" | "L2" | "R1" | "R2"> = ["L1", "L2", "R1", "R2"];
        const padDirs: Array<"none" | "up" | "down" | "left" | "right" | "click"> = [
          "none",
          "up",
          "down",
          "left",
          "right",
          "click",
        ];

        const tileCls =
          "inline-flex flex-col items-center justify-center gap-1.5 rounded-[8px] border border-border bg-background p-2.5 text-foreground transition-[border-color,background-color,transform] duration-100 hover:border-hairline-strong hover:bg-well active:scale-[0.96]";

        return (
          <div className="flex w-full flex-col gap-5">
            <div className="flex justify-end">
              <Keycap active={iconOut !== "—"}>{iconOut}</Keycap>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {dpadStates.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => setIconOut(`D-Pad ${d.label}`)}
                  className={tileCls}
                >
                  <DpadGlyph active={d.dirs} size={sz} />
                  <span className="font-mono text-[10.5px] text-text-tertiary">{d.label}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {stickStates.map((st) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => setIconOut(st.label)}
                  className={tileCls}
                >
                  <StickGlyph side={st.side} size={sz} angle={st.angle} pressed={pressed} />
                  <span className="font-mono text-[10.5px] text-text-tertiary">{st.label}</span>
                </button>
              ))}
              {(["L3", "R3"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setIconOut(k)}
                  className={tileCls}
                >
                  <StickClickGlyph label={k} pressed={pressed} size={sz} />
                  <span className="font-mono text-[10.5px] text-text-tertiary">{k}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {faceKeys.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setIconOut(FACE_MARKS[k].name)}
                  className={tileCls}
                >
                  <FaceGlyph
                    markKey={k}
                    size={sz}
                    mode={faceMode}
                    tinted={tinted}
                    pressed={pressed}
                  />
                  <span className="font-mono text-[10.5px] text-text-tertiary">
                    {faceMode === "abxy" ? FACE_MARKS[k].key : FACE_MARKS[k].name}
                  </span>
                </button>
              ))}
              {shoulders.map((sh) => (
                <button
                  key={sh}
                  type="button"
                  onClick={() => setIconOut(sh)}
                  className={tileCls}
                >
                  <ShoulderGlyph label={sh} size={sz} pressed={pressed} />
                  <span className="font-mono text-[10.5px] text-text-tertiary">{sh}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2.5">
              {padDirs.map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setIconOut(`Pad ${dir}`)}
                  className={tileCls}
                >
                  <TouchpadGlyph dir={dir} size={Math.round(sz * 1.25)} />
                  <span className="font-mono text-[10.5px] text-text-tertiary">{dir}</span>
                </button>
              ))}
            </div>
          </div>
        );
      }

      case "analog-stick": {
        const side = s.side as "L" | "R";
        const clickLabel = `${side}3` as "L3" | "R3";
        return (
          <div className="flex w-full flex-col items-center gap-6">
            <div className="flex items-center gap-2 self-end">
              <Keycap active={stickOut.clicked}>{clickLabel}</Keycap>
              <Keycap active={stickOut.xy !== "0.00, 0.00"}>{stickOut.xy}</Keycap>
            </div>
            <AnalogStick
              side={side}
              capLabel={String(s.capLabel || side)}
              wellSize={Number(s.wellSize)}
              capSize={Number(s.capSize)}
              deadzone={Number(s.deadzone)}
              ringWidth={Number(s.ringWidth)}
              dirRing={Boolean(s.dirRing)}
              crosshair={Boolean(s.crosshair)}
              springReturn={Boolean(s.springReturn)}
              clicked={stickOut.clicked}
              onChange={(nx, ny) =>
                setStickOut((prev) => ({
                  ...prev,
                  xy: `${nx.toFixed(2)}, ${ny.toFixed(2)}`,
                }))
              }
              onClickIn={(clicked) =>
                setStickOut((prev) => ({ ...prev, clicked }))
              }
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onPointerDown={() => setStickOut((p) => ({ ...p, clicked: true }))}
              onPointerUp={() => setStickOut((p) => ({ ...p, clicked: false }))}
              onPointerCancel={() => setStickOut((p) => ({ ...p, clicked: false }))}
            >
              <StickClickGlyph label={clickLabel} pressed={stickOut.clicked} size={18} />
              <span>{clickLabel} click</span>
            </Button>
          </div>
        );
      }

      case "dpad": {
        const names = { u: "UP", d: "DOWN", l: "LEFT", r: "RIGHT" } as const;
        return (
          <div className="flex w-full flex-col items-center gap-6">
            <div className="self-end">
              <Keycap active={dpadOut !== "—"}>{dpadOut}</Keycap>
            </div>
            <Dpad
              size={Number(s.size)}
              diagonals={Boolean(s.diagonals)}
              tiltDeg={Number(s.tiltDeg)}
              strokeWidth={Number(s.strokeWidth)}
              onDirectionChange={(dirs) =>
                setDpadOut(dirs.length ? dirs.map((d) => names[d]).join("+") : "—")
              }
            />
          </div>
        );
      }

      case "face-cluster":
        return (
          <div className="flex w-full flex-col items-center gap-6">
            <div className="self-end">
              <Keycap active={faceOut !== "—"}>{faceOut}</Keycap>
            </div>
            <FaceCluster
              layout={s.layout as "marks" | "abxy" | "bayx" | "arcade"}
              tinted={Boolean(s.tinted)}
              btnSize={Number(s.btnSize)}
              spread={Number(s.spread)}
              shape={s.shape as "circle" | "squircle"}
              pressTravel={Number(s.pressTravel)}
              onButtonToggle={(label, down) => setFaceOut(down ? label : "—")}
            />
          </div>
        );

      case "shoulders": {
        const w = Number(s.width);
        const h = Number(s.height);
        const gap = Number(s.gap || 16);
        const compact = Boolean(s.compactTrigger);
        return (
          <div className="flex w-full flex-col items-center gap-5">
            <div className="self-end">
              <Keycap active={shoulderOut !== "—"}>{shoulderOut}</Keycap>
            </div>
            <div className="flex items-center" style={{ gap }}>
              {Boolean(s.analogTriggers) ? (
                <>
                  <AnalogTrigger
                    id="L2"
                    width={w}
                    height={h + 12}
                    compact={compact}
                    onPull={(v) => setShoulderOut(v > 0.02 ? `L2 ${Math.round(v * 100)}%` : "—")}
                  />
                  <AnalogTrigger
                    id="R2"
                    width={w}
                    height={h + 12}
                    compact={compact}
                    onPull={(v) => setShoulderOut(v > 0.02 ? `R2 ${Math.round(v * 100)}%` : "—")}
                  />
                </>
              ) : (
                <>
                  <ShoulderBumper
                    id="L2"
                    width={w}
                    height={h}
                    onToggle={(id, d) => setShoulderOut(d ? id : "—")}
                  />
                  <ShoulderBumper
                    id="R2"
                    width={w}
                    height={h}
                    onToggle={(id, d) => setShoulderOut(d ? id : "—")}
                  />
                </>
              )}
            </div>
            <div className="flex items-center" style={{ gap }}>
              <ShoulderBumper
                id="L1"
                contour="left"
                width={w}
                height={h}
                onToggle={(id, d) => setShoulderOut(d ? id : "—")}
              />
              <ShoulderBumper
                id="R1"
                contour="right"
                width={w}
                height={h}
                onToggle={(id, d) => setShoulderOut(d ? id : "—")}
              />
            </div>
            {Boolean(s.showMenu) && (
              <div className="flex items-center gap-2 pt-1">
                {(["Share", "Home", "Options"] as const).map((lbl) => (
                  <Keycap
                    key={lbl}
                    pressable
                    onPressChange={(d) => setShoulderOut(d ? lbl.toUpperCase() : "—")}
                  >
                    {lbl}
                  </Keycap>
                ))}
              </div>
            )}
          </div>
        );
      }

      case "touchpad":
        return (
          <div className="flex w-full flex-col items-center gap-6">
            <div className="self-end">
              <Keycap active={touchOut !== "—"}>{touchOut}</Keycap>
            </div>
            <Touchpad
              width={Number(s.width)}
              height={Number(s.height)}
              showDots={Boolean(s.showDots)}
              enableSwipes={Boolean(s.enableSwipes)}
              dotSize={Number(s.dotSize)}
              onTouchEvent={(ev) => {
                if (ev.type === "swipe" && ev.dir) setTouchOut(`SWIPE ${ev.dir}`);
                else if (ev.type === "press") setTouchOut("PRESS");
                else if (ev.type === "release") setTouchOut("—");
              }}
            />
          </div>
        );

      case "host-console":
        return <HostConsoleStagePreview state={s} />;

      case "phone-controller":
        return <PhoneControllerStagePreview state={s} />;

      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        {/* Clean Minimal Navbar (all component token controls moved into Customize tables) */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              aria-label="Toggle component sidebar"
              onClick={() => setSidebarOpen((v) => !v)}
            >
              <MaterialIcon name={sidebarOpen ? "close" : "menu"} size={18} />
            </Button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em] text-foreground transition-opacity hover:opacity-80"
            >
              <MaterialIcon name="stadia-controller-outline" size={18} className="text-primary" />
              <span>Ludex</span>
            </Link>
            <span className="h-4 w-px bg-border" aria-hidden="true" />
            <span className="font-mono text-xs text-muted-foreground">/ui</span>
          </div>

          <div className="flex items-center gap-2">
            {/* Framework clarity logos */}
            <div
              className="hidden items-center gap-2 rounded-[8px] border border-border bg-card px-2.5 py-1.5 sm:inline-flex"
              aria-label="Built with Next.js, React, TypeScript, Tailwind CSS, and Motion"
            >
              <BrandLogo name="nextjs" size={14} />
              <BrandLogo name="react" size={14} />
              <BrandLogo name="typescript" size={14} />
              <BrandLogo name="tailwind" size={14} />
              <BrandLogo name="motion" size={14} />
            </div>

            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <MaterialIcon name="arrow-back" size={16} />
                <span className="hidden sm:inline">Home</span>
              </Link>
            </Button>

            <Button asChild variant="ghost" size="icon-sm">
              <a
                href="https://github.com/chil728/ludex"
                target="_blank"
                rel="noreferrer"
                aria-label="Open Ludex on GitHub"
              >
                <BrandLogo name="github" size={17} />
              </a>
            </Button>

            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
              aria-label={
                theme === "dark" ? "Switch to light graphite theme" : "Switch to dark graphite theme"
              }
            >
              <MaterialIcon
                name={theme === "dark" ? "light-mode-outline" : "dark-mode-outline"}
                size={17}
              />
            </Button>
          </div>
        </header>

        {/* Shell: Left Sidebar + Main Workbench */}
        <div className="relative flex flex-1">
          <AnimatePresence>
            {sidebarOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                onClick={() => setSidebarOpen(false)}
                className="fixed inset-0 z-30 bg-black/50 md:hidden"
              />
            )}
          </AnimatePresence>

          <aside
            aria-label="Component library"
            className={cn(
              "fixed top-14 bottom-0 left-0 z-30 w-60 shrink-0 overflow-y-auto border-r border-border bg-background p-4 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] md:sticky md:h-[calc(100vh-56px)] md:translate-x-0",
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            <div className="relative mb-5">
              <MaterialIcon
                name="search"
                size={16}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-text-tertiary"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter components"
                aria-label="Filter components"
                className="h-9 w-full rounded-[8px] border border-border bg-well pr-3 pl-8 text-[13px] text-foreground placeholder:text-text-tertiary outline-none transition-[border-color] duration-150 focus:border-primary"
              />
            </div>

            <nav className="flex flex-col gap-6">
              {groupedEntries.map(({ group, items }) => (
                <div key={group} className="flex flex-col gap-1">
                  <span className="inline-flex items-center gap-2 px-2.5 pb-1 text-xs font-medium text-text-tertiary">
                    <MaterialIcon name={GROUP_ICONS[group]} size={15} />
                    <span>{group}</span>
                  </span>
                  {items.map((item) => {
                    const active = item.id === activeEntry.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={cn(
                          "flex h-9 w-full cursor-pointer items-center justify-between rounded-[8px] px-2.5 text-left text-[13px] transition-[background-color,color] duration-150",
                          active
                            ? "bg-well font-medium text-foreground"
                            : "text-muted-foreground hover:bg-well/60 hover:text-foreground"
                        )}
                      >
                        <span>{item.name}</span>
                        {active && (
                          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>

          {/* Main Stage & Component Customize Table */}
          <main className="flex-1 overflow-x-hidden px-6 py-8 sm:px-10">
            <div className="mx-auto flex max-w-[980px] flex-col gap-6">
              {/* Document Head */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-medium tracking-[-0.02em] text-foreground">
                    {activeEntry.name}
                  </h1>
                  <div className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-card px-2 py-1">
                    {activeEntry.stack.map((logo) => (
                      <BrandLogo key={logo} name={logo} size={14} />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <SegmentedControl
                    compact
                    ariaLabel="View mode"
                    value={viewMode}
                    onChange={(v) => setViewMode(v as "preview" | "code")}
                    options={[
                      { value: "preview", label: "Preview", icon: "visibility-outline" },
                      { value: "code", label: "Code", icon: "code" },
                    ]}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleReset}>
                    <MaterialIcon name="restart-alt" size={15} />
                    <span>Reset</span>
                  </Button>
                </div>
              </div>

              {/* Scoped Interactive Stage or Code Panel */}
              {viewMode === "preview" ? (
                <div
                  style={stageScopedStyle}
                  className={cn(
                    "relative flex min-h-[340px] items-center justify-center overflow-hidden rounded-[12px] border border-border bg-card text-foreground transition-[background-color,color] duration-150",
                    activeEntry.flushStage ? "p-0" : "p-6 sm:p-10"
                  )}
                >
                  {renderStage()}
                </div>
              ) : (
                <div className="overflow-hidden rounded-[12px] border border-border bg-card">
                  <div className="flex items-center justify-between border-b border-border bg-well px-4 py-2.5">
                    <span className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
                      <BrandLogo name="typescript" size={14} />
                      <BrandLogo name="react" size={14} />
                      <span>TSX</span>
                    </span>
                    <Button type="button" variant="outline" size="sm" onClick={handleCopyCode}>
                      <MaterialIcon
                        name={copiedCode ? "check" : "content-copy-outline"}
                        size={14}
                      />
                      <span>{copiedCode ? "Copied" : "Copy code"}</span>
                    </Button>
                  </div>
                  <pre className="overflow-x-auto p-5 font-mono text-xs leading-relaxed text-foreground">
                    {generatedCode}
                  </pre>
                </div>
              )}

              {/* Per-Component Customize Table (includes Accent, Surface, Radius, Copy Tokens + All Component Params) */}
              <section
                aria-label="Customize component"
                className="rounded-[12px] border border-border bg-card"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <MaterialIcon name="tune" size={17} className="text-muted-foreground" />
                    <h2 className="text-sm font-medium text-foreground">Customize</h2>
                    <span className="font-mono text-xs text-muted-foreground tabular">
                      {activeEntry.params.length} parameters
                    </span>
                  </div>

                  <Button type="button" variant="outline" size="sm" onClick={handleCopyTokens}>
                    <BrandLogo name="css" size={14} />
                    <MaterialIcon
                      name={copiedTokens ? "check" : "content-copy-outline"}
                      size={14}
                    />
                    <span>{copiedTokens ? "Copied tokens" : "Copy tokens"}</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0">
                  {activeEntry.params.map((p) => {
                    const val = activeState[p.key];
                    return (
                      <div
                        key={p.key}
                        className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5 sm:odd:border-r"
                      >
                        <span className="text-[13px] text-muted-foreground">{p.label}</span>

                        <div className="flex items-center gap-2.5">
                          {p.type === "accent" && (
                            <div
                              role="group"
                              aria-label="Component accent token"
                              className="flex items-center gap-1.5"
                            >
                              {ACCENT_SWATCHES.map((sw) => {
                                const active = String(val) === sw.id;
                                const bg =
                                  sw.hex === "ink"
                                    ? resolvedSurface === "dark"
                                      ? "#EDEDED"
                                      : "#171717"
                                    : sw.hex;
                                return (
                                  <button
                                    key={sw.id}
                                    type="button"
                                    aria-label={sw.label}
                                    aria-pressed={active}
                                    onClick={() => updateParam(p.key, sw.id)}
                                    style={{ backgroundColor: bg }}
                                    className={cn(
                                      "size-5 cursor-pointer rounded-full border border-hairline-strong transition-transform duration-150",
                                      active &&
                                        "ring-2 ring-foreground ring-offset-2 ring-offset-card"
                                    )}
                                  />
                                );
                              })}
                            </div>
                          )}

                          {p.type === "segmented" && p.options && (
                            <SegmentedControl
                              compact
                              value={String(val)}
                              onChange={(v) => updateParam(p.key, v)}
                              options={p.options.map(([value, label, icon]) => ({
                                value,
                                label,
                                icon,
                              }))}
                            />
                          )}

                          {p.type === "range" && (
                            <div className="flex items-center gap-3">
                              <div className="w-28">
                                <Slider
                                  min={p.min ?? 0}
                                  max={p.max ?? 100}
                                  step={p.step ?? 1}
                                  value={[Number(val)]}
                                  onValueChange={([v]) => updateParam(p.key, v)}
                                />
                              </div>
                              <span className="w-12 text-right font-mono text-xs text-muted-foreground tabular">
                                {Number(val)}
                                {p.unit ?? ""}
                              </span>
                            </div>
                          )}

                          {p.type === "boolean" && (
                            <Switch
                              aria-label={p.label}
                              checked={Boolean(val)}
                              onCheckedChange={(v) => updateParam(p.key, v)}
                            />
                          )}

                          {p.type === "text" && (
                            <input
                              type="text"
                              value={String(val)}
                              onChange={(e) => updateParam(p.key, e.target.value)}
                              className="h-8 w-40 rounded-[6px] border border-border bg-well px-2.5 font-mono text-xs text-foreground outline-none focus:border-primary"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
