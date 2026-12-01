"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Mail } from "lucide-react";
import { BrandLogo, LudexWordmark } from "@/components/ui/brand-logo";
import { BrandLogo as TechBrandLogo } from "@/components/ui/brand-logos";
import { MaterialIcon } from "@/components/ui/material-icon";
import { cn } from "@/lib/utils";

const CONTACT_EMAIL = "chanhinieong@gmail.com";
const GITHUB_REPOS_URL = "https://github.com/chil728?tab=repositories";
const INSTAGRAM_URL = "https://www.instagram.com/hin.___04/";
const EASE = [0.22, 1, 0.36, 1] as const;

const FOOTER_NAV_ITEMS = [
  {
    href: "/",
    label: "Home",
    icon: "home-outline" as const,
  },
  {
    href: "/console",
    label: "Console",
    icon: "tune" as const,
  },
];

export function SiteFooter() {
  const [copiedEmail, setCopiedEmail] = React.useState(false);
  const [wordmarkHovered, setWordmarkHovered] = React.useState(false);
  const [wordmarkPos, setWordmarkPos] = React.useState({ x: 50, y: 50 });

  const handleWordmarkMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    setWordmarkPos({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <footer className="relative z-0 -mt-10 bg-deep pt-24 pb-2 text-foreground md:sticky md:bottom-0 sm:pt-28 sm:pb-4">
      <div className="mx-auto flex min-h-[440px] max-w-[1360px] flex-col justify-between gap-12 px-6 sm:min-h-[500px] sm:gap-14 sm:px-8">
        {/* Top Architectural Brand, Navigation, and Contact Grid */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Brand, Description, and Copyright Column */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <BrandLogo size="lg" />
                <LudexWordmark className="text-[22px]" />
              </div>
              <p className="max-w-[38ch] text-sm leading-[1.65] text-muted-foreground">
                Local Socket.IO game controller turning phones on your Wi-Fi network into low-latency hardware inputs.
              </p>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <div className="text-xs text-muted-foreground">
                <span>© 2026 Ludex</span>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-text-tertiary tabular">
                <span>v1.0.0</span>
                <a
                  href="https://github.com/chil728/ludex/blob/main/LICENSE"
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  All Rights Reserved
                </a>
                <span>Node.js 22+</span>
              </div>
            </div>
          </div>

          {/* Navigation Column (Clean bare icons and links) */}
          <div className="space-y-4 lg:col-span-3">
            <h3 className="text-sm font-medium text-foreground">Navigation</h3>
            <ul className="flex flex-col gap-1">
              {FOOTER_NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group inline-flex min-h-[40px] items-center gap-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <MaterialIcon
                      name={item.icon}
                      size={16}
                      className="text-muted-foreground transition-colors duration-150 group-hover:text-primary"
                    />
                    <span className="font-medium">{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Links (Open hairline layout, zero card/icon backgrounds) */}
          <div className="space-y-4 lg:col-span-4">
            <h3 className="text-sm font-medium text-foreground">Contact</h3>

            <div className="divide-y divide-border border-y border-border">
              {/* Email Copy Control */}
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={copiedEmail ? "Email address copied" : "Copy contact email address"}
                className="group flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Mail
                    size={16}
                    strokeWidth={1.6}
                    aria-hidden="true"
                    className="shrink-0 text-muted-foreground transition-colors duration-150 group-hover:text-primary"
                  />
                  <span className="truncate font-mono text-xs text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                    {CONTACT_EMAIL}
                  </span>
                </span>

                <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                  <AnimatePresence mode="wait" initial={false}>
                    {copiedEmail ? (
                      <motion.span
                        key="copied"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE }}
                        className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-primary"
                      >
                        <MaterialIcon name="check" size={14} />
                        <span>Copied</span>
                      </motion.span>
                    ) : (
                      <motion.span
                        key="copy"
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.16, ease: EASE }}
                        className="inline-flex items-center text-muted-foreground transition-colors duration-150 group-hover:text-foreground"
                      >
                        <MaterialIcon name="content-copy-outline" size={15} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </button>

              {/* Social Links Row: GitHub + Instagram */}
              <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                <a
                  href={GITHUB_REPOS_URL}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open GitHub repositories"
                  className="group flex min-h-[48px] items-center justify-between gap-2 py-2 sm:pr-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-2.5">
                    <TechBrandLogo
                      name="github"
                      size={16}
                      className="text-muted-foreground transition-colors duration-150 group-hover:text-primary"
                    />
                    <span className="text-sm font-medium text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                      GitHub
                    </span>
                  </span>

                  <MaterialIcon
                    name="open-in-new"
                    size={14}
                    className="shrink-0 text-text-tertiary transition-[color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                  />
                </a>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open Instagram profile"
                  className="group flex min-h-[48px] items-center justify-between gap-2 py-2 sm:pl-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="flex items-center gap-2.5">
                    <TechBrandLogo
                      name="instagram"
                      size={16}
                      className="text-muted-foreground transition-colors duration-150 group-hover:text-primary"
                    />
                    <span className="text-sm font-medium text-muted-foreground transition-colors duration-150 group-hover:text-foreground">
                      Instagram
                    </span>
                  </span>

                  <MaterialIcon
                    name="open-in-new"
                    size={14}
                    className="shrink-0 text-text-tertiary transition-[color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                  />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Centered Monumental Wordmark with Smooth Localized Pointer Illumination */}
        <div className="flex justify-center overflow-hidden pt-4 pb-1 select-none">
          <div
            aria-hidden="true"
            onMouseEnter={(e) => {
              handleWordmarkMove(e);
              setWordmarkHovered(true);
            }}
            onMouseMove={handleWordmarkMove}
            onMouseLeave={() => setWordmarkHovered(false)}
            className="relative inline-block cursor-default px-2 text-center"
          >
            {/* Clean Solid Matte Base Wordmark (Zero ugly text-stroke) */}
            <div className="footer-ludex-base text-[clamp(4.5rem,21vw,18rem)] leading-[0.88] tracking-[-0.045em]">
              Ludex
            </div>

            {/* Localized Pointer-Only Illumination (Partial highlight following cursor) */}
            <div
              style={{
                maskImage: `radial-gradient(200px circle at ${wordmarkPos.x}% ${wordmarkPos.y}%, #000 0%, rgba(0, 0, 0, 0.4) 48%, transparent 100%)`,
                WebkitMaskImage: `radial-gradient(200px circle at ${wordmarkPos.x}% ${wordmarkPos.y}%, #000 0%, rgba(0, 0, 0, 0.4) 48%, transparent 100%)`,
              }}
              className={cn(
                "footer-ludex-highlight pointer-events-none absolute inset-0 px-2 text-[clamp(4.5rem,21vw,18rem)] leading-[0.88] tracking-[-0.045em] transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                wordmarkHovered ? "opacity-100" : "opacity-0"
              )}
            >
              Ludex
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
