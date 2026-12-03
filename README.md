<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/social/readme-header-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="assets/brand/social/readme-header-light.png" />
  <img alt="Ludex — Customizable Game Controller On Your Own" src="assets/brand/social/readme-header-light.png" width="100%" />
</picture>

<br />
<br />

Turn any phone on your Wi-Fi network into a customizable low-latency wireless game controller for PC games and browser games.

<br />

![Node.js 22+](https://img.shields.io/badge/Node.js-22%2B-19191B?style=flat-square&labelColor=0F0F10&color=232325)
![Next.js 16](https://img.shields.io/badge/Next.js-16-19191B?style=flat-square&labelColor=0F0F10&color=232325)
![Socket.IO 4](https://img.shields.io/badge/Socket.IO-4-19191B?style=flat-square&labelColor=0F0F10&color=232325)
![Players P1-P4](https://img.shields.io/badge/Players-P1--P4-D63F26?style=flat-square&labelColor=0F0F10&color=D63F26)
[![License](https://img.shields.io/badge/License-All%20Rights%20Reserved-19191B?style=flat-square&labelColor=0F0F10&color=232325)](LICENSE)

<br />

[Features](#features) | [OS & Browser Support](#os-and-browser-support) | [Quick Start](#quick-start) | [Architecture](#architecture) | [License](#license)

</div>

---

<p align="center">
  <img src="assets/pictures/hardware/ludex-hero-setup.jpg" alt="Ludex wireless phone controller on a desktop workstation" width="100%" />
</p>

## Features

### Visual Deck Builder & Modular Hardware Controls

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/pictures/ui/controls-showcase-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/pictures/ui/controls-showcase-light.png" />
    <img src="assets/pictures/ui/controls-showcase-dark.png" alt="Ludex modular hardware controls including analog stick, 8-way D-pad, face cluster, triggers, and touchpad" width="100%" />
  </picture>
</p>

- **Drag-and-Drop Workbench (`/console`):** Build custom decks from analog sticks, 8-way D-pads, ABXY/marks face clusters, progressive triggers (`L2`/`R2`), shoulder bumpers (`L1`/`R1`), system pills, and capacitive touchpads.
- **Starter Presets & Local Profiles:** Start from `Dual Stick`, `Gamepad`, `Arcade`, `Motion`, or a blank canvas. Decks save locally in `profiles/` (created automatically on first run) and hot-reload straight onto paired phones without refreshing.
- **Multi-Touch & Motion Capture:** Built on `PointerEvents` with `setPointerCapture`, `60–100 Hz` analog axis rate capping, optional gyroscope/IMU streaming, screen wake lock, and collapsible fullscreen controls.

---

### Interactive Bench, Telemetry & OS Input Bridge

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/pictures/ui/controller-stage-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/pictures/ui/controller-stage-light.png" />
    <img src="assets/pictures/ui/controller-stage-dark.png" alt="Ludex interactive hardware controller bench with P1 to P4 slots and live telemetry" width="100%" />
  </picture>
</p>

- **Native PC & Browser Game Control (`PC Input`):** Route phone inputs directly into installed desktop games and browser games—even when the Host window is minimized.
- **Two Output Modes:**
  - **Xbox 360 (`XInput`, Windows):** Emulates up to four virtual Xbox 360 gamepads (`P1`–`P4`) for Steam, Xbox App, Epic Games, emulators, and Chrome/Edge HTML5 Gamepad API games, forwarding game rumble back to phone vibration.
  - **Key + Mouse (Windows & macOS):** Zero extra drivers or Python packages—maps left stick to `WASD`, right stick/touchpad to mouse look, `A` to `Space`, `L2`/`R2` to right/left click, and `L1`/`R1` to scroll for Minecraft Java and keyboard web games.
- **Safety Pause & Live Telemetry:** Press **`F9`** anytime on your keyboard to pause input and release all held keys, sticks, and buttons.

---

### Zero-Cloud Wi-Fi Pairing & Multi-Player Slots

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/pictures/ui/pairing-workflow-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/pictures/ui/pairing-workflow-light.png" />
    <img src="assets/pictures/ui/pairing-workflow-dark.png" alt="Ludex local Wi-Fi QR pairing flow for players P1 to P4" width="100%" />
  </picture>
</p>

- **Scan and Play (`/c/:room`):** Auto-detects your non-virtual Wi-Fi/Ethernet IPv4 address and generates a scannable LAN QR code—no mobile app install or external cloud server.
- **Local HTTPS & HTTP Dual Stack:** Automatically provisions a self-signed local OpenSSL certificate on `:8443` (required by mobile browsers for motion sensors and WakeLock), with `:3000` HTTP fallback for instant touch-only pairing.
- **1 to 4 Players (`P1`–`P4`):** Room-scoped WebSocket sessions with a `5s` disconnect grace timer so brief Wi-Fi drops reclaim the same player slot.

---

## OS and Browser Support

### Host Computer & OS Input Bridge

<table>
  <thead>
    <tr>
      <th align="left">Host OS</th>
      <th align="center">LAN Server &amp; Workbench</th>
      <th align="center">Xbox 360 (<code>XInput</code> + Rumble)</th>
      <th align="center">Key + Mouse Bridge</th>
      <th align="center">Quick Launcher</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <img src="assets/logos/platforms/windows.svg" alt="Windows" width="18" align="absmiddle" />&nbsp; <strong>Windows</strong>
      </td>
      <td align="center">Supported</td>
      <td align="center">Supported<br /><sub><code>pip install vgamepad</code> + ViGEmBus</sub></td>
      <td align="center">Zero-driver<br /><sub>Win32 <code>SendInput</code></sub></td>
      <td align="center"><a href="start.bat"><code>start.bat</code></a></td>
    </tr>
    <tr>
      <td>
        <img src="assets/logos/platforms/apple.svg" alt="macOS" width="18" align="absmiddle" />&nbsp; <strong>macOS</strong>
      </td>
      <td align="center">Supported</td>
      <td align="center">Windows only<br /><sub><code>vgamepad</code> has no macOS driver</sub></td>
      <td align="center">Zero-package<br /><sub>CoreGraphics + Accessibility</sub></td>
      <td align="center"><a href="start.command"><code>start.command</code></a></td>
    </tr>
    <tr>
      <td>
        <img src="assets/logos/platforms/linux-tux.svg" alt="Linux" width="18" align="absmiddle" />&nbsp; <strong>Linux</strong>
      </td>
      <td align="center">Supported</td>
      <td align="center">Windows only</td>
      <td align="center">Browser telemetry only</td>
      <td align="center"><code>npm run dev</code></td>
    </tr>
  </tbody>
</table>

### Phone Controllers & Browsers

<table>
  <thead>
    <tr>
      <th align="left">Client / Browser</th>
      <th align="center">Multi-Touch Deck</th>
      <th align="center">Motion Sensors (IMU)</th>
      <th align="center">Fullscreen &amp; WakeLock</th>
      <th align="center">Haptics / Gamepad API</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>
        <img src="assets/logos/platforms/android.svg" alt="Android" width="18" align="absmiddle" />&nbsp;
        <img src="assets/logos/platforms/chrome.svg" alt="Chrome" width="18" align="absmiddle" />&nbsp; <strong>Android Chrome</strong>
      </td>
      <td align="center">Full multi-touch</td>
      <td align="center">Supported (HTTPS <code>:8443</code>)</td>
      <td align="center">Native Fullscreen + WakeLock</td>
      <td align="center">Touch haptics + Xbox rumble</td>
    </tr>
    <tr>
      <td>
        <img src="assets/logos/platforms/apple.svg" alt="iOS" width="18" align="absmiddle" />&nbsp;
        <img src="assets/logos/platforms/safari.svg" alt="Safari" width="18" align="absmiddle" />&nbsp; <strong>iOS Safari</strong>
      </td>
      <td align="center">Full multi-touch</td>
      <td align="center">Supported (HTTPS <code>:8443</code>)</td>
      <td align="center">Collapsible bar + WakeLock</td>
      <td align="center">Web Vibration limited by iOS</td>
    </tr>
    <tr>
      <td>
        <img src="assets/logos/platforms/chrome.svg" alt="Desktop Chrome" width="18" align="absmiddle" />&nbsp; <strong>Desktop Chrome / Edge</strong>
      </td>
      <td align="center">Host Console &amp; Workbench</td>
      <td align="center">—</td>
      <td align="center">Desktop view</td>
      <td align="center">HTML5 Gamepad API (via Windows Xbox 360) &amp; WASD web games</td>
    </tr>
  </tbody>
</table>

---

## Quick Start

Requires **Node.js 22+**, **Python 3.10+** (for `PC Input`), and PC + phone on the same Wi-Fi network.

```bash
git clone https://github.com/chil728/ludex.git
cd ludex
npm ci
npm run dev
```

- **One-click launch:** Double-click [`start.bat`](start.bat) on **Windows** or [`start.command`](start.command) on **macOS** to install dependencies, launch the relay, and open `http://localhost:3000/console`.
- **Windows Xbox 360 mode (optional):** Run `python -m pip install vgamepad` once and accept the ViGEmBus driver prompt.
- **macOS Key + Mouse mode:** Enable Terminal (or your IDE) under **System Settings -> Privacy & Security -> Accessibility**, and allow Local Network access if prompted.
- **Production build & tests:** `npm run build && npm start` | `npm test`.

| Step | Action | Result |
| --- | --- | --- |
| **1. Build Deck** | Open `http://localhost:3000/console` and create or customize a layout | Saves locally in `profiles/` and syncs live to paired phones |
| **2. Pair Phone** | Click **Connect** and scan the LAN QR code (`:8443` HTTPS or `:3000` HTTP) | Phone claims the next open slot (`P1`–`P4`) in Safari or Chrome |
| **3. Play** | Click **PC Input**, pick **Xbox 360** or **Key + Mouse**, and focus your game | Phone controls installed PC or browser games (`F9` pauses anytime) |

> **Tip:** To verify Windows Xbox 360 detection, run `joy.cpl` (`Win + R`) or open [hardwaretester.com/gamepad](https://hardwaretester.com/gamepad) in Chrome/Edge. If a phone cannot reach HTTPS on your network, test HTTP-only via `LUDEX_NO_HTTPS=1 npm run dev`.

---

## Architecture

<p align="center">
  <img src="docs/architecture.svg" alt="Ludex LAN Controller Architecture" width="100%" />
</p>

<p align="center">
  <img src="assets/diagrams/os-bridge-flow.svg" alt="Ludex OS Input Bridge Architecture" width="100%" />
</p>

<p align="center">
  <img src="assets/logos/technologies/nodejs.svg" alt="Node.js" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/nextjs.svg" alt="Next.js" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/react.svg" alt="React" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/typescript.svg" alt="TypeScript" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/tailwindcss.svg" alt="Tailwind CSS" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/socketdotio.svg" alt="Socket.IO" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/websocket.svg" alt="WebSocket" height="24" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/openssl.svg" alt="OpenSSL" height="22" />&nbsp;&nbsp;&nbsp;
  <img src="assets/logos/technologies/python.svg" alt="Python" height="24" />
</p>

<p align="center">
  Full technical documentation: <a href="docs/SPEC.md">Specification</a> | <a href="docs/ARCHITECTURE.md">Architecture &amp; Event Contract</a> | <a href="AGENTS.md">Design Governance</a>
</p>

---

## License

Copyright (c) 2026 `chil728`. All Rights Reserved.

Ludex is governed by the [Ludex Source-Available Non-Commercial License](LICENSE). Viewing the source code and running the unmodified application locally are permitted strictly for personal, non-commercial use.

- **No commercial or business use:** Selling, hosting, bundling, commercial venue deployment, or enterprise use is prohibited without prior written permission.
- **No secondary development or derivatives:** Modifying, redistributing, repackaging, or extracting source code, UI components, or brand assets into other projects is prohibited.
- **No AI or ML training:** Scraping, crawling, or ingesting this repository to train, fine-tune, or evaluate AI/ML models or datasets is strictly prohibited.
- **AI ethics and responsible use:** Use in weapons, surveillance, automated game cheating, anti-cheat circumvention, or unsupervised abusive automation is strictly prohibited.

For written authorization or commercial licensing inquiries, contact `chanhinieong@gmail.com`.
