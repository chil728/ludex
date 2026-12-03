"""Read the feature mask offered by Android TV Remote v2."""

import asyncio
import ssl

from androidtvremote2 import AndroidTVRemote, CannotConnect, ConnectionClosed, InvalidAuth
from androidtvremote2.remote import RemoteProtocol
from androidtvremote2.remotemessage_pb2 import RemoteMessage
from google.protobuf.message import DecodeError


class FeatureReportingProtocol(RemoteProtocol):
    offered_features: int | None = None

    def _handle_message(self, raw_msg: bytes) -> None:
        if self.offered_features is None:
            try:
                message = RemoteMessage.FromString(raw_msg)
            except DecodeError:
                pass  # The parent protocol handles the malformed frame.
            else:
                if message.HasField("remote_configure"):
                    self.offered_features = message.remote_configure.code1 & 0xFFFFFFFF
        super()._handle_message(raw_msg)


class FeatureReportingRemote(AndroidTVRemote):
    @property
    def offered_features(self) -> int | None:
        protocol = self._remote_message_protocol
        return protocol.offered_features if protocol else None

    async def async_connect(self) -> None:
        # androidtvremote2 0.3.3 constructs its protocol directly. Use the
        # same TLS setup and readiness checks with a Configure observer.
        ssl_context = await self._create_ssl_context()
        if self._remote_message_protocol:
            self._remote_message_protocol.close()
        connection_lost = self._loop.create_future()
        started = self._loop.create_future()

        try:
            self._transport, protocol = await self._loop.create_connection(
                lambda: FeatureReportingProtocol(
                    connection_lost,
                    started,
                    self._on_is_on_updated,
                    self._on_current_app_updated,
                    self._on_volume_info_updated,
                    self._loop,
                    self._enable_ime,
                    self._enable_voice,
                ),
                self.host,
                self._api_port,
                ssl=ssl_context,
            )
        except ssl.SSLError as exc:
            raise InvalidAuth("Need to pair") from exc
        except OSError as exc:
            raise CannotConnect(f"Couldn't connect to {self.host}:{self._api_port}") from exc

        self._remote_message_protocol = protocol
        try:
            await asyncio.wait((connection_lost, started), return_when=asyncio.FIRST_COMPLETED)
        except BaseException:
            protocol.close()
            raise
        if connection_lost.done():
            protocol.close()
            error = connection_lost.result()
            if isinstance(error, ssl.SSLError):
                raise InvalidAuth("Need to pair again") from error
            raise ConnectionClosed("Connection closed") from error
