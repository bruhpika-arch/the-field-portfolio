/**
 * During a scene-side measurement beat (FX-04 / FX-06) the inspector canvas is
 * temporarily raised from the CSS "atmosphere" dim so the documented object is
 * legible in the mandated crop. At rest the inline value is removed, restoring
 * the V2 composition exactly. This property is owned only by the effect that
 * boosted it; no DOM text, layout or reading-side element is touched.
 */
export function boostScene(on: boolean): void {
  if (typeof document === "undefined") return;
  const mount = document.querySelector<HTMLElement>("[data-scene-mount]");
  if (mount) mount.style.opacity = on ? "1" : "";
}
