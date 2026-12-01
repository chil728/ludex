# Ludex Architecture

![System Architecture](architecture.svg)

## System Topology

```mermaid
flowchart LR
    subgraph Phones["Phone Clients (P1 to P4)"]
        UI["Touch and IMU Capture"]
        Haptic["Haptic and Profile Engine"]
    end

    subgraph Server["Node.js LAN Relay (server/index.mjs)"]
        HTTP["Dual HTTP :3000 & HTTPS :8443\nNext.js + /api/pair + /api/bridge + /api/health"]
        IO["Socket.IO 4 Engine\nWebSocket-first + Polling fallback"]
        Room["Room and Slot Router\nroom:id:host and room:id:ctrl"]
        BridgeMgr["OS Bridge Manager\nserver/bridge.mjs"]
    end

    subgraph Bridge["Windows Input Worker (bridge_worker.py)"]
        Xbox["Virtual Xbox 360 (XInput)\nvgamepad + ViGEmBus (P1-P4)"]
        Kbm["Keyboard & Mouse\nWin32 SendInput (Scan Codes + Mouse)"]
    end

    subgraph Targets["Host & Game Targets"]
        Console["Host Console & Workbench (/console)"]
        Games["Installed PC Games\nSteam, Xbox App, Minecraft, Emulators"]
        WebGames["Browser Games\nHTML5 Gamepad API & Keyboard"]
    end

    Phones -- "GET /c/:room" --> HTTP
    UI -- "input:btn / input:axis / input:imu" --> IO
    IO --> Room
    Room -- "slot-tagged stream" --> Console
    Room -- "direct server hooks" --> BridgeMgr
    BridgeMgr -- "NDJSON stdin IPC" --> Xbox
    BridgeMgr -- "NDJSON stdin IPC" --> Kbm
    Xbox -- "XInput P1-P4" --> Games
    Xbox -- "Gamepad API" --> WebGames
    Kbm -- "Scan codes & mouse" --> Games
    Kbm -- "Keyboard & mouse" --> WebGames
    Xbox -. "game rumble stdout" .-> BridgeMgr
    BridgeMgr -. "fb:haptic" .-> Room
    Console -. "fb:haptic / ctrl:profile" .-> Room
    Console -. "POST /api/bridge" .-> BridgeMgr
    Room -. "targeted socket.id or room" .-> Haptic
```

## Socket.IO and OS Bridge Flow

```mermaid
sequenceDiagram
    participant P as Phone (/c/:room)
    participant S as Relay (Socket.IO)
    participant H as Host Workbench (/console)
    participant B as OS Bridge (bridge_worker.py)
    participant G as PC / Web Game

    H->>S: register { role: "host", room, schema }
    S-->>H: presence { hosts, slots }
    H->>S: POST /api/bridge { mode: "xbox" | "kbm", room }
    S->>B: spawn --mode xbox|kbm

    P->>S: register { role: "ctrl", room, token? }
    S-->>P: slot:assign { slot, token, profile, schema }
    S-->>H: presence { hosts, slots }

    loop Live Input (60 to 100 Hz axis cap)
        P->>S: input:btn { id, pressed, t }
        S->>H: input:btn { slot, id, pressed, t }
        S->>B: {"type":"btn","slot":"P1","id":"A","pressed":true}
        B->>G: XInput button / Win32 SendInput key

        P->>S: input:axis { id, x, y, t }
        S->>H: input:axis { slot, id, x, y, t }
        S->>B: {"type":"axis","slot":"P1","id":"LS","x":0.8,"y":-0.5}
        B->>G: XInput thumbstick / WASD or Mouse move
    end

    G-->>B: XInput motor rumble
    B-->>S: {"type":"haptic","slot":"P1","pattern":[42]}
    S-->>P: fb:haptic { pattern: [42] }

    H->>S: ctrl:profile { slot?, profile, schema? }
    S->>P: ctrl:profile { profile, schema? }

    P--xS: disconnect (immediate input:reset + 5s grace timer)
    S->>B: {"type":"reset","slot":"P1"}
    S-->>H: presence { hosts, slots }
```

## HTTP Routes

| Route | Methods | Purpose |
| --- | --- | --- |
| `/` | `GET` | Product landing page and interactive hardware controller |
| `/console` | `GET` | Host Console profile library |
| `/console/:id` | `GET` | Visual Deck Workbench, inspector, and PC Input bridge control |
| `/c` | `GET` | Phone Controller (`room = LOCAL`) |
| `/c/:room` | `GET` | Phone Controller (scoped room) |
| `/ui` | `GET` | Component workbench |
| `/api/pair` | `GET` | Pairing JSON `{ url, httpUrl, httpsUrl, room, ip, candidates, port, httpPort, httpsPort, httpsReady, protocol, qr }` |
| `/api/health` | `GET` | Health JSON `{ ok, relayActive, uptime, rooms, httpsReady, httpPort, httpsPort, lanIp }` |
| `/api/bridge` | `GET`, `POST` | Inspect driver readiness (`ViGEmBus`, `vgamepad`, `SendInput`) or switch OS bridge mode (`off`, `xbox`, `kbm`) |
| `/api/profiles` | `GET`, `POST` | List or create local JSON profiles in `profiles/` |
| `/api/profiles/:id` | `GET`, `PATCH`, `DELETE` | Read, update, or delete a deck profile |
| `/api/profiles/:id/duplicate` | `POST` | Duplicate a deck profile |
| `/api/rooms/:room/profile` | `GET` | Resolve a saved deck profile matching `:room` |

## Socket.IO Event Contract

| Event | Direction | Payload |
| --- | --- | --- |
| `register` | Client to Server | `{ role: "host" \| "ctrl", room, token?, profile?, schema? }` |
| `slot:assign` | Server to Ctrl | `{ room, slot, token, profile, schema? }` |
| `slot:full` | Server to Ctrl | `{ max }` |
| `presence` | Server to Room | `{ room, hosts, slots: [{ slot, state, rtt, connectedAt }] }` |
| `input:btn` | Ctrl to Server to Host & Bridge | `{ slot, id, pressed, t }` |
| `input:axis` | Ctrl to Server to Host & Bridge | `{ slot, id, x, y, t }` |
| `input:imu` | Ctrl to Server to Host | `{ slot, q \| euler, gyro, t }` |
| `input:reset` | Ctrl to Server to Host & Bridge | `{ slot }` |
| `fb:haptic` | Host or Bridge to Ctrl | `{ slot?, pattern }` |
| `ctrl:profile` | Host to Server to Ctrl | `{ slot?, profile, schema? }` |
| `net:ping` / `net:pong` | Bidirectional | `{ id, rtt? }` / `{ id, serverTime }` |

## Windows OS Input Bridge Mappings

### Xbox 360 Mode (`mode: "xbox"`)
Emulates native Windows `XInput` controllers via `vgamepad` + `ViGEmBus` for installed PC games and browser `navigator.getGamepads()` games.

| Ludex Control | Xbox 360 Output |
| --- | --- |
| `LS` / `RS` / `TOUCH` | Left Stick / Right Stick (`y` inverted to XInput coordinates) |
| `L2` / `R2` | Analog Left Trigger / Right Trigger (`0.0`–`1.0`) |
| `L1` / `R1`, `L3` / `R3` | `LB` / `RB`, Left Thumb Click / Right Thumb Click |
| `A` (`CROSS`), `B` (`CIRCLE`), `X` (`SQUARE`), `Y` (`TRIANGLE`) | Xbox `A`, `B`, `X`, `Y` |
| `DPAD_UP/DOWN/LEFT/RIGHT` | Xbox D-Pad Up, Down, Left, Right |
| `START` (`OPTIONS`), `SELECT` (`SHARE`), `HOME` | Start, Back, Guide |
| Game Force Feedback | Relayed back to the matching phone slot via `fb:haptic` |

### Key + Mouse Mode (`mode: "kbm"`)
Zero-driver fallback using Win32 `SendInput` Set-1 hardware scan codes and relative mouse deltas (for keyboard-only games such as Minecraft Java or WASD web games).

| Ludex Control | Windows Keyboard / Mouse Output |
| --- | --- |
| `LS` | `W` / `A` / `S` / `D` (threshold `0.28`) |
| `RS` / `TOUCH` | Relative mouse look (`MOUSEEVENTF_MOVE`) |
| `A` (`CROSS`) / `B` (`CIRCLE`) | `Space` / `Left Shift` |
| `X` (`SQUARE`) / `Y` (`TRIANGLE`) | `E` / `Q` |
| `L3` / `R3` | `Left Ctrl` / `F5` |
| `R2` (`TOUCHPAD`) / `L2` | Left Mouse Click / Right Mouse Click |
| `L1` (`DPAD_LEFT`) / `R1` (`DPAD_RIGHT`) | Mouse Wheel Up / Mouse Wheel Down |
| `DPAD_UP` / `DPAD_DOWN` | `E` / `Left Shift` |
| `START` (`OPTIONS`) / `SELECT` (`SHARE`) | `Esc` / `Tab` |
