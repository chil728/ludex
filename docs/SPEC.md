# Ludex Specification

## Dev Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Runtime | Node.js 22+ (ESM) | Integrated HTTP/HTTPS LAN relay and Next.js host |
| Web Framework | Next.js 16, React 19, TypeScript, Tailwind CSS 4 | Landing page, Host Console, Deck Workbench, Phone Controller, UI Workbench |
| Socket | Socket.IO 4 (WebSocket-first, polling fallback) | Controller and host room routing (`P1`–`P4`) |
| TLS | Local OpenSSL certificate (`server/cert.mjs`) | Secure LAN HTTPS context for IMU, WakeLock, and Fullscreen |
| OS Input Bridge | Python 3 (`server/bridge_worker.py`), `vgamepad` + ViGEmBus, Win32 `SendInput` | Native virtual Xbox 360 (`XInput`) controllers and hardware scan-code keyboard/mouse emulation |
| Input APIs | Pointer Events, Vibration, WakeLock, DeviceOrientation | Multi-touch capture, haptics, and motion streaming |
| Pairing | `qrcode` + `os.networkInterfaces()` | Automatic LAN IPv4 discovery and scannable pairing QR |
| Storage | Local JSON files (`profiles/*.json`) | Portable deck profiles with no external database |
| Testing | `node:test` | Room router, slot grace timer, TLS cert, and Socket.IO unit tests |

## Features

### Connection and Slots
- Automatic LAN IPv4 discovery prioritizing Wi-Fi/Ethernet adapters over virtual interfaces (`https://<lan-ip>:8443/c/:room` and `http://<lan-ip>:3000/c/:room`)
- Room-scoped sessions (`roomId`, default `LOCAL`)
- Player slots `P1` through `P4` with reconnect token reclaim and a `5s` disconnect grace timer
- Round-trip latency probe (`net:ping`, `net:pong`) with live measured `ms` readouts

### Controller Profiles
- `dual` — Dual analog sticks, L1/R1/L2/R2 shoulders, touchpad, face marks cluster, and Share/Options pills
- `gamepad` — Landscape layout with left analog stick, D-pad, ABXY cluster, L1/R1, and Select/Start triggers
- `arcade` — Landscape layout with 8-way D-pad alongside oversized action buttons
- `motion` — Trigger and action layout paired with IMU orientation streaming
- `custom` — Host-saved JSON deck schemas in `profiles/` pushed live via `ctrl:profile`

### Input Pipeline
- Multi-touch `PointerEvents` with `setPointerCapture`, `touch-action: none` on the deck stage, and disabled mobile selection/callout highlights
- Locked full-viewport mobile shell pinned to `visualViewport` height in landscape and portrait with controllable navbar, theme toggle, fullscreen/collapsible bar, and session status drawer
- Immediate emission for discrete button transitions (`input:btn`)
- Latched and rate-capped emission for analog sticks, triggers, touchpad, and IMU frames (`60–100 Hz`)
- State reset on blur, background visibility change, or disconnect (`input:reset`)

### Windows OS Input Bridge
- Managed directly by the LAN relay server (`server/bridge.mjs`) over low-latency newline-delimited JSON stdio IPC to `server/bridge_worker.py`, active even when the Host browser window is minimized or a game is fullscreen
- Controlled from **Input** in the Host Workbench or `GET/POST /api/bridge`. Windows output can listen to a specific room or all rooms. [Android TV output](ANDROID-TV.md) is bound to one room.
- **`xbox` mode (Universal Controller — Steam, Epic, Xbox App, emulators, Chrome/Edge HTML5 Gamepad API):** Emulates up to four native Xbox 360 (`XInput`) controllers (`P1`–`P4`) via `vgamepad` and the Windows **ViGEmBus** driver, mapping both Xbox (`ABXY`) and PlayStation (`Cross`/`Circle`/`Square`/`Triangle`) labels and relaying game force-feedback rumble back to phones via `fb:haptic`
- **`kbm` mode (Zero-Driver Keyboard & Mouse — Minecraft Java and keyboard-only web games):** Emits Win32 `SendInput` Set-1 hardware scan codes (DirectInput/LWJGL compatible) and smooth relative mouse deltas (`MOUSEEVENTF_MOVE`) with automatic key and mouse-button release on blur, disconnect, or mode switch

### Feedback and Host Consumers
- Targeted per-slot or room-wide haptic patterns (`fb:haptic`) from Host Workbench test pulses or Xbox bridge rumble notifications
- Dynamic profile switching (`ctrl:profile`) syncing Workbench edits live to paired phones
- Host Console (`/console`), Visual Deck Workbench (`/console/[id]`), and Windows OS Input Bridge

## Directory Layout

```text
ludex/
├── server/
│   ├── index.mjs           # Integrated HTTP (3000) + HTTPS (8443) Next.js & Socket.IO server
│   ├── rooms.mjs           # Room router, P1-P4 slot manager, 5s grace timer, bridge hooks
│   ├── cert.mjs            # Automatic OpenSSL self-signed LAN TLS certificate generator
│   ├── net.mjs             # Non-virtual LAN IPv4 adapter discovery
│   ├── bridge.mjs          # Node.js OS Input Bridge manager (stdio JSON IPC)
│   └── bridge_worker.py    # Windows Xbox 360 (ViGEmBus/vgamepad) & Win32 SendInput worker
├── app/
│   ├── page.tsx            # Product landing page with interactive hardware controller
│   ├── console/            # Host Console (/console) and Deck Workbench (/console/[id])
│   ├── c/                  # Mobile Phone Controller (/c and /c/[room]) + viewport layout
│   ├── ui/                 # Component library workbench (/ui)
│   └── api/
│       ├── health/         # Relay health, uptime, TLS status, room summary
│       ├── pair/           # Detected LAN IPs, HTTP/HTTPS URLs, and QR data URL
│       ├── bridge/         # Fallback route when running plain Next.js without relay
│       ├── profiles/       # Local JSON profile CRUD and duplication
│       └── rooms/[room]/   # Room-to-saved-profile lookup
├── components/
│   ├── console/            # Profiles console, workbench canvas/inspector/sidebar, Connect modal, Bridge control
│   ├── controller/         # Tactile sticks, D-pad, face cluster, triggers, touchpad, PhoneController
│   └── ui/                 # Graphite primitives, landing sections, tech logos, UI workbench
├── lib/                    # Profile store, device catalog, starter layouts, Socket.IO host hook
├── profiles/               # Portable user-saved controller deck JSON files
├── tests/                  # node:test unit and cross-protocol Socket.IO tests
├── docs/                   # SPEC.md, ARCHITECTURE.md, architecture.svg/.png
├── AGENTS.md
└── package.json
```
