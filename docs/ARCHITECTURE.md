# Ludex Architecture

![System Architecture](architecture.png)

## System Topology

```mermaid
flowchart LR
    subgraph Phones["Phone Clients (P1 to P4)"]
        UI["Touch and IMU Capture"]
        Haptic["Haptic and Profile Engine"]
    end

    subgraph Server["Node.js LAN Relay"]
        HTTP["Express HTTPS\n/ and /c/:room and /api/pair"]
        IO["Socket.IO Engine"]
        Room["Room and Slot Router\nroom:id:host and room:id:ctrl"]
    end

    subgraph Hosts["Host Consumers"]
        Console["Host Console (/)"]
        SDK["Browser Host SDK"]
        Bridge["OS Input Bridge"]
    end

    Phones -- "GET /c/:room" --> HTTP
    UI -- "input:btn / input:axis / input:imu" --> IO
    IO --> Room
    Room -- "slot-tagged stream" --> Console
    Room -- "slot-tagged stream" --> SDK
    Room -- "slot-tagged stream" --> Bridge
    Console -. "fb:haptic / ctrl:profile" .-> Room
    SDK -. "fb:haptic / ctrl:profile" .-> Room
    Room -. "targeted socket.id or room" .-> Haptic
```

## Socket.IO Controller Route

```mermaid
sequenceDiagram
    participant P as Phone (/c/:room)
    participant S as Relay (Socket.IO)
    participant H as Host (/)

    H->>S: register { role: "host", room }
    S-->>H: presence { hosts, slots }

    P->>S: register { role: "ctrl", room, token? }
    S-->>P: slot:assign { slot, token, profile }
    S-->>H: presence { hosts, slots }

    loop Live Input (60 to 120 Hz cap)
        P->>S: input:btn { id, pressed, t }
        S->>H: input:btn { slot, id, pressed, t }
        P->>S: input:axis { id, x, y, t }
        S->>H: input:axis { slot, id, x, y, t }
    end

    H->>S: fb:haptic { slot?, pattern }
    S->>P: fb:haptic { pattern }

    H->>S: ctrl:profile { slot?, profile, schema? }
    S->>P: ctrl:profile { profile, schema? }

    P--xS: disconnect (5s grace timer)
    S-->>H: presence { hosts, slots }
```

## HTTP Routes

| Route | Purpose |
| --- | --- |
| `GET /` | Host Console |
| `GET /c` | Phone Controller (`room = local`) |
| `GET /c/:room` | Phone Controller (scoped room) |
| `GET /api/pair` | Pairing JSON `{ url, room, qr }` |
| `GET /api/health` | Health JSON `{ ok, uptime, rooms }` |

## Socket.IO Event Contract

| Event | Direction | Payload |
| --- | --- | --- |
| `register` | Client to Server | `{ role: "host" \| "ctrl", room, token? }` |
| `slot:assign` | Server to Ctrl | `{ slot, token, profile }` |
| `slot:full` | Server to Ctrl | `{ max }` |
| `presence` | Server to Room | `{ hosts, slots: [{ slot, state, rtt }] }` |
| `input:btn` | Ctrl to Server to Host | `{ slot, id, pressed, t }` |
| `input:axis` | Ctrl to Server to Host | `{ slot, id, x, y, t }` |
| `input:imu` | Ctrl to Server to Host | `{ slot, q \| euler, gyro, t }` |
| `input:reset` | Ctrl to Server to Host | `{ slot }` |
| `fb:haptic` | Host to Server to Ctrl | `{ slot?, pattern }` |
| `ctrl:profile` | Host to Server to Ctrl | `{ slot?, profile, schema? }` |
| `net:ping` / `net:pong` | Bidirectional | `{ id }` |
