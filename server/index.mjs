import http from "node:http";
import https from "node:https";
import next from "next";
import { Server as SocketIOServer } from "socket.io";
import { ensureLocalTlsCert } from "./cert.mjs";
import { getLanCandidates, getPrimaryLanIp } from "./net.mjs";
import { attachLudexSocketHandlers, RoomManager } from "./rooms.mjs";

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

async function start() {
  await app.prepare();

  const lanCandidates = getLanCandidates();
  const lanIps = lanCandidates.map((c) => c.address);
  const primaryIp = getPrimaryLanIp();

  const roomManager = new RoomManager();
  const startedAt = Date.now();

  const httpServer = http.createServer((req, res) => {
    void handle(req, res);
  });

  const upgradeHandler =
    typeof app.getUpgradeHandler === "function" ? app.getUpgradeHandler() : null;

  const attachNextUpgrade = (server) => {
    if (!upgradeHandler) return;
    server.on("upgrade", (req, socket, head) => {
      if (req.url && req.url.startsWith("/socket.io")) return;
      void upgradeHandler(req, socket, head);
    });
  };

  attachNextUpgrade(httpServer);

  const io = new SocketIOServer(httpServer, {
    transports: ["websocket", "polling"],
    serveClient: false,
    cors: {
      origin: true,
      credentials: false,
    },
  });

  attachLudexSocketHandlers(io, roomManager);

  let httpsServer = null;
  let httpsReady = false;
  let tlsInfo = null;

  if (!disableHttps) {
    try {
      const certData = ensureLocalTlsCert(lanIps);
      if (certData) {
        httpsServer = https.createServer(
          { key: certData.key, cert: certData.cert },
          (req, res) => {
            void handle(req, res);
          }
        );
        attachNextUpgrade(httpsServer);
        io.attach(httpsServer);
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
    roomManager.dispose();
    io.close();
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
