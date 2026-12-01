import type { Metadata } from "next";
import { DeckWorkbench } from "@/components/console/deck-workbench";

export const metadata: Metadata = {
  title: "Deck Workbench — phonetroller",
  description:
    "Drag and customize controller components onto your target phone or tablet screen, save locally, and connect over Wi-Fi.",
};

export default async function ConsoleWorkbenchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DeckWorkbench profileId={id} />;
}
