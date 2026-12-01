import type { Metadata } from "next";
import { ProfilesConsole } from "@/components/console/profiles-console";

export const metadata: Metadata = {
  title: "Console — phonetroller",
  description:
    "Manage local controller deck profiles, select phone or tablet devices, and launch the drag-and-drop controller workbench.",
};

export default function ConsolePage() {
  return <ProfilesConsole />;
}
