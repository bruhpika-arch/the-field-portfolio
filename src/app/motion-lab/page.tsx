import type { Metadata } from "next";
import { MotionLab } from "./MotionLab";

export const metadata: Metadata = {
  title: "Motion Lab — FX-01 to FX-10",
  description:
    "Effect inspector for THE FIELD V3: ten registered effects, one active preview at a time, with speed, phase, replay, reset and reduced-motion comparison.",
  robots: { index: false, follow: false },
};

/** Tool route, not a replacement homepage. Canonical `/` is unchanged. */
export default function MotionLabPage() {
  return <MotionLab />;
}
