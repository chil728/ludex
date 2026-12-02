import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import path from "node:path";
import next from "next";
import QRCode from "qrcode";
import { Server as SocketIOServer } from "socket.io";
import { isLocalBridgeRequest, OsBridgeManager } from "./bridge.mjs";
import { ensureLocalTlsCert } from "./cert.mjs";
import { getLanCandidates, getPrimaryLanIp } from "./net.mjs";
import {
  attachLudexSocketHandlers,
  ctrlRoomChannel,
  normalizeRoomId,
  RoomManager,
} from "./rooms.mjs";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOST || "0.0.0.0";
const httpPort = Number.parseInt(process.env.PORT || "3000", 10);
const httpsPort = Number.parseInt(process.env.HTTPS_PORT || "8443", 10);
const disableHttps = process.env.LUDEX_NO_HTTPS === "1";

const app = next({ dev, hostname, port: httpPort });
const handle = app.getRequestHandler();

async function listenServer(server, port, host) {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      server.off("error", reject);
      resolve();
    });
  });
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 32_768) throw new Error("Request body too large");
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString("utf8").trim();
  return text ? JSON.parse(text) : {};
}

async function start() {
  await app.prepare();

  const lanCandidates = getLanCandidates();
  const lanIps = lanCandidates.map((c) => c.address);
  const primaryIp = getPrimaryLanIp();

  const roomManager = new RoomManager();
  const startedAt = Date.now();

  let io = null;
  const bridge = new OsBridgeManager({
    onHaptic: (boundRoom, slot, pattern) => {
      if (!io) return;
      if (boundRoom && boundRoom !== "*") {
        const targetId = roomManager.getControllerSocketId(boundRoom, slot);
        if (targetId) {
          io.to(targetId).emit("fb:haptic", { pattern });
        }
        return;
      }
      for (const room of roomManager.rooms.values()) {
        const targetId = roomManager.getControllerSocketId(room.id, slot);
        if (targetId) {
          io.to(targetId).emit("fb:haptic", { pattern });
        } else {
          io.to(ctrlRoomChannel(room.id)).emit("fb:haptic", { pattern });
        }
      }
    },
  });
  bridge.probeCapabilities();

  let httpsServer = null;
  let httpsReady = false;
  let tlsInfo = null;

  const handleRequest = async (req, res) => {
    if (req.url && req.url.startsWith("/socket.io")) return;

    try {
      const parsed = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

      if (req.method === "GET" && parsed.pathname === "/api/bridge") {
        if (parsed.searchParams.get("refresh") === "1") {
          bridge.probeCapabilities();
        }
        const status = bridge.getStatus();
        if (!isLocalBridgeRequest(req, parsed.hostname)) status.androidTv = null;
        sendJson(res, 200, status);
        return;
      }

      if (req.method === "POST" && parsed.pathname === "/api/bridge") {
        let body = {};
        try {
          body = await readJsonBody(req);
        } catch {
          sendJson(res, 400, { error: "Invalid JSON body" });
          return;
        }

        if (!body || typeof body !== "object" || Array.isArray(body)) {
          sendJson(res, 400, { error: "Expected an object in the request body." });
          return;
        }

        const localBridgeRequest = isLocalBridgeRequest(req, parsed.hostname);

        if (body.action === "check") {
          bridge.probeCapabilities();
          const status = bridge.getStatus();
          if (!localBridgeRequest) status.androidTv = null;
          sendJson(res, 200, status);
          return;
        }

        if ((body.action === "tv:code" || body.mode === "androidtv" || bridge.androidTv) && !localBridgeRequest) {
          sendJson(res, 403, { error: "Open Ludex on localhost to configure Android TV." });
          return;
        }

        if (body.action === "tv:code") {
          const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
          if (!/^[0-9A-F]{6}$/.test(code)) {
            sendJson(res, 400, { error: "Enter the six-character code shown on the TV." });
            return;
          }
          if (!bridge.submitTvCode(body.room, code)) {
            sendJson(res, 409, { error: "There is no Android TV pairing request for this room." });
            return;
          }
          sendJson(res, 200, bridge.getStatus());
          return;
        }

        const nextMode = body.mode;
        if (!["off", "xbox", "kbm", "androidtv"].includes(nextMode)) {
          sendJson(res, 400, { error: "Choose a supported input bridge mode." });
          return;
        }

        const host = typeof body.host === "string" ? body.host.trim() : "";
        if (nextMode === "androidtv" && (!isIP(host) || typeof body.room !== "string" ||
            !/^[A-Z0-9_-]{1,16}$/i.test(body.room.trim()))) {
          sendJson(res, 400, { error: "Enter a TV IP address and select a Ludex room." });
          return;
        }

        const status = await bridge.configure(nextMode, body.room, host);
        sendJson(res, status.lastError && nextMode !== "off" ? 422 : 200, status);
        return;
      }

      if (req.method === "GET" && parsed.pathname === "/api/health") {
        const liveCandidates = getLanCandidates();
        sendJson(res, 200, {
          ok: true,
          relayActive: true,
          uptime: Math.floor((Date.now() - startedAt) / 1000),
          rooms: roomManager.getSummary(),
          httpsReady,
          httpPort,
          httpsPort,
          lanIp: liveCandidates[0]?.address ?? primaryIp,
        });
        return;
      }

      if (req.method === "GET" && parsed.pathname === "/api/pair") {
        const room = normalizeRoomId(parsed.searchParams.get("room"));
        const requestedProto = parsed.searchParams.get("protocol");
        const requestedIp = parsed.searchParams.get("ip")?.trim();
        const liveCandidates = getLanCandidates();
        const defaultIp = liveCandidates[0]?.address ?? primaryIp;
        const ip =
          requestedIp && /^[0-9a-zA-Z.-]+$/.test(requestedIp)
            ? requestedIp
            : defaultIp;

        const protocol =
          requestedProto === "http"
            ? "http"
            : requestedProto === "https"
              ? "https"
              : httpsReady
                ? "https"
                : "http";
        const port = protocol === "https" ? httpsPort : httpPort;
        const httpUrl = `http://${ip}:${httpPort}/c/${room}`;
        const httpsUrl = `https://${ip}:${httpsPort}/c/${room}`;
        const url = protocol === "https" ? httpsUrl : httpUrl;

        let qr = "";
        try {
          qr = await QRCode.toDataURL(url, {
            errorCorrectionLevel: "M",
            margin: 1,
            width: 256,
            color: { dark: "#171717", light: "#FFFFFF" },
          });
        } catch {
          qr = "";
        }

        sendJson(res, 200, {
          url,
          httpUrl,
          httpsUrl,
          room,
          ip,
          candidates: liveCandidates.map(({ interface: iface, address, virtual }) => ({
            interface: iface,
            address,
            virtual,
          })),
          port,
          httpPort,
          httpsPort,
          httpsReady,
          protocol,
          qr,
        });
        return;
      }
    } catch {
      // Fall through to Next.js handler
    }

    void handle(req, res);
  };

  const httpServer = http.createServer((req, res) => {
    void handleRequest(req, res);
  });

  // Next.js 16 exposes the active Turbopack/Webpack HMR upgrade handler on
  // `app.upgradeHandler` after `app.prepare()`. Mark `didWebSocketSetup` so
  // Next.js does not auto-attach an unguarded listener to only one server.
  const upgradeHandler =
    typeof app.upgradeHandler === "function"
      ? app.upgradeHandler
      : typeof app.getUpgradeHandler === "function"
        ? app.getUpgradeHandler()
        : null;
  if ("didWebSocketSetup" in app) {
    app.didWebSocketSetup = true;
  }

  const attachNextUpgrade = (server) => {
    if (!upgradeHandler) return;
    server.on("upgrade", (req, socket, head) => {
      if (req.url && req.url.startsWith("/socket.io")) return;
      void upgradeHandler(req, socket, head);
    });
  };

  attachNextUpgrade(httpServer);

  io = new SocketIOServer(httpServer, {
    transports: ["websocket", "polling"],
    serveClient: false,
    destroyUpgrade: false,
    cors: {
      origin: true,
      credentials: false,
    },
  });

  attachLudexSocketHandlers(io, roomManager, {
    onBtn: (roomId, slot, id, pressed) => bridge.handleBtn(roomId, slot, id, pressed),
    onAxis: (roomId, slot, id, x, y) => bridge.handleAxis(roomId, slot, id, x, y),
    onReset: (roomId, slot) => bridge.handleReset(roomId, slot),
    onSlotDisconnect: (roomId, slot) => bridge.handleDisconnect(roomId, slot),
  });

  // Broadcast updated deck profiles live to connected phones in that room
  const broadcastProfile = (profile) => {
    if (!io || !profile || typeof profile !== "object" || !Array.isArray(profile.widgets)) {
      return;
    }
    const roomId = normalizeRoomId(profile.roomCode);
    roomManager.updateRoomProfile(roomId, "custom", profile);
    io.to(ctrlRoomChannel(roomId)).emit("ctrl:profile", {
      profile: "custom",
      schema: profile,
    });
  };

  globalThis.__ludexBroadcastProfile = broadcastProfile;

  // Watch profiles/ on disk so both Workbench saves and direct JSON edits hot-reload phones
  const profilesDir = path.join(process.cwd(), "profiles");
  const pendingProfileTimers = new Map();
  let profilesWatcher = null;
  try {
    fs.mkdirSync(profilesDir, { recursive: true });
    profilesWatcher = fs.watch(profilesDir, (_eventType, filename) => {
      if (!filename || !filename.endsWith(".json") || filename.startsWith(".")) return;
      const prevTimer = pendingProfileTimers.get(filename);
      if (prevTimer) clearTimeout(prevTimer);
      pendingProfileTimers.set(
        filename,
        setTimeout(() => {
          pendingProfileTimers.delete(filename);
          const fullPath = path.join(profilesDir, filename);
          try {
            const raw = fs.readFileSync(fullPath, "utf8");
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed.roomCode === "string" && Array.isArray(parsed.widgets)) {
              broadcastProfile(parsed);
            }
          } catch {
            // Ignore partial writes or deleted files
          }
        }, 120)
      );
    });
  } catch {
    // Ignore watcher errors on unsupported filesystems
  }

  if (!disableHttps) {
    try {
      const certData = ensureLocalTlsCert(lanIps);
      if (certData) {
        httpsServer = https.createServer(
          { key: certData.key, cert: certData.cert },
          (req, res) => {
            void handleRequest(req, res);
          }
        );
        attachNextUpgrade(httpsServer);
        io.attach(httpsServer, { destroyUpgrade: false });
        tlsInfo = {
          certPath: certData.certPath,
          reused: certData.reused,
          ips: certData.ips,
        };
      } else {
        console.warn("[ludex] OpenSSL not found; starting HTTP only.");
      }
    } catch (error) {
      console.warn("[ludex] Unable to initialize local TLS certificate:", error.message);
    }
  }

  globalThis.__ludexRuntime = {
    startedAt,
    httpPort,
    httpsPort,
    httpsReady: false,
    lanCandidates,
    primaryIp,
    roomManager,
    tlsInfo,
  };

  await listenServer(httpServer, httpPort, hostname);

  if (httpsServer) {
    try {
      await listenServer(httpsServer, httpsPort, hostname);
      httpsReady = true;
      globalThis.__ludexRuntime.httpsReady = true;
    } catch (error) {
      console.warn(`[ludex] HTTPS listener on port ${httpsPort} failed:`, error.message);
    }
  }

  console.log("");
  console.log("  Ludex LAN Relay Ready");
  console.log(`  Host Console (HTTP):   http://localhost:${httpPort}`);
  console.log(`  LAN Network (HTTP):    http://${primaryIp}:${httpPort}`);
  if (httpsReady) {
    console.log(`  LAN Network (HTTPS):   https://${primaryIp}:${httpsPort}`);
    console.log(
      `  TLS Certificate:       ${tlsInfo?.reused ? "reused" : "generated"} (${tlsInfo?.certPath})`
    );
  }
  console.log(`  Phone Controller:      ${httpsReady ? `https://${primaryIp}:${httpsPort}` : `http://${primaryIp}:${httpPort}`}/c/<ROOM>`);
  console.log("");

  const shutdown = () => {
    profilesWatcher?.close();
    for (const timer of pendingProfileTimers.values()) clearTimeout(timer);
    pendingProfileTimers.clear();
    bridge.dispose();
    roomManager.dispose();
    io?.close();
    httpServer.close();
    httpsServer?.close();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

start().catch((error) => {
  console.error("[ludex] Failed to start server:", error);
  process.exit(1);
});
