"use client";

import * as React from "react";
import { io, type Socket } from "socket.io-client";
import type { DeckProfile } from "@/lib/profile-types";
import type {
  InputAxisPayload,
  InputBtnPayload,
  InputImuPayload,
  RoomPresence,
  SlotId,
} from "@/lib/socket-types";

export interface UseHostRoomOptions {
  roomCode: string | null | undefined;
  profile?: DeckProfile | null;
  enabled?: boolean;
  onInputLabel?: (label: string) => void;
}

export interface UseHostRoomResult {
  connected: boolean;
  presence: RoomPresence | null;
  connectedCount: number;
  sendHaptic: (pattern?: number[], slot?: SlotId) => void;
  pushProfile: (nextProfile: DeckProfile) => void;
}

export function useHostRoom({
  roomCode,
  profile,
  enabled = true,
  onInputLabel,
}: UseHostRoomOptions): UseHostRoomResult {
  const cleanRoom = React.useMemo(() => {
    if (!roomCode) return "LOCAL";
    return roomCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16) || "LOCAL";
  }, [roomCode]);

  const [connected, setConnected] = React.useState(false);
  const [presence, setPresence] = React.useState<RoomPresence | null>(null);

  const socketRef = React.useRef<Socket | null>(null);
  const profileRef = React.useRef<DeckProfile | null>(profile ?? null);
  const onInputLabelRef = React.useRef(onInputLabel);

  React.useEffect(() => {
    profileRef.current = profile ?? null;
  }, [profile]);

  React.useEffect(() => {
    onInputLabelRef.current = onInputLabel;
  }, [onInputLabel]);

  React.useEffect(() => {
    if (!enabled) {
      setConnected(false);
      setPresence(null);
      return;
    }

    let disposed = false;
    const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
    const socket = io({
      autoConnect: false,
      transports: isHttps ? ["polling", "websocket"] : ["websocket", "polling"],
      tryAllTransports: true,
      upgrade: true,
      timeout: 5000,
      reconnection: true,
      reconnectionDelay: 500,
      reconnectionDelayMax: 3000,
    });
    socketRef.current = socket;

    const connectTimer = window.setTimeout(() => {
      if (!disposed) socket.connect();
    }, 0);

    const registerHost = () => {
      const currentProfile = profileRef.current;
      socket.emit("register", {
        role: "host",
        room: cleanRoom,
        profile: currentProfile ? "custom" : "dual",
        ...(currentProfile ? { schema: currentProfile } : {}),
      });
    };

    socket.on("connect", () => {
      setConnected(true);
      registerHost();
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("presence", (next: RoomPresence) => {
      if (next && next.room === cleanRoom) {
        setPresence(next);
      }
    });

    socket.on("input:btn", (ev: InputBtnPayload) => {
      onInputLabelRef.current?.(`${ev.slot} ${ev.id} ${ev.pressed ? "DOWN" : "UP"}`);
    });

    socket.on("input:axis", (ev: InputAxisPayload) => {
      if (Math.hypot(ev.x, ev.y) < 0.01) {
        onInputLabelRef.current?.(`${ev.slot} ${ev.id} Center`);
      } else {
        const sx = ev.x >= 0 ? `+${ev.x.toFixed(2)}` : ev.x.toFixed(2);
        const sy = ev.y >= 0 ? `+${ev.y.toFixed(2)}` : ev.y.toFixed(2);
        onInputLabelRef.current?.(`${ev.slot} ${ev.id} ${sx}, ${sy}`);
      }
    });

    socket.on("input:imu", (ev: InputImuPayload) => {
      if (ev.euler) {
        onInputLabelRef.current?.(
          `${ev.slot} IMU ${Math.round(ev.euler.beta)}° ${Math.round(ev.euler.gamma)}°`
        );
      }
    });

    socket.on("input:reset", (ev: { slot: SlotId }) => {
      onInputLabelRef.current?.(`${ev.slot} Reset`);
    });

    return () => {
      disposed = true;
      window.clearTimeout(connectTimer);
      if (socket.connected || socket.active) {
        socket.disconnect();
      }
      socketRef.current = null;
      setConnected(false);
    };
  }, [cleanRoom, enabled]);

  // Push live layout changes to connected controllers (debounced)
  const profileSignature = profile
    ? JSON.stringify({
        id: profile.id,
        orientation: profile.orientation,
        canvasBackground: profile.canvasBackground,
        accentColor: profile.accentColor,
        widgets: profile.widgets,
      })
    : "";

  React.useEffect(() => {
    if (!enabled || !connected || !profileRef.current) return;
    const timer = window.setTimeout(() => {
      const socket = socketRef.current;
      const current = profileRef.current;
      if (!socket || !socket.connected || !current) return;
      socket.emit("ctrl:profile", {
        profile: "custom",
        schema: current,
      });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [enabled, connected, cleanRoom, profileSignature]);

  const sendHaptic = React.useCallback((pattern: number[] = [24, 30, 24], slot?: SlotId) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    socket.emit("fb:haptic", {
      ...(slot ? { slot } : {}),
      pattern,
    });
  }, []);

  const pushProfile = React.useCallback((nextProfile: DeckProfile) => {
    const socket = socketRef.current;
    if (!socket || !socket.connected) return;
    socket.emit("ctrl:profile", {
      profile: "custom",
      schema: nextProfile,
    });
  }, []);

  const connectedCount = React.useMemo(() => {
    if (!presence) return 0;
    return presence.slots.filter((s) => s.state === "connected").length;
  }, [presence]);

  return {
    connected,
    presence,
    connectedCount,
    sendHaptic,
    pushProfile,
  };
}
