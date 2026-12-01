"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { BrandLogo, LudexWordmark } from "@/components/ui/brand-logo";
import { BrandLogo as TechBrandLogo } from "@/components/ui/brand-logos";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SiteHeaderProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/console", label: "Console" },
] as const;

export function SiteHeader({ theme, onToggleTheme }: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/92 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between px-6 sm:px-8">
        <Link
          href="/"
          aria-label="Ludex"
          className="inline-flex items-center gap-2.5 rounded-[6px] py-1 transition-opacity duration-150 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <BrandLogo size="md" />
          <LudexWordmark className="text-[19px]" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "py-1 text-sm transition-colors duration-150",
                  active
                    ? "font-medium text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button asChild variant="ghost" size="icon">
                <a
                  href="https://github.com/chil728/ludex"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open Ludex on GitHub"
                >
                  <TechBrandLogo name="github" size={18} />
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>Open source repository on GitHub</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={onToggleTheme}
                aria-label={
                  theme === "dark"
                    ? "Switch to light graphite theme"
                    : "Switch to dark graphite theme"
                }
              >
                <MaterialIcon
                  name={theme === "dark" ? "light-mode-outline" : "dark-mode-outline"}
                  size={18}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              {theme === "dark" ? "Switch to Light Graphite" : "Switch to Dark Graphite"}
            </TooltipContent>
          </Tooltip>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="md:hidden"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            <MaterialIcon name={mobileOpen ? "close" : "menu"} size={18} />
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-border bg-background px-6 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex h-11 items-center rounded-[8px] px-3 text-sm transition-colors duration-150 hover:bg-well",
                      active ? "bg-well font-medium text-foreground" : "text-foreground"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
