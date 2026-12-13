import type { ReactNode } from "react";
import { KineticText, Reveal } from "@/components/ui";

/** Labeled editorial row used throughout the operator record. Reveals in
 *  view; the heading animates with the shared kinetic system. */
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
    <Reveal>
      <section className="field-record-block" aria-labelledby={headingId}>
        <div className="field-record-block__label">
          <span className="field-mono field-record-block__index">{index}</span>
          <KineticText
            as="h2"
            id={headingId}
            className="field-record-block__heading"
            text={heading}
            reveal
            inView
          />
        </div>
        <div className="field-record-block__body">{children}</div>
      </section>
    </Reveal>
  );
}
