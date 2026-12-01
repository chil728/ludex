<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/logos/ludex-logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="assets/brand/logos/ludex-logo-light.svg" />
  <img alt="Ludex" src="assets/brand/logos/ludex-logo-light.svg" height="44" />
</picture>

# Ludex

Turn any phone on your Wi-Fi network into a low-latency wireless game controller for installed PC games and browser games.

<br />

<img src="assets/pictures/hardware/ludex-hero-setup.jpg" alt="Ludex wireless phone controller on a desktop workstation" width="100%" />

</div>

---

## Highlights

- **Visual Deck Builder:** Arrange analog sticks, D-pads, face buttons, triggers, and touchpads to fit your exact phone screen. Layouts save locally in `profiles/` and hot-reload straight onto paired phones.
- **Instant Wi-Fi Pairing:** Scan a local QR code to connect up to four phones (`P1` to `P4`) over LAN with automatic local HTTPS via OpenSSL and a 5-second reconnect grace timer.
- **Universal PC & Web Game Control:** Switch the built-in Windows OS Input Bridge between native **Xbox 360 (`XInput`)** controllers (detected by Windows, Steam, Xbox App, emulators, and Chrome/Edge web games) and zero-driver **Key + Mouse (`SendInput`)** for keyboard-only games like Minecraft Java.

---

## Setup

### Requirements

- **Node.js 22+** and **npm**
- **OpenSSL** (used automatically for local LAN HTTPS; bundled with Git for Windows / MSYS2)
- **Python 3.10+** on Windows *(optional, required for the Windows PC Input Bridge)*
- PC and phone connected to the **same local Wi-Fi network**

### 1. Install and Run Ludex

Use `npm ci` to install all project dependencies cleanly from the lockfile:

```bash
git clone https://github.com/chil728/ludex.git
cd ludex
npm ci
npm run dev
```

For a production build on your local LAN:

```bash
npm ci
npm run build
npm start
```

### 2. Extra Installation: Virtual Xbox 360 Controller (Windows, Optional)

- **Key + Mouse mode** works immediately on Windows with **no extra packages or drivers**.
- **Xbox 360 mode** requires a one-time interactive install of Python `vgamepad` (which also installs the Windows **ViGEmBus** driver — accept the Windows UAC prompt when it appears):

```powershell
python -m pip install vgamepad
```

---

## How to Use

### Step 1 — Create or Customize a Controller Deck

1. Open `http://localhost:3000/console` on your computer.
2. Pick a starter layout or open an existing deck in the **Workbench** (`/console/<profile-id>`).
3. Drag, resize, and configure controls on the phone frame, then click **Save**. Saved changes push directly to any connected phone without refreshing.

### Step 2 — Pair Your Phone Over Wi-Fi

1. Click **Connect** in the Workbench or Console to open the room QR code.
2. Scan the QR code on your phone (or open the printed LAN link in Safari or Chrome).
3. On the first HTTPS scan, accept the local self-signed certificate warning once (**Advanced** -> **Proceed**), or switch to **HTTP (3000)** under **Host settings** for touch-only play with zero certificate prompts.
4. Your phone claims the next open slot (`P1` to `P4`). Tap the top status strip on your phone anytime to switch themes, toggle fullscreen or hide the bar, change layouts, enable motion sensors, or return to the Host Console.

### Step 3 — Control Installed PC Games & Web Games

1. In the Workbench top bar, click **PC Input** next to **Connect**.
2. Pick the output mode that matches your game:

| Mode | Best For | Setup |
| --- | --- | --- |
| **Xbox 360** | Steam, Xbox App, Epic Games, emulators, and Chrome/Edge browser games (HTML5 Gamepad API) | Requires `python -m pip install vgamepad` + ViGEmBus |
| **Key + Mouse** | Minecraft Java, WASD web games, and keyboard-only desktop games | Ready out of the box on Windows |

3. Click into your game window and play from your phone.
4. Press **`F9`** on your PC keyboard anytime to pause input and release all held keys, buttons, and sticks so you can switch back to the Host window (press **`F9`** again to resume).

> **Verify Windows controller detection:** After enabling **Xbox 360** mode, press `Win + R`, run `joy.cpl`, and confirm **`Controller (XBOX 360 For Windows)`** responds to your phone inputs — or test in Chrome/Edge at [hardwaretester.com/gamepad](https://hardwaretester.com/gamepad).

---

## How It Works

### LAN Controller Flow

<img src="docs/architecture.svg" alt="Ludex LAN Controller Architecture" width="100%" />

### Windows OS Input Bridge

<img src="assets/diagrams/os-bridge-flow.svg" alt="Ludex Windows OS Input Bridge Architecture" width="100%" />

---

## Tech Stack & Platforms

<table>
  <thead>
    <tr>
      <th align="center">Runtime & Web</th>
      <th align="center">Transport & Security</th>
      <th align="center">OS Input Bridge</th>
      <th align="center">Platforms & Browsers</th>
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

- **Phone cannot open the LAN URL:** Confirm both devices are on the same Wi-Fi network (not a guest network with client isolation) and allow Node.js through Windows Firewall on ports `3000` and `8443`.
- **Phone shows `Relay offline`:** Make sure Ludex is running via `npm run dev` or `npm start` rather than plain `next dev`.
- **Xbox 360 mode says driver missing:** Run `python -m pip install vgamepad` in your own PowerShell window and accept the ViGEmBus installer prompt, then click **Re-check** inside **PC Input**.

---

## Further Documentation

- [docs/SPEC.md](docs/SPEC.md) — Technical specification, stack details, and directory layout
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Full HTTP routes, Socket.IO event contract, and button mappings
- [AGENTS.md](AGENTS.md) — Design tokens, direction, and engineering governance

---

## License

Copyright (c) 2026 chil728. All Rights Reserved.

Ludex is distributed under the [Ludex Source-Available Non-Commercial License](LICENSE). You may view the source code and run the unmodified application locally for personal, non-commercial use only.

- **No commercial or business use:** Selling, hosting, bundling, or enterprise deployment is prohibited without prior written permission.
- **No secondary development or derivatives:** Modifying, redistributing, repackaging, or reusing code and assets in other projects is prohibited.
- **No AI or ML training:** Scraping or ingesting this repository to train, fine-tune, or evaluate AI/ML models or datasets is strictly prohibited.
- **AI ethics and responsible use:** Use in weapons, surveillance, automated game cheating, anti-cheat circumvention, or unsupervised abusive automation is strictly prohibited.

For written authorization or commercial licensing inquiries, contact `chanhinieong@gmail.com`.
