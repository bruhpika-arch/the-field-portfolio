"use client";

/** Invokes the browser print dialog; print CSS isolates the sanitised CV. */
export function PrintControl() {
  return (
    <button
      type="button"
      className="field-print-trigger"
      onClick={() => window.print()}
      aria-label="Print / Save as PDF (web CV)"
    >
      PRINT / SAVE AS PDF
    </button>
  );
}
