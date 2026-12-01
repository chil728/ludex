import { NextResponse } from "next/server";
import { createProfile, listProfiles } from "@/lib/profile-store";
import type {
  CreateProfileInput,
  DeviceOrientation,
  DeviceSpec,
  StarterTemplateId,
} from "@/lib/profile-types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const ALLOWED_TEMPLATES = new Set<StarterTemplateId>([
  "blank",
  "dual",
  "gamepad",
  "arcade",
  "motion",
]);

function isValidDeviceSpec(value: unknown): value is DeviceSpec {
  if (!value || typeof value !== "object") return false;
  const d = value as Record<string, unknown>;
  return (
    typeof d.id === "string" &&
    d.id.trim().length > 0 &&
    typeof d.brand === "string" &&
    typeof d.model === "string" &&
    typeof d.widthPx === "number" &&
    d.widthPx > 0 &&
    typeof d.heightPx === "number" &&
    d.heightPx > 0 &&
    typeof d.logicalWidth === "number" &&
    d.logicalWidth > 0 &&
    typeof d.logicalHeight === "number" &&
    d.logicalHeight > 0
  );
}

export async function GET() {
  try {
    const profiles = await listProfiles();
    return NextResponse.json({ profiles }, { status: 200 });
  } catch (error) {
    console.error("Failed to list profiles:", error);
    return NextResponse.json(
      { error: "Unable to read profiles directory" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request payload" },
      { status: 400 }
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "Request body must be a JSON object" },
      { status: 400 }
    );
  }

  const payload = body as Record<string, unknown>;

  if (typeof payload.name !== "string" || payload.name.trim().length === 0) {
    return NextResponse.json(
      { error: "Profile name is required" },
      { status: 400 }
    );
  }

  if (!isValidDeviceSpec(payload.device)) {
    return NextResponse.json(
      { error: "A valid target device specification is required" },
      { status: 400 }
    );
  }

  const orientation: DeviceOrientation =
    payload.orientation === "portrait" ? "portrait" : "landscape";

  const template: StarterTemplateId =
    typeof payload.template === "string" &&
    ALLOWED_TEMPLATES.has(payload.template as StarterTemplateId)
      ? (payload.template as StarterTemplateId)
      : "dual";

  const input: CreateProfileInput = {
    name: payload.name.trim(),
    device: payload.device,
    orientation,
    template,
    ...(typeof payload.description === "string"
      ? { description: payload.description }
      : {}),
    ...(typeof payload.accentColor === "string"
      ? { accentColor: payload.accentColor }
      : {}),
    ...(typeof payload.canvasBackground === "string"
      ? { canvasBackground: payload.canvasBackground }
      : {}),
  };

  try {
    const profile = await createProfile(input);
    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    console.error("Failed to create profile:", error);
    return NextResponse.json(
      { error: "Unable to save profile" },
      { status: 500 }
    );
  }
}
