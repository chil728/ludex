"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Copy, RefreshCw, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Keycap } from "@/components/ui/keycap";
import { QrCode } from "@/components/ui/qr-code";
import type { DeckProfile } from "@/lib/profile-types";
import type {
  PairApiResponse,
  PairCandidate,
  RoomPresence,
  SlotId,
} from "@/lib/socket-types";
import { useHostRoom } from "@/lib/use-host-room";
import { cn } from "@/lib/utils";

const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const SLOTS: SlotId[] = ["P1", "P2", "P3", "P4"];
const EASE = [0.22, 1, 0.36, 1] as const;

function generateRoomCode(): string {
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

export interface ConnectPhoneModalProps {
  open: boolean;
  onClose: () => void;
  profile: DeckProfile;
  onUpdateRoomCode?: (code: string) => void;
  presence?: RoomPresence | null;
  onTestHaptic?: (pattern?: number[], slot?: SlotId) => void;
}

export function ConnectPhoneModal({
  open,
  onClose,
  profile,
  onUpdateRoomCode,
  presence: externalPresence,
  onTestHaptic: externalTestHaptic,
}: ConnectPhoneModalProps) {
  const [roomCode, setRoomCode] = React.useState(profile.roomCode || "A7K2");
  const [lanIp, setLanIp] = React.useState("");
  const [port, setPort] = React.useState("8443");
  const [protocol, setProtocol] = React.useState<"https" | "http">("https");
  const [httpPort, setHttpPort] = React.useState(3000);
  const [httpsPort, setHttpsPort] = React.useState(8443);
  const [httpsReady, setHttpsReady] = React.useState(false);
  const [candidates, setCandidates] = React.useState<PairCandidate[]>([]);
  const [hostOpen, setHostOpen] = React.useState(false);
  const [urlCopied, setUrlCopied] = React.useState(false);

  const manageOwnRoom = open && externalPresence === undefined;
  const ownRoom = useHostRoom({
    roomCode,
    profile,
    enabled: manageOwnRoom,
  });

  const activePresence = externalPresence ?? ownRoom.presence;
  const sendHaptic = externalTestHaptic ?? ownRoom.sendHaptic;

  React.useEffect(() => {
    setRoomCode(profile.roomCode || "A7K2");
  }, [profile.id, profile.roomCode]);

  // Fetch detected LAN IPv4 address, active HTTP/HTTPS ports, and TLS readiness
  React.useEffect(() => {
    if (!open) return;
    let active = true;

    fetch(`/api/pair?room=${encodeURIComponent(profile.roomCode || "LOCAL")}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: PairApiResponse | null) => {
        if (!active || !data) return;
        setCandidates(Array.isArray(data.candidates) ? data.candidates : []);
        setHttpPort(data.httpPort);
        setHttpsPort(data.httpsPort);
        setHttpsReady(data.httpsReady);
        setLanIp((prev) => prev || data.ip);
        setProtocol(data.protocol);
        setPort(String(data.port));
      })
      .catch(() => {
        if (!active || typeof window === "undefined") return;
        const { hostname, protocol: locProto, port: locPort } = window.location;
        if (hostname && hostname !== "localhost" && hostname !== "127.0.0.1") {
          setLanIp((prev) => prev || hostname);
        }
        const nextProto = locProto === "https:" ? "https" : "http";
        setProtocol(nextProto);
        setPort(locPort || (nextProto === "https" ? "8443" : "3000"));
      });

    return () => {
      active = false;
    };
  }, [open, profile.roomCode]);

  React.useEffect(() => {
    if (!open) return;
    setHostOpen(false);
    setUrlCopied(false);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const cleanCode = roomCode.trim().toUpperCase() || "LOCAL";
  const cleanIp = lanIp.trim() || "127.0.0.1";
  const cleanPort = port.trim() || (protocol === "https" ? String(httpsPort) : String(httpPort));
  const pairUrl = `${protocol}://${cleanIp}:${cleanPort}/c/${cleanCode}`;

  const commitRoomCode = (raw: string) => {
    const normalized = raw.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
    setRoomCode(normalized);
    if (normalized.length >= 2) {
      onUpdateRoomCode?.(normalized);
    }
  };

  const handleRandomizeRoom = () => {
    const next = generateRoomCode();
    setRoomCode(next);
    onUpdateRoomCode?.(next);
  };

  const handleSelectProtocol = (nextProto: "https" | "http") => {
    setProtocol(nextProto);
    setPort(String(nextProto === "https" ? httpsPort : httpPort));
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(pairUrl);
      setUrlCopied(true);
      window.setTimeout(() => setUrlCopied(false), 1400);
    } catch {
      setUrlCopied(false);
    }
  };

  const connectedSlots = activePresence?.slots.filter((s) => s.state === "connected") ?? [];

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-phone-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: EASE }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.18, ease: EASE }}
            className="relative z-10 flex w-full max-w-[432px] flex-col overflow-hidden rounded-[16px] border border-hairline-strong bg-card text-card-foreground"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
              <h2
                id="connect-phone-modal-title"
                className="truncate text-[15px] font-medium tracking-[-0.01em] text-foreground"
              >
                Pair {profile.name}
              </h2>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={onClose}
                aria-label="Close"
              >
                <X className="size-4" strokeWidth={1.5} />
              </Button>
            </div>

            {/* Scannable QR Stage */}
            <div className="flex items-center justify-center border-b border-border bg-deep px-6 py-7">
              <div className="rounded-[12px] border border-hairline-strong bg-[#FFFFFF] p-4">
                <QrCode
                  value={pairUrl}
                  size={192}
                  level="M"
                  label={`Pairing QR code for ${pairUrl}`}
                />
              </div>
            </div>

            {/* Pairing Controls */}
            <div className="space-y-4 px-5 py-5">
              {/* Room Code */}
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="connect-room-code"
                  className="text-[13px] font-medium text-muted-foreground"
                >
                  Room code
                </label>

                <div className="flex items-center gap-2">
                  <input
                    id="connect-room-code"
                    type="text"
                    value={roomCode}
                    onChange={(e) => commitRoomCode(e.target.value)}
                    placeholder="A7K2"
                    maxLength={8}
                    className="h-9 w-28 rounded-[8px] border border-hairline-strong bg-well px-3 text-center font-mono text-sm font-medium uppercase tracking-[0.12em] text-foreground tabular outline-none transition-[border-color] duration-150 focus:border-primary"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleRandomizeRoom}
                    aria-label="Generate new room code"
                    title="New room code"
                  >
                    <RefreshCw className="size-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>

              {/* Direct Pairing Link */}
              <div className="flex items-center gap-2">
                <div className="flex h-9 min-w-0 flex-1 items-center rounded-[8px] border border-border bg-well px-3 font-mono text-xs text-muted-foreground tabular">
                  <span className="truncate">{pairUrl}</span>
                </div>

                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={handleCopyUrl}
                  className="h-9 shrink-0 px-4"
                >
                  {urlCopied ? (
                    <Check className="size-4" strokeWidth={1.5} />
                  ) : (
                    <Copy className="size-4" strokeWidth={1.5} />
                  )}
                  <span>{urlCopied ? "Copied" : "Copy link"}</span>
                </Button>
              </div>

              {/* Collapsible Local Host Settings */}
              <div className="border-t border-border pt-3">
                <button
                  type="button"
                  onClick={() => setHostOpen((prev) => !prev)}
                  aria-expanded={hostOpen}
                  className="flex w-full items-center justify-between gap-3 text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground"
                >
                  <span>Host settings</span>
                  <span className="inline-flex items-center gap-1 text-text-tertiary">
                    <span>{hostOpen ? "Hide" : "Edit"}</span>
                    <ChevronDown
                      className={cn(
                        "size-4 transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        hostOpen && "rotate-180"
                      )}
                      strokeWidth={1.5}
                    />
                  </span>
                </button>

                {hostOpen && (
                  <div className="mt-3 space-y-3">
                    {/* Protocol switch (HTTPS TLS vs plain HTTP) */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Protocol</span>
                      <div className="inline-flex rounded-[8px] border border-border bg-well p-0.5">
                        <button
                          type="button"
                          onClick={() => handleSelectProtocol("https")}
                          disabled={!httpsReady}
                          className={cn(
                            "h-7 rounded-[6px] px-2.5 font-mono text-xs transition-colors duration-150 disabled:opacity-40",
                            protocol === "https"
                              ? "bg-card text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          HTTPS ({httpsPort})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectProtocol("http")}
                          className={cn(
                            "h-7 rounded-[6px] px-2.5 font-mono text-xs transition-colors duration-150",
                            protocol === "http"
                              ? "bg-card text-foreground"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          HTTP ({httpPort})
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-8 space-y-1">
                        <label
                          htmlFor="connect-lan-ip"
                          className="block text-xs text-muted-foreground"
                        >
                          Local IP
                        </label>
                        <input
                          id="connect-lan-ip"
                          type="text"
                          value={lanIp}
                          onChange={(e) => setLanIp(e.target.value)}
                          placeholder="192.168.1.42"
                          className="h-9 w-full rounded-[8px] border border-border bg-well px-3 font-mono text-xs text-foreground tabular outline-none transition-[border-color] duration-150 focus:border-primary"
                        />
                      </div>

                      <div className="col-span-4 space-y-1">
                        <label
                          htmlFor="connect-lan-port"
                          className="block text-xs text-muted-foreground"
                        >
                          Port
                        </label>
                        <input
                          id="connect-lan-port"
                          type="text"
                          value={port}
                          onChange={(e) =>
                            setPort(e.target.value.replace(/[^0-9]/g, "").slice(0, 5))
                          }
                          placeholder={protocol === "https" ? "8443" : "3000"}
                          className="h-9 w-full rounded-[8px] border border-border bg-well px-3 font-mono text-xs text-foreground tabular outline-none transition-[border-color] duration-150 focus:border-primary"
                        />
                      </div>
                    </div>

                    {candidates.length > 1 && (
                      <div className="space-y-1">
                        <span className="block text-xs text-muted-foreground">
                          Detected adapters
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {candidates.slice(0, 4).map((cand) => (
                            <button
                              key={cand.address}
                              type="button"
                              onClick={() => setLanIp(cand.address)}
                              className={cn(
                                "rounded-[6px] border px-2 py-1 font-mono text-[11px] tabular transition-colors duration-150",
                                lanIp === cand.address
                                  ? "border-primary bg-card text-foreground"
                                  : "border-border bg-well text-muted-foreground hover:text-foreground"
                              )}
                            >
                              {cand.address}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-3">
              <div className="flex items-center gap-2" aria-label="Controller slots">
                {SLOTS.map((slotId) => {
                  const slotInfo = activePresence?.slots.find((s) => s.slot === slotId);
                  const isConnected = slotInfo?.state === "connected";
                  const isGrace = slotInfo?.state === "grace";
                  return (
                    <span
                      key={slotId}
                      title={
                        isConnected
                          ? `${slotId} connected${slotInfo?.rtt !== null ? ` (${slotInfo?.rtt} ms)` : ""}`
                          : isGrace
                            ? `${slotId} reconnecting`
                            : `${slotId} empty`
                      }
                    >
                      <Keycap
                        size="sm"
                        className={cn(
                          isConnected && "border-primary bg-primary text-primary-foreground",
                          isGrace && "border-hairline-strong text-muted-foreground opacity-70"
                        )}
                      >
                        {slotId}
                      </Keycap>
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {connectedSlots.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => sendHaptic([24, 32, 24])}
                  >
                    <Smartphone className="size-3.5" strokeWidth={1.5} />
                    <span>Vibrate</span>
                  </Button>
                )}

                <Button type="button" variant="outline" size="sm" onClick={onClose}>
                  Done
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
