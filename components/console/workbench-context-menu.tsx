"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Grid3X3,
  Lock,
  Maximize2,
  Plus,
  RotateCcw,
  RotateCw,
  Scan,
  SquareDashedMousePointer,
  Trash2,
  Unlock,
} from "lucide-react";
import {
  WIDGET_PALETTE,
  type WidgetPaletteTemplate,
} from "@/components/console/workbench-sidebar";
import type { DeckWidget } from "@/lib/profile-types";
import { cn } from "@/lib/utils";

export type AlignmentAction =
  | "left"
  | "center-x"
  | "right"
  | "top"
  | "center-y"
  | "bottom";

export interface ContextMenuState {
  x: number;
  y: number;
  target: "widget" | "canvas";
  widgetId?: string;
  canvasX?: number;
  canvasY?: number;
}

export interface WorkbenchContextMenuProps {
  menu: ContextMenuState | null;
  selectedWidgets: DeckWidget[];
  hasClipboard: boolean;
  gridSnap: boolean;
  safeAreaVisible: boolean;
  widgetCount: number;
  onClose: () => void;
  onDuplicate: () => void;
  onCopy: () => void;
  onPaste: (at?: { x: number; y: number }) => void;
  onMirrorHorizontal: () => void;
  onAlign: (alignment: AlignmentAction) => void;
  onBringToFront: () => void;
  onSendToBack: () => void;
  onToggleLock: () => void;
  onToggleHidden: () => void;
  onResetSize: () => void;
  onDelete: () => void;
  onAddTemplateAt: (template: WidgetPaletteTemplate, x: number, y: number) => void;
  onSelectAll: () => void;
  onToggleGridSnap: () => void;
  onToggleSafeArea: () => void;
  onFlipOrientation: () => void;
  onFitView: () => void;
}

const QUICK_ADD_KEYS = [
  "analog-stick-l",
  "dpad-8way",
  "face-cluster-marks",
  "action-button-a",
  "analog-trigger-l2",
  "touchpad",
] as const;

const QUICK_ADD_TEMPLATES: WidgetPaletteTemplate[] = QUICK_ADD_KEYS.map((key) =>
  WIDGET_PALETTE.find((item) => item.key === key)
).filter((item): item is WidgetPaletteTemplate => Boolean(item));

function MenuDivider() {
  return <div className="my-1 h-px bg-border" role="separator" />;
}

function MenuItem({
  icon,
  label,
  shortcut,
  destructive = false,
  disabled = false,
  active = false,
  onSelect,
}: {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  active?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "flex h-8 w-full items-center justify-between gap-4 rounded-[6px] px-2 text-left text-xs font-medium transition-[background-color,color,transform] duration-100 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none active:scale-[0.985] disabled:pointer-events-none disabled:opacity-40",
        destructive
          ? "text-foreground hover:bg-destructive/10 hover:text-destructive focus-visible:bg-destructive/10 focus-visible:text-destructive"
          : "text-foreground hover:bg-well focus-visible:bg-well"
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            "inline-flex size-4 shrink-0 items-center justify-center",
            destructive
              ? "text-muted-foreground"
              : active
                ? "text-primary"
                : "text-muted-foreground"
          )}
        >
          {icon}
        </span>
        <span className="truncate">{label}</span>
      </span>
      {shortcut && (
        <span className="shrink-0 font-mono text-[10px] text-text-tertiary tabular">
          {shortcut}
        </span>
      )}
    </button>
  );
}

export function WorkbenchContextMenu({
  menu,
  selectedWidgets,
  hasClipboard,
  gridSnap,
  safeAreaVisible,
  widgetCount,
  onClose,
  onDuplicate,
  onCopy,
  onPaste,
  onMirrorHorizontal,
  onAlign,
  onBringToFront,
  onSendToBack,
  onToggleLock,
  onToggleHidden,
  onResetSize,
  onDelete,
  onAddTemplateAt,
  onSelectAll,
  onToggleGridSnap,
  onToggleSafeArea,
  onFlipOrientation,
  onFitView,
}: WorkbenchContextMenuProps) {
  const menuRef = React.useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = React.useState<{ left: number; top: number }>({
    left: 0,
    top: 0,
  });
  const [showQuickAdd, setShowQuickAdd] = React.useState(false);

  React.useEffect(() => {
    setShowQuickAdd(false);
  }, [menu]);

  React.useLayoutEffect(() => {
    if (!menu) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const el = menuRef.current;
    const width = el?.offsetWidth ?? 232;
    const height = el?.offsetHeight ?? 320;
    const pad = 12;

    const left =
      menu.x + width + pad > vw ? Math.max(pad, menu.x - width) : Math.max(pad, menu.x);
    const top =
      menu.y + height + pad > vh ? Math.max(pad, vh - height - pad) : Math.max(pad, menu.y);

    setPos({ left, top });
  }, [menu, showQuickAdd]);

  React.useEffect(() => {
    if (!menu) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const items = menuRef.current?.querySelectorAll<HTMLButtonElement>(
          '[role="menuitem"]:not(:disabled)'
        );
        if (!items || items.length === 0) return;
        e.preventDefault();
        const active = document.activeElement as HTMLButtonElement | null;
        const idx = Array.from(items).indexOf(active as HTMLButtonElement);
        const nextIdx =
          e.key === "ArrowDown"
            ? (idx + 1) % items.length
            : (idx - 1 + items.length) % items.length;
        items[nextIdx]?.focus();
      }
    };

    const handleBlur = () => onClose();

    window.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("blur", handleBlur);
    };
  }, [menu, onClose]);

  const primaryWidget = selectedWidgets[0] ?? null;
  const isMulti = selectedWidgets.length > 1;
  const allLocked =
    selectedWidgets.length > 0 && selectedWidgets.every((w) => Boolean(w.locked));
  const allHidden =
    selectedWidgets.length > 0 && selectedWidgets.every((w) => Boolean(w.hidden));

  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  return (
    <AnimatePresence>
      {menu && (
        <motion.div
          ref={menuRef}
          role="menu"
          aria-label={
            menu.target === "widget" ? "Control actions" : "Canvas actions"
          }
          onContextMenu={(e) => e.preventDefault()}
          initial={{ opacity: 0, scale: 0.96, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: -2 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          style={{ left: pos.left, top: pos.top }}
          className="fixed z-50 w-[236px] rounded-[12px] border border-hairline-strong bg-popover p-1.5 text-popover-foreground shadow-[0_14px_36px_rgba(0,0,0,0.28)]"
        >
          {menu.target === "widget" && primaryWidget ? (
            <>
              <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                <span className="truncate text-xs font-medium text-foreground">
                  {isMulti
                    ? `${selectedWidgets.length} controls`
                    : primaryWidget.label}
                </span>
                {!isMulti && (
                  <span className="shrink-0 font-mono text-[10px] text-text-tertiary tabular">
                    {Math.round(primaryWidget.x)}%, {Math.round(primaryWidget.y)}%
                  </span>
                )}
              </div>

              <MenuDivider />

              <MenuItem
                icon={<CopyPlus className="size-4" strokeWidth={1.5} />}
                label="Duplicate"
                shortcut="Ctrl+D"
                onSelect={run(onDuplicate)}
              />
              <MenuItem
                icon={<Copy className="size-4" strokeWidth={1.5} />}
                label="Copy"
                shortcut="Ctrl+C"
                onSelect={run(onCopy)}
              />
              {hasClipboard && (
                <MenuItem
                  icon={<ClipboardPaste className="size-4" strokeWidth={1.5} />}
                  label="Paste"
                  shortcut="Ctrl+V"
                  onSelect={run(() => onPaste())}
                />
              )}
              <MenuItem
                icon={<FlipHorizontal2 className="size-4" strokeWidth={1.5} />}
                label="Mirror across center"
                shortcut="M"
                onSelect={run(onMirrorHorizontal)}
              />

              <MenuDivider />

              {/* Compact alignment strip */}
              <div className="px-1.5 py-1">
                <div className="grid grid-cols-6 gap-1 rounded-[8px] border border-border bg-well p-1">
                  {(
                    [
                      {
                        id: "left",
                        label: "Align left",
                        icon: <AlignStartVertical className="size-3.5" strokeWidth={1.5} />,
                      },
                      {
                        id: "center-x",
                        label: "Center horizontally",
                        icon: <AlignCenterVertical className="size-3.5" strokeWidth={1.5} />,
                      },
                      {
                        id: "right",
                        label: "Align right",
                        icon: <AlignEndVertical className="size-3.5" strokeWidth={1.5} />,
                      },
                      {
                        id: "top",
                        label: "Align top",
                        icon: <AlignStartHorizontal className="size-3.5" strokeWidth={1.5} />,
                      },
                      {
                        id: "center-y",
                        label: "Center vertically",
                        icon: <AlignCenterHorizontal className="size-3.5" strokeWidth={1.5} />,
                      },
                      {
                        id: "bottom",
                        label: "Align bottom",
                        icon: <AlignEndHorizontal className="size-3.5" strokeWidth={1.5} />,
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      title={item.label}
                      aria-label={item.label}
                      onClick={run(() => onAlign(item.id))}
                      className="inline-flex h-6 items-center justify-center rounded-[4px] text-muted-foreground transition-colors duration-100 hover:bg-card hover:text-foreground"
                    >
                      {item.icon}
                    </button>
                  ))}
                </div>
              </div>

              <MenuDivider />

              <MenuItem
                icon={<ArrowUpToLine className="size-4" strokeWidth={1.5} />}
                label="Bring to front"
                shortcut="]"
                onSelect={run(onBringToFront)}
              />
              <MenuItem
                icon={<ArrowDownToLine className="size-4" strokeWidth={1.5} />}
                label="Send to back"
                shortcut="["
                onSelect={run(onSendToBack)}
              />

              <MenuDivider />

              <MenuItem
                icon={
                  allLocked ? (
                    <Unlock className="size-4" strokeWidth={1.5} />
                  ) : (
                    <Lock className="size-4" strokeWidth={1.5} />
                  )
                }
                label={allLocked ? "Unlock position" : "Lock position"}
                shortcut="Ctrl+L"
                onSelect={run(onToggleLock)}
              />
              <MenuItem
                icon={
                  allHidden ? (
                    <Eye className="size-4" strokeWidth={1.5} />
                  ) : (
                    <EyeOff className="size-4" strokeWidth={1.5} />
                  )
                }
                label={allHidden ? "Show control" : "Hide control"}
                onSelect={run(onToggleHidden)}
              />
              {!isMulti && (
                <MenuItem
                  icon={<RotateCcw className="size-4" strokeWidth={1.5} />}
                  label="Reset default size"
                  onSelect={run(onResetSize)}
                />
              )}

              <MenuDivider />

              <MenuItem
                icon={<Trash2 className="size-4" strokeWidth={1.5} />}
                label={isMulti ? `Delete ${selectedWidgets.length} controls` : "Delete"}
                shortcut="Del"
                destructive
                onSelect={run(onDelete)}
              />
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2 px-2 py-1.5">
                <span className="text-xs font-medium text-foreground">
                  Canvas
                </span>
                {menu.canvasX !== undefined && menu.canvasY !== undefined && (
                  <span className="font-mono text-[10px] text-text-tertiary tabular">
                    {Math.round(menu.canvasX)}%, {Math.round(menu.canvasY)}%
                  </span>
                )}
              </div>

              <MenuDivider />

              {hasClipboard && (
                <MenuItem
                  icon={<ClipboardPaste className="size-4" strokeWidth={1.5} />}
                  label="Paste here"
                  shortcut="Ctrl+V"
                  onSelect={run(() =>
                    onPaste(
                      menu.canvasX !== undefined && menu.canvasY !== undefined
                        ? { x: menu.canvasX, y: menu.canvasY }
                        : undefined
                    )
                  )}
                />
              )}

              <MenuItem
                icon={<Plus className="size-4" strokeWidth={1.5} />}
                label={showQuickAdd ? "Hide quick add" : "Add control here"}
                onSelect={() => setShowQuickAdd((prev) => !prev)}
              />

              <AnimatePresence initial={false}>
                {showQuickAdd && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="my-1 grid grid-cols-2 gap-1 rounded-[8px] border border-border bg-well p-1">
                      {QUICK_ADD_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.key}
                          type="button"
                          onClick={run(() =>
                            onAddTemplateAt(
                              tpl,
                              menu.canvasX ?? 50,
                              menu.canvasY ?? 50
                            )
                          )}
                          className="truncate rounded-[4px] px-2 py-1.5 text-left text-[11px] font-medium text-foreground transition-colors hover:bg-card"
                        >
                          {tpl.title}
                        </button>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <MenuItem
                icon={<SquareDashedMousePointer className="size-4" strokeWidth={1.5} />}
                label="Select all"
                shortcut="Ctrl+A"
                disabled={widgetCount === 0}
                onSelect={run(onSelectAll)}
              />

              <MenuDivider />

              <MenuItem
                icon={<Grid3X3 className="size-4" strokeWidth={1.5} />}
                label={gridSnap ? "Grid snap on" : "Grid snap off"}
                active={gridSnap}
                onSelect={run(onToggleGridSnap)}
              />
              <MenuItem
                icon={<Scan className="size-4" strokeWidth={1.5} />}
                label={safeAreaVisible ? "Safe area on" : "Safe area off"}
                active={safeAreaVisible}
                onSelect={run(onToggleSafeArea)}
              />
              <MenuItem
                icon={<RotateCw className="size-4" strokeWidth={1.5} />}
                label="Flip orientation"
                onSelect={run(onFlipOrientation)}
              />
              <MenuItem
                icon={<Maximize2 className="size-4" strokeWidth={1.5} />}
                label="Fit view"
                shortcut="0"
                onSelect={run(onFitView)}
              />
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
