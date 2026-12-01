"use client";

import * as React from "react";
import { ArchitectureModel } from "@/components/ui/landing/architecture-model";
import { TermTooltip } from "@/components/ui/term-tooltip";
import type { ControlButtonId } from "@/lib/controller-types";

interface ArchitectureSectionProps {
  measuredHz: number;
  activeInput: string;
  leftAxis: string;
  pressedButtons?: Set<ControlButtonId>;
}

export function ArchitectureSection({
  measuredHz,
  activeInput,
  leftAxis,
  pressedButtons,
}: ArchitectureSectionProps) {
  return (
    <section id="architecture" className="border-b border-border py-28 sm:py-36 lg:py-40">
      <div className="mx-auto max-w-[1360px] px-6 sm:px-8">
        <div className="mb-16 max-w-[54ch] space-y-4 sm:mb-20">
          <h2 className="max-w-[22ch] text-[32px] font-medium leading-[1.12] tracking-[-0.025em] text-foreground sm:text-[44px]">
            <TermTooltip
              title="Direct LAN routing"
              description="Phones communicate straight to your computer over local Wi-Fi with no cloud relay or external account."
            >
              Direct LAN routing
            </TermTooltip>{" "}
            from mobile browser to host
          </h2>
          <p className="text-[15px] leading-[1.6] text-muted-foreground sm:text-base">
            Turn any phone on your Wi-Fi network into a low-latency hardware controller assembled from modular touch inputs.
          </p>
        </div>

        <ArchitectureModel
          measuredHz={measuredHz}
          activeInput={activeInput}
          leftAxis={leftAxis}
          pressedButtons={pressedButtons}
        />
      </div>
    </section>
  );
}
