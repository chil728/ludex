export type DeviceCategory = "phone" | "tablet" | "foldable" | "custom";
export type DeviceOrientation = "landscape" | "portrait";
export type DeviceCameraStyle =
  | "dynamic-island"
  | "notch"
  | "punch-hole"
  | "bezel"
  | "none";

export interface DeviceSpec {
  id: string;
  brand: string;
  model: string;
  category: DeviceCategory;
  /** Native physical pixel width in portrait orientation */
  widthPx: number;
  /** Native physical pixel height in portrait orientation */
  heightPx: number;
  /** CSS logical width in portrait orientation */
  logicalWidth: number;
  /** CSS logical height in portrait orientation */
  logicalHeight: number;
  dpr: number;
  /** Visual bezel corner radius in px (at reference scale) */
  cornerRadius: number;
  camera: DeviceCameraStyle;
  year: number;
  aspectLabel: string;
}

export type DeckWidgetType =
  | "analog-stick"
  | "dpad"
  | "face-cluster"
  | "analog-trigger"
  | "shoulder-bumper"
  | "touchpad"
  | "action-button"
  | "system-pill";

export type StarterTemplateId =
  | "blank"
  | "dual"
  | "gamepad"
  | "arcade"
  | "motion";

export interface DeckWidgetConfig {
  side?: "L" | "R";
  deadzone?: number;
  diagonals?: boolean;
  layout?: "marks" | "abxy" | "bayx" | "arcade";
  tinted?: boolean;
  shape?: "circle" | "squircle";
  contour?: "left" | "right";
  triggerId?: "L2" | "R2";
  bumperId?: "L1" | "R1";
  buttonCode?: string;
}

export interface DeckWidget {
  id: string;
  type: DeckWidgetType;
  label: string;
  /** Normalized center X position (0 to 100) inside device screen */
  x: number;
  /** Normalized center Y position (0 to 100) inside device screen */
  y: number;
  /** Primary square size in px (sticks, dpad, face cluster button size, single button) */
  size: number;
  /** Optional explicit width in px (triggers, bumpers, touchpad, system pill) */
  width?: number;
  /** Optional explicit height in px (triggers, bumpers, touchpad, system pill) */
  height?: number;
  /** Primary active / highlight color hex */
  color: string;
  /** Optional body / cap tint color hex */
  surfaceColor?: string;
  /** Opacity from 0.4 to 1 */
  opacity: number;
  /** Prevent dragging or resizing on the canvas */
  locked?: boolean;
  /** Hide control on the canvas without deleting it */
  hidden?: boolean;
  config: DeckWidgetConfig;
}

export interface DeckProfile {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  deviceId: string;
  device: DeviceSpec;
  orientation: DeviceOrientation;
  canvasBackground: string;
  accentColor: string;
  gridSnap: boolean;
  safeAreaVisible: boolean;
  roomCode: string;
  widgets: DeckWidget[];
}

export interface CreateProfileInput {
  name: string;
  description?: string;
  device: DeviceSpec;
  orientation: DeviceOrientation;
  template?: StarterTemplateId;
  accentColor?: string;
  canvasBackground?: string;
}

export interface UpdateProfileInput {
  name?: string;
  description?: string;
  device?: DeviceSpec;
  orientation?: DeviceOrientation;
  canvasBackground?: string;
  accentColor?: string;
  gridSnap?: boolean;
  safeAreaVisible?: boolean;
  roomCode?: string;
  widgets?: DeckWidget[];
}

export function getOrientedDimensions(
  device: DeviceSpec,
  orientation: DeviceOrientation
): { widthPx: number; heightPx: number; logicalWidth: number; logicalHeight: number } {
  if (orientation === "landscape") {
    return {
      widthPx: Math.max(device.widthPx, device.heightPx),
      heightPx: Math.min(device.widthPx, device.heightPx),
      logicalWidth: Math.max(device.logicalWidth, device.logicalHeight),
      logicalHeight: Math.min(device.logicalWidth, device.logicalHeight),
    };
  }
  return {
    widthPx: Math.min(device.widthPx, device.heightPx),
    heightPx: Math.max(device.widthPx, device.heightPx),
    logicalWidth: Math.min(device.logicalWidth, device.logicalHeight),
    logicalHeight: Math.max(device.logicalWidth, device.logicalHeight),
  };
}
