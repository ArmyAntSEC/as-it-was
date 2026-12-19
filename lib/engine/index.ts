// The demo: one scenario, one spell. Pure: no I/O, no framework.
// Casting itself happens in lib/magic; the route passes the result in.
import type { Cast, Scene } from "@/lib/magic";

/** The GM's chance of a backfire per cast. */
export const BACKFIRE_P = 0.05;

// The source is the hut itself. Its true nature is hidden; the scenario text
// gives only lived-in traces, never planted signs: no single detail gives it away.
export const SCENE: Scene = {
  obstacle: "the doorway of a hut is filled, frame to frame, with a solid plug of thick black ice",
  intent: "melt away the ice that fills the doorway",
  source: "the hut",
  nature: "a home kept ready for a guest who never came",
  parts: ["a home", "kept ready for a guest", "who never came"],
  visible: "A small hut high on a mountain path, its doorway filled with black ice.",
};

export const SCENARIO = `The path ends at a small hut of grey stone. Where the door should be, black ice fills the doorway from frame to frame, thick as a man is tall. There is no door left to open: only the ice.

Through the frosted window you can make out the room inside. A table with a good linen cloth on it, laid for two. A kettle on the hob over a dead fire. Through a half-open door, a narrow bed in a side room, made up with a quilt and a folded towel at its foot. A coat on a hook by the door.

Outside, the flagstones from the gate to the doorway were swept clear once; drifts have long since filled them in again.

You are a sympathist: name what a place or thing truly is, and it answers. Speak one spell in the old form:

As <an image of what is true>, so <what you command>.`;

// Fixed epilogue once the way is open (success or better).
const INSIDE = `The room inside is cold and very tidy. Two places are laid at the table. The bed in the side room has never been slept in.`;

const BACKFIRE_NAMES = ["none", "bad", "catastrophic", "really catastrophic"];

// Mechanical on purpose while we debug: each part labelled.
export function outcome(cast: Cast): string {
  return [
    `EFFECT: ${cast.grade} (power ${cast.effect.toFixed(2)} of 4)\n${cast.effectText}${cast.effect >= 2 ? `\n\n${INSIDE}` : ""}`,
    `SIDE EFFECT (from the part you missed: ${cast.missed})\n${cast.sideEffect}`,
    `BACKFIRE: ${BACKFIRE_NAMES[Math.min(cast.backfire, 3)]}`,
    `SCORES: nature ${cast.nature.toFixed(2)} · craft ${cast.craft.toFixed(2)} · aim ${cast.aim.toFixed(2)}`,
  ].join("\n\n");
}
