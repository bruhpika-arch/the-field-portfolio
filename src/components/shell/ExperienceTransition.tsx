"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useField } from "@/components/field-provider";
import {
  EXPERIENCE_TRANSITION_EVENT,
  rememberExperience,
  type ExperienceTransitionDetail,
} from "@/lib/experience-transition";
import { experienceForPath } from "@/data/experiences";

/** Overlay beats: recede (480ms) → navigate → settle (480ms) ≈ 0.96s total,
 *  inside the specified 0.8–1.8s switching window. */
const PUSH_MS = 480;
const SETTLE_MS = 480;

interface ActiveTransition {
  label: string;
}

let activeTimers: number[] = [];

/**
 * Layout-mounted transition layer for experience switching. It lives
 * outside `<main>` in the root layout, so it survives the client-side
 * navigation it initiates. REDUCED/OFF (or OS-reduced via AUTO) navigate
 * immediately with no overlay. Escape cancels before the push; the
 * "Skip transition" button jumps straight to the destination.
 */
export function ExperienceTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const { state } = useField();
  const animated = state.motion === "full" && !state.motionOff;
  const [active, setActive] = useState<ActiveTransition | null>(null);
  const [pushed, setPushed] = useState(false);
  const pushedRef = useRef(false);
  const pendingRef = useRef<ExperienceTransitionDetail | null>(null);
  const pathnameRef = useRef(pathname);
  const animatedRef = useRef(animated);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    animatedRef.current = animated;
  }, [animated]);

  const clearTimers = useCallback(() => {
    activeTimers.forEach((timer) => window.clearTimeout(timer));
    activeTimers = [];
  }, []);

  const finish = useCallback(() => {
    clearTimers();
    setActive(null);
    setPushed(false);
    pendingRef.current = null;
    pushedRef.current = false;
  }, [clearTimers]);

  const cancel = useCallback(() => {
    if (pushedRef.current) return;
    finish();
  }, [finish]);

  useEffect(() => {
    // Remember direct visits too, so a returning visitor's preference is
    // the last experience actually seen — never a forced redirect.
    const experience = experienceForPath(pathname);
    if (experience) rememberExperience(experience.id);
  }, [pathname]);

  useEffect(() => {
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<ExperienceTransitionDetail>).detail;
      if (!detail?.href || !detail.href.startsWith("/")) return;
      if (detail.href === pathnameRef.current) return;

      clearTimers();
      pushedRef.current = false;
      setPushed(false);
      pendingRef.current = detail;

      if (!animatedRef.current) {
        const experience = experienceForPath(detail.href);
        if (experience) rememberExperience(experience.id);
        finish();
        router.push(detail.href);
        return;
      }

      setActive({ label: detail.label });
      activeTimers.push(
        window.setTimeout(() => {
          pushedRef.current = true;
          setPushed(true);
          const experience = experienceForPath(detail.href);
          if (experience) rememberExperience(experience.id);
          router.push(detail.href);
        }, PUSH_MS),
        window.setTimeout(finish, PUSH_MS + SETTLE_MS),
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") cancel();
    };

    window.addEventListener(EXPERIENCE_TRANSITION_EVENT, onRequest);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener(EXPERIENCE_TRANSITION_EVENT, onRequest);
      window.removeEventListener("keydown", onKeyDown);
      clearTimers();
    };
  }, [router, clearTimers, cancel, finish]);

  const skip = () => {
    const detail = pendingRef.current;
    if (!detail || pushedRef.current) return;
    clearTimers();
    pushedRef.current = true;
    setPushed(true);
    const experience = experienceForPath(detail.href);
    if (experience) rememberExperience(experience.id);
    router.push(detail.href);
    activeTimers.push(window.setTimeout(finish, SETTLE_MS));
  };

  if (!active) return null;

  return (
    <div
      className="field-exp-transition"
      role="status"
      aria-live="polite"
      data-experience-transition="active"
    >
      <div className="field-exp-transition__rings" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <p className="field-mono field-exp-transition__label">
        Entering {active.label}
      </p>
      <button
        type="button"
        className="field-exp-transition__skip"
        onClick={skip}
        disabled={pushed}
      >
        Skip transition
      </button>
      <p className="field-mono field-exp-transition__hint" aria-hidden="true">
        ESC / CANCEL
      </p>
    </div>
  );
}
