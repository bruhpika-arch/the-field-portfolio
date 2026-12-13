"use client";

import { useEffect } from "react";
import type { ProjectSlug, Section } from "@/types";
import { useField } from "@/components/field-provider";

/** Keeps the global instrument layer in sync with the current route. */
export function SectionSync({
  section,
  projectSlug,
}: {
  section: Section;
  projectSlug?: ProjectSlug;
}) {
  const { setSection, setActiveStation, setInspectorOpen, setCalibrationDone } =
    useField();

  useEffect(() => {
    setSection(section);
    if (projectSlug) {
      setActiveStation(projectSlug);
      setInspectorOpen(true);
    }
    // The selector is a landing surface, not a FIELD deep link: it must not
    // consume the field arrival/calibration state (V4 routing).
    if (section !== "field" && section !== "selector") setCalibrationDone(true);
  }, [section, projectSlug, setSection, setActiveStation, setInspectorOpen, setCalibrationDone]);

  return null;
}
