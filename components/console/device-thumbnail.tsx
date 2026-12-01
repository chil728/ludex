"use client";

import { useId } from "react";
import {
  getOrientedDimensions,
  type DeckWidget,
  type DeviceOrientation,
  type DeviceSpec,
} from "@/lib/profile-types";

export interface DeviceThumbnailProps {
  device: DeviceSpec;
  orientation: DeviceOrientation;
  size?: number;
  width?: number;
  height?: number;
  widgets?: DeckWidget[];
  active?: boolean;
  className?: string;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function renderNotchPath(
  orientation: DeviceOrientation,
  screenX: number,
  screenY: number,
  screenW: number,
  screenH: number
): string {
  if (orientation === "landscape") {
    const notchH = clamp(screenH * 0.4, 6, 18);
    const notchW = clamp(screenH * 0.1, 1.8, 4.2);
    const r = Math.min(notchW * 0.55, 2.2);
    const top = screenY + (screenH - notchH) / 2;
    const bottom = top + notchH;
    const left = screenX;
    const right = screenX + notchW;

    return [
      `M ${left} ${top}`,
      `L ${right - r} ${top}`,
      `Q ${right} ${top} ${right} ${top + r}`,
      `L ${right} ${bottom - r}`,
      `Q ${right} ${bottom} ${right - r} ${bottom}`,
      `L ${left} ${bottom}`,
      "Z",
    ].join(" ");
  }

  const notchW = clamp(screenW * 0.4, 6, 18);
  const notchH = clamp(screenW * 0.1, 1.8, 4.2);
  const r = Math.min(notchH * 0.55, 2.2);
  const left = screenX + (screenW - notchW) / 2;
  const right = left + notchW;
  const top = screenY;
  const bottom = screenY + notchH;

  return [
    `M ${left} ${top}`,
    `L ${right} ${top}`,
    `L ${right} ${bottom - r}`,
    `Q ${right} ${bottom} ${right - r} ${bottom}`,
    `L ${left + r} ${bottom}`,
    `Q ${left} ${bottom} ${left} ${bottom - r}`,
    "Z",
  ].join(" ");
}

function renderWidgetGlyph(
  widget: DeckWidget,
  screenX: number,
  screenY: number,
  screenW: number,
  screenH: number,
  scale: number
) {
  const cx = screenX + (clamp(widget.x, 0, 100) / 100) * screenW;
  const cy = screenY + (clamp(widget.y, 0, 100) / 100) * screenH;
  const minDim = Math.min(screenW, screenH);
  const opacity = clamp(widget.opacity ?? 1, 0.35, 1);
  const color = widget.color || "#D63F26";

  switch (widget.type) {
    case "analog-stick": {
      const outerR = clamp((widget.size * scale) / 2, 2.4, minDim * 0.24);
      const capR = Math.max(1.1, outerR * 0.52);
      return (
        <g key={widget.id} opacity={opacity}>
          <circle
            cx={cx}
            cy={cy}
            r={outerR}
            fill={color}
            fillOpacity={0.14}
            stroke={color}
            strokeOpacity={0.72}
            strokeWidth={0.8}
          />
          <circle cx={cx} cy={cy} r={capR} fill={color} />
        </g>
      );
    }

    case "dpad": {
      const span = clamp(widget.size * scale, 4.4, minDim * 0.44);
      const arm = Math.max(1.4, span * 0.34);
      const rx = Math.min(0.8, arm * 0.25);
      return (
        <g key={widget.id} opacity={opacity}>
          <rect
            x={cx - span / 2}
            y={cy - arm / 2}
            width={span}
            height={arm}
            rx={rx}
            fill={color}
          />
          <rect
            x={cx - arm / 2}
            y={cy - span / 2}
            width={arm}
            height={span}
            rx={rx}
            fill={color}
          />
        </g>
      );
    }

    case "face-cluster": {
      const basePx = widget.size > 72 ? widget.size * 0.34 : widget.size * 0.68;
      const spread = clamp(basePx * scale, 2.2, minDim * 0.17);
      const dotR = clamp(spread * 0.42, 0.9, 2.4);

      if (widget.config.layout === "arcade") {
        const dx = spread * 0.82;
        const dy = spread * 0.56;
        const pts: Array<[number, number]> = [
          [cx - dx, cy - dy],
          [cx, cy - dy],
          [cx + dx, cy - dy],
          [cx - dx, cy + dy],
          [cx, cy + dy],
          [cx + dx, cy + dy],
        ];
        return (
          <g key={widget.id} opacity={opacity}>
            {pts.map(([px, py], idx) => (
              <circle key={idx} cx={px} cy={py} r={dotR * 0.85} fill={color} />
            ))}
          </g>
        );
      }

      const pts: Array<[number, number]> = [
        [cx, cy - spread],
        [cx + spread, cy],
        [cx, cy + spread],
        [cx - spread, cy],
      ];
      return (
        <g key={widget.id} opacity={opacity}>
          {pts.map(([px, py], idx) => (
            <circle key={idx} cx={px} cy={py} r={dotR} fill={color} />
          ))}
        </g>
      );
    }

    case "analog-trigger":
    case "shoulder-bumper": {
      const rawW = widget.width ?? widget.size * 1.5;
      const rawH = widget.height ?? widget.size * 0.52;
      const w = clamp(rawW * scale, 4.5, screenW * 0.34);
      const h = clamp(rawH * scale, 1.8, screenH * 0.16);
      const rx = Math.min(h / 2, 1.6);
      return (
        <rect
          key={widget.id}
          x={cx - w / 2}
          y={cy - h / 2}
          width={w}
          height={h}
          rx={rx}
          fill={color}
          fillOpacity={widget.type === "analog-trigger" ? 0.88 : 0.68}
          stroke={color}
          strokeWidth={0.55}
          opacity={opacity}
        />
      );
    }

    case "touchpad": {
      const rawW = widget.width ?? widget.size * 1.8;
      const rawH = widget.height ?? widget.size * 1.1;
      const w = clamp(rawW * scale, 6, screenW * 0.46);
      const h = clamp(rawH * scale, 3.6, screenH * 0.34);
      return (
        <rect
          key={widget.id}
          x={cx - w / 2}
          y={cy - h / 2}
          width={w}
          height={h}
          rx={1.4}
          fill={color}
          fillOpacity={0.18}
          stroke={color}
          strokeOpacity={0.78}
          strokeWidth={0.75}
          opacity={opacity}
        />
      );
    }

    case "system-pill": {
      const rawW = widget.width ?? widget.size * 1.1;
      const rawH = widget.height ?? widget.size * 0.4;
      const w = clamp(rawW * scale, 3.4, screenW * 0.2);
      const h = clamp(rawH * scale, 1.4, screenH * 0.1);
      return (
        <rect
          key={widget.id}
          x={cx - w / 2}
          y={cy - h / 2}
          width={w}
          height={h}
          rx={h / 2}
          fill={color}
          fillOpacity={0.75}
          opacity={opacity}
        />
      );
    }

    case "action-button":
    default: {
      const r = clamp((widget.size * scale) / 2, 1.5, minDim * 0.16);
      if (widget.config.shape === "squircle") {
        const side = r * 1.9;
        return (
          <rect
            key={widget.id}
            x={cx - side / 2}
            y={cy - side / 2}
            width={side}
            height={side}
            rx={side * 0.28}
            fill={color}
            opacity={opacity}
          />
        );
      }
      return (
        <circle
          key={widget.id}
          cx={cx}
          cy={cy}
          r={r}
          fill={color}
          opacity={opacity}
        />
      );
    }
  }
}

export function DeviceThumbnail({
  device,
  orientation,
  size = 76,
  width,
  height,
  widgets,
  active = false,
  className,
}: DeviceThumbnailProps) {
  const clipId = useId();
  const dims = getOrientedDimensions(device, orientation);
  const aspect = dims.widthPx / Math.max(1, dims.heightPx);

  const boxW = width ?? size;
  const boxH = height ?? size;
  const minBox = Math.min(boxW, boxH);
  const pad = Math.max(4, Math.round(minBox * 0.08));
  const availW = Math.max(16, boxW - pad * 2);
  const availH = Math.max(16, boxH - pad * 2);

  let chassisW: number;
  let chassisH: number;
  if (availW / availH >= aspect) {
    chassisH = availH;
    chassisW = availH * aspect;
  } else {
    chassisW = availW;
    chassisH = availW / aspect;
  }

  const chassisX = (boxW - chassisW) / 2;
  const chassisY = (boxH - chassisH) / 2;
  const minChassis = Math.min(chassisW, chassisH);

  const isTablet = device.category === "tablet";
  const isBezelPhone = device.category === "phone" && device.camera === "bezel";
  const baseBezel = isTablet
    ? clamp(minChassis * 0.075, 2.2, 4.2)
    : clamp(minChassis * 0.058, 1.5, 3);

  const endBezel = isBezelPhone ? clamp(minChassis * 0.14, 3.2, 6.2) : baseBezel;

  const bezelLeft = orientation === "landscape" ? endBezel : baseBezel;
  const bezelRight = orientation === "landscape" ? endBezel : baseBezel;
  const bezelTop = orientation === "portrait" ? endBezel : baseBezel;
  const bezelBottom = orientation === "portrait" ? endBezel : baseBezel;

  const screenX = chassisX + bezelLeft;
  const screenY = chassisY + bezelTop;
  const screenW = Math.max(4, chassisW - bezelLeft - bezelRight);
  const screenH = Math.max(4, chassisH - bezelTop - bezelBottom);

  const minLogical = Math.max(1, Math.min(dims.logicalWidth, dims.logicalHeight));
  const outerRadius = clamp(
    (device.cornerRadius / minLogical) * minChassis,
    1.8,
    minChassis * 0.28
  );
  const innerRadius = isBezelPhone
    ? Math.max(0.8, outerRadius * 0.25)
    : Math.max(1, outerRadius - baseBezel * 0.82);

  const widgetScale = Math.min(
    screenW / Math.max(1, dims.logicalWidth),
    screenH / Math.max(1, dims.logicalHeight)
  );

  const isFoldBook =
    device.category === "foldable" &&
    Math.max(device.widthPx, device.heightPx) / Math.min(device.widthPx, device.heightPx) < 1.45;
  const isFlip = device.category === "foldable" && !isFoldBook;

  const outerStroke = active ? "#D63F26" : "var(--hairline-strong)";

  return (
    <svg
      width={boxW}
      height={boxH}
      viewBox={`0 0 ${boxW} ${boxH}`}
      fill="none"
      aria-label={`${device.brand} ${device.model} (${orientation})`}
      role="img"
      className={className}
    >
      <defs>
        <clipPath id={clipId}>
          <rect
            x={screenX}
            y={screenY}
            width={screenW}
            height={screenH}
            rx={innerRadius}
            ry={innerRadius}
          />
        </clipPath>
      </defs>

      {/* Outer matte chassis */}
      <rect
        x={chassisX}
        y={chassisY}
        width={chassisW}
        height={chassisH}
        rx={outerRadius}
        ry={outerRadius}
        fill="var(--card)"
        stroke={outerStroke}
        strokeWidth={active ? 1.5 : 1}
      />

      {/* Recessed display well */}
      <rect
        x={screenX}
        y={screenY}
        width={screenW}
        height={screenH}
        rx={innerRadius}
        ry={innerRadius}
        fill="var(--deep)"
        stroke="var(--border)"
        strokeWidth={0.75}
      />

      {/* Subtle foldable hinge crease */}
      {isFoldBook && (
        <line
          x1={orientation === "landscape" ? screenX : screenX + screenW / 2}
          y1={orientation === "landscape" ? screenY + screenH / 2 : screenY}
          x2={orientation === "landscape" ? screenX + screenW : screenX + screenW / 2}
          y2={orientation === "landscape" ? screenY + screenH / 2 : screenY + screenH}
          stroke="var(--border)"
          strokeWidth={0.75}
          strokeDasharray="1.5 1.5"
        />
      )}
      {isFlip && (
        <line
          x1={orientation === "landscape" ? screenX + screenW / 2 : screenX}
          y1={orientation === "landscape" ? screenY : screenY + screenH / 2}
          x2={orientation === "landscape" ? screenX + screenW / 2 : screenX + screenW}
          y2={orientation === "landscape" ? screenY + screenH : screenY + screenH / 2}
          stroke="var(--border)"
          strokeWidth={0.75}
          strokeDasharray="1.5 1.5"
        />
      )}

      {/* Miniature deck widget preview */}
      {widgets && widgets.length > 0 && (
        <g clipPath={`url(#${clipId})`}>
          {widgets.map((widget) =>
            renderWidgetGlyph(widget, screenX, screenY, screenW, screenH, widgetScale)
          )}
        </g>
      )}

      {/* Camera cutout or bezel detail (top in portrait, left in landscape) */}
      {device.camera === "dynamic-island" &&
        (orientation === "landscape" ? (
          <rect
            x={screenX + Math.max(1.2, screenW * 0.024)}
            y={screenY + (screenH - clamp(screenH * 0.27, 4.8, 14)) / 2}
            width={clamp(screenH * 0.085, 1.7, 3.4)}
            height={clamp(screenH * 0.27, 4.8, 14)}
            rx={clamp(screenH * 0.0425, 0.85, 1.7)}
            fill="var(--text-tertiary)"
            fillOpacity={0.62}
          />
        ) : (
          <rect
            x={screenX + (screenW - clamp(screenW * 0.27, 4.8, 14)) / 2}
            y={screenY + Math.max(1.2, screenH * 0.024)}
            width={clamp(screenW * 0.27, 4.8, 14)}
            height={clamp(screenW * 0.085, 1.7, 3.4)}
            rx={clamp(screenW * 0.0425, 0.85, 1.7)}
            fill="var(--text-tertiary)"
            fillOpacity={0.62}
          />
        ))}

      {device.camera === "notch" && (
        <path
          d={renderNotchPath(orientation, screenX, screenY, screenW, screenH)}
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth={0.6}
        />
      )}

      {device.camera === "punch-hole" && (
        <circle
          cx={
            orientation === "landscape"
              ? screenX + Math.max(2, clamp(minChassis * 0.04, 1, 2) * 1.8)
              : screenX + screenW / 2
          }
          cy={
            orientation === "landscape"
              ? screenY + screenH / 2
              : screenY + Math.max(2, clamp(minChassis * 0.04, 1, 2) * 1.8)
          }
          r={clamp(Math.min(screenW, screenH) * 0.036, 0.95, 2)}
          fill="var(--text-tertiary)"
          fillOpacity={0.62}
        />
      )}

      {device.camera === "bezel" && (
        <>
          <circle
            cx={
              orientation === "landscape"
                ? chassisX + bezelLeft / 2
                : chassisX + chassisW / 2
            }
            cy={
              orientation === "landscape"
                ? chassisY + chassisH / 2
                : chassisY + bezelTop / 2
            }
            r={clamp(baseBezel * 0.28, 0.7, 1.3)}
            fill="var(--text-tertiary)"
            fillOpacity={0.55}
          />
          {device.id === "iphone-se-3" && (
            <circle
              cx={
                orientation === "landscape"
                  ? chassisX + chassisW - bezelRight / 2
                  : chassisX + chassisW / 2
              }
              cy={
                orientation === "landscape"
                  ? chassisY + chassisH / 2
                  : chassisY + chassisH - bezelBottom / 2
              }
              r={clamp(endBezel * 0.34, 1.1, 2.2)}
              fill="none"
              stroke="var(--hairline-strong)"
              strokeWidth={0.75}
            />
          )}
        </>
      )}
    </svg>
  );
}
