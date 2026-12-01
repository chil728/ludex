"use client";

import * as React from "react";
import { MotionConfig } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SiteHeader } from "@/components/ui/landing/site-header";
import { HeroSection } from "@/components/ui/landing/hero-section";
import { ControlsSection } from "@/components/ui/landing/controls-section";
import { ArchitectureSection } from "@/components/ui/landing/architecture-section";
import { WorkflowSection } from "@/components/ui/landing/workflow-section";
import { CtaSection } from "@/components/ui/landing/cta-section";
import { SiteFooter } from "@/components/ui/landing/site-footer";
import { SectionScrollbar } from "@/components/ui/landing/section-scrollbar";
import {
  KEYBOARD_TO_BUTTON,
  type ControlButtonId,
  type StickVector,
  type TouchpadPoint,
} from "@/lib/controller-types";

export function LandingPage() {
  const [theme, setTheme] = React.useState<"dark" | "light">("dark");
  const [pressedButtons, setPressedButtons] = React.useState<Set<ControlButtonId>>(
    () => new Set()
  );
  const [leftStick, setLeftStick] = React.useState<StickVector>({ x: 0, y: 0 });
  const [rightStick, setRightStick] = React.useState<StickVector>({ x: 0, y: 0 });
  const [touchpad, setTouchpad] = React.useState<TouchpadPoint>({
    active: false,
    x: 0,
    y: 0,
  });
  const [showKeyHints, setShowKeyHints] = React.useState(false);
  const [measuredHz, setMeasuredHz] = React.useState(0);
  const [totalEvents, setTotalEvents] = React.useState(0);
  const [lastEventLabel, setLastEventLabel] = React.useState("Idle");

  const timestampsRef = React.useRef<number[]>([]);
  const wasdKeysRef = React.useRef<Set<string>>(new Set());

  const toggleTheme = React.useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }, []);

  const recordInput = React.useCallback((label?: string) => {
    const now = performance.now();
    timestampsRef.current.push(now);
    const cutoff = now - 1000;
    timestampsRef.current = timestampsRef.current.filter((t) => t >= cutoff);
    setMeasuredHz(timestampsRef.current.length);
    setTotalEvents((c) => c + 1);
    if (label) setLastEventLabel(label);
  }, []);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      const cutoff = performance.now() - 1000;
      timestampsRef.current = timestampsRef.current.filter((t) => t >= cutoff);
      setMeasuredHz(timestampsRef.current.length);
      if (timestampsRef.current.length === 0) {
        setLastEventLabel("Idle");
      }
    }, 300);
    return () => window.clearInterval(timer);
  }, []);

  const handleButtonChange = React.useCallback(
    (id: ControlButtonId, pressed: boolean) => {
      recordInput(pressed ? id : undefined);
      setPressedButtons((prev) => {
        const next = new Set(prev);
        if (pressed) next.add(id);
        else next.delete(id);
        return next;
      });
      if (pressed && typeof navigator !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(10);
        } catch {}
      }
    },
    [recordInput]
  );

  const handleStickChange = React.useCallback(
    (side: "L" | "R", vector: StickVector) => {
      recordInput(Math.hypot(vector.x, vector.y) > 0.02 ? `${side} AXIS` : undefined);
      if (side === "L") setLeftStick(vector);
      else setRightStick(vector);
    },
    [recordInput]
  );

  const handleTouchpadChange = React.useCallback(
    (point: TouchpadPoint) => {
      recordInput(point.active ? "TOUCHPAD" : undefined);
      setTouchpad(point);
    },
    [recordInput]
  );

  // Physical Keyboard Bridge for instant hero controller interaction
  React.useEffect(() => {
    const syncWasd = () => {
      const keys = wasdKeysRef.current;
      let x = 0;
      let y = 0;
      if (keys.has("KeyA")) x -= 1;
      if (keys.has("KeyD")) x += 1;
      if (keys.has("KeyW")) y -= 1;
      if (keys.has("KeyS")) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.SQRT2;
        x = Number((x * inv).toFixed(2));
        y = Number((y * inv).toFixed(2));
      }
      handleStickChange("L", { x, y });
    };

    const isFormTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isFormTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "KeyW" || e.code === "KeyA" || e.code === "KeyS" || e.code === "KeyD") {
        if (!wasdKeysRef.current.has(e.code)) {
          wasdKeysRef.current.add(e.code);
          syncWasd();
        }
        return;
      }
      const mapped = KEYBOARD_TO_BUTTON[e.code];
      if (mapped && !e.repeat) {
        if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
        handleButtonChange(mapped, true);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "KeyW" || e.code === "KeyA" || e.code === "KeyS" || e.code === "KeyD") {
        if (wasdKeysRef.current.has(e.code)) {
          wasdKeysRef.current.delete(e.code);
          syncWasd();
        }
        return;
      }
      const mapped = KEYBOARD_TO_BUTTON[e.code];
      if (mapped) handleButtonChange(mapped, false);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [handleButtonChange, handleStickChange]);

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delayDuration={140}>
        <div className="min-h-screen bg-deep text-foreground">
          <SiteHeader theme={theme} onToggleTheme={toggleTheme} />
          <SectionScrollbar />

          <main
            id="main-content"
            className="relative z-10 overflow-x-clip rounded-b-[28px] border-b border-hairline-strong bg-background shadow-[0_24px_56px_rgba(0,0,0,0.2)] dark:shadow-[0_28px_72px_rgba(0,0,0,0.72)] sm:rounded-b-[40px]"
          >
            <HeroSection
              theme={theme}
              pressedButtons={pressedButtons}
              leftStick={leftStick}
              rightStick={rightStick}
              touchpad={touchpad}
              measuredHz={measuredHz}
              showKeyHints={showKeyHints}
              onToggleKeyHints={() => setShowKeyHints((v) => !v)}
              onButtonChange={handleButtonChange}
              onStickChange={handleStickChange}
              onTouchpadChange={handleTouchpadChange}
            />

            <ControlsSection theme={theme} />

            <ArchitectureSection
              measuredHz={measuredHz}
              activeInput={lastEventLabel}
              leftAxis={`${leftStick.x.toFixed(2)}, ${leftStick.y.toFixed(2)}`}
              pressedButtons={pressedButtons}
            />

            <WorkflowSection
              measuredHz={measuredHz}
              activeInput={lastEventLabel}
              leftAxis={`${leftStick.x.toFixed(2)}, ${leftStick.y.toFixed(2)}`}
              totalEvents={totalEvents}
            />

            <CtaSection theme={theme} />
          </main>

          <SiteFooter />
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}
