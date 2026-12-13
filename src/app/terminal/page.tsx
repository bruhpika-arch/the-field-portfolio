import type { Metadata } from "next";
import { TerminalExperience } from "@/components/terminal/TerminalExperience";

export const metadata: Metadata = {
  title: "The Terminal",
  description:
    "THE TERMINAL experience: a working command-line portfolio by Harshith Bhardwaz Kenkari. Type help, or use the direct controls.",
  alternates: { canonical: "/terminal" },
};

export default function TerminalPage() {
  return <TerminalExperience />;
}
