import os from "node:os";

const VIRTUAL_IFACE_PATTERN =
  /vethernet|wsl|hyper-v|virtual|vmware|vbox|docker|tailscale|zerotier|hamachi|nordlynx|wireguard|bluetooth|loopback|utun|tun\d|tap\d|br-|veth|awdl|llw|anpi|bridge\d|^ap\d/i;

const WIFI_IFACE_PATTERN = /wi-?fi|wlan|wireless|airport|^en0$/i;
const ETHERNET_IFACE_PATTERN = /ethernet|lan|enp|eth\d|^en[1-9]\d*$/i;

function isPrivateIpv4(ip) {
  if (ip.startsWith("192.168.")) return 3;
  if (ip.startsWith("10.")) return 2;
  const parts = ip.split(".").map(Number);
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return 1;
  return 0;
}

function scoreInterface(name, address) {
  let score = 0;
  const privateRank = isPrivateIpv4(address);
  score += privateRank * 30;

  if (WIFI_IFACE_PATTERN.test(name)) score += 45;
  else if (ETHERNET_IFACE_PATTERN.test(name)) score += 35;

  if (VIRTUAL_IFACE_PATTERN.test(name)) score -= 120;

  // Common WSL / Hyper-V / Docker subnets tend to live in 172.16-31.x.x
  if (privateRank === 1 && !WIFI_IFACE_PATTERN.test(name)) score -= 10;

  return score;
}

/**
 * Returns non-internal IPv4 addresses sorted from best LAN Wi-Fi/Ethernet match
 * down to virtual/secondary adapters.
 */
export function getLanCandidates() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries) continue;
    for (const entry of entries) {
      const family =
        typeof entry.family === "string" ? entry.family : String(entry.family);
      if (family !== "IPv4") continue;
      if (entry.internal) continue;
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

  const seen = new Set();
  return candidates.filter((item) => {
    if (seen.has(item.address)) return false;
    seen.add(item.address);
    return true;
  });
}

export function getPrimaryLanIp() {
  const candidates = getLanCandidates();
  return candidates[0]?.address ?? "127.0.0.1";
}
