import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { isIP } from "node:net";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { normalizeRoomId } from "./rooms.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKER_PATH = path.join(__dirname, "bridge_worker.py");
const TV_WORKER_PATH = path.join(__dirname, "android_tv_worker.py");

export function isLocalBridgeRequest(req, hostname) {
  const fromLoopback = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
  const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
  const origin = `${req.socket.encrypted ? "https" : "http"}://${req.headers.host}`;
  return fromLoopback && localHost && (!req.headers.origin || req.headers.origin === origin);
}

export function resolvePythonBinary() {
  if (process.env.PYTHON_BIN) return process.env.PYTHON_BIN;

  for (const candidate of ["python", "python3", "py"]) {
    try {
      const args = candidate === "py" ? ["-3", "--version"] : ["--version"];
      execFileSync(candidate, args, { stdio: "ignore", windowsHide: true });
      return candidate;
    } catch {
      // Try next candidate
    }
  }
  return null;
}

export class OsBridgeManager {
  constructor(options = {}) {
    this.onHaptic = typeof options.onHaptic === "function" ? options.onHaptic : null;
    this.mode = "off";
    this.androidTv = null;
    this.room = "*"; // "*" (all rooms) or normalized room code
    this.child = null;
    this.activeSlots = [];
    this.lastError = null;
    this.pythonBin = resolvePythonBinary();
    this.capabilities = {
      python: Boolean(this.pythonBin),
      vgamepadInstalled: false,
      vigemReady: false,
      kbmReady: process.platform === "win32" && Boolean(this.pythonBin),
      androidTvInstalled: false,
      error: this.pythonBin ? null : "Python 3 was not found on PATH.",
    };
  }

  probeCapabilities() {
    this.pythonBin = resolvePythonBinary();
    if (!this.pythonBin) {
      this.capabilities = {
        python: false,
        vgamepadInstalled: false,
        vigemReady: false,
        kbmReady: false,
        androidTvInstalled: false,
        error: "Python 3 was not found on PATH.",
      };
      return this.capabilities;
    }

    const args = this.pythonBin === "py" ? ["-3", WORKER_PATH, "--check"] : [WORKER_PATH, "--check"];
    try {
      const raw = execFileSync(this.pythonBin, args, {
        encoding: "utf8",
        windowsHide: true,
        timeout: 6000,
      }).trim();
      const lastLine = raw.split(/\r?\n/).filter(Boolean).pop() || "{}";
      const parsed = JSON.parse(lastLine);
      this.capabilities = {
        python: Boolean(parsed.python),
        vgamepadInstalled: Boolean(parsed.vgamepadInstalled),
        vigemReady: Boolean(parsed.vigemReady),
        kbmReady: Boolean(parsed.kbmReady),
        androidTvInstalled: Boolean(parsed.androidTvInstalled),
        error: typeof parsed.error === "string" ? parsed.error : null,
      };
    } catch (error) {
      this.capabilities = {
        python: true,
        vgamepadInstalled: false,
        vigemReady: false,
        kbmReady: process.platform === "win32",
        androidTvInstalled: false,
        error: error instanceof Error ? error.message : "Failed to inspect bridge environment.",
      };
    }
    return this.capabilities;
  }

  getStatus() {
    return {
      mode: this.mode,
      room: this.room,
      running: Boolean(this.child && !this.child.killed && this.child.exitCode === null),
      activeSlots: [...this.activeSlots],
      capabilities: { ...this.capabilities },
      lastError: this.lastError,
      androidTv: this.androidTv ? { ...this.androidTv } : null,
    };
  }

  stopWorker() {
    this.androidTv = null;
    if (!this.child) {
      this.mode = "off";
      this.activeSlots = [];
      return;
    }

    const proc = this.child;
    this.child = null;
    this.mode = "off";
    this.activeSlots = [];

    try {
      if (proc.stdin && !proc.stdin.destroyed) {
        proc.stdin.write(`${JSON.stringify({ type: "stop" })}\n`);
        proc.stdin.end();
      }
    } catch {
      // Ignore broken pipe
    }

    setTimeout(() => {
      try {
        if (proc.exitCode === null) proc.kill("SIGTERM");
      } catch {
        // Ignore already exited
      }
    }, 250);
  }

  async configure(nextMode, nextRoom, televisionHost) {
    const cleanRoom =
      nextRoom === "*" || nextRoom === "" || nextRoom === undefined || nextRoom === null
        ? "*"
        : normalizeRoomId(String(nextRoom));

    if (nextMode === "off") {
      this.room = cleanRoom;
      this.lastError = null;
      this.stopWorker();
      return this.getStatus();
    }

    if (!["xbox", "kbm", "androidtv"].includes(nextMode)) {
      throw new Error(`Unsupported mode: ${nextMode}`);
    }

    const isTelevision = nextMode === "androidtv";
    const host = typeof televisionHost === "string" ? televisionHost.trim() : "";
    if (isTelevision && (cleanRoom === "*" || !isIP(host))) {
      throw new Error("Android TV needs an IP address and one Ludex room.");
    }

    // If already running in the requested mode, just update the room filter
    if (!isTelevision && this.mode === nextMode && this.child && this.child.exitCode === null) {
      this.room = cleanRoom;
      return this.getStatus();
    }

    this.stopWorker();
    this.probeCapabilities();

    if (!this.pythonBin) {
      this.lastError = "Python 3 is required for the input bridge.";
      return this.getStatus();
    }

    if (nextMode === "xbox" && !this.capabilities.vigemReady) {
      this.lastError =
        this.capabilities.error ||
        "Install ViGEmBus driver and Python vgamepad to enable Xbox 360 mode.";
      return this.getStatus();
    }

    if (nextMode === "kbm" && !this.capabilities.kbmReady) {
      this.lastError = "Keyboard & Mouse SendInput bridge requires Windows.";
      return this.getStatus();
    }

    if (isTelevision && !this.capabilities.androidTvInstalled) {
      this.lastError = "Install Android TV support with server/requirements-android-tv.txt.";
      return this.getStatus();
    }

    const args = this.pythonBin === "py" ? ["-3"] : [];
    if (isTelevision) {
      const deviceId = createHash("sha256").update(host.toLowerCase()).digest("hex");
      const credentials = path.resolve("certs", "android-tv", deviceId);
      args.push(TV_WORKER_PATH, host, credentials);
    } else {
      args.push(WORKER_PATH, "--mode", nextMode);
    }

    const proc = spawn(this.pythonBin, args, {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });

    this.child = proc;
    this.room = cleanRoom;
    this.lastError = null;
    this.activeSlots = [];
    this.androidTv = isTelevision ? { host, state: "connecting", message: null, offeredFeatures: null } : null;

    const rl = readline.createInterface({ input: proc.stdout });
    proc.stdin.on("error", () => {});

    let stderrText = "";
    proc.stderr.on("data", (chunk) => {
      stderrText += chunk.toString();
    });

    const readyPromise = new Promise((resolve) => {
      let settled = false;
      const finish = (ok, errMsg = null) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve({ ok, errMsg });
      };

      const timer = setTimeout(() => {
        finish(false, "Timed out starting the input bridge worker.");
      }, 4500);

      rl.on("line", (line) => {
        if (this.child !== proc) return;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          return;
        }
        if (msg.type === "ready") {
          this.mode = nextMode;
          this.lastError = null;
          finish(true);
        } else if (msg.type === "error") {
          this.lastError = String(msg.message || "Bridge worker failed to start.");
          finish(false, this.lastError);
        } else if (msg.type === "tv:status" && this.androidTv) {
          this.androidTv.state = msg.state;
          this.androidTv.message = msg.message ?? null;
          this.androidTv.offeredFeatures = msg.offeredFeatures ?? null;
        } else if (msg.type === "slots" && Array.isArray(msg.slots)) {
          this.activeSlots = msg.slots.map(String);
        } else if (msg.type === "haptic" && Array.isArray(msg.pattern) && this.onHaptic) {
          this.onHaptic(this.room, String(msg.slot || "P1"), msg.pattern);
        }
      });

      proc.once("error", (error) => finish(false, error.message));
      proc.once("close", (code) => {
        if (this.child === proc) {
          this.child = null;
          this.mode = "off";
          this.activeSlots = [];
          this.androidTv = null;
          if (!settled || code !== 0) this.lastError ??= stderrText.trim() || `Bridge worker exited with code ${code}.`;
        }
        if (!settled) {
          const detail = stderrText.trim() || `Bridge worker exited with code ${code}.`;
          finish(false, detail);
        }
      });
    });

    const result = await readyPromise;
    if (!result.ok && this.child === proc) {
      this.stopWorker();
      this.lastError = result.errMsg || this.lastError;
    }

    return this.getStatus();
  }

  submitTvCode(room, code) {
    if (this.mode !== "androidtv" || this.room !== normalizeRoomId(room) ||
        this.androidTv?.state !== "needs_code" || !this.child) {
      return false;
    }
    this.androidTv.state = "pairing";
    this.androidTv.message = null;
    this.sendToWorker({ type: "tv:code", code });
    return true;
  }

  matchesRoom(roomId) {
    if (this.mode === "off" || !this.child || this.child.exitCode !== null) return false;
    if (this.mode === "androidtv" && this.androidTv?.state !== "connected") return false;
    if (this.room === "*") return true;
    return this.room === normalizeRoomId(roomId);
  }

  sendToWorker(payload) {
    if (!this.child || !this.child.stdin || this.child.stdin.destroyed) return;
    try {
      this.child.stdin.write(`${JSON.stringify(payload)}\n`);
    } catch {
      // Ignore write error while stopping
    }
  }

  handleBtn(roomId, slot, id, pressed) {
    if (!this.matchesRoom(roomId)) return;
    this.sendToWorker({ type: "btn", slot, id, pressed: Boolean(pressed) });
  }

  handleAxis(roomId, slot, id, x, y) {
    if (!this.matchesRoom(roomId)) return;
    this.sendToWorker({ type: "axis", slot, id, x, y });
  }

  handleReset(roomId, slot) {
    if (!this.matchesRoom(roomId)) return;
    this.sendToWorker({ type: "reset", slot });
  }

  handleDisconnect(roomId, slot) {
    if (!this.matchesRoom(roomId)) return;
    this.sendToWorker({ type: "disconnect", slot });
  }

  dispose() {
    this.stopWorker();
  }
}
