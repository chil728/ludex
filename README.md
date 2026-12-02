<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/social/readme-header-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="assets/brand/social/readme-header-light.png" />
  <img alt="Ludex — Customizable Game Controller On Your Own" src="assets/brand/social/readme-header-light.png" width="100%" />
</picture>

<br />
<br />

Turn any phone on your Wi-Fi network into a low-latency wireless game controller for installed PC games and browser games.

<br />

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-19191B?style=flat-square&labelColor=0F0F10&color=232325)
![Next.js 16](https://img.shields.io/badge/Next.js-16-19191B?style=flat-square&labelColor=0F0F10&color=232325)
![Socket.IO 4](https://img.shields.io/badge/Socket.IO-4-19191B?style=flat-square&labelColor=0F0F10&color=232325)
![Slots P1-P4](https://img.shields.io/badge/Players-P1--P4-D63F26?style=flat-square&labelColor=0F0F10&color=D63F26)
[![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-19191B?style=flat-square&labelColor=0F0F10&color=232325)](LICENSE)

<br />

[Overview](#overview) | [Quick Start](#quick-start) | [User Guide](docs/USER-GUIDE.en.md) | [Usage](#usage) | [Architecture](#architecture) | [Stack](#tech-stack-and-platforms) | [Troubleshooting](#troubleshooting) | [License](#license)

</div>

---

<p align="center">
  <img src="assets/pictures/hardware/ludex-hero-setup.jpg" alt="Ludex wireless phone controller on a desktop workstation" width="100%" />
</p>

## Overview

Ludex runs an integrated local Next.js and Socket.IO relay server on your computer so smartphones on the same Wi-Fi network act as responsive gamepads without cloud relays or app-store installs. Design custom button layouts in the desktop Workbench, pair up to four phones (`P1` to `P4`) by scanning a LAN QR code, and send inputs to Windows and browser games or navigate a compatible Android TV or Google TV device.

| Capability | Details |
| --- | --- |
| **Visual Deck Workbench** | Drag, resize, and bind analog sticks, D-pads, face clusters, triggers, and touchpads to fit your phone screen. Layouts save as portable JSON files in `profiles/` and push directly to connected phones without reloading. |
| **Local Wi-Fi Pairing** | Automatic non-virtual LAN IPv4 discovery, scannable QR pairing, local OpenSSL HTTPS (`:8443`) for motion sensors and WakeLock, HTTP (`:3000`) fallback, and a `5s` disconnect grace timer across slots `P1` to `P4`. |
| **Windows OS Input Bridge** | Switch live between virtual **Xbox 360 (`XInput`)** controllers (with force-feedback rumble relayed back to phone haptics) and zero-driver **Key + Mouse (`SendInput`)** hardware scan codes for keyboard-only games. |
| **Android TV Remote** | Use the phone deck to navigate menus, return Home, and play or pause media on devices with Android TV Remote Service. |
| **Measured Telemetry** | Live per-slot round-trip latency probes, active input readouts, analog axis deflection bars, and an immediate `F9` pause and release hotkey on the host keyboard. |

<br />

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/pictures/ui/controller-stage-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/pictures/ui/controller-stage-light.png" />
    <img src="assets/pictures/ui/controller-stage-dark.png" alt="Ludex interactive hardware controller bench and telemetry panel" width="100%" />
  </picture>
</p>

---

## Quick Start

### Prerequisites

| Requirement | Version / Notes | Scope |
| --- | --- | --- |
| **Node.js & npm** | `22.x` or newer | Required for the local Next.js + Socket.IO server |
| **OpenSSL** | Bundled with Git for Windows / MSYS2 | Automatic local LAN HTTPS certificate generation |
| **Python 3** | `3.10` or newer | Required for Windows input and Android TV output |
| **Shared Wi-Fi** | Same LAN subnet without client isolation | Required for phone-to-PC pairing |

### Install and Run

Clone the repository and install dependencies cleanly from the lockfile:

```bash
git clone https://github.com/chil728/ludex.git
cd ludex
npm ci
npm run dev
```

On **Windows**, you can also double-click [`start.bat`](start.bat) after downloading the repository to install dependencies automatically, start the LAN server, and open `http://localhost:3000/console`.

For a compiled production server on your local network:

```bash
npm ci
npm run build
npm start
```

Run the unit and Socket.IO test suite:

```bash
npm test
```

### Optional: Virtual Xbox 360 Controller (Windows)

- **Key + Mouse mode** works out of the box on Windows with no extra packages or drivers.
- **Xbox 360 mode** requires a one-time interactive install of Python `vgamepad`, which also installs the **ViGEmBus** virtual controller driver (accept the Windows UAC prompt during setup):

```powershell
python -m pip install vgamepad
```

### Connect Android TV or Google TV

1. Choose an Android TV or Google TV device with Android TV Remote Service. For a test without a physical box, follow the [Android Studio and emulator setup](docs/USER-GUIDE.en.md#use-the-android-tv-emulator) and use `127.0.0.1` as the TV address.
2. On the computer, run `python -m pip install -r server/requirements-android-tv.txt` from the Ludex folder. Start Ludex with `start.bat` or `npm run dev`.
3. Open the [local console](http://localhost:3000/console) on that computer, open a deck, and choose **Input → Android TV**. Enter the TV address and select **Connect TV**. For first-time pairing, enter the six-character code shown on the TV and select **Pair TV**.
4. Once the panel shows **Connected to the TV**, select **Connect** in the same Workbench and scan the Ludex QR code from your phone. Test the D-pad, confirm and back buttons, Home, and play/pause from the phone browser.

See the [User Guide](docs/USER-GUIDE.en.md) for Windows setup, emulator port forwarding, button mappings, and troubleshooting.

---

## Usage

### 1. Create or Customize a Controller Deck

1. Open `http://localhost:3000/console` on your computer.
2. Choose a starter template (`dual`, `gamepad`, `arcade`, `motion`) or open an existing deck in the **Workbench** (`/console/<profile-id>`).
3. Arrange, resize, and configure controls inside the phone frame, then click **Save**. Updates sync immediately to paired phones via `ctrl:profile`.

### 2. Pair Your Phone Over Wi-Fi

1. Click **Connect** in the Console or Workbench top bar to display the room QR code.
2. Scan the QR code with your phone camera, or open the printed LAN address in Safari or Chrome.
3. On the first HTTPS connection (`:8443`), accept the local self-signed certificate warning once (**Advanced** -> **Proceed**). For touch-only sessions without a certificate prompt, switch to **HTTP (3000)** under **Host settings**.
4. Each phone automatically claims the next open slot (`P1` to `P4`). Tap the top status strip on your phone anytime to switch themes, toggle fullscreen, change decks, enable motion sensors, or return to the Console.

### 3. Control Installed PC Games and Browser Games

1. Click **Input** beside **Connect** in the Workbench header.
2. Select the output mode that matches your target game:

| Bridge Mode | Supported Targets | Setup Requirement |
| --- | --- | --- |
| **Xbox 360 (`xbox`)** | Steam, Xbox App, Epic Games, emulators, and Chrome/Edge browser games (HTML5 Gamepad API) | `python -m pip install vgamepad` + ViGEmBus driver |
| **Key + Mouse (`kbm`)** | Minecraft Java, WASD web games, and keyboard-only desktop titles | Ready out of the box on Windows (Win32 `SendInput`) |

3. Focus your game window and play from your phone.
4. Press **`F9`** on your PC keyboard anytime to pause input forwarding and release all held keys, buttons, and sticks so you can safely interact with your desktop (press **`F9`** again to resume).

> **Verify Windows controller detection:** After enabling **Xbox 360** mode, press `Win + R`, run `joy.cpl`, and verify **`Controller (XBOX 360 For Windows)`** responds to phone inputs, or test directly in Chrome/Edge at [hardwaretester.com/gamepad](https://hardwaretester.com/gamepad).

---

## Architecture

### LAN Controller Flow

<p align="center">
  <img src="docs/architecture.svg" alt="Ludex LAN Controller Architecture" width="100%" />
</p>

### Windows OS Input Bridge

<p align="center">
  <img src="assets/diagrams/os-bridge-flow.svg" alt="Ludex Windows OS Input Bridge Architecture" width="100%" />
</p>

<details>
<summary><strong>HTTP Routes &amp; API Reference</strong></summary>

<br />

| Route | Methods | Purpose |
| --- | --- | --- |
| `/` | `GET` | Product landing page and interactive hardware controller bench |
| `/console` | `GET` | Host Console profile library |
| `/console/:id` | `GET` | Visual Deck Workbench, inspector, and input bridge controls |
| `/c` and `/c/:room` | `GET` | Mobile Phone Controller (`LOCAL` or custom room code) |
| `/ui` | `GET` | Component library workbench |
| `/api/pair` | `GET` | Detected LAN IPs, HTTP/HTTPS pairing URLs, and QR payload |
| `/api/health` | `GET` | Relay uptime, active rooms, TLS readiness, and port status |
| `/api/bridge` | `GET`, `POST` | Inspect bridge readiness, select an output, or pair Android TV |
| `/api/profiles` | `GET`, `POST` | List or create local JSON profiles stored in `profiles/` |
| `/api/profiles/:id` | `GET`, `PATCH`, `DELETE` | Read, update, or delete a saved deck profile |
| `/api/rooms/:room/profile` | `GET` | Resolve the saved profile bound to a room |

</details>

<details>
<summary><strong>Project Directory Layout</strong></summary>

<br />

```text
ludex/
├── server/
│   ├── index.mjs           # Integrated HTTP (3000) + HTTPS (8443) Next.js & Socket.IO server
│   ├── rooms.mjs           # Room router, P1-P4 slot manager, 5s grace timer, bridge hooks
│   ├── cert.mjs            # Automatic OpenSSL self-signed LAN TLS certificate generator
│   ├── net.mjs             # Non-virtual LAN IPv4 adapter discovery
│   ├── bridge.mjs          # Node.js OS Input Bridge manager (NDJSON stdio IPC)
│   └── bridge_worker.py    # Windows Xbox 360 (ViGEmBus/vgamepad) & Win32 SendInput worker
├── app/                    # Next.js App Router pages (/, /console, /c, /ui) and API routes
├── components/             # Console workbench, tactile controller primitives, landing sections
├── lib/                    # Profile store, device catalog, starter layouts, host socket hook
├── profiles/               # Portable user-saved controller deck JSON files
├── tests/                  # node:test unit and Socket.IO transport tests
├── docs/                   # Technical specification, architecture contract, and SVG diagrams
└── assets/                 # Brand marks, social banners, hardware photos, and technology logos
```

</details>

---

## Tech Stack and Platforms

<table>
  <thead>
    <tr>
      <th align="center">Runtime &amp; Web</th>
      <th align="center">Transport &amp; Security</th>
      <th align="center">OS Input Bridge</th>
      <th align="center">Platforms &amp; Browsers</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src="assets/logos/technologies/nodejs.svg" alt="Node.js" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/technologies/nextjs.svg" alt="Next.js" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/technologies/react.svg" alt="React" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/technologies/typescript.svg" alt="TypeScript" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/technologies/tailwindcss.svg" alt="Tailwind CSS" height="24" />
        <br /><sub>Node.js, Next.js 16, React 19, TypeScript, Tailwind CSS 4</sub>
      </td>
      <td align="center">
        <img src="assets/logos/technologies/socketdotio.svg" alt="Socket.IO" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/technologies/websocket.svg" alt="WebSocket" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/technologies/openssl.svg" alt="OpenSSL" height="22" />
        <br /><sub>Socket.IO 4, WebSocket, Local OpenSSL TLS</sub>
      </td>
      <td align="center">
        <img src="assets/logos/technologies/python.svg" alt="Python" height="24" />&nbsp;&nbsp;
        <img src="assets/logos/platforms/windows.svg" alt="Windows" height="24" />
        <br /><sub>Python 3, vgamepad (ViGEmBus), Win32 SendInput</sub>
      </td>
      <td align="center">
        <img src="assets/logos/platforms/apple.svg" alt="Apple iOS and macOS" height="22" />&nbsp;&nbsp;
        <img src="assets/logos/platforms/android.svg" alt="Android" height="22" />&nbsp;&nbsp;
        <img src="assets/logos/platforms/safari.svg" alt="Safari" height="22" />&nbsp;&nbsp;
        <img src="assets/logos/platforms/chrome.svg" alt="Chrome" height="22" />&nbsp;&nbsp;
        <img src="assets/logos/platforms/linux-tux.svg" alt="Linux" height="22" />
        <br /><sub>iOS, Android, Safari, Chrome, Windows, Linux</sub>
      </td>
    </tr>
  </tbody>
</table>

---

## Troubleshooting

| Symptom | Resolution |
| --- | --- |
| **Phone cannot open the LAN URL** | Confirm both devices are on the same Wi-Fi subnet (not a guest network with client isolation) and allow Node.js through Windows Firewall on ports `3000` and `8443`. |
| **Phone displays `Relay offline`** | Launch Ludex with `npm run dev` or `npm start` so the custom Socket.IO server runs alongside Next.js rather than plain `next dev`. |
| **Xbox 360 mode reports driver missing** | Run `python -m pip install vgamepad` in PowerShell, accept the ViGEmBus installer prompt, and re-check dependencies inside **Input**. |

---

## Documentation

- [User Guide](docs/USER-GUIDE.en.md) — Windows startup, Android TV pairing, and phone controls
- [docs/SPEC.md](docs/SPEC.md) — Technical specification, stack details, and feature contract
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System topology, sequence flow, HTTP routes, and Socket.IO event contract
- [docs/ANDROID-TV.md](docs/ANDROID-TV.md) — Android TV setup, control mappings, and acceptance tests
- [AGENTS.md](AGENTS.md) — Design tokens, visual direction, and engineering governance

---

## License

Copyright (c) 2026 `chil728`. All Rights Reserved.

Ludex is governed by the [Ludex Source-Available Non-Commercial License](LICENSE). Viewing the source code and running the unmodified application locally are permitted strictly for personal, non-commercial use.

- **No commercial or business use:** Selling, hosting, bundling, commercial venue deployment, or enterprise use is prohibited without prior written permission.
- **No secondary development or derivatives:** Modifying, redistributing, repackaging, or extracting source code, UI components, or brand assets into other projects is prohibited.
- **No AI or ML training:** Scraping, crawling, or ingesting this repository to train, fine-tune, or evaluate AI/ML models or datasets is strictly prohibited.
- **AI ethics and responsible use:** Use in weapons, surveillance, automated game cheating, anti-cheat circumvention, or unsupervised abusive automation is strictly prohibited.

For written authorization or commercial licensing inquiries, contact `chanhinieong@gmail.com`.
