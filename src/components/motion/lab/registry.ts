import { createElement, type ComponentType } from "react";
import type { V3EffectId } from "@/types";
import { LabStage, type LabPreviewProps } from "./shared";
import { LiquidPreview } from "./LiquidPreview";
import { FlythroughPreview } from "./FlythroughPreview";
import { MomentumPreview } from "./MomentumPreview";
import { DisintegrationPreview } from "./DisintegrationPreview";
import { GeniePreview } from "./GeniePreview";
import { FlipPreview } from "./FlipPreview";
import { TunnelPreview } from "./TunnelPreview";
import { ClipPreview } from "./ClipPreview";
import { CarouselPreview } from "./CarouselPreview";
import { SwarmPreview } from "./SwarmPreview";

/** Contract from docs/V3_CONTRACTS.md §Motion Lab registry contract. */
export type { LabPreviewProps } from "./shared";

export interface LabPrototypeEntry {
  id: V3EffectId;
  name: string;
  purpose: string;
  perf: string;
  Component: ComponentType<LabPreviewProps>;
}

/** Each preview owns an isolated canvas; no two stages share a bus or ticker. */
const staged = (Engine: ComponentType<LabPreviewProps>): ComponentType<LabPreviewProps> =>
  function StagedPreview(props: LabPreviewProps) {
    return createElement(LabStage, props, createElement(Engine, props));
  };

export const labRegistry: Record<V3EffectId, LabPrototypeEntry> = {
  liquid: {
    id: "liquid",
    name: "Liquid Cursor Reveal",
    purpose: "A bounded uLiquid lens raises local contour alpha under attention.",
    perf: "1 shader pass · ~2 draw calls · full-tier",
    Component: staged(LiquidPreview),
  },
  flythrough: {
    id: "flythrough",
    name: "3D Page Flythrough",
    purpose: "One reversible native-scroll track through six camera waypoints.",
    perf: "0 extra passes · ~6 draw calls · full-tier",
    Component: staged(FlythroughPreview),
  },
  momentum: {
    id: "momentum",
    name: "Object Click Momentum",
    purpose: "A <=60 deg/s impulse decays and returns within 900 ms.",
    perf: "0 extra passes · ~3 draw calls · full-tier",
    Component: staged(MomentumPreview),
  },
  disintegration: {
    id: "disintegration",
    name: "Particle Disintegration",
    purpose: "The existing <=24 sample points travel into the probe and back.",
    perf: "1 pass · <=24 points · full-tier",
    Component: staged(DisintegrationPreview),
  },
  genie: {
    id: "genie",
    name: "Genie Scroll Distortion",
    purpose: "A bounded vertical uWarp at three phase boundaries only.",
    perf: "1 full-frame warp pass · ~2 draw calls · full-tier",
    Component: staged(GeniePreview),
  },
  flip: {
    id: "flip",
    name: "Battery Specimen Flip",
    purpose: "An 8 mm cross-section exposes only documented material strata.",
    perf: "0 extra passes · ~8 draw calls · full-tier",
    Component: staged(FlipPreview),
  },
  tunnel: {
    id: "tunnel",
    name: "Hyperspace Tunnel",
    purpose: "Twelve partial Alloy arcs recede with an entry/exit iris.",
    perf: "1 iris pass · ~13 draw calls · full-tier",
    Component: staged(TunnelPreview),
  },
  clip: {
    id: "clip",
    name: "Clip-path / Iris Reveal",
    purpose: "Six Aperture blades settle with the phase, 420 ms power2.out.",
    perf: "0 GPU passes · CSS clip-path · compact-tier",
    Component: staged(ClipPreview),
  },
  carousel: {
    id: "carousel",
    name: "Cylinder Carousel",
    purpose: "Three station facets snap front-facing in <=900 ms.",
    perf: "0 extra passes · ~6 draw calls · full-tier",
    Component: staged(CarouselPreview),
  },
  swarm: {
    id: "swarm",
    name: "Swarm Construction",
    purpose: "Six proxy traces measure the arrival into being, once per visit.",
    perf: "0 GPU passes · <=6 trace paths · compact-tier",
    Component: staged(SwarmPreview),
  },
};
