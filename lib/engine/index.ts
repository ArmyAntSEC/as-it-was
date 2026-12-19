// The demo: one scenario, one spell. Pure: no I/O, no framework.
// Casting itself happens in lib/magic; the route passes the result in.
import type { Cast } from "@/lib/magic";
import type { DemoScene } from "./scenes";

/** The GM's chance of a backfire per cast. */
export const BACKFIRE_P = 0.05;

export { SCENES, sceneById, type DemoScene } from "./scenes";

export const RULES = `You are a sympathist: name what a place or thing truly is, and it answers. Speak one spell in the old form:

As <an image of what is true>, so <what you command>.`;

const BACKFIRE_NAMES = ["none", "bad", "catastrophic", "really catastrophic"];

// Mechanical on purpose while we debug: each part labelled.
export function outcome(scene: DemoScene, cast: Cast): string {
  return [
    `EFFECT: ${cast.grade} (power ${cast.effect.toFixed(2)} of 4)\n${cast.effectText}${cast.effect >= 2 && scene.after ? `\n\n${scene.after}` : ""}`,
    `SIDE EFFECT (from the part you missed: ${cast.missed})\n${cast.sideEffect}`,
    `BACKFIRE: ${BACKFIRE_NAMES[Math.min(cast.backfire, 3)]}`,
    `SCORES: nature ${cast.nature.toFixed(2)} · craft ${cast.craft.toFixed(2)} · aim ${cast.aim.toFixed(2)}`,
  ].join("\n\n");
}
