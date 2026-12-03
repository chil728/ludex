#!/usr/bin/env python3
"""
Ludex OS Input Bridge Worker (Windows & macOS)

Reads newline-delimited JSON events from stdin and emits either:
  - Virtual Xbox 360 controller inputs on Windows (XInput via ViGEmBus / vgamepad)
  - Native hardware Keyboard & Mouse inputs:
      * Windows: Win32 SendInput (Set-1 hardware scan codes + relative mouse)
      * macOS: CoreGraphics CGEvent (zero external pip dependencies)

Writes newline-delimited JSON status and haptic rumble events to stdout.
"""

import ctypes
import json
import math
import sys
import threading
import time

IS_WINDOWS = sys.platform == "win32"
IS_MACOS = sys.platform == "darwin"

if IS_WINDOWS:
    from ctypes import wintypes

try:
    import vgamepad as vg  # type: ignore
    HAS_VGAMEPAD = True
except Exception:
    vg = None
    HAS_VGAMEPAD = False


def emit_event(payload: dict) -> None:
    try:
        sys.stdout.write(json.dumps(payload, separators=(",", ":")) + "\n")
        sys.stdout.flush()
    except Exception:
        pass


# ---------------------------------------------------------------------------
# macOS CoreGraphics / ApplicationServices Native Bindings (Zero Dependencies)
# ---------------------------------------------------------------------------
HAS_MAC_CG = False
MAC_CG = None
MAC_CF = None
MAC_AX = None

if IS_MACOS:
    try:
        MAC_CG = ctypes.CDLL("/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics")
        MAC_CF = ctypes.CDLL("/System/Library/Frameworks/CoreFoundation.framework/CoreFoundation")
        MAC_AX = ctypes.CDLL(
            "/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices"
        )

        class CGPoint(ctypes.Structure):
            _fields_ = [("x", ctypes.c_double), ("y", ctypes.c_double)]

        class CGRect(ctypes.Structure):
            _fields_ = [("origin", CGPoint), ("size", CGPoint)]

        MAC_CF.CFRelease.argtypes = (ctypes.c_void_p,)
        MAC_CF.CFRelease.restype = None

        MAC_AX.AXIsProcessTrusted.argtypes = ()
        MAC_AX.AXIsProcessTrusted.restype = ctypes.c_bool

        MAC_CG.CGEventCreate.argtypes = (ctypes.c_void_p,)
        MAC_CG.CGEventCreate.restype = ctypes.c_void_p

        MAC_CG.CGEventGetLocation.argtypes = (ctypes.c_void_p,)
        MAC_CG.CGEventGetLocation.restype = CGPoint

        MAC_CG.CGMainDisplayID.argtypes = ()
        MAC_CG.CGMainDisplayID.restype = ctypes.c_uint32

        MAC_CG.CGDisplayBounds.argtypes = (ctypes.c_uint32,)
        MAC_CG.CGDisplayBounds.restype = CGRect

        MAC_CG.CGEventCreateKeyboardEvent.argtypes = (
            ctypes.c_void_p,
            ctypes.c_uint16,
            ctypes.c_bool,
        )
        MAC_CG.CGEventCreateKeyboardEvent.restype = ctypes.c_void_p

        MAC_CG.CGEventSetFlags.argtypes = (ctypes.c_void_p, ctypes.c_uint64)
        MAC_CG.CGEventSetFlags.restype = None

        MAC_CG.CGEventCreateMouseEvent.argtypes = (
            ctypes.c_void_p,
            ctypes.c_uint32,
            CGPoint,
            ctypes.c_uint32,
        )
        MAC_CG.CGEventCreateMouseEvent.restype = ctypes.c_void_p

        MAC_CG.CGEventSetIntegerValueField.argtypes = (
            ctypes.c_void_p,
            ctypes.c_uint32,
            ctypes.c_int64,
        )
        MAC_CG.CGEventSetIntegerValueField.restype = None

        MAC_CG.CGEventCreateScrollWheelEvent.argtypes = (
            ctypes.c_void_p,
            ctypes.c_uint32,
            ctypes.c_uint32,
            ctypes.c_int32,
        )
        MAC_CG.CGEventCreateScrollWheelEvent.restype = ctypes.c_void_p

        MAC_CG.CGEventPost.argtypes = (ctypes.c_uint32, ctypes.c_void_p)
        MAC_CG.CGEventPost.restype = None

        MAC_CG.CGEventSourceKeyState.argtypes = (ctypes.c_int32, ctypes.c_uint16)
        MAC_CG.CGEventSourceKeyState.restype = ctypes.c_bool

        HAS_MAC_CG = True
    except Exception:
        HAS_MAC_CG = False

    # macOS ANSI virtual keycodes
    MAC_KEY_CODES = {
        "A": 0x00,
        "S": 0x01,
        "D": 0x02,
        "F": 0x03,
        "Q": 0x0C,
        "W": 0x0D,
        "E": 0x0E,
        "R": 0x0F,
        "TAB": 0x30,
        "SPACE": 0x31,
        "ESC": 0x35,
        "LSHIFT": 0x38,
        "LCTRL": 0x3B,
        "F5": 0x60,
        "F9": 0x65,
    }

    KCG_HID_EVENT_TAP = 0
    KCG_EVENT_LEFT_MOUSE_DOWN = 1
    KCG_EVENT_LEFT_MOUSE_UP = 2
    KCG_EVENT_RIGHT_MOUSE_DOWN = 3
    KCG_EVENT_RIGHT_MOUSE_UP = 4
    KCG_EVENT_MOUSE_MOVED = 5
    KCG_EVENT_LEFT_MOUSE_DRAGGED = 6
    KCG_EVENT_RIGHT_MOUSE_DRAGGED = 7
    KCG_MOUSE_BUTTON_LEFT = 0
    KCG_MOUSE_BUTTON_RIGHT = 1
    KCG_MOUSE_EVENT_DELTA_X = 4
    KCG_MOUSE_EVENT_DELTA_Y = 5
    KCG_SCROLL_EVENT_UNIT_LINE = 1
    KCG_EVENT_FLAG_SHIFT = 0x00020000
    KCG_EVENT_FLAG_CONTROL = 0x00040000


def is_macos_accessibility_trusted() -> bool:
    if not IS_MACOS or not HAS_MAC_CG or MAC_AX is None:
        return True
    try:
        return bool(MAC_AX.AXIsProcessTrusted())
    except Exception:
        return False


def check_capabilities() -> dict:
    vigem_ready = False
    vigem_error = None
    kbm_ready = False
    accessibility_trusted = True

    if IS_WINDOWS:
        kbm_ready = True
        if not HAS_VGAMEPAD:
            vigem_error = "Python package vgamepad is not installed (run: pip install vgamepad)."
        else:
            try:
                probe = vg.VX360Gamepad()
                del probe
                vigem_ready = True
            except Exception as exc:
                vigem_error = str(exc) or "ViGEmBus driver is not installed."
    elif IS_MACOS:
        kbm_ready = HAS_MAC_CG
        accessibility_trusted = is_macos_accessibility_trusted()
        if not HAS_MAC_CG:
            vigem_error = "macOS CoreGraphics framework could not be loaded."
        else:
            vigem_error = "Virtual Xbox 360 driver requires Windows (ViGEmBus). Use Key + Mouse on macOS."
    else:
        vigem_error = "OS Input Bridge currently supports Windows (Xbox 360 + Key/Mouse) and macOS (Key/Mouse)."

    return {
        "python": True,
        "platform": sys.platform,
        "vgamepadInstalled": HAS_VGAMEPAD,
        "vigemReady": vigem_ready,
        "kbmReady": kbm_ready,
        "accessibilityTrusted": accessibility_trusted,
        "error": vigem_error,
    }


# ---------------------------------------------------------------------------
# Virtual Xbox 360 Controller Backend (Windows ViGEmBus via vgamepad)
# ---------------------------------------------------------------------------
class XboxBackend:
    def __init__(self) -> None:
        if not IS_WINDOWS:
            raise RuntimeError("Virtual Xbox 360 controller mode requires Windows (ViGEmBus).")
        if not HAS_VGAMEPAD or vg is None:
            raise RuntimeError("vgamepad is not installed")
        self.pads: dict[str, object] = {}
        self.button_map = {
            "A": vg.XUSB_BUTTON.XUSB_GAMEPAD_A,
            "CROSS": vg.XUSB_BUTTON.XUSB_GAMEPAD_A,
            "B": vg.XUSB_BUTTON.XUSB_GAMEPAD_B,
            "CIRCLE": vg.XUSB_BUTTON.XUSB_GAMEPAD_B,
            "X": vg.XUSB_BUTTON.XUSB_GAMEPAD_X,
            "SQUARE": vg.XUSB_BUTTON.XUSB_GAMEPAD_X,
            "Y": vg.XUSB_BUTTON.XUSB_GAMEPAD_Y,
            "TRIANGLE": vg.XUSB_BUTTON.XUSB_GAMEPAD_Y,
            "L1": vg.XUSB_BUTTON.XUSB_GAMEPAD_LEFT_SHOULDER,
            "LB": vg.XUSB_BUTTON.XUSB_GAMEPAD_LEFT_SHOULDER,
            "R1": vg.XUSB_BUTTON.XUSB_GAMEPAD_RIGHT_SHOULDER,
            "RB": vg.XUSB_BUTTON.XUSB_GAMEPAD_RIGHT_SHOULDER,
            "L3": vg.XUSB_BUTTON.XUSB_GAMEPAD_LEFT_THUMB,
            "R3": vg.XUSB_BUTTON.XUSB_GAMEPAD_RIGHT_THUMB,
            "DPAD_UP": vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_UP,
            "DPAD_DOWN": vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_DOWN,
            "DPAD_LEFT": vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_LEFT,
            "DPAD_RIGHT": vg.XUSB_BUTTON.XUSB_GAMEPAD_DPAD_RIGHT,
            "START": vg.XUSB_BUTTON.XUSB_GAMEPAD_START,
            "OPTIONS": vg.XUSB_BUTTON.XUSB_GAMEPAD_START,
            "SELECT": vg.XUSB_BUTTON.XUSB_GAMEPAD_BACK,
            "SHARE": vg.XUSB_BUTTON.XUSB_GAMEPAD_BACK,
            "BACK": vg.XUSB_BUTTON.XUSB_GAMEPAD_BACK,
            "HOME": vg.XUSB_BUTTON.XUSB_GAMEPAD_GUIDE,
            "GUIDE": vg.XUSB_BUTTON.XUSB_GAMEPAD_GUIDE,
        }
        self._last_rumble: dict[str, float] = {}
        # Plug in P1 immediately when Xbox 360 mode activates so Windows, Steam,
        # games, and browser Gamepad API detect the virtual controller right away.
        self._get_or_create_pad("P1")

    def _get_or_create_pad(self, slot: str):
        pad = self.pads.get(slot)
        if pad is not None:
            return pad

        pad = vg.VX360Gamepad()

        def on_notification(_client, _target, large_motor, small_motor, _led, _user_data):
            strength = max(int(large_motor), int(small_motor))
            if strength < 18:
                return
            now = time.monotonic()
            if now - self._last_rumble.get(slot, 0.0) < 0.12:
                return
            self._last_rumble[slot] = now
            duration = max(14, min(90, int(strength * 0.35)))
            emit_event({"type": "haptic", "slot": slot, "pattern": [duration]})

        try:
            pad.register_notification(callback_function=on_notification)
        except Exception:
            pass

        self.pads[slot] = pad
        emit_event({"type": "slots", "slots": sorted(self.pads.keys())})
        return pad

    def handle_btn(self, slot: str, btn_id: str, pressed: bool) -> None:
        key = btn_id.strip().upper()
        pad = self._get_or_create_pad(slot)

        if key == "L2":
            pad.left_trigger_float(1.0 if pressed else 0.0)
            pad.update()
            return
        if key == "R2":
            pad.right_trigger_float(1.0 if pressed else 0.0)
            pad.update()
            return

        mapped = self.button_map.get(key)
        if mapped is None:
            return
        if pressed:
            pad.press_button(button=mapped)
        else:
            pad.release_button(button=mapped)
        pad.update()

    def handle_axis(self, slot: str, axis_id: str, x: float, y: float) -> None:
        key = axis_id.strip().upper()
        pad = self._get_or_create_pad(slot)
        cx = max(-1.0, min(1.0, float(x)))
        cy = max(-1.0, min(1.0, float(y)))

        if key == "LS":
            # Screen Y points down; XInput Y points up
            pad.left_joystick_float(x_value_float=cx, y_value_float=-cy)
        elif key in ("RS", "TOUCH"):
            pad.right_joystick_float(x_value_float=cx, y_value_float=-cy)
        elif key == "L2":
            pad.left_trigger_float(value_float=max(0.0, min(1.0, cx)))
        elif key == "R2":
            pad.right_trigger_float(value_float=max(0.0, min(1.0, cx)))
        else:
            return
        pad.update()

    def handle_reset(self, slot: str) -> None:
        pad = self.pads.get(slot)
        if pad is None:
            return
        pad.reset()
        pad.update()

    def handle_disconnect(self, slot: str) -> None:
        if slot == "P1":
            # Keep P1 plugged in (neutralized) while Xbox mode is active so games
            # do not pause or lose the controller during brief phone reconnects.
            self.handle_reset("P1")
            return
        self._unplug_pad(slot)

    def _unplug_pad(self, slot: str) -> None:
        pad = self.pads.pop(slot, None)
        if pad is not None:
            try:
                pad.reset()
                pad.update()
            except Exception:
                pass
            del pad
            emit_event({"type": "slots", "slots": sorted(self.pads.keys())})

    def dispose(self) -> None:
        for slot in list(self.pads.keys()):
            self._unplug_pad(slot)


# ---------------------------------------------------------------------------
# Native Windows Keyboard & Mouse Primitives (Win32 SendInput + Scan Codes)
# ---------------------------------------------------------------------------
if IS_WINDOWS:
    ULONG_PTR = ctypes.c_uint64 if ctypes.sizeof(ctypes.c_void_p) == 8 else ctypes.c_uint32

    class MOUSEINPUT(ctypes.Structure):
        _fields_ = [
            ("dx", wintypes.LONG),
            ("dy", wintypes.LONG),
            ("mouseData", wintypes.DWORD),
            ("dwFlags", wintypes.DWORD),
            ("time", wintypes.DWORD),
            ("dwExtraInfo", ULONG_PTR),
        ]

    class KEYBDINPUT(ctypes.Structure):
        _fields_ = [
            ("wVk", wintypes.WORD),
            ("wScan", wintypes.WORD),
            ("dwFlags", wintypes.DWORD),
            ("time", wintypes.DWORD),
            ("dwExtraInfo", ULONG_PTR),
        ]

    class HARDWAREINPUT(ctypes.Structure):
        _fields_ = [
            ("uMsg", wintypes.DWORD),
            ("wParamL", wintypes.WORD),
            ("wParamH", wintypes.WORD),
        ]

    class _INPUT_UNION(ctypes.Union):
        _fields_ = [
            ("mi", MOUSEINPUT),
            ("ki", KEYBDINPUT),
            ("hi", HARDWAREINPUT),
        ]

    class INPUT(ctypes.Structure):
        _anonymous_ = ("u",)
        _fields_ = [
            ("type", wintypes.DWORD),
            ("u", _INPUT_UNION),
        ]

    USER32 = ctypes.windll.user32
    USER32.SendInput.argtypes = (wintypes.UINT, ctypes.POINTER(INPUT), ctypes.c_int)
    USER32.SendInput.restype = wintypes.UINT

    INPUT_MOUSE = 0
    INPUT_KEYBOARD = 1
    KEYEVENTF_KEYUP = 0x0002
    KEYEVENTF_SCANCODE = 0x0008

    MOUSEEVENTF_MOVE = 0x0001
    MOUSEEVENTF_LEFTDOWN = 0x0002
    MOUSEEVENTF_LEFTUP = 0x0004
    MOUSEEVENTF_RIGHTDOWN = 0x0008
    MOUSEEVENTF_RIGHTUP = 0x0010
    MOUSEEVENTF_WHEEL = 0x0800

    # Set-1 hardware scan codes (compatible with DirectInput / LWJGL / Minecraft)
    SCAN_CODES = {
        "ESC": 0x01,
        "TAB": 0x0F,
        "Q": 0x10,
        "W": 0x11,
        "E": 0x12,
        "R": 0x13,
        "A": 0x1E,
        "S": 0x1F,
        "D": 0x20,
        "F": 0x21,
        "LCTRL": 0x1D,
        "LSHIFT": 0x2A,
        "SPACE": 0x39,
        "F5": 0x3F,
    }


class BaseKeyboardMouseBackend:
    """Shared controller-to-keyboard/mouse state machine for Windows and macOS."""

    def __init__(self) -> None:
        self.lock = threading.Lock()
        self.held_keys: set[str] = set()
        self.held_mouse: set[str] = set()
        self.stick_keys: set[str] = set()
        self.rs_vec = [0.0, 0.0]
        self.last_touch: tuple[float, float] | None = None
        self.trigger_mouse = {"L2": False, "R2": False}
        self.active_slots: set[str] = set()
        self._running = True

        self.btn_to_key = {
            "A": "SPACE",
            "CROSS": "SPACE",
            "B": "LSHIFT",
            "CIRCLE": "LSHIFT",
            "X": "E",
            "SQUARE": "E",
            "Y": "Q",
            "TRIANGLE": "Q",
            "L3": "LCTRL",
            "R3": "F5",
            "START": "ESC",
            "OPTIONS": "ESC",
            "SELECT": "TAB",
            "SHARE": "TAB",
            "BACK": "TAB",
            "DPAD_UP": "E",
            "DPAD_DOWN": "LSHIFT",
        }

        self._thread = threading.Thread(target=self._mouse_loop, daemon=True)
        self._thread.start()

    def _emit_key(self, code_name: str, pressed: bool) -> None:
        raise NotImplementedError

    def _emit_mouse_btn(self, which: str, pressed: bool) -> None:
        raise NotImplementedError

    def _emit_mouse_move(self, dx: int, dy: int) -> None:
        raise NotImplementedError

    def _emit_wheel(self, delta: int) -> None:
        raise NotImplementedError

    def _send_key(self, code_name: str, pressed: bool) -> None:
        if pressed and code_name in self.held_keys:
            return
        if not pressed and code_name not in self.held_keys:
            return
        if pressed:
            self.held_keys.add(code_name)
        else:
            self.held_keys.discard(code_name)
        self._emit_key(code_name, pressed)

    def _send_mouse_btn(self, which: str, pressed: bool) -> None:
        if pressed and which in self.held_mouse:
            return
        if not pressed and which not in self.held_mouse:
            return
        if pressed:
            self.held_mouse.add(which)
        else:
            self.held_mouse.discard(which)
        self._emit_mouse_btn(which, pressed)

    def _mouse_loop(self) -> None:
        while self._running:
            time.sleep(0.016)
            with self.lock:
                rx, ry = self.rs_vec
            mag = math.hypot(rx, ry)
            if mag > 0.08:
                # Nonlinear sensitivity curve for fine aim + fast turns
                gain = 18.0 * (mag ** 1.35)
                dx = int(round((rx / mag) * gain))
                dy = int(round((ry / mag) * gain))
                if dx != 0 or dy != 0:
                    self._emit_mouse_move(dx, dy)

    def _touch_slot(self, slot: str) -> None:
        if slot not in self.active_slots:
            self.active_slots.add(slot)
            emit_event({"type": "slots", "slots": sorted(self.active_slots)})

    def handle_btn(self, slot: str, btn_id: str, pressed: bool) -> None:
        self._touch_slot(slot)
        key = btn_id.strip().upper()
        with self.lock:
            if key in ("R2", "TOUCHPAD"):
                self._send_mouse_btn("LEFT", pressed)
                return
            if key == "L2":
                self._send_mouse_btn("RIGHT", pressed)
                return
            if key in ("L1", "DPAD_LEFT") and pressed:
                self._emit_wheel(120)
                return
            if key in ("R1", "DPAD_RIGHT") and pressed:
                self._emit_wheel(-120)
                return
            mapped = self.btn_to_key.get(key)
            if mapped:
                self._send_key(mapped, pressed)

    def handle_axis(self, slot: str, axis_id: str, x: float, y: float) -> None:
        self._touch_slot(slot)
        key = axis_id.strip().upper()
        cx = max(-1.0, min(1.0, float(x)))
        cy = max(-1.0, min(1.0, float(y)))

        with self.lock:
            if key == "LS":
                desired: set[str] = set()
                if cy < -0.28:
                    desired.add("W")
                elif cy > 0.28:
                    desired.add("S")
                if cx < -0.28:
                    desired.add("A")
                elif cx > 0.28:
                    desired.add("D")

                for release_k in list(self.stick_keys - desired):
                    self._send_key(release_k, False)
                for press_k in list(desired - self.stick_keys):
                    self._send_key(press_k, True)
                self.stick_keys = desired

            elif key == "RS":
                self.rs_vec = [cx, cy]

            elif key == "TOUCH":
                if abs(cx) < 0.001 and abs(cy) < 0.001:
                    self.last_touch = None
                elif self.last_touch is None:
                    self.last_touch = (cx, cy)
                else:
                    dx = int(round((cx - self.last_touch[0]) * 260))
                    dy = int(round((cy - self.last_touch[1]) * 180))
                    self.last_touch = (cx, cy)
                    if dx != 0 or dy != 0:
                        self._emit_mouse_move(dx, dy)

            elif key == "R2":
                active = cx > 0.25
                if active != self.trigger_mouse["R2"]:
                    self.trigger_mouse["R2"] = active
                    self._send_mouse_btn("LEFT", active)

            elif key == "L2":
                active = cx > 0.25
                if active != self.trigger_mouse["L2"]:
                    self.trigger_mouse["L2"] = active
                    self._send_mouse_btn("RIGHT", active)

    def _release_all(self) -> None:
        with self.lock:
            self.rs_vec = [0.0, 0.0]
            self.last_touch = None
            self.stick_keys.clear()
            self.trigger_mouse = {"L2": False, "R2": False}
            for k in list(self.held_keys):
                self._send_key(k, False)
            for m in list(self.held_mouse):
                self._send_mouse_btn(m, False)

    def handle_reset(self, _slot: str) -> None:
        self._release_all()

    def handle_disconnect(self, slot: str) -> None:
        self._release_all()
        if slot in self.active_slots:
            self.active_slots.discard(slot)
            emit_event({"type": "slots", "slots": sorted(self.active_slots)})

    def dispose(self) -> None:
        self._running = False
        self._release_all()


class WindowsKeyboardMouseBackend(BaseKeyboardMouseBackend):
    def __init__(self) -> None:
        if not IS_WINDOWS:
            raise RuntimeError("Windows SendInput bridge requires Windows")
        super().__init__()

    def _emit_key(self, code_name: str, pressed: bool) -> None:
        scan = SCAN_CODES.get(code_name)
        if scan is None:
            return
        flags = KEYEVENTF_SCANCODE | (0 if pressed else KEYEVENTF_KEYUP)
        inp = INPUT(
            type=INPUT_KEYBOARD,
            ki=KEYBDINPUT(wVk=0, wScan=scan, dwFlags=flags, time=0, dwExtraInfo=0),
        )
        USER32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT))

    def _emit_mouse_btn(self, which: str, pressed: bool) -> None:
        if which == "LEFT":
            flag = MOUSEEVENTF_LEFTDOWN if pressed else MOUSEEVENTF_LEFTUP
        else:
            flag = MOUSEEVENTF_RIGHTDOWN if pressed else MOUSEEVENTF_RIGHTUP
        inp = INPUT(
            type=INPUT_MOUSE,
            mi=MOUSEINPUT(dx=0, dy=0, mouseData=0, dwFlags=flag, time=0, dwExtraInfo=0),
        )
        USER32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT))

    def _emit_mouse_move(self, dx: int, dy: int) -> None:
        inp = INPUT(
            type=INPUT_MOUSE,
            mi=MOUSEINPUT(dx=dx, dy=dy, mouseData=0, dwFlags=MOUSEEVENTF_MOVE, time=0, dwExtraInfo=0),
        )
        USER32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT))

    def _emit_wheel(self, delta: int) -> None:
        inp = INPUT(
            type=INPUT_MOUSE,
            mi=MOUSEINPUT(
                dx=0,
                dy=0,
                mouseData=ctypes.c_uint32(delta).value,
                dwFlags=MOUSEEVENTF_WHEEL,
                time=0,
                dwExtraInfo=0,
            ),
        )
        USER32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(INPUT))


class MacKeyboardMouseBackend(BaseKeyboardMouseBackend):
    def __init__(self) -> None:
        if not IS_MACOS or not HAS_MAC_CG or MAC_CG is None or MAC_CF is None:
            raise RuntimeError("macOS CoreGraphics input bridge is unavailable")
        super().__init__()

    def _current_flags(self) -> int:
        flags = 0
        if "LSHIFT" in self.held_keys:
            flags |= KCG_EVENT_FLAG_SHIFT
        if "LCTRL" in self.held_keys:
            flags |= KCG_EVENT_FLAG_CONTROL
        return flags

    def _cursor_location(self):
        ev = MAC_CG.CGEventCreate(None)
        if not ev:
            return CGPoint(0.0, 0.0)
        try:
            return MAC_CG.CGEventGetLocation(ev)
        finally:
            MAC_CF.CFRelease(ev)

    def _emit_key(self, code_name: str, pressed: bool) -> None:
        keycode = MAC_KEY_CODES.get(code_name)
        if keycode is None:
            return
        ev = MAC_CG.CGEventCreateKeyboardEvent(None, keycode, bool(pressed))
        if not ev:
            return
        try:
            MAC_CG.CGEventSetFlags(ev, self._current_flags())
            MAC_CG.CGEventPost(KCG_HID_EVENT_TAP, ev)
        finally:
            MAC_CF.CFRelease(ev)

    def _emit_mouse_btn(self, which: str, pressed: bool) -> None:
        pos = self._cursor_location()
        if which == "LEFT":
            ev_type = KCG_EVENT_LEFT_MOUSE_DOWN if pressed else KCG_EVENT_LEFT_MOUSE_UP
            btn = KCG_MOUSE_BUTTON_LEFT
        else:
            ev_type = KCG_EVENT_RIGHT_MOUSE_DOWN if pressed else KCG_EVENT_RIGHT_MOUSE_UP
            btn = KCG_MOUSE_BUTTON_RIGHT
        ev = MAC_CG.CGEventCreateMouseEvent(None, ev_type, pos, btn)
        if not ev:
            return
        try:
            MAC_CG.CGEventPost(KCG_HID_EVENT_TAP, ev)
        finally:
            MAC_CF.CFRelease(ev)

    def _emit_mouse_move(self, dx: int, dy: int) -> None:
        pos = self._cursor_location()
        bounds = MAC_CG.CGDisplayBounds(MAC_CG.CGMainDisplayID())
        max_x = max(1.0, bounds.origin.x + bounds.size.x - 1.0)
        max_y = max(1.0, bounds.origin.y + bounds.size.y - 1.0)
        next_x = max(bounds.origin.x, min(max_x, pos.x + float(dx)))
        next_y = max(bounds.origin.y, min(max_y, pos.y + float(dy)))
        target = CGPoint(next_x, next_y)

        if "LEFT" in self.held_mouse:
            ev_type = KCG_EVENT_LEFT_MOUSE_DRAGGED
            btn = KCG_MOUSE_BUTTON_LEFT
        elif "RIGHT" in self.held_mouse:
            ev_type = KCG_EVENT_RIGHT_MOUSE_DRAGGED
            btn = KCG_MOUSE_BUTTON_RIGHT
        else:
            ev_type = KCG_EVENT_MOUSE_MOVED
            btn = KCG_MOUSE_BUTTON_LEFT

        ev = MAC_CG.CGEventCreateMouseEvent(None, ev_type, target, btn)
        if not ev:
            return
        try:
            MAC_CG.CGEventSetIntegerValueField(ev, KCG_MOUSE_EVENT_DELTA_X, int(dx))
            MAC_CG.CGEventSetIntegerValueField(ev, KCG_MOUSE_EVENT_DELTA_Y, int(dy))
            MAC_CG.CGEventPost(KCG_HID_EVENT_TAP, ev)
        finally:
            MAC_CF.CFRelease(ev)

    def _emit_wheel(self, delta: int) -> None:
        lines = 1 if delta > 0 else -1
        ev = MAC_CG.CGEventCreateScrollWheelEvent(
            None, KCG_SCROLL_EVENT_UNIT_LINE, 1, lines
        )
        if not ev:
            return
        try:
            MAC_CG.CGEventPost(KCG_HID_EVENT_TAP, ev)
        finally:
            MAC_CF.CFRelease(ev)


def create_kbm_backend() -> BaseKeyboardMouseBackend:
    if IS_WINDOWS:
        return WindowsKeyboardMouseBackend()
    if IS_MACOS:
        return MacKeyboardMouseBackend()
    raise RuntimeError("Keyboard & Mouse bridge requires Windows or macOS")


def main() -> int:
    if "--check" in sys.argv:
        emit_event(check_capabilities())
        return 0

    mode = "xbox"
    if "--mode" in sys.argv:
        idx = sys.argv.index("--mode")
        if idx + 1 < len(sys.argv):
            mode = sys.argv[idx + 1].strip().lower()

    try:
        if mode == "xbox":
            backend = XboxBackend()
        elif mode == "kbm":
            backend = create_kbm_backend()
        else:
            raise ValueError(f"Unsupported bridge mode: {mode}")
    except Exception as exc:
        emit_event({"type": "error", "mode": mode, "message": str(exc)})
        return 1

    emit_event({"type": "ready", "mode": mode})

    paused_state = {"paused": False}
    stop_hotkey = threading.Event()

    # Global emergency pause hotkey (F9): immediately releases all held
    # keys/buttons/sticks and pauses forwarding so the user can return to the Host.
    if IS_WINDOWS:
        VK_F9 = 0x78
        USER32.GetAsyncKeyState.argtypes = (ctypes.c_int,)
        USER32.GetAsyncKeyState.restype = ctypes.c_short

        def _win_hotkey_loop() -> None:
            was_down = False
            while not stop_hotkey.is_set():
                time.sleep(0.05)
                is_down = bool(USER32.GetAsyncKeyState(VK_F9) & 0x8000)
                if is_down and not was_down:
                    paused_state["paused"] = not paused_state["paused"]
                    if paused_state["paused"]:
                        backend.handle_reset("P1")
                    emit_event({"type": "paused", "paused": paused_state["paused"]})
                was_down = is_down

        threading.Thread(target=_win_hotkey_loop, daemon=True).start()
    elif IS_MACOS and HAS_MAC_CG and MAC_CG is not None:
        MAC_F9 = MAC_KEY_CODES["F9"]

        def _mac_hotkey_loop() -> None:
            was_down = False
            while not stop_hotkey.is_set():
                time.sleep(0.05)
                is_down = bool(MAC_CG.CGEventSourceKeyState(0, MAC_F9))
                if is_down and not was_down:
                    paused_state["paused"] = not paused_state["paused"]
                    if paused_state["paused"]:
                        backend.handle_reset("P1")
                    emit_event({"type": "paused", "paused": paused_state["paused"]})
                was_down = is_down

        threading.Thread(target=_mac_hotkey_loop, daemon=True).start()

    try:
        for raw_line in sys.stdin:
            line = raw_line.strip()
            if not line:
                continue
            try:
                msg = json.loads(line)
            except Exception:
                continue

            msg_type = msg.get("type")
            slot = str(msg.get("slot") or "P1")

            if msg_type == "stop":
                break
            if msg_type == "reset":
                backend.handle_reset(slot)
                continue
            if msg_type == "disconnect":
                backend.handle_disconnect(slot)
                continue
            if paused_state["paused"]:
                continue

            if msg_type == "btn":
                backend.handle_btn(slot, str(msg.get("id") or ""), bool(msg.get("pressed")))
            elif msg_type == "axis":
                backend.handle_axis(
                    slot,
                    str(msg.get("id") or ""),
                    float(msg.get("x") or 0.0),
                    float(msg.get("y") or 0.0),
                )
    except KeyboardInterrupt:
        pass
    finally:
        stop_hotkey.set()
        backend.dispose()

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
