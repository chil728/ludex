import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { Server as SocketIOServer } from "socket.io";
import { io as createClient } from "socket.io-client";
import WebSocket, { WebSocketServer } from "ws";
import { ensureLocalTlsCert } from "../server/cert.mjs";
import { getLanCandidates } from "../server/net.mjs";
import { attachLudexSocketHandlers, normalizeRoomId, RoomManager } from "../server/rooms.mjs";

test("normalizeRoomId cleans and defaults empty codes", () => {
  assert.equal(normalizeRoomId(" sqax "), "SQAX");
  assert.equal(normalizeRoomId("a7-k2!@#"), "A7-K2");
  assert.equal(normalizeRoomId(""), "LOCAL");
  assert.equal(normalizeRoomId(null), "LOCAL");
});

test("RoomManager assigns P1 through P4 and rejects fifth controller", () => {
  const manager = new RoomManager({ graceMs: 100 });
  const r1 = manager.registerController("s1", "SQAX");
  const r2 = manager.registerController("s2", "SQAX");
  const r3 = manager.registerController("s3", "SQAX");
  const r4 = manager.registerController("s4", "SQAX");
  const r5 = manager.registerController("s5", "SQAX");

  assert.equal(r1.ok, true);
  assert.equal(r1.slot, "P1");
  assert.equal(r2.slot, "P2");
  assert.equal(r3.slot, "P3");
  assert.equal(r4.slot, "P4");
  assert.equal(r5.ok, false);
  assert.equal(r5.max, 4);

  manager.dispose();
});

test("RoomManager reclaims slot during disconnect grace window and frees after expiry", async () => {
  const manager = new RoomManager({ graceMs: 80 });
  const initial = manager.registerController("ctrl-a", "GAME");
  assert.equal(initial.slot, "P1");

  const disc = manager.disconnectSocket("ctrl-a");
  assert.equal(disc.slot, "P1");
  assert.equal(disc.presence.slots[0].state, "grace");

  // Reclaim with token before grace expires
  const reclaimed = manager.registerController("ctrl-b", "GAME", initial.token);
  assert.equal(reclaimed.ok, true);
  assert.equal(reclaimed.reclaimed, true);
  assert.equal(reclaimed.slot, "P1");

  // Disconnect again and wait for grace expiry
  let expiredSlot = null;
  manager.disconnectSocket("ctrl-b", (_roomId, slot) => {
    expiredSlot = slot;
  });

  await new Promise((resolve) => setTimeout(resolve, 130));
  assert.equal(expiredSlot, "P1");
  assert.equal(manager.getPresence("GAME").slots[0].state, "empty");

  manager.dispose();
});

test("getLanCandidates returns valid IPv4 entries without loopback or link-local", () => {
  const candidates = getLanCandidates();
  assert.equal(Array.isArray(candidates), true);
  for (const item of candidates) {
    assert.match(item.address, /^\d+\.\d+\.\d+\.\d+$/);
    assert.equal(item.address.startsWith("127."), false);
    assert.equal(item.address.startsWith("169.254."), false);
  }
});

test("ensureLocalTlsCert generates and reuses a local OpenSSL certificate", () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ludex-cert-test-"));
  try {
    const first = ensureLocalTlsCert(["192.168.1.50"], tempDir);
    assert.ok(first, "OpenSSL should generate local TLS certificate");
    assert.equal(first.reused, false);
    assert.ok(first.key.length > 100);
    assert.ok(first.cert.length > 100);

    const second = ensureLocalTlsCert(["192.168.1.50"], tempDir);
    assert.ok(second);
    assert.equal(second.reused, true);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test("Socket.IO relays across HTTP and HTTPS while coexisting with non-Socket.IO WebSocket upgrades", async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "ludex-relay-test-"));
  const certData = ensureLocalTlsCert(["127.0.0.1"], tempDir);
  assert.ok(certData, "OpenSSL certificate required for dual HTTP/HTTPS relay test");

  const roomManager = new RoomManager({ graceMs: 100 });
  const httpServer = http.createServer((_req, res) => {
    res.writeHead(200);
    res.end("ok");
  });
  const httpsServer = https.createServer(
    { key: certData.key, cert: certData.cert },
    (_req, res) => {
      res.writeHead(200);
      res.end("ok");
    }
  );

  // Simulate Next.js HMR WebSocket server sharing the same HTTP server
  const hmrWss = new WebSocketServer({ noServer: true });
  httpServer.on("upgrade", (req, socket, head) => {
    if (req.url && req.url.startsWith("/socket.io")) return;
    if (req.url && req.url.startsWith("/_next/hmr")) {
      hmrWss.handleUpgrade(req, socket, head, (ws) => {
        ws.send("hmr-ok");
      });
    }
  });

  const io = new SocketIOServer(httpServer, {
    transports: ["websocket", "polling"],
    serveClient: false,
    destroyUpgrade: false,
    cors: { origin: true, credentials: false },
  });
  attachLudexSocketHandlers(io, roomManager);
  io.attach(httpsServer);

  let hostSocket = null;
  let ctrlSocket = null;
  let hmrClient = null;

  try {
    await new Promise((resolve) => httpServer.listen(0, "127.0.0.1", resolve));
    await new Promise((resolve) => httpsServer.listen(0, "127.0.0.1", resolve));

    const httpPort = httpServer.address().port;
    const httpsPort = httpsServer.address().port;

    // 1. Non-Socket.IO WebSocket upgrade (/_next/hmr) succeeds
    const hmrMessage = await new Promise((resolve, reject) => {
      hmrClient = new WebSocket(`ws://127.0.0.1:${httpPort}/_next/hmr?id=test`);
      hmrClient.once("message", (data) => resolve(data.toString()));
      hmrClient.once("error", reject);
    });
    assert.equal(hmrMessage, "hmr-ok");

    // 2. Host on HTTP WebSocket receives input from Controller on HTTPS WebSocket
    hostSocket = createClient(`http://127.0.0.1:${httpPort}`, {
      transports: ["websocket"],
      reconnection: false,
    });
    ctrlSocket = createClient(`https://127.0.0.1:${httpsPort}`, {
      transports: ["websocket"],
      reconnection: false,
      rejectUnauthorized: false,
    });

    await Promise.all([
      new Promise((resolve, reject) => {
        hostSocket.once("connect", resolve);
        hostSocket.once("connect_error", reject);
      }),
      new Promise((resolve, reject) => {
        ctrlSocket.once("connect", resolve);
        ctrlSocket.once("connect_error", reject);
      }),
    ]);

    const btnEventPromise = new Promise((resolve) => {
      hostSocket.once("input:btn", resolve);
    });
    const assignPromise = new Promise((resolve) => {
      ctrlSocket.once("slot:assign", resolve);
    });

    hostSocket.emit("register", { role: "host", room: "LIVE" });
    ctrlSocket.emit("register", { role: "ctrl", room: "LIVE" });

    const assigned = await assignPromise;
    assert.equal(assigned.slot, "P1");
    assert.equal(assigned.room, "LIVE");

    ctrlSocket.emit("input:btn", { id: "A", pressed: true, t: 1234 });
    const btnEvent = await btnEventPromise;
    assert.equal(btnEvent.slot, "P1");
    assert.equal(btnEvent.id, "A");
    assert.equal(btnEvent.pressed, true);
  } finally {
    hmrClient?.close();
    hostSocket?.disconnect();
    ctrlSocket?.disconnect();
    roomManager.dispose();
    hmrWss.close();
    io.close();
    httpServer.close();
    httpsServer.close();
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
