import styles from "./research.module.css";

export interface DataUnavailableProps {
  title: string;
  reason: string;
  source?: string;
  compact?: boolean;
}

/**
 * Explicit unavailable state. Used wherever a dataset was not supplied;
 * no placeholder curve or invented value is rendered in its place.
 */
export function DataUnavailable({
  title,
  reason,
  source,
  compact = false,
}: DataUnavailableProps) {
  return (
    <section
      className={`${styles.unavailableCard} ${compact ? styles.unavailableCardCompact : ""}`}
      role="note"
      aria-label={`${title}: data unavailable`}
    >
      <span className={styles.badge}>Data unavailable</span>
      <p className={styles.unavailableTitle}>{title}</p>
      <p>{reason}</p>
      {source ? <p className={styles.vizNote}>Source: {source}</p> : null}
    </section>
  );
}
