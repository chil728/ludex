"use client";

import * as React from "react";
import Link from "next/link";
import { motion, MotionConfig } from "motion/react";
import {
  Check,
  Grid3X3,
  PanelLeft,
  PanelRight,
  Pencil,
  Redo2,
  RotateCw,
  Save,
  Smartphone,
  Undo2,
} from "lucide-react";
import { BridgeControl } from "@/components/console/bridge-control";
import { ConnectPhoneModal } from "@/components/console/connect-phone-modal";
import { WorkbenchCanvas } from "@/components/console/workbench-canvas";
import {
  WorkbenchContextMenu,
  type AlignmentAction,
  type ContextMenuState,
} from "@/components/console/workbench-context-menu";
import {
  WorkbenchInspector,
  type InspectorTab,
} from "@/components/console/workbench-inspector";
import {
  WIDGET_PALETTE,
  WorkbenchSidebar,
  createWidgetFromTemplate,
  type ActivePaletteDrag,
  type SidebarViewMode,
  type WidgetPaletteTemplate,
} from "@/components/console/workbench-sidebar";
import { Button } from "@/components/ui/button";
import { MaterialIcon } from "@/components/ui/material-icon";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  getOrientedDimensions,
  type DeckProfile,
  type DeckWidget,
  type DeckWidgetConfig,
} from "@/lib/profile-types";
import { useHostRoom } from "@/lib/use-host-room";
import { cn } from "@/lib/utils";

const MAX_HISTORY = 40;

const LEFT_SIDEBAR_MIN = 220;
const LEFT_SIDEBAR_MAX = 380;
const LEFT_SIDEBAR_DEFAULT = 268;

const RIGHT_SIDEBAR_MIN = 268;
const RIGHT_SIDEBAR_MAX = 420;
const RIGHT_SIDEBAR_DEFAULT = 308;

const LAYOUT_STORAGE_KEY = "ludex.workbench.layout.v1";

interface PersistedLayoutState {
  leftOpen: boolean;
  rightOpen: boolean;
  leftWidth: number;
  rightWidth: number;
  sidebarView: SidebarViewMode;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function cloneProfile(profile: DeckProfile): DeckProfile {
  return {
    ...profile,
    device: { ...profile.device },
    widgets: profile.widgets.map((w) => ({
      ...w,
      config: { ...w.config },
    })),
  };
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return false;
}

function makeWidgetId(): string {
  return `w_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function WorkbenchSkeleton() {
  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border bg-card px-4">
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-[8px] bg-well" />
          <div className="h-4 w-36 rounded-[4px] bg-well" />
          <div className="h-4 w-px bg-border" />
          <div className="h-3.5 w-44 rounded-[4px] bg-well" />
        </div>
        <div className="h-8 w-36 rounded-[8px] bg-well" />
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded-[8px] bg-well" />
          <div className="h-8 w-24 rounded-[8px] bg-well" />
        </div>
      </header>
      <div className="flex flex-1 overflow-hidden">
        <div className="w-[268px] shrink-0 space-y-3 border-r border-border bg-card p-4">
          <div className="h-8 w-full rounded-[8px] bg-well" />
          <div className="h-10 w-full rounded-[8px] bg-well" />
          <div className="h-10 w-full rounded-[8px] bg-well" />
          <div className="h-10 w-full rounded-[8px] bg-well" />
          <div className="h-10 w-full rounded-[8px] bg-well" />
        </div>
        <div className="flex flex-1 items-center justify-center bg-deep p-10">
          <div className="h-[340px] w-[660px] max-w-full rounded-[36px] border border-border bg-card/50" />
        </div>
        <div className="w-[308px] shrink-0 space-y-4 border-l border-border bg-card p-5">
          <div className="h-8 w-full rounded-[8px] bg-well" />
          <div className="h-28 w-full rounded-[10px] bg-well" />
          <div className="h-9 w-full rounded-[8px] bg-well" />
          <div className="h-20 w-full rounded-[8px] bg-well" />
        </div>
      </div>
    </div>
  );
}

function SidebarResizeHandle({
  side,
  active,
  onPointerDown,
  onDoubleClick,
}: {
  side: "left" | "right";
  active: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick: () => void;
}) {
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={
        side === "left"
          ? "Resize controls sidebar"
          : "Resize inspector sidebar"
      }
      title="Drag to resize or double-click to reset"
      onPointerDown={onPointerDown}
      onDoubleClick={onDoubleClick}
      className={cn(
        "group relative z-30 w-1.5 shrink-0 cursor-col-resize select-none touch-none transition-colors duration-150",
        side === "left" ? "-ml-[3px] -mr-[3px]" : "-ml-[3px] -mr-[3px]"
      )}
    >
      <div
        className={cn(
          "mx-auto h-full w-px transition-[background-color,width] duration-150",
          active
            ? "w-[2px] bg-primary"
            : "bg-border group-hover:w-[2px] group-hover:bg-primary/80"
        )}
      />
    </div>
  );
}

export interface DeckWorkbenchProps {
  profileId: string;
}

export function DeckWorkbench({ profileId }: DeckWorkbenchProps) {
  const [profile, setProfile] = React.useState<DeckProfile | null>(null);
  const [loadState, setLoadState] = React.useState<
    "loading" | "ready" | "not-found" | "error"
  >("loading");
  const [loadError, setLoadError] = React.useState<string>("");

  const [mode, setMode] = React.useState<"edit" | "test">("edit");
  const [selectedWidgetIds, setSelectedWidgetIds] = React.useState<string[]>(
    []
  );
  const [clipboard, setClipboard] = React.useState<DeckWidget[]>([]);
  const [contextMenu, setContextMenu] = React.useState<ContextMenuState | null>(
    null
  );
  const [activePaletteDrag, setActivePaletteDrag] =
    React.useState<ActivePaletteDrag | null>(null);
  const [fitViewSignal, setFitViewSignal] = React.useState(0);
  const [lastTestEvent, setLastTestEvent] = React.useState<string>("Idle");

  // Sidebar layout state (toggleable + width-resizable + view mode)
  const [leftOpen, setLeftOpen] = React.useState(true);
  const [rightOpen, setRightOpen] = React.useState(true);
  const [leftWidth, setLeftWidth] = React.useState(LEFT_SIDEBAR_DEFAULT);
  const [rightWidth, setRightWidth] = React.useState(RIGHT_SIDEBAR_DEFAULT);
  const [sidebarView, setSidebarView] = React.useState<SidebarViewMode>("list");
  const [inspectorTab, setInspectorTab] =
    React.useState<InspectorTab>("customize");
  const [resizingSide, setResizingSide] = React.useState<
    "left" | "right" | null
  >(null);
  const [layoutHydrated, setLayoutHydrated] = React.useState(false);

  const [past, setPast] = React.useState<DeckProfile[]>([]);
  const [future, setFuture] = React.useState<DeckProfile[]>([]);
  const [isDirty, setIsDirty] = React.useState(false);
  const [saveStatus, setSaveStatus] = React.useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [connectOpen, setConnectOpen] = React.useState(false);

  const {
    presence: hostPresence,
    connectedCount: pairedPhones,
    sendHaptic,
    pushProfile,
  } = useHostRoom({
    roomCode: profile?.roomCode,
    profile,
    enabled: loadState === "ready" && profile !== null,
    onInputLabel: setLastTestEvent,
  });

  const [isEditingName, setIsEditingName] = React.useState(false);
  const [draftName, setDraftName] = React.useState("");
  const nameInputRef = React.useRef<HTMLInputElement | null>(null);

  const [theme, setTheme] = React.useState<"dark" | "light">("dark");

  const profileRef = React.useRef<DeckProfile | null>(null);
  const pendingSnapshotRef = React.useRef<DeckProfile | null>(null);
  const saveTimerRef = React.useRef<number | null>(null);
  const resizeDragRef = React.useRef<{
    side: "left" | "right";
    pointerId: number;
    startX: number;
    startWidth: number;
  } | null>(null);

  React.useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  React.useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setTheme(isDark ? "dark" : "light");
  }, []);

  // Hydrate persisted sidebar preferences
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedLayoutState>;
        if (typeof parsed.leftOpen === "boolean") setLeftOpen(parsed.leftOpen);
        if (typeof parsed.rightOpen === "boolean")
          setRightOpen(parsed.rightOpen);
        if (typeof parsed.leftWidth === "number") {
          setLeftWidth(
            clamp(parsed.leftWidth, LEFT_SIDEBAR_MIN, LEFT_SIDEBAR_MAX)
          );
        }
        if (typeof parsed.rightWidth === "number") {
          setRightWidth(
            clamp(parsed.rightWidth, RIGHT_SIDEBAR_MIN, RIGHT_SIDEBAR_MAX)
          );
        }
        if (parsed.sidebarView === "list" || parsed.sidebarView === "item") {
          setSidebarView(parsed.sidebarView);
        }
      }
    } catch {
      // Ignore storage access errors
    } finally {
      setLayoutHydrated(true);
    }
  }, []);

  // Persist sidebar preferences
  React.useEffect(() => {
    if (!layoutHydrated) return;
    try {
      const state: PersistedLayoutState = {
        leftOpen,
        rightOpen,
        leftWidth,
        rightWidth,
        sidebarView,
      };
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage access errors
    }
  }, [layoutHydrated, leftOpen, rightOpen, leftWidth, rightWidth, sidebarView]);

  const isPaletteDragging = activePaletteDrag !== null;
  const handleEndPaletteDrag = React.useCallback(() => {
    setActivePaletteDrag(null);
  }, []);

  // Global pointer tracking for component-only palette dragging
  React.useEffect(() => {
    if (!isPaletteDragging) return;

    const handleMove = (e: PointerEvent) => {
      setActivePaletteDrag((prev) =>
        prev
          ? {
              ...prev,
              clientX: e.clientX,
              clientY: e.clientY,
              altKey: e.altKey,
            }
          : null
      );
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActivePaletteDrag(null);
      }
    };

    document.body.style.cursor = "grabbing";
    document.body.style.userSelect = "none";

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isPaletteDragging]);

  // Global pointer handlers for smooth 1:1 sidebar resizing
  React.useEffect(() => {
    if (!resizingSide) return;

    const handlePointerMove = (e: PointerEvent) => {
      const drag = resizeDragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const dx = e.clientX - drag.startX;
      if (drag.side === "left") {
        setLeftWidth(
          clamp(drag.startWidth + dx, LEFT_SIDEBAR_MIN, LEFT_SIDEBAR_MAX)
        );
      } else {
        setRightWidth(
          clamp(drag.startWidth - dx, RIGHT_SIDEBAR_MIN, RIGHT_SIDEBAR_MAX)
        );
      }
    };

    const handlePointerUp = () => {
      resizeDragRef.current = null;
      setResizingSide(null);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [resizingSide]);

  const startSidebarResize = (
    side: "left" | "right",
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.preventDefault();
    resizeDragRef.current = {
      side,
      pointerId: e.pointerId,
      startX: e.clientX,
      startWidth: side === "left" ? leftWidth : rightWidth,
    };
    setResizingSide(side);
  };

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  /* Fetch profile from local JSON API */
  React.useEffect(() => {
    let active = true;
    setLoadState("loading");
    setLoadError("");

    fetch(`/api/profiles/${encodeURIComponent(profileId)}`, {
      cache: "no-store",
    })
      .then(async (res) => {
        if (!active) return;
        if (res.status === 404) {
          setLoadState("not-found");
          return;
        }
        if (!res.ok) {
          const text = await res.text().catch(() => "");
          throw new Error(text || `Failed to load profile (${res.status})`);
        }
        const data = (await res.json()) as
          | DeckProfile
          | { profile?: DeckProfile };
        const loaded =
          "profile" in data && data.profile
            ? data.profile
            : (data as DeckProfile);
        if (!loaded || !loaded.id) {
          setLoadState("not-found");
          return;
        }
        setProfile(loaded);
        setDraftName(loaded.name);
        setPast([]);
        setFuture([]);
        setIsDirty(false);
        setSaveStatus("idle");
        setSelectedWidgetIds([]);
        setLoadState("ready");
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof Error ? err.message : "Could not load deck profile."
        );
        setLoadState("error");
      });

    return () => {
      active = false;
    };
  }, [profileId]);

  React.useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const pushSnapshot = React.useCallback((snapshot: DeckProfile) => {
    setPast((prev) => [
      ...prev.slice(-(MAX_HISTORY - 1)),
      cloneProfile(snapshot),
    ]);
    setFuture([]);
  }, []);

  const commitPendingHistory = React.useCallback(() => {
    if (pendingSnapshotRef.current) {
      pushSnapshot(pendingSnapshotRef.current);
      pendingSnapshotRef.current = null;
    }
  }, [pushSnapshot]);

  const mutateProfile = React.useCallback(
    (
      updater: (current: DeckProfile) => DeckProfile,
      recordHistory: boolean
    ) => {
      setProfile((current) => {
        if (!current) return current;
        if (recordHistory) {
          const baseSnapshot = pendingSnapshotRef.current ?? current;
          pendingSnapshotRef.current = null;
          pushSnapshot(baseSnapshot);
        } else if (!pendingSnapshotRef.current) {
          pendingSnapshotRef.current = cloneProfile(current);
        }
        return updater(current);
      });
      setIsDirty(true);
      setSaveStatus((s) => (s === "saved" ? "idle" : s));
    },
    [pushSnapshot]
  );

  const handleUndo = React.useCallback(() => {
    commitPendingHistory();
    setPast((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      const current = profileRef.current;
      if (current) {
        setFuture((f) => [
          cloneProfile(current),
          ...f.slice(0, MAX_HISTORY - 1),
        ]);
      }
      setProfile(cloneProfile(previous));
      setDraftName(previous.name);
      setIsDirty(true);
      setSaveStatus("idle");
      setSelectedWidgetIds((ids) =>
        ids.filter((id) => previous.widgets.some((w) => w.id === id))
      );
      return prev.slice(0, -1);
    });
  }, [commitPendingHistory]);

  const handleRedo = React.useCallback(() => {
    commitPendingHistory();
    setFuture((prev) => {
      if (prev.length === 0) return prev;
      const nextState = prev[0];
      const current = profileRef.current;
      if (current) {
        setPast((p) => [
          ...p.slice(-(MAX_HISTORY - 1)),
          cloneProfile(current),
        ]);
      }
      setProfile(cloneProfile(nextState));
      setDraftName(nextState.name);
      setIsDirty(true);
      setSaveStatus("idle");
      setSelectedWidgetIds((ids) =>
        ids.filter((id) => nextState.widgets.some((w) => w.id === id))
      );
      return prev.slice(1);
    });
  }, [commitPendingHistory]);

  const handleSave = React.useCallback(
    async (overrideProfile?: DeckProfile) => {
      const target = overrideProfile ?? profileRef.current;
      if (!target) return;

      commitPendingHistory();
      setSaveStatus("saving");
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }

      try {
        const res = await fetch(
          `/api/profiles/${encodeURIComponent(profileId)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: target.name,
              description: target.description,
              device: target.device,
              orientation: target.orientation,
              canvasBackground: target.canvasBackground,
              accentColor: target.accentColor,
              gridSnap: target.gridSnap,
              safeAreaVisible: target.safeAreaVisible,
              roomCode: target.roomCode,
              widgets: target.widgets,
            }),
          }
        );

        if (!res.ok) {
          throw new Error(`Save failed (${res.status})`);
        }

        const data = (await res.json()) as
          | DeckProfile
          | { profile?: DeckProfile };
        const saved =
          "profile" in data && data.profile
            ? data.profile
            : (data as DeckProfile);
        if (saved && saved.updatedAt) {
          setProfile((curr) =>
            curr ? { ...curr, updatedAt: saved.updatedAt } : curr
          );
          pushProfile(saved);
        } else {
          pushProfile(target);
        }

        setIsDirty(false);
        setSaveStatus("saved");
        saveTimerRef.current = window.setTimeout(() => {
          setSaveStatus("idle");
        }, 2200);
      } catch {
        setSaveStatus("error");
      }
    },
    [commitPendingHistory, profileId, pushProfile]
  );

  const handleDropTemplate = React.useCallback(
    (template: WidgetPaletteTemplate, x: number, y: number) => {
      const current = profileRef.current;
      if (!current) return;
      const created = createWidgetFromTemplate(
        template,
        x,
        y,
        current.accentColor
      );
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: [...curr.widgets, created],
        }),
        true
      );
      setMode("edit");
      setSelectedWidgetIds([created.id]);
    },
    [mutateProfile]
  );

  const handleAddWidgetToCenter = React.useCallback(
    (template: WidgetPaletteTemplate) => {
      const current = profileRef.current;
      if (!current) return;
      let x = 50;
      let y = 50;
      let attempts = 0;
      while (
        attempts < 8 &&
        current.widgets.some(
          (w) => Math.abs(w.x - x) < 3 && Math.abs(w.y - y) < 3
        )
      ) {
        x = Math.min(88, 50 + (attempts + 1) * 4);
        y = Math.min(86, 50 + (attempts + 1) * 4);
        attempts += 1;
      }
      handleDropTemplate(template, x, y);
    },
    [handleDropTemplate]
  );

  const handleUpdateWidget = React.useCallback(
    (id: string, patch: Partial<DeckWidget>, recordHistory = false) => {
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.map((w) =>
            w.id === id ? { ...w, ...patch } : w
          ),
        }),
        recordHistory
      );
    },
    [mutateProfile]
  );

  const handleBatchUpdateWidgets = React.useCallback(
    (
      updates: Array<{ id: string; patch: Partial<DeckWidget> }>,
      recordHistory = false
    ) => {
      if (updates.length === 0) return;
      const map = new Map(updates.map((u) => [u.id, u.patch]));
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.map((w) => {
            const patch = map.get(w.id);
            return patch ? { ...w, ...patch } : w;
          }),
        }),
        recordHistory
      );
    },
    [mutateProfile]
  );

  const handleUpdateWidgetConfig = React.useCallback(
    (
      id: string,
      configPatch: Partial<DeckWidgetConfig>,
      recordHistory = false
    ) => {
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.map((w) =>
            w.id === id
              ? { ...w, config: { ...w.config, ...configPatch } }
              : w
          ),
        }),
        recordHistory
      );
    },
    [mutateProfile]
  );

  const handleDuplicateWidgets = React.useCallback(
    (ids: string[], offset: { x: number; y: number } = { x: 4, y: 4 }) => {
      const current = profileRef.current;
      if (!current || ids.length === 0) return [];
      const idSet = new Set(ids);
      const sources = current.widgets.filter((w) => idSet.has(w.id));
      if (sources.length === 0) return [];

      const copies: DeckWidget[] = sources.map((source) => ({
        ...source,
        id: makeWidgetId(),
        label:
          offset.x === 0 && offset.y === 0
            ? source.label
            : `${source.label} Copy`,
        x: Math.max(4, Math.min(96, Math.round(source.x + offset.x))),
        y: Math.max(4, Math.min(96, Math.round(source.y + offset.y))),
        locked: false,
        config: { ...source.config },
      }));

      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: [...curr.widgets, ...copies],
        }),
        true
      );
      setMode("edit");
      setSelectedWidgetIds(copies.map((c) => c.id));
      return copies;
    },
    [mutateProfile]
  );

  const handleCopyWidgets = React.useCallback((ids: string[]) => {
    const current = profileRef.current;
    if (!current || ids.length === 0) return;
    const idSet = new Set(ids);
    const copied = current.widgets
      .filter((w) => idSet.has(w.id))
      .map((w) => ({ ...w, config: { ...w.config } }));
    if (copied.length > 0) {
      setClipboard(copied);
    }
  }, []);

  const handlePasteWidgets = React.useCallback(
    (at?: { x: number; y: number }) => {
      if (clipboard.length === 0) return;
      const avgX =
        clipboard.reduce((sum, w) => sum + w.x, 0) / clipboard.length;
      const avgY =
        clipboard.reduce((sum, w) => sum + w.y, 0) / clipboard.length;

      const pasted: DeckWidget[] = clipboard.map((item) => {
        const nextX = at ? at.x + (item.x - avgX) : item.x + 4;
        const nextY = at ? at.y + (item.y - avgY) : item.y + 4;
        return {
          ...item,
          id: makeWidgetId(),
          x: Math.max(4, Math.min(96, Math.round(nextX))),
          y: Math.max(4, Math.min(96, Math.round(nextY))),
          locked: false,
          hidden: false,
          config: { ...item.config },
        };
      });

      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: [...curr.widgets, ...pasted],
        }),
        true
      );
      setMode("edit");
      setSelectedWidgetIds(pasted.map((w) => w.id));
    },
    [clipboard, mutateProfile]
  );

  const handleDeleteWidgets = React.useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.filter((w) => !idSet.has(w.id)),
        }),
        true
      );
      setSelectedWidgetIds((prev) => prev.filter((id) => !idSet.has(id)));
    },
    [mutateProfile]
  );

  const handleMirrorWidgets = React.useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.map((w) => {
            if (!idSet.has(w.id) || w.locked) return w;
            const nextConfig: DeckWidgetConfig = { ...w.config };
            if (nextConfig.side === "L") nextConfig.side = "R";
            else if (nextConfig.side === "R") nextConfig.side = "L";
            if (nextConfig.contour === "left") nextConfig.contour = "right";
            else if (nextConfig.contour === "right") nextConfig.contour = "left";
            if (nextConfig.triggerId === "L2") nextConfig.triggerId = "R2";
            else if (nextConfig.triggerId === "R2") nextConfig.triggerId = "L2";
            if (nextConfig.bumperId === "L1") nextConfig.bumperId = "R1";
            else if (nextConfig.bumperId === "R1") nextConfig.bumperId = "L1";
            return {
              ...w,
              x: Math.max(4, Math.min(96, Math.round((100 - w.x) * 10) / 10)),
              config: nextConfig,
            };
          }),
        }),
        true
      );
    },
    [mutateProfile]
  );

  const handleAlignWidgets = React.useCallback(
    (alignment: AlignmentAction) => {
      const current = profileRef.current;
      if (!current || selectedWidgetIds.length === 0) return;
      const idSet = new Set(selectedWidgetIds);
      const targets = current.widgets.filter(
        (w) => idSet.has(w.id) && !w.locked
      );
      if (targets.length === 0) return;

      if (targets.length === 1) {
        const t = targets[0];
        const patch: Partial<DeckWidget> = {};
        if (alignment === "left") patch.x = 12;
        if (alignment === "center-x") patch.x = 50;
        if (alignment === "right") patch.x = 88;
        if (alignment === "top") patch.y = 14;
        if (alignment === "center-y") patch.y = 50;
        if (alignment === "bottom") patch.y = 86;
        handleUpdateWidget(t.id, patch, true);
        return;
      }

      const xs = targets.map((t) => t.x);
      const ys = targets.map((t) => t.y);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const avgX = Math.round(((minX + maxX) / 2) * 10) / 10;
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const avgY = Math.round(((minY + maxY) / 2) * 10) / 10;

      const updates = targets.map((t) => {
        const patch: Partial<DeckWidget> = {};
        if (alignment === "left") patch.x = minX;
        if (alignment === "center-x") patch.x = avgX;
        if (alignment === "right") patch.x = maxX;
        if (alignment === "top") patch.y = minY;
        if (alignment === "center-y") patch.y = avgY;
        if (alignment === "bottom") patch.y = maxY;
        return { id: t.id, patch };
      });
      handleBatchUpdateWidgets(updates, true);
    },
    [selectedWidgetIds, handleUpdateWidget, handleBatchUpdateWidgets]
  );

  const handleReorderWidgets = React.useCallback(
    (ids: string[], position: "front" | "back") => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      mutateProfile((curr) => {
        const selected = curr.widgets.filter((w) => idSet.has(w.id));
        const rest = curr.widgets.filter((w) => !idSet.has(w.id));
        return {
          ...curr,
          widgets:
            position === "front" ? [...rest, ...selected] : [...selected, ...rest],
        };
      }, true);
    },
    [mutateProfile]
  );

  const handleToggleLockWidgets = React.useCallback(
    (ids: string[]) => {
      const current = profileRef.current;
      if (!current || ids.length === 0) return;
      const idSet = new Set(ids);
      const targets = current.widgets.filter((w) => idSet.has(w.id));
      const nextLocked = !targets.every((w) => Boolean(w.locked));
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.map((w) =>
            idSet.has(w.id) ? { ...w, locked: nextLocked } : w
          ),
        }),
        true
      );
    },
    [mutateProfile]
  );

  const handleToggleHiddenWidgets = React.useCallback(
    (ids: string[]) => {
      const current = profileRef.current;
      if (!current || ids.length === 0) return;
      const idSet = new Set(ids);
      const targets = current.widgets.filter((w) => idSet.has(w.id));
      const nextHidden = !targets.every((w) => Boolean(w.hidden));
      mutateProfile(
        (curr) => ({
          ...curr,
          widgets: curr.widgets.map((w) =>
            idSet.has(w.id) ? { ...w, hidden: nextHidden } : w
          ),
        }),
        true
      );
    },
    [mutateProfile]
  );

  const handleResetWidgetSize = React.useCallback(
    (id: string) => {
      const current = profileRef.current;
      const widget = current?.widgets.find((w) => w.id === id);
      if (!widget) return;
      const tpl = WIDGET_PALETTE.find((item) => item.type === widget.type);
      if (!tpl) return;
      handleUpdateWidget(
        id,
        {
          size: tpl.size,
          ...(tpl.width !== undefined ? { width: tpl.width } : {}),
          ...(tpl.height !== undefined ? { height: tpl.height } : {}),
        },
        true
      );
    },
    [handleUpdateWidget]
  );

  const handleUpdateProfile = React.useCallback(
    (patch: Partial<DeckProfile>, recordHistory = true) => {
      mutateProfile((curr) => ({ ...curr, ...patch }), recordHistory);
    },
    [mutateProfile]
  );

  const handleApplyAccentToAll = React.useCallback(
    (color: string) => {
      mutateProfile(
        (curr) => ({
          ...curr,
          accentColor: color,
          widgets: curr.widgets.map((w) => ({ ...w, color })),
        }),
        true
      );
    },
    [mutateProfile]
  );

  const handleClearAllWidgets = React.useCallback(() => {
    mutateProfile(
      (curr) => ({
        ...curr,
        widgets: [],
      }),
      true
    );
    setSelectedWidgetIds([]);
  }, [mutateProfile]);

  const handleUpdateRoomCode = React.useCallback(
    (code: string) => {
      const current = profileRef.current;
      if (!current || current.roomCode === code) return;
      const nextProfile: DeckProfile = { ...current, roomCode: code };
      setProfile(nextProfile);
      void handleSave(nextProfile);
    },
    [handleSave]
  );

  const beginNameEdit = () => {
    if (!profile) return;
    setDraftName(profile.name);
    setIsEditingName(true);
    window.requestAnimationFrame(() => {
      nameInputRef.current?.focus();
      nameInputRef.current?.select();
    });
  };

  const commitNameEdit = () => {
    setIsEditingName(false);
    if (!profile) return;
    const trimmed = draftName.trim();
    if (!trimmed) {
      setDraftName(profile.name);
      return;
    }
    if (trimmed !== profile.name) {
      handleUpdateProfile({ name: trimmed }, true);
    }
  };

  /* Global keyboard shortcuts */
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const keyLower = e.key.toLowerCase();

      if (mod && keyLower === "s") {
        e.preventDefault();
        void handleSave();
        return;
      }

      if (isEditableTarget(e.target)) return;

      if (mod && keyLower === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if (mod && keyLower === "y") {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (mod && e.key === "\\") {
        e.preventDefault();
        setLeftOpen((prev) => !prev);
        return;
      }

      if (e.key === "0" && !mod) {
        e.preventDefault();
        setFitViewSignal((n) => n + 1);
        return;
      }

      if (e.key === "Escape") {
        setContextMenu(null);
        setSelectedWidgetIds([]);
        return;
      }

      if (mode !== "edit") return;

      if (mod && keyLower === "a") {
        e.preventDefault();
        const current = profileRef.current;
        if (current) {
          setSelectedWidgetIds(
            current.widgets.filter((w) => !w.hidden).map((w) => w.id)
          );
        }
        return;
      }

      if (mod && keyLower === "v") {
        if (clipboard.length > 0) {
          e.preventDefault();
          handlePasteWidgets();
        }
        return;
      }

      if (selectedWidgetIds.length === 0) return;

      if (mod && keyLower === "c") {
        e.preventDefault();
        handleCopyWidgets(selectedWidgetIds);
        return;
      }

      if (mod && keyLower === "d") {
        e.preventDefault();
        handleDuplicateWidgets(selectedWidgetIds);
        return;
      }

      if (mod && keyLower === "l") {
        e.preventDefault();
        handleToggleLockWidgets(selectedWidgetIds);
        return;
      }

      if (keyLower === "m" && !mod) {
        e.preventDefault();
        handleMirrorWidgets(selectedWidgetIds);
        return;
      }

      if (e.key === "]" && !mod) {
        e.preventDefault();
        handleReorderWidgets(selectedWidgetIds, "front");
        return;
      }

      if (e.key === "[" && !mod) {
        e.preventDefault();
        handleReorderWidgets(selectedWidgetIds, "back");
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        handleDeleteWidgets(selectedWidgetIds);
        return;
      }

      const step = e.shiftKey ? 4 : 1;
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        e.preventDefault();
        const current = profileRef.current;
        if (!current) return;
        const idSet = new Set(selectedWidgetIds);
        const dx =
          e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy =
          e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;

        const updates = current.widgets
          .filter((w) => idSet.has(w.id) && !w.locked)
          .map((target) => ({
            id: target.id,
            patch: {
              x: Math.max(4, Math.min(96, Math.round(target.x + dx))),
              y: Math.max(4, Math.min(96, Math.round(target.y + dy))),
            },
          }));
        if (updates.length > 0) {
          handleBatchUpdateWidgets(updates, true);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    mode,
    selectedWidgetIds,
    clipboard.length,
    handleSave,
    handleUndo,
    handleRedo,
    handleCopyWidgets,
    handlePasteWidgets,
    handleDuplicateWidgets,
    handleToggleLockWidgets,
    handleMirrorWidgets,
    handleReorderWidgets,
    handleDeleteWidgets,
    handleBatchUpdateWidgets,
  ]);

  if (loadState === "loading") {
    return <WorkbenchSkeleton />;
  }

  if (loadState === "not-found" || loadState === "error" || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
        <div className="max-w-md space-y-4 rounded-[12px] border border-border bg-card p-6">
          <h1 className="text-lg font-medium text-foreground">
            {loadState === "not-found"
              ? "Deck profile not found"
              : "Could not open deck profile"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {loadState === "not-found"
              ? `No saved layout matches identifier "${profileId}" in your local profiles folder.`
              : loadError ||
                "An error occurred while reading this profile from local storage."}
          </p>
          <div className="pt-1">
            <Button asChild variant="default">
              <Link href="/console">Return to console</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const oriented = getOrientedDimensions(profile.device, profile.orientation);
  const selectedWidgets = profile.widgets.filter((w) =>
    selectedWidgetIds.includes(w.id)
  );

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={200}>
        <div className="flex h-screen w-screen flex-col overflow-hidden bg-background text-foreground">
          {/* Top Workbench Header Bar */}
          <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-3 sm:px-4">
            {/* Left: Back, Left Sidebar Toggle, Profile Name, Device Spec */}
            <div className="flex min-w-0 items-center gap-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Back to console"
                  >
                    <Link href="/console">
                      <MaterialIcon name="arrow-back" size={18} />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Back to saved decks</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant={leftOpen ? "secondary" : "ghost"}
                    size="icon-sm"
                    aria-pressed={leftOpen}
                    onClick={() => setLeftOpen((prev) => !prev)}
                    aria-label={
                      leftOpen ? "Hide controls sidebar" : "Show controls sidebar"
                    }
                  >
                    <PanelLeft className="size-4" strokeWidth={1.5} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {leftOpen ? "Hide controls panel" : "Show controls panel"}
                </TooltipContent>
              </Tooltip>

              <span className="h-4 w-px shrink-0 bg-border" aria-hidden="true" />

              {isEditingName ? (
                <input
                  ref={nameInputRef}
                  type="text"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={commitNameEdit}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitNameEdit();
                    } else if (e.key === "Escape") {
                      setDraftName(profile.name);
                      setIsEditingName(false);
                    }
                  }}
                  aria-label="Rename deck profile"
                  className="h-8 w-[196px] rounded-[6px] border border-hairline-strong bg-well px-2.5 text-sm font-medium text-foreground outline-none focus:ring-2 focus:ring-ring"
                />
              ) : (
                <button
                  type="button"
                  onClick={beginNameEdit}
                  aria-label="Rename deck profile"
                  className="group inline-flex max-w-[200px] items-center gap-1.5 rounded-[6px] px-2 py-1 text-left transition-colors hover:bg-well"
                >
                  <span className="truncate text-sm font-medium text-foreground">
                    {profile.name}
                  </span>
                  <Pencil
                    className="size-3 shrink-0 text-text-tertiary opacity-70 transition-opacity group-hover:opacity-100"
                    strokeWidth={1.5}
                  />
                </button>
              )}

              <span
                className="hidden h-4 w-px shrink-0 bg-border lg:block"
                aria-hidden="true"
              />

              <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
                <span className="max-w-[150px] truncate">
                  {profile.device.model}
                </span>
                <span className="h-3.5 w-px bg-border" aria-hidden="true" />
                <span className="whitespace-nowrap font-mono text-[11px] text-text-tertiary tabular">
                  {oriented.widthPx} × {oriented.heightPx}
                </span>
              </div>
            </div>

            {/* Center: Edit / Test Mode Switcher */}
            <div className="shrink-0">
              <SegmentedControl
                compact
                ariaLabel="Workbench interaction mode"
                value={mode}
                onChange={(nextMode) => {
                  setMode(nextMode);
                  setContextMenu(null);
                  if (nextMode === "test") {
                    setSelectedWidgetIds([]);
                    setLastTestEvent("Idle");
                  }
                }}
                options={[
                  { value: "edit", label: "Edit" },
                  { value: "test", label: "Test" },
                ]}
              />
            </div>

            {/* Right: History, Snap, Flip, Save, Connect, Theme, Right Sidebar Toggle */}
            <div className="flex shrink-0 items-center gap-1.5">
              <div className="hidden items-center gap-0.5 sm:flex">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={past.length === 0}
                      onClick={handleUndo}
                      aria-label="Undo change"
                    >
                      <Undo2 className="size-4" strokeWidth={1.5} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Undo (Ctrl+Z)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={future.length === 0}
                      onClick={handleRedo}
                      aria-label="Redo change"
                    >
                      <Redo2 className="size-4" strokeWidth={1.5} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Redo (Ctrl+Shift+Z)</TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant={profile.gridSnap ? "secondary" : "ghost"}
                      size="icon-sm"
                      aria-pressed={profile.gridSnap}
                      onClick={() =>
                        handleUpdateProfile(
                          { gridSnap: !profile.gridSnap },
                          true
                        )
                      }
                      aria-label="Toggle grid snapping"
                    >
                      <Grid3X3 className="size-4" strokeWidth={1.5} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    {profile.gridSnap ? "Grid snap on" : "Grid snap off"}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        handleUpdateProfile(
                          {
                            orientation:
                              profile.orientation === "landscape"
                                ? "portrait"
                                : "landscape",
                          },
                          true
                        )
                      }
                      aria-label="Flip device orientation"
                    >
                      <RotateCw className="size-4" strokeWidth={1.5} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    Switch to{" "}
                    {profile.orientation === "landscape"
                      ? "portrait"
                      : "landscape"}
                  </TooltipContent>
                </Tooltip>
              </div>

              <span
                className="mx-0.5 hidden h-4 w-px bg-border sm:block"
                aria-hidden="true"
              />

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={saveStatus === "saving"}
                onClick={() => void handleSave()}
                className="relative"
              >
                {saveStatus === "saved" ? (
                  <Check className="size-3.5 text-primary" strokeWidth={1.6} />
                ) : (
                  <Save className="size-3.5" strokeWidth={1.5} />
                )}
                <span>
                  {saveStatus === "saving"
                    ? "Saving..."
                    : saveStatus === "saved"
                      ? "Saved"
                      : saveStatus === "error"
                        ? "Retry save"
                        : "Save"}
                </span>
                {isDirty && saveStatus !== "saving" && (
                  <span
                    aria-label="Unsaved changes"
                    className="size-1.5 rounded-full bg-primary"
                  />
                )}
              </Button>

              <BridgeControl roomCode={profile.roomCode} />

              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={() => setConnectOpen(true)}
              >
                <Smartphone className="size-3.5" strokeWidth={1.5} />
                <span>{pairedPhones > 0 ? `Paired (${pairedPhones})` : "Connect"}</span>
              </Button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={toggleTheme}
                    aria-label={
                      theme === "dark"
                        ? "Switch to light graphite theme"
                        : "Switch to dark graphite theme"
                    }
                  >
                    <MaterialIcon
                      name={
                        theme === "dark"
                          ? "light-mode-outline"
                          : "dark-mode-outline"
                      }
                      size={17}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {theme === "dark"
                    ? "Switch to Light Graphite"
                    : "Switch to Dark Graphite"}
                </TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    type="button"
                    variant={rightOpen ? "secondary" : "ghost"}
                    size="icon-sm"
                    aria-pressed={rightOpen}
                    onClick={() => setRightOpen((prev) => !prev)}
                    aria-label={
                      rightOpen
                        ? "Hide inspector sidebar"
                        : "Show inspector sidebar"
                    }
                  >
                    <PanelRight className="size-4" strokeWidth={1.5} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  {rightOpen ? "Hide inspector panel" : "Show inspector panel"}
                </TooltipContent>
              </Tooltip>
            </div>
          </header>

          {/* Resizable 3-Pane Drafting Workbench */}
          <main
            id="main-content"
            className="flex min-h-0 flex-1 overflow-hidden"
          >
            {/* Left Collapsible & Resizable Controls Sidebar */}
            <motion.div
              initial={false}
              animate={{
                width: leftOpen ? leftWidth : 0,
                opacity: leftOpen ? 1 : 0,
              }}
              transition={
                resizingSide === "left"
                  ? { duration: 0 }
                  : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
              }
              aria-hidden={!leftOpen}
              className="h-full shrink-0 overflow-hidden"
            >
              <WorkbenchSidebar
                width={leftWidth}
                viewMode={sidebarView}
                onChangeViewMode={setSidebarView}
                widgets={profile.widgets}
                selectedWidgetIds={selectedWidgetIds}
                mode={mode}
                onAddWidget={handleAddWidgetToCenter}
                onStartDragTemplate={(template, clientX, clientY, altKey) => {
                  setMode("edit");
                  setContextMenu(null);
                  setActivePaletteDrag({ template, clientX, clientY, altKey });
                }}
                onSelectWidget={(id, additive) => {
                  setMode("edit");
                  if (additive) {
                    setSelectedWidgetIds((prev) =>
                      prev.includes(id)
                        ? prev.filter((item) => item !== id)
                        : [...prev, id]
                    );
                  } else {
                    setSelectedWidgetIds([id]);
                  }
                }}
                onToggleLockWidget={(id) => handleToggleLockWidgets([id])}
                onToggleHiddenWidget={(id) => handleToggleHiddenWidgets([id])}
                onDuplicateWidget={(id) => handleDuplicateWidgets([id])}
                onDeleteWidget={(id) => handleDeleteWidgets([id])}
                onOpenContextMenu={setContextMenu}
              />
            </motion.div>

            {leftOpen && (
              <SidebarResizeHandle
                side="left"
                active={resizingSide === "left"}
                onPointerDown={(e) => startSidebarResize("left", e)}
                onDoubleClick={() => setLeftWidth(LEFT_SIDEBAR_DEFAULT)}
              />
            )}

            {/* Center Interactive Hardware Drafting Canvas */}
            <WorkbenchCanvas
              profile={profile}
              mode={mode}
              selectedWidgetIds={selectedWidgetIds}
              lastTestEvent={lastTestEvent}
              fitViewSignal={fitViewSignal}
              contextMenuOpen={contextMenu !== null}
              activePaletteDrag={activePaletteDrag}
              onEndPaletteDrag={handleEndPaletteDrag}
              onSelectWidgets={setSelectedWidgetIds}
              onInspectWidget={(id) => {
                setSelectedWidgetIds([id]);
                setRightOpen(true);
                setInspectorTab("customize");
              }}
              onDropTemplate={handleDropTemplate}
              onBatchUpdateWidgets={handleBatchUpdateWidgets}
              onDuplicateWidgets={handleDuplicateWidgets}
              onMirrorWidgets={handleMirrorWidgets}
              onToggleLockWidgets={handleToggleLockWidgets}
              onDeleteWidgets={handleDeleteWidgets}
              onCommitHistory={commitPendingHistory}
              onOpenContextMenu={setContextMenu}
              onTestEvent={setLastTestEvent}
            />

            {rightOpen && (
              <SidebarResizeHandle
                side="right"
                active={resizingSide === "right"}
                onPointerDown={(e) => startSidebarResize("right", e)}
                onDoubleClick={() => setRightWidth(RIGHT_SIDEBAR_DEFAULT)}
              />
            )}

            {/* Right Collapsible & Resizable Tabbed Inspector */}
            <motion.div
              initial={false}
              animate={{
                width: rightOpen ? rightWidth : 0,
                opacity: rightOpen ? 1 : 0,
              }}
              transition={
                resizingSide === "right"
                  ? { duration: 0 }
                  : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
              }
              aria-hidden={!rightOpen}
              className="h-full shrink-0 overflow-hidden"
            >
              <WorkbenchInspector
                width={rightWidth}
                activeTab={inspectorTab}
                onChangeTab={setInspectorTab}
                profile={profile}
                selectedWidgets={selectedWidgets}
                onUpdateWidget={handleUpdateWidget}
                onBatchUpdateWidgets={handleBatchUpdateWidgets}
                onUpdateWidgetConfig={handleUpdateWidgetConfig}
                onDuplicateWidgets={handleDuplicateWidgets}
                onDeleteWidgets={handleDeleteWidgets}
                onToggleLockWidgets={handleToggleLockWidgets}
                onToggleHiddenWidgets={handleToggleHiddenWidgets}
                onAlignWidgets={handleAlignWidgets}
                onMirrorWidgets={handleMirrorWidgets}
                onUpdateProfile={handleUpdateProfile}
                onApplyAccentToAll={handleApplyAccentToAll}
                onClearAllWidgets={handleClearAllWidgets}
                onCommitHistory={commitPendingHistory}
              />
            </motion.div>
          </main>

          {/* Right-Click Context Menu */}
          <WorkbenchContextMenu
            menu={contextMenu}
            selectedWidgets={selectedWidgets}
            hasClipboard={clipboard.length > 0}
            gridSnap={profile.gridSnap}
            safeAreaVisible={profile.safeAreaVisible}
            widgetCount={profile.widgets.length}
            onClose={() => setContextMenu(null)}
            onDuplicate={() => handleDuplicateWidgets(selectedWidgetIds)}
            onCopy={() => handleCopyWidgets(selectedWidgetIds)}
            onPaste={handlePasteWidgets}
            onMirrorHorizontal={() => handleMirrorWidgets(selectedWidgetIds)}
            onAlign={handleAlignWidgets}
            onBringToFront={() =>
              handleReorderWidgets(selectedWidgetIds, "front")
            }
            onSendToBack={() => handleReorderWidgets(selectedWidgetIds, "back")}
            onToggleLock={() => handleToggleLockWidgets(selectedWidgetIds)}
            onToggleHidden={() => handleToggleHiddenWidgets(selectedWidgetIds)}
            onResetSize={() => {
              if (selectedWidgetIds[0]) {
                handleResetWidgetSize(selectedWidgetIds[0]);
              }
            }}
            onDelete={() => handleDeleteWidgets(selectedWidgetIds)}
            onAddTemplateAt={handleDropTemplate}
            onSelectAll={() =>
              setSelectedWidgetIds(
                profile.widgets.filter((w) => !w.hidden).map((w) => w.id)
              )
            }
            onToggleGridSnap={() =>
              handleUpdateProfile({ gridSnap: !profile.gridSnap }, true)
            }
            onToggleSafeArea={() =>
              handleUpdateProfile(
                { safeAreaVisible: !profile.safeAreaVisible },
                true
              )
            }
            onFlipOrientation={() =>
              handleUpdateProfile(
                {
                  orientation:
                    profile.orientation === "landscape"
                      ? "portrait"
                      : "landscape",
                },
                true
              )
            }
            onFitView={() => setFitViewSignal((n) => n + 1)}
          />

          {/* Connect Phone Modal */}
          <ConnectPhoneModal
            open={connectOpen}
            onClose={() => setConnectOpen(false)}
            profile={profile}
            onUpdateRoomCode={handleUpdateRoomCode}
            presence={hostPresence}
            onTestHaptic={sendHaptic}
          />
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}
