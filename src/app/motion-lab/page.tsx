import type { Metadata } from "next";
import { MotionLab } from "@/components/motion-lab/MotionLab";

export const metadata: Metadata = {
  title: "Motion Lab",
  description:
    "Isolated prototypes for the ten THE FIELD V3 motion effects (FX-01–FX-10), each with replay, reset, reduced-motion preview and performance readout.",
  alternates: { canonical: "/motion-lab" },
  robots: { index: false, follow: false },
};

export default function MotionLabPage() {
  return <MotionLab />;
}
