"use client";

/** Invokes the browser print dialog; print CSS isolates the sanitised CV. */
export function PrintControl({
  label = "Print / Save as PDF",
}: {
  label?: string;
}) {
  return (
    <button
      type="button"
      className="field-print-trigger"
      onClick={() => window.print()}
      aria-label={label}
    >
      {label}
    </button>
  );
}
