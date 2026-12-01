import { NextResponse } from "next/server";
import QRCode from "qrcode";
import {
  discoverLanCandidates,
  getLudexRuntime,
  normalizeRoomCode,
} from "@/lib/lan-runtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const room = normalizeRoomCode(searchParams.get("room"));
  const requestedProto = searchParams.get("protocol");
  const requestedIp = searchParams.get("ip")?.trim();

  const liveRuntime = getLudexRuntime();
  const candidates = discoverLanCandidates();
  const defaultIp =
    candidates[0]?.address ?? liveRuntime?.primaryIp ?? "127.0.0.1";
  const ip =
    requestedIp && /^[0-9a-zA-Z.-]+$/.test(requestedIp)
      ? requestedIp
      : defaultIp;

  const httpPort = liveRuntime?.httpPort ?? Number.parseInt(process.env.PORT || "3000", 10);
  const httpsPort = liveRuntime?.httpsPort ?? Number.parseInt(process.env.HTTPS_PORT || "8443", 10);
  const httpsReady = Boolean(liveRuntime?.httpsReady);

  const protocol: "http" | "https" =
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
      color: {
        dark: "#171717",
        light: "#FFFFFF",
      },
    });
  } catch {
    qr = "";
  }

  return NextResponse.json(
    {
      url,
      httpUrl,
      httpsUrl,
      room,
      ip,
      candidates: candidates.map(({ interface: iface, address, virtual }) => ({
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
    },
    { status: 200 }
  );
}
