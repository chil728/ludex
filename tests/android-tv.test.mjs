import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { promisify } from "node:util";
import { isLocalBridgeRequest, OsBridgeManager, resolvePythonBinary } from "../server/bridge.mjs";

const exec = promisify(execFile);

test("TV management accepts loopback requests with the corresponding origin", () => {
  const request = {
    socket: { remoteAddress: "::ffff:127.0.0.1" },
    headers: { host: "localhost:3000", origin: "http://localhost:3000" },
  };
  assert.equal(isLocalBridgeRequest(request, "localhost"), true);
  assert.equal(isLocalBridgeRequest(request, "elsewhere.example"), false);
  assert.equal(isLocalBridgeRequest({
    ...request,
    socket: { remoteAddress: "192.168.1.50" },
  }, "localhost"), false);
  assert.equal(isLocalBridgeRequest({
    ...request,
    headers: { ...request.headers, origin: "https://elsewhere.example" },
  }, "localhost"), false);
});

test("TV output requires a device IP and a single room", async () => {
  const bridge = new OsBridgeManager();
  await assert.rejects(bridge.configure("androidtv", "*", "127.0.0.1"), /one Ludex room/);
  await assert.rejects(bridge.configure("androidtv", "LOCAL", "https://example.com"), /IP address/);
  assert.equal(bridge.getStatus().mode, "off");
});

test("TV input and pairing go only to the selected room and active session", () => {
  const messages = [];
  const bridge = new OsBridgeManager();
  bridge.child = {
    exitCode: null,
    stdin: { write(line) { messages.push(JSON.parse(line)); } },
  };
  bridge.mode = "androidtv";
  bridge.room = "LOCAL";
  bridge.androidTv = { host: "127.0.0.1", state: "needs_code", message: null };
  bridge.handleBtn("LOCAL", "P1", "START", true);
  assert.equal(bridge.submitTvCode("OTHER", "ABCDEF"), false);
  assert.equal(bridge.submitTvCode("LOCAL", "ABCDEF"), true);
  assert.equal(bridge.submitTvCode("LOCAL", "ABCDEF"), false);
  bridge.androidTv.state = "connected";
  bridge.handleBtn("OTHER", "P1", "START", true);
  bridge.handleBtn("LOCAL", "P2", "START", true);
  bridge.handleReset("LOCAL", "P2");
  assert.deepEqual(messages, [
    { type: "tv:code", code: "ABCDEF" },
    { type: "btn", slot: "P2", id: "START", pressed: true },
    { type: "reset", slot: "P2" },
  ]);
});

test("Node runs the Python worker through pairing, forwarding, and reconnect", {
  skip: !resolvePythonBinary() && "Python is unavailable",
}, async (context) => {
  const temporaryRoot = await realpath(tmpdir());
  const directory = await realpath(await mkdtemp(path.join(temporaryRoot, "ludex-tv-test-")));
  assert.equal(path.dirname(directory), temporaryRoot);
  context.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(path.join(directory, "androidtvremote2.py"), `
from pathlib import Path
class InvalidAuth(Exception):
    pass
class AndroidTVRemote:
    offered_features = 0x263
    def __init__(self, _name, _cert, key, _host, *, enable_ime):
        assert not enable_ime
        self.output = Path(key).with_name("events")
    def add_is_available_updated_callback(self, _callback):
        pass
    async def async_generate_cert_if_missing(self):
        return False
    async def async_start_pairing(self):
        pass
    async def async_finish_pairing(self, code):
        if code != "ABCDEF":
            raise InvalidAuth()
    async def async_connect(self):
        pass
    def keep_reconnecting(self):
        pass
    def send_key_command(self, key, direction):
        with self.output.open("a", encoding="utf-8") as events:
            events.write(f"{key} {direction}\\n")
    def disconnect(self):
        pass
`);
  await writeFile(path.join(directory, "sitecustomize.py"), `
import sys
from types import ModuleType
from androidtvremote2 import AndroidTVRemote, InvalidAuth

client = ModuleType("android_tv_remote")
client.FeatureReportingRemote = AndroidTVRemote
client.InvalidAuth = InvalidAuth
sys.modules[client.__name__] = client
`);
  const entry = new URL("../server/bridge.mjs", import.meta.url);
  await exec(process.execPath, ["--input-type=module", "--eval", `
    import assert from "node:assert/strict";
    import { readFile } from "node:fs/promises";
    import { createHash } from "node:crypto";
    import { setTimeout as wait } from "node:timers/promises";
    import { OsBridgeManager } from ${JSON.stringify(entry.href)};
    const bridge = new OsBridgeManager();
    const host = "127.0.0.1";
    const room = "LOCAL";
    async function waitForState(state) {
      for (let attempt = 0; attempt < 150; attempt += 1) {
        if (bridge.getStatus().androidTv?.state === state) return;
        await wait(20);
      }
      assert.fail(JSON.stringify(bridge.getStatus()));
    }
    try {
      assert.equal((await bridge.configure("androidtv", room, host)).mode, "androidtv");
      await waitForState("needs_code");
      assert.equal(bridge.submitTvCode(room, "ABCDEF"), true);
      await waitForState("connected");
      assert.equal(bridge.getStatus().androidTv.offeredFeatures, 0x263);
      bridge.handleBtn("OTHER", "P1", "B", true);
      bridge.handleBtn(room, "P1", "DPAD_LEFT", true);
      bridge.handleReset(room, "P1");
      const key = createHash("sha256").update(host).digest("hex");
      let events = "";
      for (let attempt = 0; attempt < 100 && !events.includes("END_LONG"); attempt += 1) {
        await wait(20);
        events = await readFile("certs/android-tv/" + key + "/events", "utf8").catch(() => "");
      }
      assert.deepEqual(events.trim().split(/\\r?\\n/), ["DPAD_LEFT START_LONG", "DPAD_LEFT END_LONG"]);
      await bridge.configure("off", room);
      await bridge.configure("androidtv", room, host);
      await waitForState("connected");
    } finally {
      bridge.dispose();
    }
  `], { cwd: directory, env: { ...process.env, PYTHONPATH: directory }, timeout: 20000, windowsHide: true });
});
