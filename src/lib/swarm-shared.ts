/**
 * Shared swarm constants — single source for the opening choreography
 * (SwarmConstruction, CalibrationSequence, effects gate). The FIELD home
 * moved from `/` to `/field` in V4; `/` is the experience selector.
 */
export const FIELD_PATH = "/field";
export const SELECTOR_PATH = "/";
export const SWARM_SEEN_KEY = "field:v3:swarm-seen";
/** Effects-gate watchdog for the swarm hero: must exceed the full
 *  construction timeline (desktop ≈6.4s) with buffer. */
export const SWARM_WATCHDOG_MS = 9000;
