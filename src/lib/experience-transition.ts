import type { ExperienceId } from "@/types";
import { isExperienceId } from "@/data/experiences";

/**
 * Experience switching contract (ROADMAP §3C): a transition request is
 * dispatched as a window event; the layout-mounted `ExperienceTransition`
 * component owns the overlay + timed `router.push` so it survives client
 * navigation. In REDUCED/OFF the listener navigates immediately with no
 * overlay. The chosen experience is remembered in client storage only.
 */
export const EXPERIENCE_TRANSITION_EVENT = "field:experience-transition";
export const EXPERIENCE_PREF_KEY = "field:experience-preference";

export interface ExperienceTransitionDetail {
  href: string;
  label: string;
}

export function requestExperienceTransition(href: string, label: string): boolean {
  if (typeof window === "undefined") return false;
  window.dispatchEvent(
    new CustomEvent<ExperienceTransitionDetail>(EXPERIENCE_TRANSITION_EVENT, {
      detail: { href, label },
    }),
  );
  return true;
}

export function rememberExperience(id: ExperienceId): void {
  try {
    window.localStorage.setItem(EXPERIENCE_PREF_KEY, id);
  } catch {
    // Storage blocked: preference simply does not persist.
  }
}

export function readExperiencePreference(): ExperienceId | null {
  try {
    const stored = window.localStorage.getItem(EXPERIENCE_PREF_KEY);
    return isExperienceId(stored) ? stored : null;
  } catch {
    return null;
  }
}
