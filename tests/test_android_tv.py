from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from server.android_tv_worker import RemoteInputs, TelevisionSession


class InvalidCode(Exception):
    pass


class FakeRemote:
    def __init__(self, credentials_exist=False):
        self.credentials_exist = credentials_exist
        self.calls = []

    def add_is_available_updated_callback(self, callback):
        self.available = callback

    async def async_generate_cert_if_missing(self):
        return not self.credentials_exist

    async def async_start_pairing(self):
        self.calls.append("pair")

    async def async_finish_pairing(self, code):
        if code != "ABCDEF":
            raise InvalidCode

    async def async_connect(self):
        self.calls.append("connect")

    def keep_reconnecting(self):
        self.calls.append("monitor")

    def send_key_command(self, key, direction):
        self.calls.append((key, direction))

    def disconnect(self):
        self.calls.append("disconnect")


class RemoteInputTests(unittest.TestCase):
    def setUp(self):
        self.remote = FakeRemote()
        self.inputs = RemoteInputs(self.remote.send_key_command)

    def test_deck_aliases_send_one_short_press(self):
        for key in ("CROSS", "B", "SHARE", "OPTIONS"):
            self.inputs.button("P1", key, True)
            self.inputs.button("P1", key, True)
            self.inputs.button("P1", key, False)
        self.assertEqual(self.remote.calls, [
            ("DPAD_CENTER", "SHORT"), ("BACK", "SHORT"),
            ("HOME", "SHORT"), ("MEDIA_PLAY_PAUSE", "SHORT"),
        ])

    def test_stick_hysteresis_and_neutral_release(self):
        for x, y in ((0.0, -0.6), (0.03, -0.48), (0.8, -0.1), (0.0, 0.0)):
            self.inputs.axis("P1", "LS", x, y)
        self.assertEqual(self.remote.calls, [
            ("DPAD_UP", "START_LONG"), ("DPAD_UP", "END_LONG"),
            ("DPAD_RIGHT", "START_LONG"), ("DPAD_RIGHT", "END_LONG"),
        ])

    def test_reset_releases_a_direction_after_its_last_source_leaves(self):
        self.inputs.button("P1", "DPAD_UP", True)
        self.inputs.axis("P2", "LS", 0, -1)
        self.inputs.reset("P1")
        self.assertEqual(self.remote.calls, [("DPAD_UP", "START_LONG")])
        self.inputs.reset("P2")
        self.assertEqual(self.remote.calls[-1], ("DPAD_UP", "END_LONG"))


class TelevisionSessionTests(unittest.IsolatedAsyncioTestCase):
    async def test_wrong_code_can_be_retried_and_pairing_is_reused(self):
        with TemporaryDirectory() as directory:
            paired = Path(directory) / "paired"
            remote = FakeRemote()
            reports = []
            session = TelevisionSession(remote, paired, InvalidCode, reports.append)
            await session.start()
            self.assertEqual(session.state, "needs_code")
            await session.pair("123456")
            self.assertEqual(session.state, "needs_code")
            self.assertIn("rejected", reports[-1]["message"])
            self.assertFalse(paired.exists())
            await session.pair("ABCDEF")
            self.assertEqual(session.state, "connected")
            self.assertTrue(paired.exists())
            await session.close()

            reused = FakeRemote(credentials_exist=True)
            session = TelevisionSession(reused, paired, InvalidCode, reports.append)
            await session.start()
            self.assertEqual(reused.calls, ["connect", "monitor"])
            await session.close()

    async def test_disconnect_drops_pending_input_and_close_releases_held_keys(self):
        with TemporaryDirectory() as directory:
            paired = Path(directory) / "paired"
            paired.touch()
            remote = FakeRemote(credentials_exist=True)
            session = TelevisionSession(remote, paired, InvalidCode, lambda _msg: None)
            await session.start()
            await session.handle({"type": "btn", "slot": "P1", "id": "DPAD_UP", "pressed": True})
            remote.available(False)
            await session.handle({"type": "btn", "slot": "P1", "id": "START", "pressed": True})
            remote.available(True)
            self.assertNotIn(("MEDIA_PLAY_PAUSE", "SHORT"), remote.calls)
            await session.handle({"type": "btn", "slot": "P1", "id": "DPAD_UP", "pressed": True})
            await session.close()
            self.assertEqual(remote.calls[-3:], [
                ("DPAD_UP", "START_LONG"), ("DPAD_UP", "END_LONG"), "disconnect",
            ])
