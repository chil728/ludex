import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const DEFAULT_CERTS_DIR = path.join(process.cwd(), "certs");
const CERT_MAX_AGE_MS = 300 * 24 * 60 * 60 * 1000; // Regenerate after 300 days

const WINDOWS_OPENSSL_FALLBACKS = [
  "C:\\msys64\\ucrt64\\bin\\openssl.exe",
  "C:\\Program Files\\Git\\usr\\bin\\openssl.exe",
  "C:\\Program Files\\OpenSSL-Win64\\bin\\openssl.exe",
];

const MACOS_OPENSSL_CANDIDATES = [
  "/opt/homebrew/opt/openssl@3/bin/openssl",
  "/usr/local/opt/openssl@3/bin/openssl",
  "/opt/homebrew/bin/openssl",
  "/usr/local/bin/openssl",
  "/usr/bin/openssl",
];

export function resolveOpenSslBinary() {
  if (process.env.OPENSSL_BIN && fs.existsSync(process.env.OPENSSL_BIN)) {
    return process.env.OPENSSL_BIN;
  }

  if (process.platform === "darwin") {
    for (const candidate of MACOS_OPENSSL_CANDIDATES) {
      if (fs.existsSync(candidate)) {
        try {
          execFileSync(candidate, ["version"], { stdio: "ignore" });
          return candidate;
        } catch {
          // Try next macOS OpenSSL candidate
        }
      }
    }
  }

  try {
    execFileSync("openssl", ["version"], {
      stdio: "ignore",
      windowsHide: true,
    });
    return "openssl";
  } catch {
    // Fall through to well-known Windows install paths
  }

  for (const candidate of WINDOWS_OPENSSL_FALLBACKS) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

function buildOpenSslConfig(ips) {
  const uniqueIps = Array.from(
    new Set(["127.0.0.1", ...ips.filter((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip))])
  );

  const sanLines = [
    "DNS.1 = localhost",
    ...uniqueIps.map((ip, index) => `IP.${index + 1} = ${ip}`),
  ];

  return [
    "[req]",
    "default_bits = 2048",
    "prompt = no",
    "default_md = sha256",
    "distinguished_name = dn",
    "x509_extensions = v3_req",
    "",
    "[dn]",
    "CN = Ludex Local Controller",
    "O = Ludex LAN",
    "",
    "[v3_req]",
    "basicConstraints = CA:FALSE",
    "keyUsage = digitalSignature, keyEncipherment",
    "extendedKeyUsage = serverAuth",
    "subjectAltName = @alt_names",
    "",
    "[alt_names]",
    ...sanLines,
    "",
  ].join("\n");
}

function hasValidCachedCert(keyPath, certPath, metaPath, requiredIps) {
  if (!fs.existsSync(keyPath) || !fs.existsSync(certPath) || !fs.existsSync(metaPath)) {
    return false;
  }

  try {
    const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
    if (typeof meta.generatedAt !== "number") return false;
    if (Date.now() - meta.generatedAt > CERT_MAX_AGE_MS) return false;

    const covered = new Set(Array.isArray(meta.ips) ? meta.ips : []);
    for (const ip of requiredIps) {
      if (!covered.has(ip)) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensures a local self-signed TLS certificate exists in `certs/` covering
 * `localhost`, `127.0.0.1`, and all current LAN IPv4 addresses.
 */
export function ensureLocalTlsCert(lanIps = [], certsDir = DEFAULT_CERTS_DIR) {
  const keyPath = path.join(certsDir, "ludex-key.pem");
  const certPath = path.join(certsDir, "ludex-cert.pem");
  const metaPath = path.join(certsDir, "ludex-meta.json");
  const confPath = path.join(certsDir, "ludex-openssl.cnf");

  const requiredIps = Array.from(
    new Set(["127.0.0.1", ...lanIps.filter((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip))])
  );

  if (hasValidCachedCert(keyPath, certPath, metaPath, requiredIps)) {
    return {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
      keyPath,
      certPath,
      ips: requiredIps,
      reused: true,
    };
  }

  const opensslBin = resolveOpenSslBinary();
  if (!opensslBin) {
    return null;
  }

  fs.mkdirSync(certsDir, { recursive: true });
  fs.writeFileSync(confPath, buildOpenSslConfig(requiredIps), "utf8");

  try {
    execFileSync(
      opensslBin,
      [
        "req",
        "-x509",
        "-sha256",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        keyPath,
        "-out",
        certPath,
        "-days",
        "365",
        "-config",
        confPath,
        "-extensions",
        "v3_req",
      ],
      {
        stdio: "pipe",
        windowsHide: true,
      }
    );

    fs.writeFileSync(
      metaPath,
      JSON.stringify(
        {
          generatedAt: Date.now(),
          ips: requiredIps,
          opensslBin,
        },
        null,
        2
      ),
      "utf8"
    );

    return {
      key: fs.readFileSync(keyPath),
      cert: fs.readFileSync(certPath),
      keyPath,
      certPath,
      ips: requiredIps,
      reused: false,
    };
  } finally {
    try {
      fs.unlinkSync(confPath);
    } catch {
      // Ignore cleanup error
    }
  }
}
