"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { BrandLogo as TechBrandLogo } from "@/components/ui/brand-logos";
import { MaterialIcon } from "@/components/ui/material-icon";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import Magnet from "@/components/reactbits/Magnet";
import SpotlightCard from "@/components/reactbits/SpotlightCard";

interface CtaSectionProps {
  theme: "dark" | "light";
}

const GITHUB_REPO_URL = "https://github.com/chil728/ludex";

export function CtaSection({ theme }: CtaSectionProps) {
  const [copiedRepo, setCopiedRepo] = React.useState(false);
  const spotColor = theme === "dark" ? "#EDEDED" : "#171717";
  const cardSurfaceStyle = {
    "--spotlight-card-surface": "var(--card)",
    "--spotlight-card-border": "var(--border)",
    "--spotlight-card-shadow": "none",
  } as React.CSSProperties;

  const handleCopyRepo = async () => {
    try {
      await navigator.clipboard.writeText(GITHUB_REPO_URL);
      setCopiedRepo(true);
      window.setTimeout(() => setCopiedRepo(false), 1800);
    } catch {
      setCopiedRepo(false);
    }
  };

  return (
    <section id="cta" className="py-28 sm:py-36">
      <div className="mx-auto max-w-[1360px] px-6 sm:px-8">
        <SpotlightCard
          theme={theme}
          spotlightColor={spotColor}
          intensity={0.07}
          borderGlow={0.45}
          spotlightSize={360}
          grain={0}
          style={cardSurfaceStyle}
          className="flex flex-col items-center justify-center gap-7 !rounded-[16px] !p-10 text-center sm:!p-16"
        >
          <h2 className="text-[34px] font-medium leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[48px] lg:text-[54px]">
            Your Phone, You Control
          </h2>

          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Magnet
              padding={44}
              magnetStrength={5}
              maxOffset={8}
              spring={{ stiffness: 220, damping: 24, mass: 1 }}
            >
              <Button asChild size="lg" variant="default">
                <a href="#controller-stage">Try Controller</a>
              </Button>
            </Magnet>

            <Magnet
              padding={44}
              magnetStrength={5}
              maxOffset={8}
              spring={{ stiffness: 220, damping: 24, mass: 1 }}
            >
              <Button asChild size="lg" variant="outline">
                <Link href="/console">Go to Console</Link>
              </Button>
            </Magnet>
          </div>

          <div className="inline-flex h-10 items-center gap-2.5 rounded-[8px] border border-border bg-well pr-1.5 pl-3.5 text-xs text-muted-foreground transition-colors duration-150 hover:border-hairline-strong">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Open chil728/ludex repository on GitHub"
              className="group inline-flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <TechBrandLogo
                name="github"
                size={15}
                className="text-muted-foreground transition-colors duration-150 group-hover:text-foreground"
              />
              <span>https://github.com/chil728/ludex</span>
            </a>

            <span aria-hidden="true" className="h-4 w-px bg-border" />

            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => void handleCopyRepo()}
                  aria-label={copiedRepo ? "Repository link copied" : "Copy GitHub repository link"}
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-[6px] text-muted-foreground transition-colors duration-150 hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MaterialIcon
                    name={copiedRepo ? "check" : "content-copy-outline"}
                    size={15}
                    className={copiedRepo ? "text-primary" : undefined}
                  />
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                {copiedRepo ? "Copied" : "Copy repository URL"}
              </TooltipContent>
            </Tooltip>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
