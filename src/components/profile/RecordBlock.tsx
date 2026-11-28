import type { ReactNode } from "react";

/** Labeled editorial row used throughout the operator record. */
export function RecordBlock({
  index,
  heading,
  headingId,
  children,
}: {
  index: string;
  heading: string;
  headingId: string;
  children: ReactNode;
}) {
  return (
    <section className="field-record-block" aria-labelledby={headingId}>
      <div className="field-record-block__label">
        <span className="field-mono field-record-block__index">{index}</span>
        <h2 className="field-record-block__heading" id={headingId}>
          {heading}
        </h2>
      </div>
      <div className="field-record-block__body">{children}</div>
    </section>
  );
}
