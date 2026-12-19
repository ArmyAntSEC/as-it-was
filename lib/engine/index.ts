// The demo: one scenario, one spell. Pure: no I/O, no framework.
// Casting itself happens in lib/magic; the route passes the result in.
import type { Cast, Scene } from "@/lib/magic";

/** The GM's chance of a backfire per cast. */
export const BACKFIRE_P = 0.05;

// The source is a small ordinary thing with a story in it: the kettle by the doorway.
// Its true nature is hidden; the scenario text only hints at it.
export const SCENE: Scene = {
  obstacle: "the doorway of a hut is filled, frame to frame, with a solid plug of thick black ice",
  intent: "melt away the ice that fills the doorway",
  source: "the kettle",
  nature: "a kettle set on for a guest who never arrived",
  parts: ["a kettle", "set on for a guest", "who never arrived"],
  visible: "A hermit's hut whose doorway is filled with a plug of black ice. On a shelf cut "
    + "into the ice beside it: a soot-blackened kettle frozen solid, two cups, and a plate "
    + "of honey cakes under a folded cloth.",
};

export const SCENARIO = `The path ends at a hermit's hut. Where the door should be, black ice fills the doorway from frame to frame, thick as a man is tall. There is no door left to open: only the ice.

Beside the doorway, a shelf has been cut into the ice. On it stands an iron kettle, its bottom thick with soot, frozen solid with its lid tilted, as if someone lifted it to see whether it was boiling yet. Two good cups stand beside it; one has been set apart, its handle turned toward the path. On a plate under a cloth embroidered WELCOME, a ring of honey cakes, frosted white. None is missing.

Behind you, the snow on the path is smooth. Before your own tracks, nobody had walked up it in a long time.

You are a sympathist: name what a thing truly is, and it answers. Speak one spell in the old form:

As <an image of what is true>, so <what you command>.`;

// Fixed epilogue once the way is open (success or better).
const INSIDE = `Inside, a chair faces the door. On the table, a letter in a careful hand: "Come whenever you can. I will keep the kettle on."`;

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
