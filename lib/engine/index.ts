// Pure engine: (state, input, cast result) -> (state, output). No I/O, no framework.
// Casting itself happens in lib/magic; the route passes the result in.
import type { Cast, Scene } from "@/lib/magic";

export const ENGINE_VERSION = 3;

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

// The source is the ember; its true nature is hidden and only hinted at.
export const SCENE: Scene = {
  source: "the ember in the ice",
  nature: "a hearth fire banked for the night and never stirred again",
  parts: ["a hearth fire", "banked for the night", "never stirred again"],
  visible: "A door of black ice, taller than a cathedral nave, with frost-ferns across "
    + "its face. Deep inside the ice glows a single red ember. Behind the door "
    + "something breathes, slow and cold.",
};

const INTRO = `The path ends at a door of black ice, taller than a cathedral nave. Frost-ferns creep across its face, and behind it something breathes, slow and cold, like a sleeper who has forgotten how to wake.

You are a sympathist. Your magic is a likeness spoken aloud: name what a thing truly is, and it answers. Every spell takes the old form:

    As <an image of what is true>, so <what you command>.

(Try: look, examine <thing>, help, or cast a spell such as "As ..., so open.")`;

const DESCRIBE = `The black-ice door towers over you, frost-ferns curling across its face. Deep in the ice a red ember glows. Each slow breath from beyond fogs the air and leaves a new rime on your sleeves.`;

const EXAMINE: Record<string, string> = {
  door: `The ice is old: older than the mountain, maybe. Deep inside it, like a fly in amber, a tiny ember still glows red. It is the only warm thing here.`,
  ember: `A coal no bigger than a seed, grey-skinned, red underneath, the way coals look when someone has heaped ash over them at bedtime to keep them till morning. Nobody came in the morning.`,
  ferns: `Frost-ferns, delicate as lace. They grow toward you, toward your breath. Toward heat.`,
  breath: `Cold, slow, patient, like someone asleep in a house where the fire went out long ago.`,
  sleeper: `You cannot see it. You can only hear it breathe, slow and cold, beyond the door.`,
};
EXAMINE.ice = EXAMINE.door;
EXAMINE.coal = EXAMINE.ember;
EXAMINE.frost = EXAMINE.ferns;
EXAMINE.breathing = EXAMINE.breath;

const HELP = `Speak a spell in the form "As <image>, so <command>."
Power comes from catching the true nature of what holds this place, and from the craft of your words: a living image that flows into the command. Naming things plainly gives nothing.
Every spell has a side effect, and sometimes magic bites back.
Other commands: look, examine <thing>, restart.`;

const VICTORY = `The door does not shatter. It weeps. Meltwater runs in silver ropes down its face, the frost-ferns wilt into dew, and the slow cold breathing behind it catches, stutters, and becomes a yawn.

Where the door stood there is only an archway, steaming in the morning air. Beyond it, something vast and warm and newly awake turns its head toward you and smiles.

THE END. (Type "restart" to play again.)`;

const BACKFIRES = ["", "The magic bites back.", "The magic bites back, hard.", "The magic tears loose."];

export function newGame(): GameState {
  return { version: ENGINE_VERSION, turns: 0, won: false, melted: 0 };
}

/** How the door answers a cast of power 0..4. */
function answer(effect: number): string {
  if (effect <= 0) return "The words fall on the ice and lie there. Nothing in the door answers.";
  if (effect < 1) return "The ember stirs, a faint pulse of red, and a thin film of water beads on the ice.";
  if (effect < 2) return "The ember brightens. Water runs in threads down the door, and the frost-ferns sag.";
  if (effect < 3) return "The ember flares orange. Whole sheets of ice slump and slide, hissing, to the floor.";
  return "The ember roars white. The door groans from top to bottom as the ice gives way.";
}

export function turn(input: GameState | null, command: string, cast?: Cast): TurnResult {
  const fresh = !input || input.version !== ENGINE_VERSION;
  const s: GameState = fresh ? newGame() : structuredClone(input);
  const words = command.trim().toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  const [verb, ...rest] = words;
  const noun = rest.filter((w) => !["the", "at", "a", "my", "on", "to"].includes(w))[0];

  if (fresh || verb === "restart") return { state: newGame(), output: INTRO };
  if (s.won && verb !== "look") return { state: s, output: `The archway stands open and warm. Your work here is done. (Type "restart" to play again.)` };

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
    return { state: s, output: s.won ? "The archway steams gently in the morning air. Something warm hums beyond it." : DESCRIBE };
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
  return { state: s, output: `That does nothing. The door breathes on. (Type "help" for ideas.)` };
}
