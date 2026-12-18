// Pure engine: (state, input, cast result) -> (state, output). No I/O, no framework.
// Casting itself happens in lib/magic; the route passes the result in.
import type { Cast, Scene } from "@/lib/magic";

export const ENGINE_VERSION = 5;

export type GameState = {
  version: number;
  turns: number;
  won: boolean;
  /** how much of the door has melted, 0..1 */
  melted: number;
};
export type TurnResult = { state: GameState; output: string };

/** The GM's chance of a backfire per cast. */
export const BACKFIRE_P = 0.05;

// The source is a small ordinary thing with a story in it: the kettle by the door.
// Its true nature is hidden and only hinted at.
export const SCENE: Scene = {
  source: "the kettle",
  nature: "a kettle set on for a guest who never arrived",
  parts: ["a kettle", "set on for a guest", "who never arrived"],
  visible: "A hermit's hut sealed behind a door of black ice. On a shelf cut into the ice "
    + "beside it: a soot-blackened kettle frozen solid, two cups, and a plate under a "
    + "folded cloth.",
};

const SCENE_TEXT = `The path ends at a hermit's hut, or what was one. A door of black ice has grown over the doorway, thick as a man is tall, and the windows are blind with frost.

Beside the door, a shelf has been cut into the ice. On it stand a soot-blackened kettle, frozen solid, two cups, and a plate under a folded cloth.`;

const INTRO = `${SCENE_TEXT}

You are a sympathist. Your magic is a likeness spoken aloud: name what a thing truly is, and it answers. Every spell takes the old form:

As <an image of what is true>, so <what you command>.

(Try: look, examine <thing>, help, or cast a spell such as "As ..., so open.")`;

const DESCRIBE = SCENE_TEXT;

const EXAMINE: Record<string, string> = {
  door: `Black ice, old and hard. It has grown over the doorway the way frost grows over a window nobody wipes. It will not be forced.`,
  kettle: `An iron kettle, its bottom thick with soot: it sat on a fire for a long time. It is full to the brim, and the water froze where it stood. The lid is tilted, as if someone lifted it to check whether it was boiling yet.`,
  cups: `Two cups, the good ones, with painted rims. One stands by the kettle. The other has been set apart, its handle turned toward the path, ready for a hand coming in from the cold.`,
  plate: `Under the cloth: honey cakes, laid out in a careful ring. None is missing. Frost has furred them white.`,
  cloth: `A linen cloth, folded neatly, embroidered in one corner with the word WELCOME.`,
  path: `The path runs down the mountain, the way you came. The snow on it is smooth. Before your own tracks, nobody had walked up it in a long time.`,
  shelf: `Cut into the ice by hand, carefully, at just the height to set a kettle down while opening the door.`,
};
EXAMINE.ice = EXAMINE.door;
EXAMINE.cup = EXAMINE.cups;
EXAMINE.cakes = EXAMINE.cake = EXAMINE.plate;
EXAMINE.tracks = EXAMINE.snow = EXAMINE.path;
EXAMINE.hut = EXAMINE.windows = `Through the frost on the windows you can just make out a chair pulled close to a cold hearth, facing the door.`;

const HELP = `Speak a spell in the form "As <image>, so <command>."
Power comes from catching the true nature of what holds this place, and from the craft of your words: a living image that flows into the command. Naming things plainly gives nothing.
Every spell has a side effect, and sometimes magic bites back.
Other commands: look, examine <thing>, restart.`;

const VICTORY = `The kettle begins to sing: thin at first, then full and shrill, the way a kettle sings when the guest is at the gate. Steam pours from its spout and rolls over the door, and the black ice softens, sags, and runs away down the path in a hundred bright streams.

The doorway stands open. Inside, by the cold hearth, a chair faces the door. On the table, a letter in a careful hand: "Come whenever you can. I will keep the kettle on."

THE END. (Type "restart" to play again.)`;

const BACKFIRES = ["", "The magic bites back.", "The magic bites back, hard.", "The magic tears loose."];

export function newGame(): GameState {
  return { version: ENGINE_VERSION, turns: 0, won: false, melted: 0 };
}

/** How the door answers a cast of power 0..4. */
function answer(effect: number): string {
  if (effect <= 0) return "The words fall on the ice and lie there. The kettle stays cold.";
  if (effect < 1) return "A crack runs through the ice in the kettle. A bead of water forms on the door.";
  if (effect < 2) return "The kettle ticks as it warms. Water runs in threads down the door.";
  if (effect < 3) return "The kettle hisses, steam curling from its spout. Whole sheets of ice slump from the door.";
  return "The kettle roars to a boil. The door groans from top to bottom as the ice gives way.";
}

export function turn(input: GameState | null, command: string, cast?: Cast): TurnResult {
  const fresh = !input || input.version !== ENGINE_VERSION;
  const s: GameState = fresh ? newGame() : structuredClone(input);
  const words = command.trim().toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  const [verb, ...rest] = words;
  const noun = rest.filter((w) => !["the", "at", "a", "my", "on", "to"].includes(w))[0];

  if (fresh || verb === "restart") return { state: newGame(), output: INTRO };
  if (s.won && verb !== "look") return { state: s, output: `The doorway stands open. Your work here is done. (Type "restart" to play again.)` };

  s.turns++;

  if (cast) {
    // Effect melts the door; a backfire freezes some of it back.
    s.melted = Math.min(1, Math.max(0, s.melted + cast.effect / 4 - 0.15 * cast.backfire));
    const lines = [
      answer(cast.effect),
      ...(cast.backfire ? [BACKFIRES[Math.min(cast.backfire, 3)]] : []),
      cast.sideEffect,
      `[power ${cast.effect.toFixed(2)} of 4 · nature ${cast.nature.toFixed(2)} · craft ${cast.craft.toFixed(2)} · door melted ${Math.round(s.melted * 100)}%]`,
    ];
    if (s.melted >= 1) {
      s.won = true;
      lines.push("", VICTORY);
    }
    return { state: s, output: lines.join("\n\n") };
  }

  if (!verb || ((verb === "look" || verb === "l") && !noun)) {
    return { state: s, output: s.won ? "The doorway stands open. Inside, a chair faces the door, and a letter waits on the table." : DESCRIBE };
  }
  if (verb === "help" || verb === "hint") return { state: s, output: HELP };
  if (verb === "examine" || verb === "x" || verb === "inspect" || verb === "look" || verb === "l") {
    if (!noun) return { state: s, output: "Examine what?" };
    return { state: s, output: EXAMINE[noun] ?? `You see nothing special about the ${noun}.` };
  }
  if (["cast", "say", "speak"].includes(verb)) {
    return { state: s, output: `A spell must take the old form: "As <image>, so <command>."` };
  }
  if (["open", "push", "pull", "break", "hit", "kick", "climb", "melt"].includes(verb)) {
    return { state: s, output: `You set your hands against the ice. The cold bites to the bone and the door does not so much as creak. This is not a lock to be forced.` };
  }
  return { state: s, output: `That does nothing. The ice holds. (Type "help" for ideas.)` };
}
