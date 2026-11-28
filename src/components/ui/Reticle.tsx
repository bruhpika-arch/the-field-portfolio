"use client";

import { useEffect, useRef } from "react";
import { useField } from "@/components/field-provider";

const interactiveSelector =
  'a, input, button, textarea, select, summary, [role="button"], [role="textbox"], [contenteditable="true"]';
const geometrySelector = "[data-reticle-target]";

/**
 * Four-mark measurement cursor for fine pointers only. It free-follows the
 * pointer, snaps to elements annotated with data-reticle-target, and yields
 * to the native cursor on interactive geometry or during text selection.
 */
export function Reticle() {
  const { state } = useField();
  const rootRef = useRef<HTMLDivElement>(null);
  const annotationRef = useRef<HTMLSpanElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (state.media === "mobile" || state.media === "tablet") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let frame = 0;
    let latest: { x: number; y: number; target: Element | null } | null = null;

    const hide = () => {
      root.dataset.visible = "false";
      root.dataset.annotating = "false";
    };

    const paint = () => {
      frame = 0;
      if (!latest) return;
      const { x, y, target } = latest;
      const selection = window.getSelection();
      const selecting = Boolean(
        selection && !selection.isCollapsed && selection.toString().trim(),
      );
      const interactive = target?.closest(interactiveSelector) ?? null;

      document.body.classList.toggle(
        "field-reticle-suppressed",
        Boolean(interactive) || selecting,
      );

      if (interactive || selecting) {
        hide();
        return;
      }

      const geometry = target
        ? target.closest<HTMLElement>(geometrySelector)
        : null;
      let markX = x;
      let markY = y;
      let width = 18;
      let height = 18;
      let annotation = "";

      if (geometry) {
        const rect = geometry.getBoundingClientRect();
        markX = rect.left;
        markY = rect.top;
        width = rect.width;
        height = rect.height;
        annotation = geometry.getAttribute("data-reticle-target") ?? "";
      }

      root.style.transform = `translate3d(${markX}px, ${markY}px, 0)`;
      root.style.setProperty("--rw", `${width}px`);
      root.style.setProperty("--rh", `${height}px`);
      if (annotationRef.current) annotationRef.current.textContent = annotation;
      if (coordsRef.current) {
        coordsRef.current.textContent = `${String(Math.round(x)).padStart(4, "0")} / ${String(Math.round(y)).padStart(4, "0")}`;
      }
      root.dataset.visible = "true";
      root.dataset.annotating = annotation ? "true" : "false";
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" && event.pointerType !== "pen") return;
      latest = {
        x: event.clientX,
        y: event.clientY,
        target: event.target instanceof Element ? event.target : null,
      };
      if (!frame) frame = window.requestAnimationFrame(paint);
    };
    const onSelectionChange = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };
    const onPointerLeave = () => {
      document.body.classList.remove(
        "field-reticle-engaged",
        "field-reticle-suppressed",
      );
      hide();
    };

    document.body.classList.add("field-reticle-engaged");
    document.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("selectionchange", onSelectionChange);
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      document.body.classList.remove(
        "field-reticle-engaged",
        "field-reticle-suppressed",
      );
      document.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("selectionchange", onSelectionChange);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave,
      );
      window.removeEventListener("blur", onPointerLeave);
      hide();
    };
  }, [state.media]);

  return (
    <div
      className="field-reticle"
      ref={rootRef}
      data-visible="false"
      data-annotating="false"
      aria-hidden="true"
    >
      <span className="field-reticle__mark field-reticle__mark--tl" />
      <span className="field-reticle__mark field-reticle__mark--tr" />
      <span className="field-reticle__mark field-reticle__mark--bl" />
      <span className="field-reticle__mark field-reticle__mark--br" />
      <span className="field-reticle__annotation">
        <span ref={annotationRef} />
        <span className="field-reticle__coords" ref={coordsRef} />
      </span>
    </div>
  );
}
