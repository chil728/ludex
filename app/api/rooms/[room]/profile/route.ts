import { NextResponse } from "next/server";
import { normalizeRoomCode } from "@/lib/lan-runtime";
import { listProfiles } from "@/lib/profile-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ room: string }> }
) {
  const { room } = await context.params;
  const normalized = normalizeRoomCode(room);

  try {
    const profiles = await listProfiles();
    const matched =
      profiles.find(
        (profile) => normalizeRoomCode(profile.roomCode) === normalized
      ) ?? null;

    return NextResponse.json(
      {
        room: normalized,
        profile: matched,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Failed to resolve room profile:", error);
    return NextResponse.json(
      { error: "Unable to resolve room profile" },
      { status: 500 }
    );
  }
}
