"use client";

import Link from "next/link";
import { useField } from "@/components/field-provider";
import { dispatchEffect } from "@/components/motion/effects-gate";
import styles from "@/app/field/page.module.css";

/**
 * FIELD-home station link with the FX-09 integrated beat: hovering or
 * focusing a station mirrors the selection into `effectBus.carouselIndex`
 * and opens the carousel hero slot, so the 3D cylinder snaps that facet
 * front in the hero scene behind the traverse list. The link itself is a
 * plain navigation link — keyboard and touch users get the same target;
 * the beat is decorative and never gates navigation.
 */
export function StationTraverseLink({
  href,
  carouselIndex,
  indexLabel,
  name,
  note,
  swarmStation,
}: {
  href: string;
  carouselIndex: number;
  indexLabel: string;
  name: string;
  note: string;
  swarmStation: string;
}) {
  const { state, effectBus } = useField();
  const animated = state.motion === "full" && !state.motionOff;

  const engage = () => {
    if (!animated) return;
    effectBus.setCarouselIndex(carouselIndex);
    dispatchEffect("carousel", "start", carouselIndex);
  };
  const release = () => {
    if (!animated) return;
    dispatchEffect("carousel", "end");
  };

  return (
    <Link
      href={href}
      data-swarm-station={swarmStation}
      onMouseEnter={engage}
      onMouseLeave={release}
      onFocus={engage}
      onBlur={release}
    >
      <span className={styles.stationIndex}>{indexLabel}</span>
      <span className={styles.stationName}>{name}</span>
      <span className={styles.stationNote}>{note}</span>
      <span aria-hidden="true">↗</span>
    </Link>
  );
}
