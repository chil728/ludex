# AGENTS.md — Ludex

Project specification, installed skills, design direction, and anti-slop rules for `Ludex`.

## Installed Project Skills

- `.agents/skills/unslop/SKILL.md` — Slop audit, 5-line product direction, and 9 ordered passes (Spacing, Color, Icons, Copy, Type, Layout, Details, Visuals, Motion)
- `.agents/skills/taste-skill/SKILL.md` — Frontend structure, typography scale, visual restraint, and layout checks

Read and apply both skills when building or modifying any webpage, diagram, UI component, or visual asset.

## Core Rule

Avoid unnecessary secondary labels and descriptions. Let the layout do the explaining.

## Direction

- **Product:** A local Socket.IO game controller turning phones on the same Wi-Fi into responsive hardware inputs for a computer.
- **Character:** Direct, tactile, exact.
- **World:** Matte graphite casings, anodized aluminum, and precision drafting sheets.
- **Moments:** The interactive hardware controller deck and the technical routing schematic.
- **Signature:** Recessed 1px control wells and tabular keycap readouts using one matte accent.

## Theme Tokens

- **Light (Default — Graphite):** background `#FAFAFA`, surface `#FFFFFF`, control well `#F2F3F5`, hairline `rgba(23, 23, 23, 0.09)`, text `#171717` / `#525252` / `#737373`
- **Dark (Graphite):** deep `#0F0F10`, background `#141415`, surface `#19191B`, control well `#232325`, hairline `rgba(237, 237, 237, 0.08)`, text `#EDEDED` / `#A1A1A6` / `#85858B`
- **Accent:** Signal Vermilion `#D63F26` (matte, contrast >= 4.5:1 with `#FFFFFF`, zero neon halo)
- **Type:** `IBM Plex Sans` (weights `400` and `500`, sentence case) paired with `IBM Plex Mono` (`tabular-nums`)
- **Spacing:** Strict 4px grid (`4, 8, 12, 16, 20, 24, 32, 40, 48, 64`)
- **Radius:** Nested math (`4px` keycaps, `8px` controls, `12px` cards, `16px` frames)
- **Motion:** Single curve `cubic-bezier(0.22, 1, 0.36, 1)`, press scale `0.975`, transition only `color`, `background-color`, `border-color`, `opacity`, `transform`

## Anti-Slop Checklist (Mandatory)

Every webpage, diagram, asset, and document must satisfy all 20 constraints:

1. No arrows on every button.
2. No little dots between words (no middots `·` or inline bullets `•`).
3. No overusing eyebrows (no uppercase wide-tracked micro-labels above blocks).
4. No cream backgrounds (use neutral graphite `#FAFAFA` or `#141415`).
5. No one italic word in a headline.
6. No sparkle icons.
7. No putting everything in a card (use open layout, 1px hairlines, and negative space; reserve cards for distinct self-contained objects).
8. Do not use the word `quiet` in generated UI, copy, or diagrams.
9. No numbered sections (`01`, `02`, `03` prefixes).
10. No pulsing green dots.
11. No blurry glows behind hero elements or controls.
12. No Instrument Serif font.
13. No colored left, right, bottom, or top accent borders on boxes or cards.
14. No three icon cards in a row.
15. No pills above headlines.
16. Do not use the word `real` (including compounds such as `real-time`) in generated UI, copy, or diagrams; use `live`, `direct`, `measured`, or `hardware`.
17. No made-up stats (show live measured input or neutral idle baselines such as `0 Hz` or `—`).
18. No two-word sentences.
19. No sections fading in on scroll.
20. No dithering (no grain, noise, or dither overlays).

## Engineering Specs

- **Stack:** Node.js 22+ (ESM), Next.js 16 + React 19 + TypeScript + Tailwind CSS 4, custom HTTP/HTTPS server with Socket.IO 4 (WebSocket-first with automatic polling fallback, non-volatile), OpenSSL local TLS, Python 3 OS Input Bridge (`vgamepad` / ViGEmBus virtual Xbox 360 + native Win32 `SendInput` keyboard and mouse), `qrcode`, `node:test`.
- **HTTP Routes:** `/` (Landing), `/console` and `/console/:id` (Host Console and Deck Workbench), `/c` and `/c/:room` (Phone Controller), `/ui` (UI Workbench), `/api/pair` (LAN QR payload), `/api/health`, `/api/bridge` (OS Input Bridge control), `/api/profiles/*`, `/api/rooms/:room/profile`.
- **Socket.IO Rooms:** `room:<id>:host`, `room:<id>:ctrl`, slots `P1`–`P4` with `5s` disconnect grace.
- **OS Input Bridge:** Modes `off`, `xbox` (virtual Xbox 360 via ViGEmBus with game rumble forwarded to `fb:haptic`), and `kbm` (zero-driver Win32 hardware scan codes and relative mouse deltas).
- **Events:** `register`, `slot:assign`, `slot:full`, `presence`, `input:btn`, `input:axis`, `input:imu`, `input:reset`, `fb:haptic`, `ctrl:profile`, `net:ping`, `net:pong`.

## Git

- Origin: `https://github.com/chil728/ludex.git`
- Author: `chil728 <chanhinieong@gmail.com>`
- Branch: `main` (commit only when asked).
