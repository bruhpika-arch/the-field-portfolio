"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useField } from "@/components/field-provider";
import { MotionToggle } from "./MotionToggle";
import { site } from "@/data/site";
import { experiences, experienceForPath } from "@/data/experiences";
import { requestExperienceTransition } from "@/lib/experience-transition";
import type { Section } from "@/types";

const routeNotes: Record<Section, string> = {
  field: "Observation field / overview",
  research: "Stations / evidence archive",
  profile: "Operator record / capabilities",
  contact: "Open channel / correspondence",
  selector: "Experience selector / four worlds",
  editorial: "Publication / editorial portfolio",
  terminal: "Console / command interface",
  lab: "Specimen bench / documented data",
};

const editableSelector =
  'input, textarea, select, [contenteditable="true"], [role="textbox"]';

/** Keyboard-accessible overlay index of every route. Open with "/" or the trigger. */
export function NavigationIndex() {
  const { state } = useField();
  const pathname = usePathname();
  const currentExperience = experienceForPath(pathname)?.id ?? null;
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing = Boolean(target?.closest?.(editableSelector));

      if (event.key === "/" && !typing && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setOpen(true);
        return;
      }
      if (event.key === "Escape" && open) {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab" || !open || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [close, open]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    firstLinkRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        className="field-index-trigger"
        aria-expanded={open}
        aria-controls="field-navigation-index"
        onClick={() => setOpen(true)}
      >
        <span>INDEX</span>
        <span className="field-index-trigger__key" aria-hidden="true">/</span>
      </button>

      <div
        className="field-index"
        data-open={open}
        aria-hidden={!open}
        inert={!open}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) close();
        }}
      >
          <div
            className="field-index__dialog"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="field-index-title"
            id="field-navigation-index"
          >
            <div className="field-index__head">
              <div>
                <p className="field-mono field-index__eyebrow">NAVIGATION / ALL ROUTES</p>
                <h2 className="field-index__title" id="field-index-title">
                  Field Index
                </h2>
              </div>
              <button
                type="button"
                className="field-index__close"
                onClick={close}
                aria-label="Close navigation index"
              >
                ESC
              </button>
            </div>

            <ol className="field-index__list">
              {site.nav.map((item, index) => (
                <li className="field-index__item" key={item.href}>
                  <Link
                    href={item.href}
                    className="field-index__link"
                    ref={index === 0 ? firstLinkRef : undefined}
                    aria-current={state.section === item.section ? "page" : undefined}
                    onClick={close}
                  >
                    <span className="field-mono field-index__number">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className="field-index__name">{item.label}</span>
                      <span className="field-mono field-index__note">
                        {routeNotes[item.section]}
                      </span>
                    </span>
                    <span className="field-mono field-index__path">{item.href}</span>
                  </Link>
                </li>
              ))}
            </ol>

            <div className="field-index__experiences">
              <span className="field-mono field-index__eyebrow">
                SWITCH EXPERIENCE
              </span>
              <ol>
                {experiences.map((experience) => (
                  <li key={experience.id}>
                    <Link
                      href={experience.href}
                      className="field-index__exp-link"
                      aria-current={
                        currentExperience === experience.id ? "page" : undefined
                      }
                      onClick={(event) => {
                        close();
                        if (
                          !event.metaKey &&
                          !event.ctrlKey &&
                          !event.shiftKey &&
                          !event.altKey
                        ) {
                          event.preventDefault();
                          requestExperienceTransition(
                            experience.href,
                            experience.title,
                          );
                        }
                      }}
                    >
                      <span className="field-mono">{experience.index}</span>
                      <span>{experience.title}</span>
                      <span className="field-mono field-faint">
                        {experience.short}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </div>

            <div className="field-index__motion">
              <span className="field-mono field-index__eyebrow">MOTION / SETTING</span>
              <MotionToggle />
            </div>

            <div className="field-index__foot">
              <span className="field-mono">ESC / CLOSE</span>
              <span className="field-mono">/ / OPEN INDEX</span>
              <span className="field-mono field-faint">HBK · FIELD SYSTEM</span>
            </div>
          </div>
      </div>
    </>
  );
}
