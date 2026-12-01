# Ludex

Ludex is a local Socket.IO game controller platform that turns phones on the same Wi-Fi network into low-latency hardware inputs for a computer. It pairs a Next.js host console and visual deck workbench with a dual HTTP/HTTPS Socket.IO LAN relay supporting up to four player slots (`P1` to `P4`).

## Architecture Overview

![Ludex System Architecture](docs/architecture.png)

- **Host Console and Deck Workbench (`/console`):** Design, duplicate, and manage custom controller decks stored as standalone JSON files in `profiles/`.
- **Phone Controller (`/c` and `/c/[room]`):** Mobile-first touch and motion interface with multi-touch `PointerEvents`, Web Vibration haptics, WakeLock, and IMU streaming.
- **LAN Relay (`server/index.mjs`):** Custom Node.js HTTP and HTTPS server combining Next.js with Socket.IO (`websocket`-first, non-volatile streams), room-scoped slot allocation (`P1` to `P4`), and a 5-second reconnect grace timer.
- **UI Workbench (`/ui`):** Interactive component library and live parameter configurator.

## Requirements

- **Node.js 22+** and **npm**
- **OpenSSL** (recommended for LAN HTTPS; required by mobile browsers to unlock `DeviceMotion`, WakeLock, and Fullscreen over Wi-Fi)
- A computer and one or more mobile devices connected to the **same local Wi-Fi network**

## Quick Start (Development)

```bash
git clone https://github.com/chil728/ludex.git
cd ludex
npm install
npm run dev
```

When the server starts, it prints your local and LAN URLs:

```text
  Ludex LAN Relay Ready
  Host Console (HTTP):   http://localhost:3000
  LAN Network (HTTP):    http://<LAN-IP>:3000
  LAN Network (HTTPS):   https://<LAN-IP>:8443
  Phone Controller:      https://<LAN-IP>:8443/c/<ROOM>
```

Open `http://localhost:3000` on your computer to access the landing page, `/console` for the deck workbench, or `/ui` for the component library.

## Production Deployment (Local LAN)

Build the Next.js production bundle and start the integrated relay server:

```bash
npm ci
npm run build
npm start
```

### Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | Network interface bind address |
| `PORT` | `3000` | HTTP listener port |
| `HTTPS_PORT` | `8443` | HTTPS listener port for mobile LAN pairing |
| `LUDEX_NO_HTTPS` | unset | Set to `1` to disable local TLS and run HTTP only |
| `OPENSSL_BIN` | auto | Explicit path to the `openssl` binary if not on `PATH` |
| `NODE_ENV` | `development` | Set to `production` when running via `npm start` |

Example custom port launch on PowerShell:

```powershell
$env:PORT = "3000"
$env:HTTPS_PORT = "8443"
npm start
```

Example custom port launch on Bash:

```bash
PORT=3000 HTTPS_PORT=8443 npm start
```

### Local TLS Certificates

On startup, `server/cert.mjs` automatically generates a self-signed X.509 certificate in `certs/` (gitignored) covering `localhost`, `127.0.0.1`, and every active LAN IPv4 address.

- Certificates are cached for 300 days and regenerated automatically if your computer's LAN IP changes.
- On Windows, if `openssl` is not in `PATH`, Ludex automatically checks Git for Windows (`C:\Program Files\Git\usr\bin\openssl.exe`), MSYS2, and OpenSSL-Win64 paths.
- If OpenSSL is unavailable or `LUDEX_NO_HTTPS=1` is set, the server falls back to HTTP only (touch buttons work, while mobile motion sensors remain gated by browser security policies).

### Firewall and Network Configuration

- Allow inbound TCP traffic on ports `3000` and `8443` for Node.js on your local private network.
- Ensure your router does not have AP isolation or guest-network client isolation enabled, as devices must communicate directly over the LAN.

## Tutorial

### 1. Create or Select a Deck Profile

1. Start Ludex (`npm run dev` or `npm start`) and open `http://localhost:3000/console` on your computer.
2. Select an existing controller profile or click **Create profile** to start a new deck.
3. All profiles are saved directly as JSON files inside `profiles/` without requiring an external database. You can copy, version, or share any `.json` file from that directory.

### 2. Customize Your Controller Layout

1. Open any profile in the Deck Workbench (`/console/<profile-id>`).
2. Add, reposition, resize, or remove controls (analog sticks, D-pad, face cluster, shoulder triggers, touchpad, and menu buttons) on the canvas.
3. Adjust control bindings, layout geometry, and device frame presets using the inspector panel. Changes persist automatically to `profiles/<profile-id>.json`.

### 3. Pair Your Phone Over Wi-Fi

1. Click **Connect phone** in the console or workbench to display the room pairing QR code and LAN URL.
2. Scan the QR code with your phone camera, or open `https://<LAN-IP>:8443/c/<ROOM>` directly in Safari or Chrome.
3. On first connection to the local self-signed certificate, accept the browser warning (**Advanced** then **Proceed**).
4. Your phone automatically claims the next open player slot (`P1` to `P4`) and loads the room's active deck profile.

### 4. Operate and Test Live Inputs

1. Interact with buttons, sticks, triggers, or touchpad gestures on your phone. Discrete button presses emit immediately via `input:btn`, while continuous analog and IMU streams latch at a controlled rate (`60` to `120 Hz`).
2. Monitor live player presence, round-trip latency, and active inputs from the host console.
3. Trigger test haptics (`fb:haptic`) or switch controller layouts (`ctrl:profile`) directly from the host to any connected slot.
4. If a phone briefly loses Wi-Fi or switches tabs, Ludex holds its slot for 5 seconds so it reconnects cleanly to the same player index.

## Routes and API Reference

### Pages

| Route | Purpose |
| --- | --- |
| `/` | Product overview and interactive controller demonstration |
| `/console` | Controller profile library and room launcher |
| `/console/[id]` | Visual controller deck workbench and inspector |
| `/c` | Phone controller for the default `LOCAL` room |
| `/c/[room]` | Phone controller scoped to a specific room code |
| `/ui` | Interactive UI component library and parameter customizer |

### HTTP Endpoints

| Endpoint | Methods | Purpose |
| --- | --- | --- |
| `/api/health` | `GET` | Server health, uptime, TLS status, and room summary |
| `/api/pair` | `GET` | Generates LAN pairing URL and QR data for a room |
| `/api/profiles` | `GET`, `POST` | List all local deck profiles or create a new profile |
| `/api/profiles/[id]` | `GET`, `PUT`, `DELETE` | Read, update, or delete a specific profile JSON file |
| `/api/profiles/[id]/duplicate` | `POST` | Duplicate an existing deck profile |
| `/api/rooms/[room]/profile` | `GET`, `PUT` | Fetch or broadcast the active profile for a room |

### Socket.IO Events

| Event | Direction | Purpose |
| --- | --- | --- |
| `register` | Client to Server | Join a room as `host` or `ctrl` (with optional reconnect token) |
| `slot:assign` | Server to Controller | Assign player slot (`P1` to `P4`), session token, and active profile |
| `slot:full` | Server to Controller | Reject connection when all four room slots are occupied |
| `presence` | Server to Room | Broadcast current host count and slot states (`empty`, `connected`, `grace`) |
| `input:btn` | Controller to Host | Discrete button press and release events |
| `input:axis` | Controller to Host | Analog stick and progressive trigger axis coordinates |
| `input:imu` | Controller to Host | Device orientation and gyroscope samples |
| `input:reset` | Controller to Host | Clear held inputs on tab blur or visibility change |
| `fb:haptic` | Host to Controller | Send targeted or room-wide vibration patterns |
| `ctrl:profile` | Host to Controller | Switch active controller profile or custom deck schema |
| `net:ping` / `net:pong` | Bidirectional | Measure round-trip latency between host and phone |

## Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | Run Next.js and the Socket.IO LAN relay in development mode |
| `npm run dev:next` | Run Next.js frontend only without the custom Socket.IO server |
| `npm run build` | Compile the production Next.js build |
| `npm start` | Start the production Next.js and Socket.IO LAN server |
| `npm run lint` | Run ESLint across the project |
| `npm test` | Run Node unit tests (`node --test tests/*.test.mjs`) |

## Troubleshooting

- **Phone cannot reach the LAN URL:** Verify both devices share the same Wi-Fi subnet, disable guest-network isolation, and allow Node.js through Windows Defender or your local firewall on ports `3000` and `8443`.
- **Browser displays a certificate warning on the phone:** This is expected for local self-signed certificates. Choose **Advanced** and proceed once per device; the certificate stays cached unless your computer's LAN IP changes.
- **Touch works, but motion sensors do not fire:** Confirm you opened the `https://<LAN-IP>:8443` address rather than `http://`, and grant motion access when prompted by iOS Safari or Android Chrome.
- **OpenSSL not found on startup:** Install OpenSSL (or Git for Windows, which bundles it) or set `OPENSSL_BIN` to the full path of `openssl.exe`, then restart the server.
- **Port already in use:** Override `PORT` or `HTTPS_PORT` in your environment before running `npm run dev` or `npm start`.

## Documentation

- [AGENTS.md](AGENTS.md) — Design direction, tokens, installed skills, and anti-slop governance
- [docs/SPEC.md](docs/SPEC.md) — Stack and feature specification
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System topology, sequence flow, and event contract
- [docs/architecture.png](docs/architecture.png) — Technical routing diagram (source: [docs/architecture.svg](docs/architecture.svg))
- [profiles/README.md](profiles/README.md) — Local JSON deck profile format
