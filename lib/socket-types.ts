import type { DeckProfile } from "./profile-types";

export type SlotId = "P1" | "P2" | "P3" | "P4";
export type SlotState = "empty" | "connected" | "grace";

export interface SlotPresence {
  slot: SlotId;
  state: SlotState;
  rtt: number | null;
  connectedAt: number | null;
}

export interface RoomPresence {
  room: string;
  hosts: number;
  slots: SlotPresence[];
}

export interface SlotAssignPayload {
  room: string;
  slot: SlotId;
  token: string;
  profile: string;
  schema?: DeckProfile | null;
}

export interface InputBtnPayload {
  slot: SlotId;
  id: string;
  pressed: boolean;
  t: number;
}

export interface InputAxisPayload {
  slot: SlotId;
  id: string;
  x: number;
  y: number;
  t: number;
}

export interface InputImuPayload {
  slot: SlotId;
  euler?: { alpha: number; beta: number; gamma: number };
  gyro?: { x: number; y: number; z: number };
  t: number;
}

export interface CtrlProfilePayload {
  profile: string;
  schema?: DeckProfile | null;
}

export interface PairCandidate {
  interface: string;
  address: string;
  virtual: boolean;
}

export interface PairApiResponse {
  url: string;
  httpUrl: string;
  httpsUrl: string;
  room: string;
  ip: string;
  candidates: PairCandidate[];
  port: number;
  httpPort: number;
  httpsPort: number;
  httpsReady: boolean;
  protocol: "http" | "https";
  qr: string;
}

export type BridgeMode = "off" | "xbox" | "kbm" | "androidtv";

export interface BridgeCapabilities {
  python: boolean;
  vgamepadInstalled: boolean;
  vigemReady: boolean;
  kbmReady: boolean;
  androidTvInstalled: boolean;
  error: string | null;
}

export interface BridgeStatus {
  mode: BridgeMode;
  room: string;
  running: boolean;
  activeSlots: string[];
  capabilities: BridgeCapabilities;
  lastError: string | null;
  androidTv: {
    host: string;
    state: "connecting" | "needs_code" | "pairing" | "connected" | "reconnecting" | "error";
    message: string | null;
    offeredFeatures: number | null;
  } | null;
}
