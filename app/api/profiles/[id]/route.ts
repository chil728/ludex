import { NextResponse } from "next/server";
import {
  deleteProfile,
  getProfile,
  updateProfile,
} from "@/lib/profile-store";
import type { UpdateProfileInput } from "@/lib/profile-types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  try {
    const profile = await getProfile(id);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    console.error(`Failed to read profile ${id}:`, error);
    return NextResponse.json(
      { error: "Unable to read profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request payload" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { error: "Patch payload must be a JSON object" },
      { status: 400 }
    );
  }

  try {
    const profile = await updateProfile(id, body as UpdateProfileInput);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    const broadcaster = (
      globalThis as typeof globalThis & {
        __ludexBroadcastProfile?: (p: unknown) => void;
      }
    ).__ludexBroadcastProfile;
    broadcaster?.(profile);
    return NextResponse.json({ profile }, { status: 200 });
  } catch (error) {
    console.error(`Failed to update profile ${id}:`, error);
    return NextResponse.json(
      { error: "Unable to update profile" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  try {
    const deleted = await deleteProfile(id);
    if (!deleted) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error(`Failed to delete profile ${id}:`, error);
    return NextResponse.json(
      { error: "Unable to delete profile" },
      { status: 500 }
    );
  }
}
