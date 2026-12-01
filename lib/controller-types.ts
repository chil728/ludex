export type ControlButtonId =
  | "L2"
  | "L1"
  | "R2"
  | "R1"
  | "UP"
  | "DOWN"
  | "LEFT"
  | "RIGHT"
  | "SHARE"
  | "OPTIONS"
  | "TOUCHPAD"
  | "HOME"
  | "TRIANGLE"
  | "CIRCLE"
  | "CROSS"
  | "SQUARE"
  | "L3"
  | "R3";

export type LayoutPresetId = "dual" | "gamepad" | "arcade" | "motion";
export type GlyphMode = "shapes" | "abxy";
export type ChassisFinishId = "obsidian" | "graphite" | "slate" | "alabaster";
export type SignalTrimId = "vermilion" | "cobalt" | "amber" | "monochrome";
export type PlayerSlotId = "P1" | "P2" | "P3" | "P4";

export interface StickVector {
  x: number;
  y: number;
}

export interface TouchpadPoint {
  active: boolean;
  x: number;
  y: number;
}

export interface ControllerConfig {
  preset: LayoutPresetId;
  glyphMode: GlyphMode;
  finish: ChassisFinishId;
  trim: SignalTrimId;
  deadzone: number;
  haptics: boolean;
  touchpadTracking: boolean;
  showKeyHints: boolean;
  bindings: Record<string, string>;
}

export interface SocketPacket {
  id: string;
  event: "input:btn" | "input:axis" | "fb:haptic" | "ctrl:profile";
  direction: "ctrl-to-host" | "host-to-ctrl";
  slot: PlayerSlotId;
  payload: Record<string, unknown>;
  timestamp: number;
}

export interface ChassisPalette {
  id: ChassisFinishId;
  label: string;
  swatch: string;
  bodyTop: string;
  bodyMid: string;
  bodyBottom: string;
  wellFill: string;
  rimHighlight: string;
  rimBase: string;
  innerLine: string;
  legendText: string;
  legendMuted: string;
  stickCap: string;
  stickInner: string;
  dotColor: string;
}

export const CHASSIS_FINISHES: Record<ChassisFinishId, ChassisPalette> = {
  obsidian: {
    id: "obsidian",
    label: "Obsidian",
    swatch: "#0F0F11",
    bodyTop: "#141417",
    bodyMid: "#0B0B0D",
    bodyBottom: "#08080A",
    wellFill: "#070709",
    rimHighlight: "rgba(255, 255, 255, 0.56)",
    rimBase: "rgba(255, 255, 255, 0.16)",
    innerLine: "rgba(255, 255, 255, 0.09)",
    legendText: "#E5E5E7",
    legendMuted: "rgba(237, 237, 237, 0.52)",
    stickCap: "#16161A",
    stickInner: "#0D0D10",
    dotColor: "rgba(255, 255, 255, 0.24)",
  },
  graphite: {
    id: "graphite",
    label: "Graphite",
    swatch: "#222327",
    bodyTop: "#28292E",
    bodyMid: "#1D1E22",
    bodyBottom: "#17181B",
    wellFill: "#131417",
    rimHighlight: "rgba(255, 255, 255, 0.52)",
    rimBase: "rgba(255, 255, 255, 0.17)",
    innerLine: "rgba(255, 255, 255, 0.10)",
    legendText: "#EDEDED",
    legendMuted: "rgba(237, 237, 237, 0.56)",
    stickCap: "#2B2C32",
    stickInner: "#1C1D21",
    dotColor: "rgba(255, 255, 255, 0.26)",
  },
  slate: {
    id: "slate",
    label: "Anodized Slate",
    swatch: "#2B3038",
    bodyTop: "#333942",
    bodyMid: "#262B32",
    bodyBottom: "#1E2228",
    wellFill: "#191C22",
    rimHighlight: "rgba(226, 236, 248, 0.54)",
    rimBase: "rgba(210, 224, 240, 0.18)",
    innerLine: "rgba(210, 224, 240, 0.10)",
    legendText: "#EDF2F7",
    legendMuted: "rgba(226, 236, 248, 0.56)",
    stickCap: "#363C46",
    stickInner: "#23282F",
    dotColor: "rgba(226, 236, 248, 0.28)",
  },
  alabaster: {
    id: "alabaster",
    label: "Alabaster",
    swatch: "#E7E8EC",
    bodyTop: "#F4F5F7",
    bodyMid: "#E8EAEE",
    bodyBottom: "#DCDFE5",
    wellFill: "#D4D7DF",
    rimHighlight: "rgba(255, 255, 255, 0.95)",
    rimBase: "rgba(23, 23, 23, 0.26)",
    innerLine: "rgba(23, 23, 23, 0.12)",
    legendText: "#171717",
    legendMuted: "rgba(23, 23, 23, 0.56)",
    stickCap: "#DFE2E8",
    stickInner: "#CFD3DC",
    dotColor: "rgba(23, 23, 23, 0.24)",
  },
};

export const SIGNAL_TRIMS: Record<
  SignalTrimId,
  { id: SignalTrimId; label: string; hex: string }
> = {
  vermilion: { id: "vermilion", label: "Signal Vermilion", hex: "#D63F26" },
  cobalt: { id: "cobalt", label: "Instrument Cobalt", hex: "#3B82C4" },
  amber: { id: "amber", label: "Machined Amber", hex: "#D4881F" },
  monochrome: { id: "monochrome", label: "Anodized Silver", hex: "#E5E5E7" },
};

export const DEFAULT_BINDINGS: Record<string, string> = {
  CROSS: "Jump",
  CIRCLE: "Dodge",
  SQUARE: "Interact",
  TRIANGLE: "Switch",
  L1: "Aim",
  R1: "Strike",
  L2: "Brake",
  R2: "Boost",
};

export const DEFAULT_CONTROLLER_CONFIG: ControllerConfig = {
  preset: "dual",
  glyphMode: "shapes",
  finish: "obsidian",
  trim: "vermilion",
  deadzone: 0.08,
  haptics: true,
  touchpadTracking: true,
  showKeyHints: false,
  bindings: { ...DEFAULT_BINDINGS },
};

export const KEYBOARD_TO_BUTTON: Record<string, ControlButtonId> = {
  ArrowUp: "UP",
  ArrowDown: "DOWN",
  ArrowLeft: "LEFT",
  ArrowRight: "RIGHT",
  KeyI: "TRIANGLE",
  KeyL: "CIRCLE",
  KeyK: "CROSS",
  KeyJ: "SQUARE",
  KeyQ: "L1",
  KeyE: "R1",
  Digit1: "L2",
  Digit3: "R2",
  Space: "TOUCHPAD",
  Backspace: "SHARE",
  Enter: "OPTIONS",
  KeyH: "HOME",
  KeyF: "L3",
  KeyG: "R3",
};
