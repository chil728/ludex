"""Translate Ludex inputs into Android TV Remote v2 navigation commands."""

import argparse
import asyncio
import json
from pathlib import Path
import sys


DIRECTIONS = {"DPAD_UP", "DPAD_DOWN", "DPAD_LEFT", "DPAD_RIGHT"}
BUTTONS = {
    "A": "DPAD_CENTER", "CROSS": "DPAD_CENTER", "DPAD_CENTER": "DPAD_CENTER",
    "B": "BACK", "CIRCLE": "BACK", "BACK": "BACK",
    "SELECT": "HOME", "SHARE": "HOME", "HOME": "HOME",
    "START": "MEDIA_PLAY_PAUSE", "OPTIONS": "MEDIA_PLAY_PAUSE",
    "MEDIA_PLAY_PAUSE": "MEDIA_PLAY_PAUSE",
}


def emit(payload):
    print(json.dumps(payload), flush=True)


class RemoteInputs:
    def __init__(self, send):
        self.send = send
        self.presses = set()
        self.directions = {}

    def set_direction(self, source, direction):
        previous = self.directions.get(source)
        if previous == direction:
            return
        self.directions.pop(source, None)
        if previous and previous not in self.directions.values():
            self.send(previous, "END_LONG")
        if direction:
            if direction not in self.directions.values():
                self.send(direction, "START_LONG")
            self.directions[source] = direction

    def button(self, slot, identifier, pressed):
        identifier = identifier.upper()
        source = (slot, identifier)
        if identifier in DIRECTIONS:
            self.set_direction(source, identifier if pressed else None)
        elif pressed and identifier in BUTTONS and source not in self.presses:
            self.presses.add(source)
            self.send(BUTTONS[identifier], "SHORT")
        elif not pressed:
            self.presses.discard(source)

    def axis(self, slot, identifier, x, y):
        if identifier.upper() != "LS":
            return
        source = (slot, "LS")
        magnitude = max(abs(x), abs(y))
        if magnitude <= 0.35:
            self.set_direction(source, None)
        elif magnitude >= 0.55:
            if abs(x) >= abs(y):
                direction = "DPAD_LEFT" if x < 0 else "DPAD_RIGHT"
            else:
                direction = "DPAD_UP" if y < 0 else "DPAD_DOWN"
            self.set_direction(source, direction)

    def reset(self, slot=None):
        for source in list(self.directions):
            if slot is None or source[0] == slot:
                self.set_direction(source, None)
        self.presses = {source for source in self.presses if slot is not None and source[0] != slot}

    def clear(self):
        self.directions.clear()
        self.presses.clear()


class TelevisionSession:
    def __init__(self, remote, paired_path, invalid_auth, report=emit):
        self.remote = remote
        self.paired_path = paired_path
        self.invalid_auth = invalid_auth
        self.report = report
        self.state = "connecting"
        self.inputs = RemoteInputs(remote.send_key_command)
        remote.add_is_available_updated_callback(self.on_availability)

    def set_state(self, state, message=None):
        self.state = state
        self.report({
            "type": "tv:status",
            "state": state,
            "message": message,
            "offeredFeatures": self.remote.offered_features if state == "connected" else None,
        })

    def on_availability(self, available):
        if self.state not in ("connected", "reconnecting"):
            return
        if not available:
            self.inputs.clear()
        self.set_state("connected" if available else "reconnecting")

    async def begin_pairing(self):
        await asyncio.wait_for(self.remote.async_start_pairing(), 8)
        self.set_state("needs_code")

    async def connect(self):
        await asyncio.wait_for(self.remote.async_connect(), 8)
        self.set_state("connected")
        self.remote.keep_reconnecting()

    async def start(self):
        try:
            created = await asyncio.wait_for(self.remote.async_generate_cert_if_missing(), 8)
            if not created and self.paired_path.exists():
                try:
                    await self.connect()
                    return
                except self.invalid_auth:
                    self.paired_path.unlink(missing_ok=True)
            await self.begin_pairing()
        except Exception:
            self.set_state("error", "Could not reach Android TV. Check its IP and Remote Service, then retry.")

    async def pair(self, code):
        if self.state != "needs_code":
            return
        try:
            await asyncio.wait_for(self.remote.async_finish_pairing(code), 8)
        except self.invalid_auth:
            self.set_state("needs_code", "The TV rejected that code. Check the code and try again.")
            return
        except Exception:
            self.set_state("error", "Pairing ended. Reconnect to request a new code.")
            return
        try:
            self.paired_path.touch()
            await self.connect()
        except Exception:
            self.set_state("error", "Pairing completed. Reconnect to start controlling the TV.")

    async def handle(self, message):
        kind = message.get("type")
        if kind == "tv:code":
            await self.pair(message["code"])
            return
        if self.state != "connected":
            return
        slot = message.get("slot")
        if kind == "btn":
            self.inputs.button(slot, message["id"], message["pressed"])
        elif kind == "axis":
            self.inputs.axis(slot, message["id"], message["x"], message["y"])
        elif kind in ("reset", "disconnect"):
            self.inputs.reset(slot)

    async def close(self):
        try:
            if self.state == "connected":
                self.inputs.reset()
                await asyncio.sleep(0)
        finally:
            self.state = "idle"
            self.remote.disconnect()


async def run(host, credentials):
    from android_tv_remote import FeatureReportingRemote, InvalidAuth

    credentials.mkdir(mode=0o700, parents=True, exist_ok=True)
    remote = FeatureReportingRemote(
        "Ludex", str(credentials / "cert.pem"), str(credentials / "key.pem"), host,
        enable_ime=False,
    )
    session = TelevisionSession(remote, credentials / "paired", InvalidAuth)
    emit({"type": "ready"})
    try:
        await session.start()
        while line := await asyncio.to_thread(sys.stdin.readline):
            try:
                message = json.loads(line)
            except json.JSONDecodeError:
                continue
            if not isinstance(message, dict):
                continue
            if message.get("type") == "stop":
                break
            await session.handle(message)
    finally:
        await session.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("host")
    parser.add_argument("credentials", type=Path)
    args = parser.parse_args()
    try:
        asyncio.run(run(args.host, args.credentials))
    except ImportError:
        emit({"type": "error", "message": "Install Android TV support with server/requirements-android-tv.txt."})
        sys.exit(1)
    except Exception:
        emit({"type": "error", "message": "The Android TV bridge could not run. Check the local credential directory and reconnect."})
        sys.exit(1)
