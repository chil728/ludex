"use client";

import * as React from "react";
import { motion, AnimatePresence } from "motion/react";
import { cn } from "@/lib/utils";

interface SectionDef {
  id: string;
  label: string;
  shape: "diamond" | "frame" | "cross" | "nodes" | "bars" | "square";
}

const SECTIONS: SectionDef[] = [
  { id: "controller", label: "Home", shape: "diamond" },
  { id: "controller-stage", label: "Controller", shape: "frame" },
  { id: "controls", label: "Controls", shape: "cross" },
  { id: "architecture", label: "Architecture", shape: "nodes" },
  { id: "workflow", label: "Console", shape: "bars" },
  { id: "cta", label: "Start", shape: "square" },
];

const EASE = [0.22, 1, 0.36, 1] as const;

function GeometricMark({
  shape,
  active,
}: {
  shape: SectionDef["shape"];
  active: boolean;
}) {
  const stroke = active ? "#D63F26" : "currentColor";
  const fill = active ? "#D63F26" : "none";

  switch (shape) {
    case "diamond":
      return (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path
            d="M5 1.2L8.8 5L5 8.8L1.2 5Z"
            stroke={stroke}
            strokeWidth="1.25"
            fill={fill}
          />
        </svg>
      );
    case "frame":
      return (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <rect
            x="1"
            y="2.5"
            width="8"
            height="5"
            rx="1.5"
            stroke={stroke}
            strokeWidth="1.25"
            fill={fill}
          />
        </svg>
      );
    case "cross":
      return (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <path
            d="M5 1.5V8.5M1.5 5H8.5"
            stroke={stroke}
            strokeWidth="1.4"
            strokeLinecap="square"
          />
        </svg>
      );
    case "nodes":
      return (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <line x1="2" y1="5" x2="8" y2="5" stroke={stroke} strokeWidth="1.2" />
          <circle cx="2" cy="5" r="1.4" fill={stroke} />
          <circle cx="8" cy="5" r="1.4" fill={stroke} />
        </svg>
      );
    case "bars":
      return (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <line x1="1.5" y1="3" x2="8.5" y2="3" stroke={stroke} strokeWidth="1.3" />
          <line x1="1.5" y1="7" x2="6.5" y2="7" stroke={stroke} strokeWidth="1.3" />
        </svg>
      );
    case "square":
      return (
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
          <rect
            x="2"
            y="2"
            width="6"
            height="6"
            stroke={stroke}
            strokeWidth="1.25"
            fill={fill}
          />
        </svg>
      );
  }
}

export function SectionScrollbar() {
  const [activeId, setActiveId] = React.useState<string>(SECTIONS[0].id);
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const [progress, setProgress] = React.useState<number>(0);
  const [scrollVisible, setScrollVisible] = React.useState<boolean>(true);
  const [isDragging, setIsDragging] = React.useState<boolean>(false);

  const railRef = React.useRef<HTMLDivElement>(null);
  const hideTimerRef = React.useRef<number | null>(null);
  const lastActiveRef = React.useRef<string>(SECTIONS[0].id);

  const revealLabelBriefly = React.useCallback(() => {
    setScrollVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setScrollVisible(false);
    }, 2200);
  }, []);

  React.useEffect(() => {
    let raf = 0;

    const measure = () => {
      raf = 0;
      const doc = document.documentElement;
      const scrollY = window.scrollY;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, scrollY / maxScroll));
      setProgress(pct);

      const triggerY = window.innerHeight * 0.42;
      let current = SECTIONS[0].id;

      if (scrollY + window.innerHeight >= doc.scrollHeight - 24) {
        current = SECTIONS[SECTIONS.length - 1].id;
      } else if (scrollY > 32) {
        for (const section of SECTIONS) {
          const el = document.getElementById(section.id);
          if (!el) continue;
          const top = el.getBoundingClientRect().top;
          if (top <= triggerY) {
            current = section.id;
          }
        }
      }

      if (current !== lastActiveRef.current) {
        lastActiveRef.current = current;
        setActiveId(current);
      }
      revealLabelBriefly();
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (raf) window.cancelAnimationFrame(raf);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [revealLabelBriefly]);

  const scrubFromClientY = React.useCallback((clientY: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const rect = rail.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / Math.max(1, rect.height)));
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: ratio * maxScroll, behavior: "auto" });
  }, []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setScrollVisible(true);
    scrubFromClientY(e.clientY);
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    scrubFromClientY(e.clientY);
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    revealLabelBriefly();
  };

  const jumpTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActiveId(id);
    lastActiveRef.current = id;
    revealLabelBriefly();
  };

  const shownId = hoveredId ?? activeId;
  const labelIsOpen = Boolean(hoveredId) || isDragging || scrollVisible;

  return (
    <nav
      aria-label="Section scroll navigator"
      onMouseLeave={() => setHoveredId(null)}
      className="fixed top-1/2 right-4 z-40 hidden -translate-y-1/2 select-none md:flex"
    >
      <div
        ref={railRef}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerUp={handleTrackPointerUp}
        onPointerCancel={handleTrackPointerUp}
        className="relative flex cursor-ns-resize flex-col items-end gap-5 py-3 pr-1 pl-3"
      >
        {/* Vertical Geometric Track Line + Live Progress Line */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-[5px] bottom-3 w-px bg-hairline-strong"
        />
        <span
          aria-hidden="true"
          style={{ height: `calc((100% - 24px) * ${progress})` }}
          className="pointer-events-none absolute top-3 right-[4.5px] w-[2px] bg-primary transition-[height] duration-75"
        />

        {/* Continuous Precision Thumb Notch on Rail */}
        <span
          aria-hidden="true"
          style={{ top: `calc(12px + (100% - 24px) * ${progress})` }}
          className="pointer-events-none absolute right-[2px] h-[2px] w-[7px] -translate-y-1/2 bg-primary"
        />

        {SECTIONS.map((section) => {
          const isActive = section.id === activeId;
          const isShown = section.id === shownId && labelIsOpen;

          return (
            <div key={section.id} className="relative flex items-center justify-end">
              {/* Floating Section Name Pill revealed on scroll / hover */}
              <AnimatePresence>
                {isShown && (
                  <motion.div
                    key={section.id}
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 6 }}
                    transition={{ duration: 0.18, ease: EASE }}
                    className="pointer-events-none absolute right-12 flex items-center gap-2 whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-2 rounded-[6px] border border-hairline-strong bg-card/92 px-2.5 py-1 font-mono text-[11px] font-medium text-foreground backdrop-blur-sm">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 rounded-[1px]",
                          isActive ? "bg-primary" : "bg-muted-foreground"
                        )}
                      />
                      <span>{section.label}</span>
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "h-px w-3",
                        isActive ? "bg-primary" : "bg-hairline-strong"
                      )}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Clickable Geometric Tick & Shape */}
              <button
                type="button"
                onClick={() => jumpTo(section.id)}
                onMouseEnter={() => setHoveredId(section.id)}
                onFocus={() => setHoveredId(section.id)}
                onBlur={() => setHoveredId(null)}
                aria-label={`Jump to ${section.label}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "group relative flex h-6 items-center gap-2 rounded-[4px] px-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "transition-transform duration-150",
                    isActive ? "scale-110" : "opacity-65 group-hover:opacity-100"
                  )}
                >
                  <GeometricMark shape={section.shape} active={isActive} />
                </span>

                {/* Precision Horizontal Ruler Tick */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-[1.5px] transition-[width,background-color] duration-200",
                    isActive
                      ? "w-4 bg-primary"
                      : "w-2 bg-hairline-strong group-hover:w-3 group-hover:bg-foreground"
                  )}
                />
              </button>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
