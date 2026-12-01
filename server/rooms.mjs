import crypto from "node:crypto";

export const SLOT_IDS = ["P1", "P2", "P3", "P4"];
export const DEFAULT_GRACE_MS = 5000;

export function normalizeRoomId(raw) {
  if (typeof raw !== "string") return "LOCAL";
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);
  return cleaned || "LOCAL";
}

export function hostRoomChannel(roomId) {
  return `room:${roomId}:host`;
}

export function ctrlRoomChannel(roomId) {
  return `room:${roomId}:ctrl`;
}

function makeToken() {
  return crypto.randomBytes(12).toString("hex");
}

function createEmptySlot(slot) {
  return {
    slot,
    state: "empty", // "empty" | "connected" | "grace"
    socketId: null,
    token: null,
    rtt: null,
    connectedAt: null,
    graceTimer: null,
  };
}

export class RoomManager {
  constructor(options = {}) {
    this.graceMs = typeof options.graceMs === "number" ? options.graceMs : DEFAULT_GRACE_MS;
    this.rooms = new Map();
    this.socketIndex = new Map(); // socketId -> { roomId, role, slot? }
  }

  getOrCreateRoom(rawRoomId) {
    const roomId = normalizeRoomId(rawRoomId);
    let room = this.rooms.get(roomId);
    if (!room) {
      room = {
        id: roomId,
        hosts: new Set(),
        slots: new Map(SLOT_IDS.map((slot) => [slot, createEmptySlot(slot)])),
        activeProfile: "dual",
        activeSchema: null,
      };
      this.rooms.set(roomId, room);
    }
    return room;
  }

  getPresence(rawRoomId) {
    const roomId = normalizeRoomId(rawRoomId);
    const room = this.rooms.get(roomId);
    const slots = SLOT_IDS.map((slotId) => {
      const entry = room?.slots.get(slotId);
      return {
        slot: slotId,
        state: entry?.state ?? "empty",
        rtt: entry?.rtt ?? null,
        connectedAt: entry?.connectedAt ?? null,
      };
    });

    return {
      room: roomId,
      hosts: room ? room.hosts.size : 0,
      slots,
    };
  }

  getSummary() {
    const summary = [];
    for (const room of this.rooms.values()) {
      let connected = 0;
      let grace = 0;
      for (const entry of room.slots.values()) {
        if (entry.state === "connected") connected += 1;
        else if (entry.state === "grace") grace += 1;
      }
      summary.push({
        room: room.id,
        hosts: room.hosts.size,
        controllers: connected,
        grace,
      });
    }
    return summary;
  }

  registerHost(socketId, rawRoomId, options = {}) {
    this.unregisterSocket(socketId);
    const room = this.getOrCreateRoom(rawRoomId);
    room.hosts.add(socketId);

    if (typeof options.profile === "string" && options.profile.trim()) {
      room.activeProfile = options.profile.trim();
    }
    if (options.schema && typeof options.schema === "object") {
      room.activeSchema = options.schema;
    }

    this.socketIndex.set(socketId, { roomId: room.id, role: "host" });
    return {
      roomId: room.id,
      presence: this.getPresence(room.id),
    };
  }

  registerController(socketId, rawRoomId, requestedToken = null) {
    this.unregisterSocket(socketId);
    const room = this.getOrCreateRoom(rawRoomId);

    // 1. Reclaim slot matching reconnect token (in grace or stale active)
    if (typeof requestedToken === "string" && requestedToken.trim().length > 0) {
      for (const entry of room.slots.values()) {
        if (entry.token === requestedToken) {
          if (entry.graceTimer) {
            clearTimeout(entry.graceTimer);
            entry.graceTimer = null;
          }
          if (entry.socketId && entry.socketId !== socketId) {
            this.socketIndex.delete(entry.socketId);
          }
          entry.state = "connected";
          entry.socketId = socketId;
          entry.connectedAt = Date.now();
          this.socketIndex.set(socketId, {
            roomId: room.id,
            role: "ctrl",
            slot: entry.slot,
          });
          return {
            ok: true,
            reclaimed: true,
            roomId: room.id,
            slot: entry.slot,
            token: entry.token,
            profile: room.activeProfile,
            schema: room.activeSchema,
            presence: this.getPresence(room.id),
          };
        }
      }
    }

    // 2. Assign first empty slot
    for (const entry of room.slots.values()) {
      if (entry.state === "empty") {
        entry.state = "connected";
        entry.socketId = socketId;
        entry.token = makeToken();
        entry.rtt = null;
        entry.connectedAt = Date.now();
        this.socketIndex.set(socketId, {
          roomId: room.id,
          role: "ctrl",
          slot: entry.slot,
        });
        return {
          ok: true,
          reclaimed: false,
          roomId: room.id,
          slot: entry.slot,
          token: entry.token,
          profile: room.activeProfile,
          schema: room.activeSchema,
          presence: this.getPresence(room.id),
        };
      }
    }

    return {
      ok: false,
      roomId: room.id,
      max: SLOT_IDS.length,
    };
  }

  getSocketMeta(socketId) {
    return this.socketIndex.get(socketId) ?? null;
  }

  getControllerSocketId(rawRoomId, slotId) {
    const room = this.rooms.get(normalizeRoomId(rawRoomId));
    if (!room) return null;
    const entry = room.slots.get(slotId);
    if (!entry || entry.state !== "connected") return null;
    return entry.socketId;
  }

  updateRoomProfile(rawRoomId, profile, schema = undefined, targetSlot = null) {
    const room = this.getOrCreateRoom(rawRoomId);
    if (!targetSlot) {
      if (typeof profile === "string" && profile.trim()) {
        room.activeProfile = profile.trim();
      }
      if (schema !== undefined) {
        room.activeSchema = schema;
      }
    }
    return room;
  }

  updateSlotRtt(socketId, rttMs) {
    const meta = this.socketIndex.get(socketId);
    if (!meta || meta.role !== "ctrl" || !meta.slot) return null;
    const room = this.rooms.get(meta.roomId);
    if (!room) return null;
    const entry = room.slots.get(meta.slot);
    if (!entry || entry.socketId !== socketId) return null;

    const clamped = Math.max(0, Math.min(9999, Math.round(rttMs)));
    const changed = entry.rtt !== clamped;
    entry.rtt = clamped;
    return changed ? { roomId: room.id, presence: this.getPresence(room.id) } : null;
  }

  /**
   * Disconnects a socket. Controllers enter a 5s reconnect grace window before
   * their slot is freed; hosts leave immediately.
   */
  disconnectSocket(socketId, onGraceExpired) {
    const meta = this.socketIndex.get(socketId);
    if (!meta) return null;
    this.socketIndex.delete(socketId);

    const room = this.rooms.get(meta.roomId);
    if (!room) return null;

    if (meta.role === "host") {
      room.hosts.delete(socketId);
      const presence = this.getPresence(room.id);
      this.cleanupRoomIfEmpty(room.id);
      return {
        roomId: room.id,
        role: "host",
        presence,
      };
    }

    const entry = room.slots.get(meta.slot);
    if (!entry || entry.socketId !== socketId) {
      return null;
    }

    entry.state = "grace";
    entry.socketId = null;
    if (entry.graceTimer) {
      clearTimeout(entry.graceTimer);
    }

    entry.graceTimer = setTimeout(() => {
      entry.graceTimer = null;
      if (entry.state === "grace") {
        entry.state = "empty";
        entry.token = null;
        entry.rtt = null;
        entry.connectedAt = null;
        const nextPresence = this.getPresence(room.id);
        this.cleanupRoomIfEmpty(room.id);
        if (typeof onGraceExpired === "function") {
          onGraceExpired(room.id, entry.slot, nextPresence);
        }
      }
    }, this.graceMs);

    return {
      roomId: room.id,
      role: "ctrl",
      slot: entry.slot,
      presence: this.getPresence(room.id),
    };
  }

  /**
   * Immediately removes a socket without entering grace (used when re-registering).
   */
  unregisterSocket(socketId) {
    const meta = this.socketIndex.get(socketId);
    if (!meta) return null;
    this.socketIndex.delete(socketId);

    const room = this.rooms.get(meta.roomId);
    if (!room) return null;

    if (meta.role === "host") {
      room.hosts.delete(socketId);
    } else if (meta.slot) {
      const entry = room.slots.get(meta.slot);
      if (entry && entry.socketId === socketId) {
        if (entry.graceTimer) clearTimeout(entry.graceTimer);
        entry.graceTimer = null;
        entry.state = "empty";
        entry.socketId = null;
        entry.token = null;
        entry.rtt = null;
        entry.connectedAt = null;
      }
    }

    const presence = this.getPresence(room.id);
    this.cleanupRoomIfEmpty(room.id);
    return { roomId: room.id, presence };
  }

  cleanupRoomIfEmpty(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return;
    if (room.hosts.size > 0) return;
    for (const entry of room.slots.values()) {
      if (entry.state !== "empty") return;
    }
    this.rooms.delete(roomId);
  }

  dispose() {
    for (const room of this.rooms.values()) {
      for (const entry of room.slots.values()) {
        if (entry.graceTimer) {
          clearTimeout(entry.graceTimer);
          entry.graceTimer = null;
        }
      }
    }
    this.rooms.clear();
    this.socketIndex.clear();
  }
}

export function attachLudexSocketHandlers(io, roomManager, hooks = {}) {
  function broadcastPresence(roomId, presence) {
    io.to(hostRoomChannel(roomId)).emit("presence", presence);
    io.to(ctrlRoomChannel(roomId)).emit("presence", presence);
  }

  io.on("connection", (socket) => {
    socket.on("register", (payload) => {
      if (!payload || typeof payload !== "object") return;
      const role = payload.role === "host" ? "host" : payload.role === "ctrl" ? "ctrl" : null;
      if (!role) return;

      const prevMeta = roomManager.getSocketMeta(socket.id);
      if (prevMeta) {
        socket.leave(hostRoomChannel(prevMeta.roomId));
        socket.leave(ctrlRoomChannel(prevMeta.roomId));
        const removed = roomManager.unregisterSocket(socket.id);
        if (removed) {
          broadcastPresence(removed.roomId, removed.presence);
        }
      }

      if (role === "host") {
        const result = roomManager.registerHost(socket.id, payload.room, {
          profile: payload.profile,
          schema: payload.schema,
        });
        socket.join(hostRoomChannel(result.roomId));
        broadcastPresence(result.roomId, result.presence);
        return;
      }

      const result = roomManager.registerController(
        socket.id,
        payload.room,
        typeof payload.token === "string" ? payload.token : null
      );

      if (!result.ok) {
        socket.emit("slot:full", { max: result.max });
        return;
      }

      socket.join(ctrlRoomChannel(result.roomId));
      socket.emit("slot:assign", {
        room: result.roomId,
        slot: result.slot,
        token: result.token,
        profile: result.profile,
        schema: result.schema,
      });
      broadcastPresence(result.roomId, result.presence);
    });

    socket.on("input:btn", (payload) => {
      const meta = roomManager.getSocketMeta(socket.id);
      if (!meta || meta.role !== "ctrl" || !meta.slot) return;
      if (!payload || typeof payload.id !== "string") return;

      const cleanId = payload.id.slice(0, 32);
      const pressed = Boolean(payload.pressed);

      hooks.onBtn?.(meta.roomId, meta.slot, cleanId, pressed);

      io.to(hostRoomChannel(meta.roomId)).emit("input:btn", {
        slot: meta.slot,
        id: cleanId,
        pressed,
        t: typeof payload.t === "number" ? payload.t : Date.now(),
      });
    });

    socket.on("input:axis", (payload) => {
      const meta = roomManager.getSocketMeta(socket.id);
      if (!meta || meta.role !== "ctrl" || !meta.slot) return;
      if (!payload || typeof payload.id !== "string") return;

      const cleanId = payload.id.slice(0, 32);
      const x = typeof payload.x === "number" && Number.isFinite(payload.x) ? payload.x : 0;
      const y = typeof payload.y === "number" && Number.isFinite(payload.y) ? payload.y : 0;
      const cx = Math.max(-1, Math.min(1, x));
      const cy = Math.max(-1, Math.min(1, y));

      hooks.onAxis?.(meta.roomId, meta.slot, cleanId, cx, cy);

      io.to(hostRoomChannel(meta.roomId)).emit("input:axis", {
        slot: meta.slot,
        id: cleanId,
        x: cx,
        y: cy,
        t: typeof payload.t === "number" ? payload.t : Date.now(),
      });
    });

    socket.on("input:imu", (payload) => {
      const meta = roomManager.getSocketMeta(socket.id);
      if (!meta || meta.role !== "ctrl" || !meta.slot) return;
      if (!payload || typeof payload !== "object") return;

      io.to(hostRoomChannel(meta.roomId)).emit("input:imu", {
        slot: meta.slot,
        ...(payload.q ? { q: payload.q } : {}),
        ...(payload.euler ? { euler: payload.euler } : {}),
        ...(payload.gyro ? { gyro: payload.gyro } : {}),
        t: typeof payload.t === "number" ? payload.t : Date.now(),
      });
    });

    socket.on("input:reset", () => {
      const meta = roomManager.getSocketMeta(socket.id);
      if (!meta || meta.role !== "ctrl" || !meta.slot) return;

      hooks.onReset?.(meta.roomId, meta.slot);

      io.to(hostRoomChannel(meta.roomId)).emit("input:reset", {
        slot: meta.slot,
      });
    });

    socket.on("fb:haptic", (payload) => {
      const meta = roomManager.getSocketMeta(socket.id);
      if (!meta || meta.role !== "host") return;
      if (!payload || typeof payload !== "object") return;

      const pattern = Array.isArray(payload.pattern)
        ? payload.pattern.filter((n) => typeof n === "number" && n >= 0 && n <= 2000).slice(0, 16)
        : typeof payload.pattern === "number"
          ? [Math.max(0, Math.min(2000, payload.pattern))]
          : [18];

      if (typeof payload.slot === "string" && SLOT_IDS.includes(payload.slot)) {
        const targetId = roomManager.getControllerSocketId(meta.roomId, payload.slot);
        if (targetId) {
          io.to(targetId).emit("fb:haptic", { pattern });
        }
      } else {
        io.to(ctrlRoomChannel(meta.roomId)).emit("fb:haptic", { pattern });
      }
    });

    socket.on("ctrl:profile", (payload) => {
      const meta = roomManager.getSocketMeta(socket.id);
      if (!meta || meta.role !== "host") return;
      if (!payload || typeof payload !== "object") return;

      const targetSlot =
        typeof payload.slot === "string" && SLOT_IDS.includes(payload.slot)
          ? payload.slot
          : null;
      const profile =
        typeof payload.profile === "string" && payload.profile.trim()
          ? payload.profile.trim()
          : "custom";
      const schema = payload.schema && typeof payload.schema === "object" ? payload.schema : undefined;

      roomManager.updateRoomProfile(meta.roomId, profile, schema, targetSlot);

      const outbound = {
        profile,
        ...(schema !== undefined ? { schema } : {}),
      };

      if (targetSlot) {
        const targetId = roomManager.getControllerSocketId(meta.roomId, targetSlot);
        if (targetId) {
          io.to(targetId).emit("ctrl:profile", outbound);
        }
      } else {
        io.to(ctrlRoomChannel(meta.roomId)).emit("ctrl:profile", outbound);
      }
    });

    socket.on("net:ping", (payload) => {
      const id = payload && typeof payload === "object" ? payload.id : undefined;
      const rtt = payload && typeof payload === "object" ? payload.rtt : undefined;
      socket.emit("net:pong", { id, serverTime: Date.now() });

      if (typeof rtt === "number" && Number.isFinite(rtt)) {
        const updated = roomManager.updateSlotRtt(socket.id, rtt);
        if (updated) {
          broadcastPresence(updated.roomId, updated.presence);
        }
      }
    });

    socket.on("disconnect", () => {
      const result = roomManager.disconnectSocket(socket.id, (roomId, expiredSlot, nextPresence) => {
        hooks.onSlotDisconnect?.(roomId, expiredSlot);
        broadcastPresence(roomId, nextPresence);
      });
      if (!result) return;

      if (result.role === "ctrl" && result.slot) {
        hooks.onReset?.(result.roomId, result.slot);
        io.to(hostRoomChannel(result.roomId)).emit("input:reset", {
          slot: result.slot,
        });
      }
      broadcastPresence(result.roomId, result.presence);
    });
  });
}
