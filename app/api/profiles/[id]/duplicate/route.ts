import { NextResponse } from "next/server";
import { duplicateProfile } from "@/lib/profile-store";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  try {
    const profile = await duplicateProfile(id);
    if (!profile) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }
    return NextResponse.json({ profile }, { status: 201 });
  } catch (error) {
    console.error(`Failed to duplicate profile ${id}:`, error);
    return NextResponse.json(
      { error: "Unable to duplicate profile" },
      { status: 500 }
    );
  }
}
