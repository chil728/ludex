import { NextResponse } from "next/server";
import { discoverLanCandidates, getLudexRuntime } from "@/lib/lan-runtime";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const liveRuntime = getLudexRuntime();
  const candidates = discoverLanCandidates();
  const lanIp = candidates[0]?.address ?? liveRuntime?.primaryIp ?? "127.0.0.1";
  const uptime = liveRuntime
    ? Math.floor((Date.now() - liveRuntime.startedAt) / 1000)
    : Math.floor(process.uptime());

  return NextResponse.json(
    {
      ok: true,
      relayActive: Boolean(liveRuntime?.roomManager),
      uptime,
      rooms: liveRuntime?.roomManager?.getSummary() ?? [],
      httpsReady: Boolean(liveRuntime?.httpsReady),
      httpPort: liveRuntime?.httpPort ?? Number.parseInt(process.env.PORT || "3000", 10),
      httpsPort: liveRuntime?.httpsPort ?? Number.parseInt(process.env.HTTPS_PORT || "8443", 10),
      lanIp,
    },
    { status: 200 }
  );
}
