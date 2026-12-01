import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import type {
  CreateProfileInput,
  DeckProfile,
  DeckWidget,
  StarterTemplateId,
  UpdateProfileInput,
} from "./profile-types";

export const PROFILES_DIR = path.join(process.cwd(), "profiles");

const DEFAULT_ACCENT_COLOR = "#D63F26";
const DEFAULT_CANVAS_BACKGROUND = "#141415";

const PROFILE_ID_PATTERN = /^[a-z0-9_-]{1,96}$/;
const ID_SUFFIX_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomFromAlphabet(alphabet: string, length: number): string {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

/**
 * Strictly validates a profile ID so only `[a-z0-9-_]` characters are accepted,
 * preventing directory traversal sequences (`..`, `/`, `\`) or null bytes.
 * Returns the validated ID string, or `null` if invalid.
 */
export function sanitizeProfileId(rawId: string): string | null {
  if (typeof rawId !== "string") return null;
  const trimmed = rawId.trim();
  if (!trimmed || !PROFILE_ID_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function generateRoomCode(): string {
  return randomFromAlphabet(ROOM_CODE_ALPHABET, 4);
}

function slugifyProfileName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "")
    .slice(0, 40);
  return slug || "deck";
}

function resolveProfilePath(id: string): string | null {
  const safeId = sanitizeProfileId(id);
  if (!safeId) return null;

  const baseDir = path.resolve(PROFILES_DIR);
  const resolved = path.resolve(baseDir, `${safeId}.json`);
  if (!resolved.startsWith(`${baseDir}${path.sep}`)) {
    return null;
  }
  return resolved;
}

async function ensureProfilesDir(): Promise<void> {
  await fs.mkdir(PROFILES_DIR, { recursive: true });
}

async function generateUniqueProfileId(name: string): Promise<string> {
  await ensureProfilesDir();
  const baseSlug = slugifyProfileName(name);

  for (let attempt = 0; attempt < 16; attempt += 1) {
    const suffix = randomFromAlphabet(ID_SUFFIX_ALPHABET, 4);
    const candidate = `${baseSlug}-${suffix}`;
    const candidatePath = resolveProfilePath(candidate);
    if (!candidatePath) continue;

    try {
      await fs.access(candidatePath);
    } catch {
      return candidate;
    }
  }

  return `${baseSlug}-${randomFromAlphabet(ID_SUFFIX_ALPHABET, 8)}`;
}

function isValidProfileObject(value: unknown): value is DeckProfile {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === "string" &&
    sanitizeProfileId(record.id) !== null &&
    typeof record.name === "string" &&
    typeof record.createdAt === "string" &&
    typeof record.updatedAt === "string" &&
    typeof record.deviceId === "string" &&
    typeof record.device === "object" &&
    record.device !== null &&
    (record.orientation === "landscape" || record.orientation === "portrait") &&
    typeof record.canvasBackground === "string" &&
    typeof record.accentColor === "string" &&
    typeof record.roomCode === "string" &&
    Array.isArray(record.widgets)
  );
}

async function writeProfileAtomic(id: string, profile: DeckProfile): Promise<void> {
  await ensureProfilesDir();
  const targetPath = resolveProfilePath(id);
  if (!targetPath) {
    throw new Error("Invalid profile ID");
  }

  const tempPath = path.join(
    PROFILES_DIR,
    `.${id}.${crypto.randomBytes(4).toString("hex")}.tmp`
  );
  const payload = `${JSON.stringify(profile, null, 2)}\n`;

  try {
    await fs.writeFile(tempPath, payload, "utf8");
    await fs.rename(tempPath, targetPath);
  } catch (error) {
    await fs.unlink(tempPath).catch(() => {});
    throw error;
  }
}

export function buildStarterWidgets(
  template: StarterTemplateId,
  accentColor: string = DEFAULT_ACCENT_COLOR
): DeckWidget[] {
  const color = accentColor.trim() || DEFAULT_ACCENT_COLOR;

  switch (template) {
    case "blank":
      return [];

    case "dual":
      return [
        {
          id: "w-l2",
          type: "analog-trigger",
          label: "L2",
          x: 13,
          y: 12,
          size: 42,
          width: 112,
          height: 34,
          color,
          opacity: 0.94,
          config: { side: "L", triggerId: "L2", contour: "left" },
        },
        {
          id: "w-l1",
          type: "shoulder-bumper",
          label: "L1",
          x: 15,
          y: 25,
          size: 32,
          width: 102,
          height: 26,
          color,
          opacity: 0.94,
          config: { side: "L", bumperId: "L1", contour: "left" },
        },
        {
          id: "w-r2",
          type: "analog-trigger",
          label: "R2",
          x: 87,
          y: 12,
          size: 42,
          width: 112,
          height: 34,
          color,
          opacity: 0.94,
          config: { side: "R", triggerId: "R2", contour: "right" },
        },
        {
          id: "w-r1",
          type: "shoulder-bumper",
          label: "R1",
          x: 85,
          y: 25,
          size: 32,
          width: 102,
          height: 26,
          color,
          opacity: 0.94,
          config: { side: "R", bumperId: "R1", contour: "right" },
        },
        {
          id: "w-share",
          type: "system-pill",
          label: "SHARE",
          x: 34,
          y: 22,
          size: 28,
          width: 64,
          height: 24,
          color,
          opacity: 0.9,
          config: { buttonCode: "SHARE" },
        },
        {
          id: "w-touchpad",
          type: "touchpad",
          label: "TOUCHPAD",
          x: 50,
          y: 23,
          size: 80,
          width: 180,
          height: 72,
          color,
          opacity: 0.92,
          config: { buttonCode: "TOUCHPAD" },
        },
        {
          id: "w-options",
          type: "system-pill",
          label: "OPTIONS",
          x: 66,
          y: 22,
          size: 28,
          width: 68,
          height: 24,
          color,
          opacity: 0.9,
          config: { buttonCode: "OPTIONS" },
        },
        {
          id: "w-stick-l",
          type: "analog-stick",
          label: "L Stick",
          x: 18,
          y: 63,
          size: 118,
          color,
          opacity: 0.95,
          config: { side: "L", deadzone: 0.12 },
        },
        {
          id: "w-stick-r",
          type: "analog-stick",
          label: "R Stick",
          x: 63,
          y: 74,
          size: 104,
          color,
          opacity: 0.95,
          config: { side: "R", deadzone: 0.12 },
        },
        {
          id: "w-face-marks",
          type: "face-cluster",
          label: "Face Cluster",
          x: 83,
          y: 57,
          size: 44,
          color,
          opacity: 0.95,
          config: { layout: "marks", tinted: true },
        },
      ];

    case "gamepad":
      return [
        {
          id: "w-l1",
          type: "shoulder-bumper",
          label: "L1",
          x: 15,
          y: 14,
          size: 34,
          width: 114,
          height: 28,
          color,
          opacity: 0.94,
          config: { side: "L", bumperId: "L1", contour: "left" },
        },
        {
          id: "w-r1",
          type: "shoulder-bumper",
          label: "R1",
          x: 85,
          y: 14,
          size: 34,
          width: 114,
          height: 28,
          color,
          opacity: 0.94,
          config: { side: "R", bumperId: "R1", contour: "right" },
        },
        {
          id: "w-select",
          type: "system-pill",
          label: "SELECT",
          x: 42,
          y: 20,
          size: 28,
          width: 68,
          height: 24,
          color,
          opacity: 0.9,
          config: { buttonCode: "SELECT" },
        },
        {
          id: "w-start",
          type: "system-pill",
          label: "START",
          x: 58,
          y: 20,
          size: 28,
          width: 68,
          height: 24,
          color,
          opacity: 0.9,
          config: { buttonCode: "START" },
        },
        {
          id: "w-dpad",
          type: "dpad",
          label: "D-Pad",
          x: 16,
          y: 54,
          size: 120,
          color,
          opacity: 0.95,
          config: { diagonals: true },
        },
        {
          id: "w-stick-l",
          type: "analog-stick",
          label: "L Stick",
          x: 34,
          y: 74,
          size: 100,
          color,
          opacity: 0.95,
          config: { side: "L", deadzone: 0.12 },
        },
        {
          id: "w-face-abxy",
          type: "face-cluster",
          label: "ABXY",
          x: 82,
          y: 56,
          size: 46,
          color,
          opacity: 0.95,
          config: { layout: "abxy", tinted: true },
        },
      ];

    case "arcade":
      return [
        {
          id: "w-start",
          type: "system-pill",
          label: "START",
          x: 50,
          y: 15,
          size: 28,
          width: 76,
          height: 26,
          color,
          opacity: 0.9,
          config: { buttonCode: "START" },
        },
        {
          id: "w-dpad-arcade",
          type: "dpad",
          label: "8-Way D-Pad",
          x: 20,
          y: 56,
          size: 148,
          color,
          opacity: 0.95,
          config: { diagonals: true },
        },
        {
          id: "w-face-arcade",
          type: "face-cluster",
          label: "Arcade A/B",
          x: 74,
          y: 66,
          size: 58,
          color,
          opacity: 0.96,
          config: { layout: "arcade", tinted: true },
        },
        {
          id: "w-action-x",
          type: "action-button",
          label: "X",
          x: 70,
          y: 34,
          size: 54,
          color,
          opacity: 0.95,
          config: { shape: "circle", buttonCode: "X" },
        },
        {
          id: "w-action-y",
          type: "action-button",
          label: "Y",
          x: 84,
          y: 30,
          size: 54,
          color,
          opacity: 0.95,
          config: { shape: "circle", buttonCode: "Y" },
        },
      ];

    case "motion":
      return [
        {
          id: "w-l2",
          type: "analog-trigger",
          label: "L2",
          x: 15,
          y: 16,
          size: 44,
          width: 128,
          height: 38,
          color,
          opacity: 0.94,
          config: { side: "L", triggerId: "L2", contour: "left" },
        },
        {
          id: "w-r2",
          type: "analog-trigger",
          label: "R2",
          x: 85,
          y: 16,
          size: 44,
          width: 128,
          height: 38,
          color,
          opacity: 0.94,
          config: { side: "R", triggerId: "R2", contour: "right" },
        },
        {
          id: "w-recentre",
          type: "system-pill",
          label: "RECENTRE",
          x: 42,
          y: 20,
          size: 28,
          width: 84,
          height: 26,
          color,
          opacity: 0.9,
          config: { buttonCode: "RECENTRE" },
        },
        {
          id: "w-home",
          type: "system-pill",
          label: "HOME",
          x: 58,
          y: 20,
          size: 28,
          width: 68,
          height: 26,
          color,
          opacity: 0.9,
          config: { buttonCode: "HOME" },
        },
        {
          id: "w-motion-cluster",
          type: "face-cluster",
          label: "Action Cluster",
          x: 75,
          y: 62,
          size: 64,
          color,
          opacity: 0.96,
          config: { layout: "arcade", tinted: true },
        },
      ];

    default:
      return [];
  }
}

export async function listProfiles(): Promise<DeckProfile[]> {
  await ensureProfilesDir();
  const entries = await fs.readdir(PROFILES_DIR, { withFileTypes: true });
  const jsonFiles = entries.filter(
    (entry) => entry.isFile() && entry.name.endsWith(".json")
  );

  const loaded = await Promise.all(
    jsonFiles.map(async (entry) => {
      const id = entry.name.slice(0, -".json".length);
      const filePath = resolveProfilePath(id);
      if (!filePath) return null;

      try {
        const raw = await fs.readFile(filePath, "utf8");
        const parsed: unknown = JSON.parse(raw);
        return isValidProfileObject(parsed) ? parsed : null;
      } catch {
        return null;
      }
    })
  );

  return loaded
    .filter((item): item is DeckProfile => item !== null)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export async function getProfile(id: string): Promise<DeckProfile | null> {
  const filePath = resolveProfilePath(id);
  if (!filePath) return null;

  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return isValidProfileObject(parsed) ? parsed : null;
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
      return null;
    }
    return null;
  }
}

export async function createProfile(
  input: CreateProfileInput
): Promise<DeckProfile> {
  await ensureProfilesDir();

  const name = input.name.trim() || "Untitled Deck";
  const id = await generateUniqueProfileId(name);
  const now = new Date().toISOString();
  const accentColor = input.accentColor?.trim() || DEFAULT_ACCENT_COLOR;
  const canvasBackground =
    input.canvasBackground?.trim() || DEFAULT_CANVAS_BACKGROUND;
  const template: StarterTemplateId = input.template ?? "dual";
  const orientation =
    input.orientation === "portrait" ? "portrait" : "landscape";

  const profile: DeckProfile = {
    id,
    name,
    ...(input.description?.trim()
      ? { description: input.description.trim() }
      : {}),
    createdAt: now,
    updatedAt: now,
    deviceId: input.device.id,
    device: structuredClone(input.device),
    orientation,
    canvasBackground,
    accentColor,
    gridSnap: true,
    safeAreaVisible: true,
    roomCode: generateRoomCode(),
    widgets: buildStarterWidgets(template, accentColor),
  };

  await writeProfileAtomic(id, profile);
  return profile;
}

export async function updateProfile(
  id: string,
  patch: UpdateProfileInput
): Promise<DeckProfile | null> {
  const existing = await getProfile(id);
  if (!existing) return null;

  const updated: DeckProfile = {
    ...existing,
    updatedAt: new Date().toISOString(),
  };

  if (typeof patch.name === "string" && patch.name.trim().length > 0) {
    updated.name = patch.name.trim();
  }

  if (patch.description !== undefined) {
    const trimmed = patch.description.trim();
    if (trimmed) {
      updated.description = trimmed;
    } else {
      delete updated.description;
    }
  }

  if (patch.device !== undefined) {
    updated.device = structuredClone(patch.device);
    updated.deviceId = patch.device.id;
  }

  if (patch.orientation === "landscape" || patch.orientation === "portrait") {
    updated.orientation = patch.orientation;
  }

  if (
    typeof patch.canvasBackground === "string" &&
    patch.canvasBackground.trim().length > 0
  ) {
    updated.canvasBackground = patch.canvasBackground.trim();
  }

  if (
    typeof patch.accentColor === "string" &&
    patch.accentColor.trim().length > 0
  ) {
    updated.accentColor = patch.accentColor.trim();
  }

  if (typeof patch.gridSnap === "boolean") {
    updated.gridSnap = patch.gridSnap;
  }

  if (typeof patch.safeAreaVisible === "boolean") {
    updated.safeAreaVisible = patch.safeAreaVisible;
  }

  if (typeof patch.roomCode === "string") {
    const cleanedCode = patch.roomCode
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    if (cleanedCode.length > 0) {
      updated.roomCode = cleanedCode;
    }
  }

  if (Array.isArray(patch.widgets)) {
    updated.widgets = structuredClone(patch.widgets);
  }

  await writeProfileAtomic(existing.id, updated);
  return updated;
}

export async function deleteProfile(id: string): Promise<boolean> {
  const filePath = resolveProfilePath(id);
  if (!filePath) return false;

  try {
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

export async function duplicateProfile(
  id: string
): Promise<DeckProfile | null> {
  const existing = await getProfile(id);
  if (!existing) return null;

  const copyName = `${existing.name} Copy`;
  const newId = await generateUniqueProfileId(copyName);
  const now = new Date().toISOString();

  const cloned: DeckProfile = {
    ...structuredClone(existing),
    id: newId,
    name: copyName,
    createdAt: now,
    updatedAt: now,
    roomCode: generateRoomCode(),
  };

  await writeProfileAtomic(newId, cloned);
  return cloned;
}
