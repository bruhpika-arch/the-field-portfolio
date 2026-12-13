"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useField } from "@/components/field-provider";
import { site } from "@/data/site";
import { requestExperienceTransition } from "@/lib/experience-transition";
import { CalibrationSequence } from "./CalibrationSequence";
import { PhaseReadout } from "./PhaseReadout";

/** Quiet status rail: section, station, shortcuts and motion in one reserved
 *  band. The arrival sequence mounts into its own slot, never over content. */
export function LowerRail() {
  const { state } = useField();
  const pathname = usePathname();

  const navIndex = site.nav.findIndex((item) => item.section === state.section);
  const sectionIndex = Math.max(0, navIndex);
  const current = site.nav[sectionIndex] ?? site.nav[0];
  /** V4 experience routes are not FIELD sections: label them honestly
   *  instead of falling back to FIELD. */
  const experienceLabels: Partial<Record<typeof state.section, string>> = {
    selector: "SELECTOR",
    editorial: "EDITORIAL",
    terminal: "TERMINAL",
    lab: "LAB",
  };
  const experienceLabel =
    navIndex >= 0 ? null : (experienceLabels[state.section] ?? null);
  const station = state.activeStation?.replaceAll("-", " ").toUpperCase() ?? null;
  const quiet = state.sceneMode === "quiet";
  const stationValue = station ?? (quiet ? "QUIET FIELD" : "UNASSIGNED");
  const total = site.nav.length;

  return (
    <div className="field-rail" role="group" aria-label="Instrument status rail">
      <div className="field-rail__cell field-rail__cell--progress">
        <span className="field-mono">
          <span className="field-rail__label">
            {experienceLabel ? "EXPERIENCE&nbsp; " : "SECTION&nbsp; "}
          </span>
          <span className="field-rail__value">
            {experienceLabel
              ? experienceLabel
              : `${String(sectionIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")} · ${current.label}`}
          </span>
        </span>
        <PhaseReadout />
        <div
          className="field-rail__bar"
          role="progressbar"
          aria-label="Section progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={navIndex >= 0 ? sectionIndex + 1 : 1}
          aria-valuetext={
            experienceLabel
              ? `${experienceLabel} experience`
              : `${current.label}, ${sectionIndex + 1} of ${total}`
          }
        >
          <span
            className="field-rail__bar-fill"
            style={{
              width: `${navIndex >= 0 ? ((sectionIndex + 1) / total) * 100 : 100}%`,
            }}
          />
        </div>
      </div>

      <div className="field-rail__cell">
        {state.calibrationDone && (
          <span className="field-rail__station">
            <span className="field-mono field-rail__label">STATION</span>
            <span
              className={`field-rail__value${station ? " field-rail__value--signal" : ""}`}
            >
              {stationValue}
            </span>
            <span className="field-rail__ticks" aria-hidden="true">
              {site.nav.map((item, index) => (
                <span
                  key={item.href}
                  className="field-rail__tick"
                  data-active={navIndex >= 0 && index === sectionIndex}
                />
              ))}
            </span>
          </span>
        )}
        <div
          className="field-rail__calibration-slot"
          id="field-calibration-slot"
          aria-live="polite"
        >
          {/* Rendered inline (not portalled) so the SKIP control is in the
              first paint, inside the reserved rail band. */}
          <CalibrationSequence />
        </div>
      </div>

      <div className="field-rail__cell">
        <nav className="field-rail__shortcuts" aria-label="Section shortcuts">
          {site.nav.map((item, index) => (
            <Link
              key={item.href}
              href={item.href}
              className="field-rail__shortcut"
              aria-current={state.section === item.section ? "page" : undefined}
            >
              <span className="field-rail__shortcut-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
          <Link
            href="/"
            className="field-rail__shortcut"
            aria-current={pathname === "/" ? "page" : undefined}
            aria-label="Switch experience — open the experience selector"
            onClick={(event) => {
              if (pathname === "/") return;
              if (
                !event.metaKey &&
                !event.ctrlKey &&
                !event.shiftKey &&
                !event.altKey
              ) {
                event.preventDefault();
                requestExperienceTransition("/", "the experience selector");
              }
            }}
          >
            <span className="field-rail__shortcut-index" aria-hidden="true">↗</span>
            <span>SWITCH EXPERIENCE</span>
          </Link>
        </nav>
      </div>
    </div>
  );
}
