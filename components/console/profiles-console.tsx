"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MotionConfig } from "motion/react";
import {
  Check,
  CopyPlus,
  FolderOpen,
  Gamepad2,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { SiteHeader } from "@/components/ui/landing/site-header";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import { DeviceThumbnail } from "@/components/console/device-thumbnail";
import { CreateProfileModal } from "@/components/console/create-profile-modal";
import { ConnectPhoneModal } from "@/components/console/connect-phone-modal";
import { DEVICE_CATALOG } from "@/lib/device-catalog";
import {
  getOrientedDimensions,
  type DeckProfile,
  type StarterTemplateId,
} from "@/lib/profile-types";
import { cn } from "@/lib/utils";

const QUICK_STARTERS: Array<{
  template: StarterTemplateId;
  label: string;
  profileName: string;
}> = [
  { template: "dual", label: "Dual stick starter", profileName: "Dual Stick Deck" },
  { template: "gamepad", label: "Gamepad starter", profileName: "Classic Gamepad" },
  { template: "arcade", label: "Arcade starter", profileName: "Arcade Fightpad" },
];

function formatDeviceTitle(brand: string, model: string): string {
  if (brand === "Custom" || model.toLowerCase().startsWith(brand.toLowerCase())) {
    return model;
  }
  return `${brand} ${model}`;
}

function formatUpdatedTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Updated recently";
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  if (diffMins < 1) return "Updated just now";
  if (diffMins < 60) return `Updated ${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Updated ${diffHours}h ago`;
  return `Updated ${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}

function EmptyPhoneIllustration() {
  return (
    <div className="relative flex h-[176px] w-full max-w-[320px] items-center justify-center rounded-[12px] border border-border bg-deep px-6">
      <svg
        viewBox="0 0 280 140"
        className="h-[124px] w-[248px] text-foreground"
        fill="none"
        role="img"
        aria-label="Drafting outline of a landscape phone controller"
      >
        {/* Subtle drafting crosshairs */}
        <line
          x1="16"
          y1="70"
          x2="264"
          y2="70"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeDasharray="3 4"
        />
        <line
          x1="140"
          y1="14"
          x2="140"
          y2="126"
          stroke="currentColor"
          strokeOpacity="0.1"
          strokeDasharray="3 4"
        />

        {/* Outer chassis silhouette */}
        <rect
          x="36"
          y="22"
          width="208"
          height="96"
          rx="20"
          fill="var(--card)"
          stroke="currentColor"
          strokeOpacity="0.28"
          strokeWidth="1.5"
        />

        {/* Inner display boundary */}
        <rect
          x="44"
          y="29"
          width="192"
          height="82"
          rx="14"
          fill="var(--well)"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1"
        />

        {/* Camera island indicator */}
        <rect
          x="49"
          y="58"
          width="5"
          height="24"
          rx="2.5"
          fill="currentColor"
          fillOpacity="0.24"
        />

        {/* Left stick drafting circle */}
        <circle
          cx="90"
          cy="74"
          r="20"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />
        <circle
          cx="90"
          cy="74"
          r="9"
          fill="var(--card)"
          stroke="currentColor"
          strokeOpacity="0.32"
          strokeWidth="1.2"
        />

        {/* Right face cluster drafting outlines */}
        <circle cx="192" cy="57" r="6.5" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1.2" />
        <circle cx="208" cy="73" r="6.5" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1.2" />
        <circle cx="192" cy="89" r="6.5" stroke="#D63F26" strokeOpacity="0.85" strokeWidth="1.4" />
        <circle cx="176" cy="73" r="6.5" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1.2" />

        {/* Dimension callout ticks */}
        <line x1="36" y1="128" x2="244" y2="128" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" />
        <line x1="36" y1="124" x2="36" y2="132" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1" />
        <line x1="244" y1="124" x2="244" y2="132" stroke="currentColor" strokeOpacity="0.26" strokeWidth="1" />
      </svg>
    </div>
  );
}

function ProfilesSkeletonGrid() {
  return (
    <div
      aria-label="Loading saved profiles"
      className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3"
    >
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className="flex flex-col overflow-hidden rounded-[12px] border border-border bg-card"
        >
          <div className="flex h-[168px] items-center justify-center border-b border-border bg-deep px-6">
            <div className="h-[100px] w-[212px] rounded-[16px] border border-border bg-well" />
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="h-6 w-2/5 rounded-[4px] bg-well" />
              <div className="h-4 w-16 rounded-[4px] bg-well" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">
              <div className="h-4 w-1/3 rounded-[4px] bg-well" />
              <div className="h-4 w-20 rounded-[4px] bg-well" />
            </div>
            <div className="mt-2 h-4 w-24 rounded-[4px] bg-well" />
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-4">
              <div className="flex items-center gap-2">
                <div className="h-8 w-32 rounded-[8px] bg-well" />
                <div className="size-8 rounded-[8px] bg-well" />
              </div>
              <div className="flex items-center gap-1">
                <div className="size-8 rounded-[8px] bg-well" />
                <div className="size-8 rounded-[8px] bg-well" />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfilesConsole() {
  const router = useRouter();
  const [theme, setTheme] = React.useState<"dark" | "light">("dark");
  const [profiles, setProfiles] = React.useState<DeckProfile[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [connectProfile, setConnectProfile] = React.useState<DeckProfile | null>(null);

  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");
  const [renameSaving, setRenameSaving] = React.useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  const [busyCardId, setBusyCardId] = React.useState<string | null>(null);
  const [quickCreating, setQuickCreating] = React.useState<StarterTemplateId | null>(null);

  React.useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const fetchProfiles = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/profiles", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Unable to load local profiles");
      }
      setProfiles(Array.isArray(data.profiles) ? data.profiles : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load local profiles"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchProfiles();
  }, [fetchProfiles]);

  const filteredProfiles = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return profiles;
    return profiles.filter((p) => {
      const oriented = getOrientedDimensions(p.device, p.orientation);
      const haystack = [
        p.name,
        p.device.brand,
        p.device.model,
        p.orientation,
        p.roomCode,
        `${oriented.widthPx}x${oriented.heightPx}`,
        `${oriented.widthPx}`,
        `${oriented.heightPx}`,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [profiles, searchQuery]);

  const handleProfileCreated = (profile: DeckProfile) => {
    setProfiles((prev) => [profile, ...prev]);
    setCreateOpen(false);
    router.push(`/console/${profile.id}`);
  };

  const handleQuickCreate = async (
    template: StarterTemplateId,
    profileName: string
  ) => {
    const defaultDevice =
      DEVICE_CATALOG.find((d) => d.id === "iphone-16-pro") ?? DEVICE_CATALOG[0];
    if (!defaultDevice) {
      setCreateOpen(true);
      return;
    }
    setQuickCreating(template);
    setError(null);
    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profileName,
          device: defaultDevice,
          orientation: "landscape",
          template,
          accentColor: "#D63F26",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.profile) {
        throw new Error(data?.error || "Unable to create starter profile");
      }
      router.push(`/console/${data.profile.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create starter profile"
      );
      setQuickCreating(null);
    }
  };

  const startRename = (profile: DeckProfile) => {
    setConfirmDeleteId(null);
    setRenamingId(profile.id);
    setRenameDraft(profile.name);
  };

  const cancelRename = () => {
    setRenamingId(null);
    setRenameDraft("");
  };

  const commitRename = async (profileId: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      cancelRename();
      return;
    }
    setRenameSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data?.profile) {
        throw new Error(data?.error || "Unable to rename profile");
      }
      setProfiles((prev) =>
        prev.map((item) => (item.id === profileId ? data.profile : item))
      );
      setRenamingId(null);
      setRenameDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to rename profile");
    } finally {
      setRenameSaving(false);
    }
  };

  const handleDuplicate = async (profileId: string) => {
    setBusyCardId(profileId);
    setError(null);
    try {
      const res = await fetch(
        `/api/profiles/${encodeURIComponent(profileId)}/duplicate`,
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok || !data?.profile) {
        throw new Error(data?.error || "Unable to duplicate profile");
      }
      setProfiles((prev) => [data.profile, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to duplicate profile"
      );
    } finally {
      setBusyCardId(null);
    }
  };

  const handleDelete = async (profileId: string) => {
    setBusyCardId(profileId);
    setError(null);
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || "Unable to delete profile");
      }
      setProfiles((prev) => prev.filter((item) => item.id !== profileId));
      setConfirmDeleteId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete profile");
    } finally {
      setBusyCardId(null);
    }
  };

  const handleUpdateRoomCode = async (profileId: string, nextCode: string) => {
    setProfiles((prev) =>
      prev.map((item) =>
        item.id === profileId ? { ...item, roomCode: nextCode } : item
      )
    );
    setConnectProfile((prev) =>
      prev && prev.id === profileId ? { ...prev, roomCode: nextCode } : prev
    );
    try {
      const res = await fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomCode: nextCode }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.profile) {
          setProfiles((prev) =>
            prev.map((item) => (item.id === profileId ? data.profile : item))
          );
          setConnectProfile((prev) =>
            prev && prev.id === profileId ? data.profile : prev
          );
        }
      }
    } catch {
      // Keep optimistic room code visible in modal
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={180}>
        <div className="min-h-screen bg-background text-foreground">
          <SiteHeader theme={theme} onToggleTheme={toggleTheme} />

          <main
            id="main-content"
            className="mx-auto max-w-[1360px] px-6 py-8 sm:px-8 sm:py-10"
          >
            {/* Header Bar */}
            <div className="mb-8 flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-medium tracking-[-0.02em] text-foreground">
                  Console
                </h1>
                <Keycap size="md" className="gap-1.5 bg-well text-muted-foreground">
                  <FolderOpen className="size-3.5" strokeWidth={1.6} />
                  <span>profiles/</span>
                </Keycap>
                {!loading && profiles.length > 0 && (
                  <span className="font-mono text-xs text-text-tertiary tabular">
                    {profiles.length} {profiles.length === 1 ? "profile" : "profiles"}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                {profiles.length > 0 && (
                  <div className="relative w-full sm:w-[260px]">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-tertiary"
                      strokeWidth={1.6}
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter profiles or devices"
                      aria-label="Filter saved profiles"
                      className="h-9 w-full rounded-[8px] border border-border bg-card pr-8 pl-9 text-sm text-foreground placeholder:text-text-tertiary outline-none transition-colors focus:border-primary"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear profile search"
                        className="absolute top-1/2 right-2.5 -translate-y-1/2 text-text-tertiary hover:text-foreground"
                      >
                        <X className="size-3.5" strokeWidth={1.6} />
                      </button>
                    )}
                  </div>
                )}

                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={() => setCreateOpen(true)}
                  className="h-9 px-4"
                >
                  <Plus className="size-4" strokeWidth={1.6} />
                  <span>Create profile</span>
                </Button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-6 flex items-center justify-between gap-4 rounded-[12px] border border-hairline-strong bg-card px-4 py-3 text-sm text-foreground"
              >
                <span>{error}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setError(null)}
                >
                  Dismiss
                </Button>
              </div>
            )}

            {/* Main Content */}
            {loading ? (
              <ProfilesSkeletonGrid />
            ) : profiles.length === 0 ? (
              <section
                aria-label="Empty profiles workspace"
                className="flex flex-col items-center rounded-[16px] border border-border bg-card px-6 py-12 text-center sm:px-10 sm:py-16"
              >
                <EmptyPhoneIllustration />

                <div className="mt-7 max-w-[460px] space-y-2.5">
                  <h2 className="text-xl font-medium tracking-[-0.015em] text-foreground">
                    Create your first controller profile
                  </h2>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Each layout is stored as a portable JSON file inside the local{" "}
                    <span className="font-mono text-xs text-foreground">profiles/</span>{" "}
                    folder with no database or external account required.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <Button
                    type="button"
                    variant="default"
                    size="lg"
                    onClick={() => setCreateOpen(true)}
                  >
                    <Plus className="size-4" strokeWidth={1.6} />
                    <span>Create profile</span>
                  </Button>
                </div>

                <div className="mt-8 w-full max-w-[540px] border-t border-border pt-6">
                  <p className="mb-3 text-xs font-medium text-muted-foreground">
                    Start immediately with a ready layout
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {QUICK_STARTERS.map((starter) => {
                      const isPending = quickCreating === starter.template;
                      return (
                        <Button
                          key={starter.template}
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={quickCreating !== null}
                          onClick={() =>
                            void handleQuickCreate(
                              starter.template,
                              starter.profileName
                            )
                          }
                          className="h-9 justify-center"
                        >
                          <Gamepad2 className="size-4 text-muted-foreground" strokeWidth={1.6} />
                          <span>{isPending ? "Creating..." : starter.label}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </section>
            ) : filteredProfiles.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-[16px] border border-border bg-card px-6 py-14 text-center">
                <p className="text-sm font-medium text-foreground">
                  No profiles match &ldquo;{searchQuery}&rdquo;
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Try searching by profile name, device model, or screen pixel width.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSearchQuery("")}
                  className="mt-4"
                >
                  Clear search filter
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                {filteredProfiles.map((profile) => {
                  const oriented = getOrientedDimensions(
                    profile.device,
                    profile.orientation
                  );
                  const deviceTitle = formatDeviceTitle(
                    profile.device.brand,
                    profile.device.model
                  );
                  const isRenaming = renamingId === profile.id;
                  const isConfirmingDelete = confirmDeleteId === profile.id;
                  const isBusy = busyCardId === profile.id;

                  return (
                    <article
                      key={profile.id}
                      className={cn(
                        "flex flex-col overflow-hidden rounded-[12px] border border-border bg-card transition-[border-color,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-hairline-strong",
                        isBusy && "opacity-70"
                      )}
                    >
                      {/* Top Recessed Preview Stage */}
                      <Link
                        href={`/console/${profile.id}`}
                        aria-label={`Open ${profile.name} in workbench`}
                        className="group relative flex h-[168px] items-center justify-center border-b border-border bg-deep px-6"
                      >
                        <DeviceThumbnail
                          device={profile.device}
                          orientation={profile.orientation}
                          width={236}
                          height={132}
                          widgets={profile.widgets}
                          className="transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.02]"
                        />
                      </Link>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-5">
                        {isRenaming ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              void commitRename(profile.id);
                            }}
                            className="flex h-7 items-center gap-1.5"
                          >
                            <input
                              type="text"
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Escape") cancelRename();
                              }}
                              autoFocus
                              disabled={renameSaving}
                              aria-label="New profile name"
                              className="h-7 min-w-0 flex-1 rounded-[6px] border border-primary bg-well px-2.5 text-sm font-medium text-foreground outline-none"
                            />
                            <Button
                              type="submit"
                              variant="default"
                              size="icon-sm"
                              disabled={renameSaving}
                              aria-label="Save profile name"
                              className="size-7"
                            >
                              <Check className="size-4" strokeWidth={1.5} />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-sm"
                              disabled={renameSaving}
                              onClick={cancelRename}
                              aria-label="Cancel rename"
                              className="size-7"
                            >
                              <X className="size-4" strokeWidth={1.5} />
                            </Button>
                          </form>
                        ) : (
                          <div className="flex min-h-7 items-center justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <h2 className="min-w-0 truncate text-base leading-6 font-medium tracking-[-0.01em] text-foreground">
                                <Link
                                  href={`/console/${profile.id}`}
                                  className="transition-colors duration-150 hover:text-primary focus-visible:underline focus-visible:outline-none"
                                >
                                  {profile.name}
                                </Link>
                              </h2>

                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => startRename(profile)}
                                    aria-label={`Rename ${profile.name}`}
                                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-[6px] text-text-tertiary transition-colors duration-150 hover:bg-well hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-45"
                                  >
                                    <Pencil className="size-3.5" strokeWidth={1.5} />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" sideOffset={6}>
                                  Rename
                                </TooltipContent>
                              </Tooltip>
                            </div>

                            <span className="shrink-0 text-xs text-text-tertiary tabular">
                              {profile.widgets.length}{" "}
                              {profile.widgets.length === 1 ? "widget" : "widgets"}
                            </span>
                          </div>
                        )}

                        <div className="mt-3 flex items-center justify-between gap-3 text-xs">
                          <span className="truncate text-muted-foreground">
                            {deviceTitle}
                          </span>
                          <span className="shrink-0 font-mono text-text-tertiary tabular">
                            {oriented.widthPx} × {oriented.heightPx}
                          </span>
                        </div>

                        <div className="mt-2 text-xs text-text-tertiary">
                          {formatUpdatedTimestamp(profile.updatedAt)}
                        </div>

                        {/* Unified Action Bar */}
                        <div className="mt-auto pt-4">
                          <div className="border-t border-border pt-4">
                            {isConfirmingDelete ? (
                              <div className="flex h-8 items-center justify-between gap-2">
                                <span className="truncate text-xs font-medium text-foreground">
                                  Delete this profile?
                                </span>
                                <div className="flex shrink-0 items-center gap-1.5">
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="h-8 px-2.5 text-xs"
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="default"
                                    size="sm"
                                    disabled={isBusy}
                                    onClick={() => void handleDelete(profile.id)}
                                    className="h-8 bg-destructive px-2.5 text-xs text-white hover:opacity-90"
                                  >
                                    Delete
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex h-8 items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Button
                                    asChild
                                    variant="default"
                                    size="sm"
                                    className="px-3.5"
                                  >
                                    <Link href={`/console/${profile.id}`}>
                                      Open workbench
                                    </Link>
                                  </Button>

                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon-sm"
                                        onClick={() => setConnectProfile(profile)}
                                        aria-label={`Connect phone to ${profile.name}`}
                                      >
                                        <QrCode className="size-4" strokeWidth={1.5} />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" sideOffset={6}>
                                      Connect phone
                                    </TooltipContent>
                                  </Tooltip>
                                </div>

                                <div className="flex items-center gap-1">
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        disabled={isBusy}
                                        onClick={() => void handleDuplicate(profile.id)}
                                        aria-label={`Duplicate ${profile.name}`}
                                      >
                                        <CopyPlus className="size-4" strokeWidth={1.5} />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" sideOffset={6}>
                                      Duplicate
                                    </TooltipContent>
                                  </Tooltip>

                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon-sm"
                                        disabled={isBusy}
                                        onClick={() => {
                                          cancelRename();
                                          setConfirmDeleteId(profile.id);
                                        }}
                                        aria-label={`Delete ${profile.name}`}
                                        className="hover:text-destructive"
                                      >
                                        <Trash2 className="size-4" strokeWidth={1.5} />
                                      </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="top" sideOffset={6}>
                                      Delete
                                    </TooltipContent>
                                  </Tooltip>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </main>

          <CreateProfileModal
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            onCreated={handleProfileCreated}
          />

          {connectProfile && (
            <ConnectPhoneModal
              open={connectProfile !== null}
              onClose={() => setConnectProfile(null)}
              profile={connectProfile}
              onUpdateRoomCode={(code) =>
                void handleUpdateRoomCode(connectProfile.id, code)
              }
            />
          )}
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}
