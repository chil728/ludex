import os from "node:os";

export interface LanCandidate {
  interface: string;
  address: string;
  virtual: boolean;
  score: number;
}

export interface RoomSummary {
  room: string;
  hosts: number;
  controllers: number;
  grace: number;
}

export interface LudexRuntime {
  startedAt: number;
  httpPort: number;
  httpsPort: number;
  httpsReady: boolean;
  lanCandidates: LanCandidate[];
  primaryIp: string;
  roomManager?: {
    getSummary: () => RoomSummary[];
    getPresence: (roomId: string) => unknown;
  };
  tlsInfo?: {
    certPath: string;
    reused: boolean;
    ips: string[];
  } | null;
}

const VIRTUAL_IFACE_PATTERN =
  /vethernet|wsl|hyper-v|virtual|vmware|vbox|docker|tailscale|zerotier|hamachi|nordlynx|wireguard|bluetooth|loopback|utun|tun\d|tap\d|br-|veth/i;
const WIFI_IFACE_PATTERN = /wi-?fi|wlan|wireless|airport|en0/i;
const ETHERNET_IFACE_PATTERN = /ethernet|lan|enp|eth\d/i;

function isPrivateIpv4(ip: string): number {
  if (ip.startsWith("192.168.")) return 3;
  if (ip.startsWith("10.")) return 2;
  const parts = ip.split(".").map(Number);
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return 1;
  return 0;
}

function scoreInterface(name: string, address: string): number {
  let score = isPrivateIpv4(address) * 30;
  if (WIFI_IFACE_PATTERN.test(name)) score += 45;
  else if (ETHERNET_IFACE_PATTERN.test(name)) score += 35;
  if (VIRTUAL_IFACE_PATTERN.test(name)) score -= 120;
  if (isPrivateIpv4(address) === 1 && !WIFI_IFACE_PATTERN.test(name)) score -= 10;
  return score;
}

export function discoverLanCandidates(): LanCandidate[] {
  const interfaces = os.networkInterfaces();
  const candidates: LanCandidate[] = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      const family =
        typeof entry.family === "string" ? entry.family : String(entry.family);
      if (family !== "IPv4" || entry.internal) continue;
      if (!entry.address || entry.address.startsWith("169.254.")) continue;

      candidates.push({
        interface: name,
        address: entry.address,
        virtual: VIRTUAL_IFACE_PATTERN.test(name),
        score: scoreInterface(name, entry.address),
      });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  const seen = new Set<string>();
  return candidates.filter((item) => {
    if (seen.has(item.address)) return false;
    seen.add(item.address);
    return true;
  });
}

export function getLudexRuntime(): LudexRuntime | null {
  const g = globalThis as typeof globalThis & {
    __ludexRuntime?: LudexRuntime;
  };
  return g.__ludexRuntime ?? null;
}

export function normalizeRoomCode(raw: string | null | undefined): string {
  if (!raw) return "LOCAL";
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 16);
  return cleaned || "LOCAL";
}
