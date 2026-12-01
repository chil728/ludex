# Ludex Specification

## Dev Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Runtime | Node.js 22+ (ESM) | LAN relay and static host |
| HTTP | Express 5 | Routes, pairing QR, static files |
| Socket | Socket.IO 4 (WebSocket-first) | Controller and host room routing |
| TLS | Local OpenSSL certificate | Secure context for IMU, WakeLock, Fullscreen |
| Client | Vanilla ES Modules and CSS tokens | Zero-build phone and host interfaces |
| Input APIs | Pointer Events, Vibration, WakeLock, DeviceMotion | Multi-touch capture and haptics |
| Pairing | `qrcode` | LAN URL QR code generation |
| Testing | `node:test` and Playwright | Protocol unit tests and touch verification |

## Features

### Connection and Slots
- LAN IP discovery (`https://<lan-ip>:<port>/c/:room`) with QR pairing
- Room-scoped sessions (`roomId`, default `local`)
- Player slots `P1` through `P4` with a `5s` reconnect grace timer
- Round-trip latency probe (`net:ping`, `net:pong`)

### Controller Profiles
- `gamepad` — Landscape layout with left analog stick, D-pad, ABXY cluster, L1/R1/L2/R2, and menu triggers
- `arcade` — Landscape layout with stick or D-pad alongside oversized action buttons
- `motion` — Portrait layout with IMU orientation streaming and trigger buttons
- `custom` — Host-pushed JSON control schema with normalized bounds and bindings

### Input Pipeline
- Multi-touch `PointerEvents` with `setPointerCapture` and `touch-action: none`
- Immediate emission for discrete button transitions (`input:btn`)
- Latched and rate-capped emission for analog sticks and IMU frames (`60–120 Hz`)
- State reset on blur or background visibility change (`input:reset`)

### Feedback and Host Consumers
- Targeted per-slot or room-wide haptic patterns (`fb:haptic`)
- Dynamic profile switching (`ctrl:profile`)
- Host Console (`/`), Browser Host SDK (`LudexHost`), and optional OS HID bridge

## Target Directory Layout

```text
ludex/
├── server/
│   ├── index.js
│   ├── rooms.js
│   ├── router.js
│   └── cert.js
├── client/
│   ├── host/
│   ├── controller/
│   └── shared/
├── docs/
│   ├── SPEC.md
│   ├── ARCHITECTURE.md
│   └── architecture.svg
├── ui/
│   ├── index.html
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── components.css
│   │   └── workbench.css
│   ├── js/
│   │   ├── icons.js
│   │   ├── helpers.js
│   │   ├── workbench.js
│   │   └── registry/
│   │       ├── primitives.js
│   │       ├── surfaces.js
│   │       ├── controller.js
│   │       └── pages.js
│   └── pages/
│       ├── host.html
│       └── controller.html
├── AGENTS.md
└── package.json
```
