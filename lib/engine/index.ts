// The demo: a random scene, one spell at a time. Pure: no I/O, no framework.
// Casting itself happens in lib/magic; the route passes the result in.
import type { Cast } from "@/lib/magic";
import type { DemoScene } from "./scenes";

export { SCENES, sceneById, type DemoScene } from "./scenes";

/** The GM's chance of a backfire per cast. */
export const BACKFIRE_P = 0.05;

export const RULES = `Speak a spell in the old form: "As <an image of what is true>, so <what you command>." Catch what a place or thing truly is, and it lends you its power.`;

const BACKFIRE_NAMES = ["none", "bad", "catastrophic", "really catastrophic"];

/** What the player sees after a cast. */
export type Outcome = {
  grade: string;
  power: number;
  effect: string;
  sideEffect: string;
  backfire: string | null;
  details: string;
};

export function outcome(scene: DemoScene, cast: Cast): Outcome {
  const failed = cast.effect <= 0;
  return {
    grade: cast.grade,
    power: cast.effect,
    effect: (failed ? "Your words go out into the world, and nothing answers." : cast.effectText)
      + (cast.effect >= 2 && scene.after ? `\n\n${scene.after}` : ""),
    sideEffect: cast.sideEffect,
    backfire: cast.backfire ? BACKFIRE_NAMES[Math.min(cast.backfire, 3)] : null,
    details: `power ${cast.effect.toFixed(2)} of 4 · nature ${cast.nature.toFixed(2)} · craft ${cast.craft.toFixed(2)} · aim ${cast.aim.toFixed(2)} · missed: ${cast.missed}`,
  };
}
