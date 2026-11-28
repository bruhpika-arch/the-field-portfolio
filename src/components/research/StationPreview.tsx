import styles from "./research.module.css";

/**
 * Small, distinct schematics for the spatial research index. These are
 * illustrative geometry, not thumbnails of a rendered scene and not data.
 */
export type PreviewVariant = "evidence" | "knowledge" | "thermal";

export function StationPreview({ variant }: { variant: PreviewVariant }) {
  if (variant === "evidence") {
    return (
      <svg
        className={styles.previewSvg}
        viewBox="0 0 240 120"
        aria-hidden="true"
        focusable="false"
      >
        {[0, 1, 2].map((index) => {
          const x = 18 + index * 58;
          const y = 16 + index * 4;
          return (
            <g key={index} className={styles.previewPlane}>
              <path d={`M ${x} ${y} L ${x + 46} ${y - 7} L ${x + 46} ${y + 52} L ${x} ${y + 59} Z`} />
              {[0, 1, 2].map((line) => (
                <line key={line} x1={x + 8} y1={y + 12 + line * 14} x2={x + 38} y2={y + 7 + line * 14} />
              ))}
            </g>
          );
        })}
        {[0, 1, 2].map((index) => (
          <polyline
            key={`edge-${index}`}
            className={styles.previewPath}
            points={`${47 + index * 58},${75 + index * 4} ${47 + index * 58},88 ${105 + index * 58},88 ${105 + index * 58},${75 + index * 4}`}
          />
        ))}
        {[0, 1, 2].map((index) => (
          <g key={`node-${index}`} className={styles.previewDisc}>
            <circle cx={47 + index * 58} cy={75 + index * 4} r={6} />
            <circle cx={105 + index * 58} cy={75 + index * 4} r={4} />
          </g>
        ))}
      </svg>
    );
  }

  if (variant === "knowledge") {
    return (
      <svg
        className={styles.previewSvg}
        viewBox="0 0 240 120"
        aria-hidden="true"
        focusable="false"
      >
        {[0, 1, 2].map((index) => {
          const y = 18 + index * 28;
          return (
            <g key={index} className={`${styles.previewStratum} ${styles[`previewTone${index + 1}` as keyof typeof styles]}`}>
              <path d={`M 26 ${y} L 196 ${y - 10} L 214 ${y + 4} L 44 ${y + 14} Z`} />
            </g>
          );
        })}
        <polyline className={styles.previewPath} points={`${18},106 ${30},${60} ${164},${60} 190,58`} />
        <path
          className={styles.previewCore}
          d="M 196 42 L 208 49 L 208 65 L 196 72 L 184 65 L 184 49 Z"
        />
        <circle className={styles.previewQuery} cx={18} cy={106} r={5} />
      </svg>
    );
  }

  return (
    <svg
      className={styles.previewSvg}
      viewBox="0 0 240 120"
      aria-hidden="true"
      focusable="false"
    >
      <g transform="rotate(-6 120 64)">
        <rect className={styles.previewCell} x={38} y={44} width={156} height={40} rx={2} />
        {[0, 1, 2, 3, 4].map((index) => (
          <line
            key={index}
            className={styles.previewCellLine}
            x1={44}
            y1={50 + index * 7}
            x2={188}
            y2={50 + index * 7}
          />
        ))}
        <path className={styles.previewContour} d="M 80 64 C 96 50 144 50 160 64 C 144 78 96 78 80 64 Z" />
        <rect className={styles.previewThrottle} x={116} y={58} width={9} height={9} />
      </g>
      <line className={styles.previewDimension} x1={204} y1={44} x2={204} y2={84} />
      <text className={styles.previewMeasure} x={210} y={67}>
        8 mm
      </text>
    </svg>
  );
}
