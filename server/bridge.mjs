import { execFileSync, spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { normalizeRoomId } from "./rooms.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WORKER_PATH = path.join(__dirname, "bridge_worker.py");

export function resolvePythonBinary() {
  if (process.env.PYTHON_BIN) return process.env.PYTHON_BIN;

  const candidates =
    process.platform === "win32"
      ? ["python", "python3", "py"]
      : ["python3", "python"];

  for (const candidate of candidates) {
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
    this.mode = "off"; // "off" | "xbox" | "kbm"
    this.room = "*"; // "*" (all rooms) or normalized room code
    this.child = null;
    this.activeSlots = [];
    this.lastError = null;
    this.pythonBin = resolvePythonBinary();
    const supportedKbmOs = process.platform === "win32" || process.platform === "darwin";
    this.capabilities = {
      python: Boolean(this.pythonBin),
      platform: process.platform,
      vgamepadInstalled: false,
      vigemReady: false,
      kbmReady: supportedKbmOs && Boolean(this.pythonBin),
      accessibilityTrusted: true,
      error: this.pythonBin ? null : "Python 3 was not found on PATH.",
    };
  }

  probeCapabilities() {
    this.pythonBin = resolvePythonBinary();
    if (!this.pythonBin) {
      this.capabilities = {
        python: false,
        platform: process.platform,
        vgamepadInstalled: false,
        vigemReady: false,
        kbmReady: false,
        accessibilityTrusted: true,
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
        platform: typeof parsed.platform === "string" ? parsed.platform : process.platform,
        vgamepadInstalled: Boolean(parsed.vgamepadInstalled),
        vigemReady: Boolean(parsed.vigemReady),
        kbmReady: Boolean(parsed.kbmReady),
        accessibilityTrusted:
          typeof parsed.accessibilityTrusted === "boolean" ? parsed.accessibilityTrusted : true,
        error: typeof parsed.error === "string" ? parsed.error : null,
      };
    } catch (error) {
      this.capabilities = {
        python: true,
        platform: process.platform,
        vgamepadInstalled: false,
        vigemReady: false,
        kbmReady: process.platform === "win32" || process.platform === "darwin",
        accessibilityTrusted: true,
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
    };
  }

  stopWorker() {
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

  async configure(nextMode, nextRoom) {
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

    if (nextMode !== "xbox" && nextMode !== "kbm") {
      throw new Error(`Unsupported mode: ${nextMode}`);
    }

    // If already running in the requested mode, just update the room filter
    if (this.mode === nextMode && this.child && this.child.exitCode === null) {
      this.room = cleanRoom;
      return this.getStatus();
    }

    this.stopWorker();
    this.probeCapabilities();

    if (!this.pythonBin) {
      this.lastError = "Python 3 is required for the OS input bridge.";
      return this.getStatus();
    }

    if (nextMode === "xbox" && !this.capabilities.vigemReady) {
      this.lastError =
        this.capabilities.error ||
        (process.platform === "darwin"
          ? "Virtual Xbox 360 mode requires Windows (ViGEmBus). Use Key + Mouse on macOS."
          : "Install ViGEmBus driver and Python vgamepad to enable Xbox 360 mode.");
      return this.getStatus();
    }

    if (nextMode === "kbm" && !this.capabilities.kbmReady) {
      this.lastError = "Keyboard & Mouse input bridge requires Windows or macOS.";
      return this.getStatus();
    }

    const args =
      this.pythonBin === "py"
        ? ["-3", WORKER_PATH, "--mode", nextMode]
        : [WORKER_PATH, "--mode", nextMode];

    const proc = spawn(this.pythonBin, args, {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });

    this.child = proc;
    this.room = cleanRoom;
    this.lastError = null;
    this.activeSlots = [];

    const rl = readline.createInterface({ input: proc.stdout });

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
        finish(false, "Timed out starting Windows input bridge worker.");
      }, 4500);

      rl.on("line", (line) => {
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
        } else if (msg.type === "slots" && Array.isArray(msg.slots)) {
          this.activeSlots = msg.slots.map(String);
        } else if (msg.type === "haptic" && Array.isArray(msg.pattern) && this.onHaptic) {
          this.onHaptic(this.room, String(msg.slot || "P1"), msg.pattern);
        }
      });

      proc.once("exit", (code) => {
        if (this.child === proc) {
          this.child = null;
          this.mode = "off";
          this.activeSlots = [];
        }
        if (!settled) {
          const detail = stderrText.trim() || `Bridge worker exited with code ${code}.`;
          this.lastError = detail;
          finish(false, detail);
        }
      });
    });

    const result = await readyPromise;
    if (!result.ok) {
      this.stopWorker();
      this.lastError = result.errMsg || this.lastError;
    }

    return this.getStatus();
  }

  matchesRoom(roomId) {
    if (this.mode === "off" || !this.child || this.child.exitCode !== null) return false;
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
