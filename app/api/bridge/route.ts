import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function offlineStatus() {
  return {
    mode: "off",
    room: "*",
    running: false,
    activeSlots: [],
    capabilities: {
      python: false,
      vgamepadInstalled: false,
      vigemReady: false,
      kbmReady: false,
      androidTvInstalled: false,
      error: "Start the Ludex relay server with npm run dev to use the input bridge.",
    },
    lastError: "Start the Ludex relay server with npm run dev to use the input bridge.",
    androidTv: null,
  };
}

export async function GET() {
  return NextResponse.json(offlineStatus(), { status: 200 });
}

export async function POST() {
  return NextResponse.json(offlineStatus(), { status: 503 });
}
