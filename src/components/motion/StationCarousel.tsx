"use client";

import { useEffect, useMemo, useRef } from "react";
import { gsap } from "gsap";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { useField } from "@/components/field-provider";
import { animated } from "./animation-guard";
import { dispatchEffect, EFFECT_EVENT, type EffectEventDetail } from "./effects-gate";
import { useEffectsGate } from "./gate-context";
import { useDispose, type SceneResources } from "@/components/scene/resources";
import { createFrameGeometry } from "@/components/scene/geometry";

const STEP = (Math.PI * 2) / 3;
const FACETS = ["parallm-pybamm", "cheme-llm", "battery-thermal"] as const;

type CaptureTarget = {
  setPointerCapture(id: number): void;
  releasePointerCapture(id: number): void;
};

/**
 * FX-09 — three station apparatuses as facets of a Y-axis cylinder at the
 * WP3 preset. Drag / passive wheel / Arrow keys rotate it; release snaps to
 * the nearest facet in <=900 ms. Front facet is fully legible, sides <=0.4
 * alpha, back hidden. `aria-current` stays in the research DOM (advisory
 * events mirror selection). Reduced/OFF keep V2's three-preview layout.
 */
export function StationCarousel({
  resources,
  compact,
}: {
  resources: SceneResources;
  compact: boolean;
}) {
  const { state, effectBus } = useField();
  const gate = useEffectsGate();
  const invalidate = useThree((s) => s.invalidate);
  const live = animated(state);
  // The hit plane exists only on the research stage in FULL motion. On `/`
  // there is no raycast target at all, so hero drags always reach Momentum.
  const canDrag = live && state.sceneMode === "stations";
  const group = useRef<THREE.Group>(null);
  const holder = useRef({ value: 0 });
  const dragging = useRef(false);
  const lastX = useRef(0);
  const rotateTween = useRef<gsap.core.Tween | null>(null);
  const targetIndex = useRef(0);
  const lastIndex = useRef(effectBus.signals.carouselIndex);
  const activeUntil = useRef(0);

  const frames = useMemo(() => FACETS.map((_, i) => createFrameGeometry(2.1 - i * 0.12, 1.5)), []);
  const bodies = useMemo(
    () =>
      FACETS.map(() => {
        const material = resources.materials.alloyDark.clone();
        material.transparent = true;
        material.opacity = 1;
        return material;
      }),
    [resources.materials.alloyDark],
  );
  const edges = useMemo(
    () => FACETS.map(() => {
      const material = resources.materials.etch.clone();
      return material;
    }),
    [resources.materials.etch],
  );
  const bodiesRef = useRef(bodies);
  const edgesRef = useRef(edges);
  useEffect(() => {
    bodiesRef.current = bodies;
    edgesRef.current = edges;
  }, [bodies, edges]);
  useDispose(useMemo(() => [...frames, ...bodies, ...edges], [frames, bodies, edges]));

  const snapTo = (index: number) => {
    const normalised = ((index % 3) + 3) % 3;
    targetIndex.current = normalised;
    effectBus.setCarouselIndex(normalised);
    rotateTween.current?.kill();
    rotateTween.current = gsap.to(holder.current, {
      value: -normalised * STEP,
      duration: live ? 0.72 : 0,
      ease: "power2.inOut",
      overwrite: "auto",
      onUpdate: invalidate,
      onComplete: invalidate,
    });
  };

  useEffect(() => {
    const listener = (event: Event) => {
      const detail = (event as CustomEvent<EffectEventDetail>).detail;
      if (!detail || detail.id !== "carousel") return;
      if (detail.action === "end") {
        // Guaranteed teardown on an advisory end/handoff: never leave a drag
        // armed or a ghost facet covering the hero.
        if (dragging.current) {
          dragging.current = false;
          snapTo(targetIndex.current);
        }
        return;
      }
      if (detail.value !== undefined) snapTo(Math.round(detail.value));
      else snapTo(targetIndex.current + (detail.action === "replay" ? 1 : 0));
    };
    window.addEventListener(EFFECT_EVENT, listener);
    return () => window.removeEventListener(EFFECT_EVENT, listener);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, invalidate]);

  // Passive wheel and Arrow keys are advisory reads, never a scroll hijack:
  // no preventDefault, no scrollHeight/overflow change, no focus movement.
  useEffect(() => {
    if (!canDrag) return;
    const onWheel = (event: WheelEvent) => {
      if (!(gate?.isCurrent("carousel") ?? effectBus.signals.active === "carousel")) return;
      const index = targetIndex.current + (event.deltaY > 0 ? 1 : -1);
      snapTo(index);
      dispatchEffect("carousel", "start", ((index % 3) + 3) % 3);
    };
    const onKey = (event: KeyboardEvent) => {
      if (!(gate?.isCurrent("carousel") ?? effectBus.signals.active === "carousel")) return;
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const index = targetIndex.current + (event.key === "ArrowRight" ? 1 : -1);
      snapTo(index);
      dispatchEffect("carousel", "start", ((index % 3) + 3) % 3);
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      rotateTween.current?.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canDrag, gate, effectBus, invalidate]);

  useFrame(() => {
    const node = group.current;
    if (!node) return;
    // Research mirrors selection into `effectBus.carouselIndex`; treat a change
    // as a physical facet rotation, and keep the cylinder visible only for the
    // snap beat (or while carousel is the explicit hero). V2's settled layout
    // stays untouched at rest.
    const index = effectBus.signals.carouselIndex;
    if (index !== lastIndex.current) {
      lastIndex.current = index;
      targetIndex.current = index;
      activeUntil.current = performance.now() + 1200;
      if (!dragging.current) {
        rotateTween.current?.kill();
        rotateTween.current = gsap.to(holder.current, {
          value: -index * STEP,
          duration: live ? 0.72 : 0,
          ease: "power2.inOut",
          overwrite: "auto",
          onUpdate: invalidate,
        });
      }
    }
    const current = gate?.isCurrent("carousel") ?? effectBus.signals.active === "carousel";
    node.visible = live && (current || performance.now() < activeUntil.current);
    if (!node.visible) return;
    node.rotation.y = holder.current.value;
    const radius = 3.4;
    // Only the first three children are facets; the last is the drag plane.
    for (let index = 0; index < FACETS.length; index += 1) {
      const facet = node.children[index];
      if (!facet) continue;
      const angle = index * STEP;
      facet.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      facet.rotation.y = angle;
      // Front facet is fully legible; side facets <=0.4; back hidden.
      const facing = Math.cos(angle + holder.current.value);
      const alpha = facing > 0.55 ? 1 : facing > -0.15 ? 0.36 : 0;
      bodiesRef.current[index].opacity = alpha;
      edgesRef.current[index].opacity = alpha * 0.5;
      facet.visible = alpha > 0.01;
    }
  });

  const pointerAllowed = () => canDrag && !!group.current?.visible;

  const release = (event: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    dragging.current = false;
    const target = event.target as unknown as CaptureTarget | null;
    target?.releasePointerCapture?.(event.pointerId);
    const nearest = Math.round(-holder.current.value / STEP);
    snapTo(nearest);
    dispatchEffect("carousel", "end");
  };

  return (
    <group ref={group} visible={false}>
      {FACETS.map((id, index) => (
        <group key={id}>
          <mesh geometry={resources.geometries.icosa} material={bodies[index]} scale={compact ? 0.7 : 1} />
          <lineSegments geometry={frames[index]} material={edges[index]} />
        </group>
      ))}
      {canDrag && (
        <mesh
          geometry={resources.geometries.plane}
          material={resources.materials.hitArea}
          position={[0, 0, 2.6]}
          scale={[8, 5, 1]}
          onPointerDown={(event) => {
            if (!pointerAllowed()) return;
            event.stopPropagation();
            (event.target as unknown as CaptureTarget | null)?.setPointerCapture?.(event.pointerId);
            rotateTween.current?.kill();
            dragging.current = true;
            lastX.current = event.clientX;
          }}
          onPointerMove={(event) => {
            if (!dragging.current || !pointerAllowed()) return;
            event.stopPropagation();
            holder.current.value += (event.clientX - lastX.current) * 0.006;
            lastX.current = event.clientX;
            invalidate();
          }}
          onPointerUp={release}
          onPointerCancel={release}
        />
      )}
    </group>
  );
}
