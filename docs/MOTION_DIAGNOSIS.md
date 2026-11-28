# THE FIELD — motion-system diagnosis (2026-11-28)

Owner: Portfolio Manager. Verified before any implementation on the corrected brief.

## Method

Real Chromium (SwiftShader WebGL) against the production server at `http://localhost:3000`, two isolated browser contexts:

- `reducedMotion: 'no-preference'`
- `reducedMotion: 'reduce'`

Idle screenshots were taken 900 ms apart and compared with FFmpeg `psnr`; pointer-move and scroll screenshots were also captured. Script: `/tmp/opencode/diagnose-motion.js`; captures: `/tmp/opencode/motion-diagnosis/`.

## Findings

| Context | OS `prefers-reduced-motion: reduce` | `document.documentElement.dataset.motion` | Toggle label | Canvas | Scene fallback |
|---|---|---|---|---|---|
| `no-preference` | false | `full` | `MOTION / FULL` | 1 | 0 |
| `reduce` | true | `reduced` | `MOTION / REDUCED` | 1 | 0 |

1. **Detection is correct.** `src/hooks/useEnvironment.ts` reads `matchMedia('(prefers-reduced-motion: reduce)')` and `src/components/field-provider.tsx` derives `state.motion` from it. The site is **not** silently forcing reduced motion; a visitor seeing `MOTION / REDUCED` has the OS/browser preference enabled (or manually toggled it).
2. **The manual control is not understandable or persistent.** `src/components/shell/MotionToggle.tsx` is a binary toggle with no AUTO option and no `localStorage` persistence; a reload returns to the OS preference.
3. **There is no ambient motion to disable.** `src/components/scene/CanvasScene.tsx` uses `frameloop="demand"` and the previous always-on ticker was removed. With no tween, pointer move or scroll in flight, nothing invalidates a frame. FFmpeg PSNR between idle frames 900 ms apart was **`inf` (pixel-identical)** in both contexts — proof that the scene, shaders and typography are static at rest.
4. **Pointer response exists but is subtle.** A large pointer sweep changed the image by PSNR ≈32.7 dB in full motion and ≈55.4 dB in reduced motion — a small bounded parallax, not a reactive field.
5. **Scroll is wired.** `src/components/scroll-probe.tsx` maps scroll position to `state.scrollProgress`; `CameraRig.tsx` interpolates camera waypoints. It is reversible and non-blocking, but scroll *velocity* is not used and the page reads as a conventional document because the DOM dominates and no continuous environment reacts.
6. **Station worlds are mostly static DOM/SVG instruments** with small GSAP/state-driven changes; the 3D station apparatus is atmospheric behind them. Selection changes framing but there is no spatial "enter another world" transition.

## Consequences for the correction

- Keep the approved fonts, palette and identity; do not treat the type system as the problem.
- Add a coordinated animation architecture: delta-time scene motion with a continuous frame loop in full motion, GSAP for cinematic timelines, refs (not per-frame React state) for pointer/scroll energy, and shaders for a living field.
- Provide a persistent AUTO / FULL / REDUCED manual setting that respects the OS preference by default and settles instantly at the same final composition when reduced.
- Prove motion with video or frame-difference measurements; a static screenshot is insufficient.
