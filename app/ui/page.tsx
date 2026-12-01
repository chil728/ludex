import type { Metadata } from "next";
import { UiWorkbench } from "@/components/ui/workbench/ui-workbench";

export const metadata: Metadata = {
  title: "UI Library — Ludex",
  description:
    "Interactive component library and hardware control workbench for Ludex.",
};

export default function UiLibraryPage() {
  return <UiWorkbench />;
}
