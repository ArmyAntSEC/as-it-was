// Pure engine: (state, input) -> (state, output). No I/O, no framework.
export const ENGINE_VERSION = 2;

export type GameState = {
  version: number;
  turns: number;
  won: boolean;
  /** Spells tried so far, so failures can escalate their flavor. */
  tried: string[];
};
export type TurnResult = { state: GameState; output: string };

const SPELLS: Record<string, string> = {
  lumen: "a mote of pale light",
  ignis: "a breath of fire",
  ventus: "a gust of wind",
  silentium: "a hush that swallows sound",
};

const ALIASES: Record<string, string> = {
  light: "lumen", fire: "ignis", flame: "ignis", warmth: "ignis", heat: "ignis",
  wind: "ventus", air: "ventus", gust: "ventus", silence: "silentium", hush: "silentium",
};

const INTRO = `The path ends at a door of black ice, taller than a cathedral nave. Frost-ferns creep across its face, and behind it something breathes, slow and cold, like a sleeper who has forgotten how to wake.

Your spellbook hangs warm at your hip. Its four pages hold four words.

(Try: look, examine door, read spellbook, cast <word>)`;

const DESCRIBE = `The black-ice door towers over you, frost-ferns curling across its face. Each slow breath from beyond fogs the air and leaves a new rime on your sleeves.`;

const EXAMINE: Record<string, string> = {
  door: `The ice is old: older than the mountain, maybe. Deep inside it, like a fly in amber, a tiny ember still glows red. It is the only warm thing here, and it is dying.`,
  ice: `The ice is old: older than the mountain, maybe. Deep inside it, like a fly in amber, a tiny ember still glows red. It is the only warm thing here, and it is dying.`,
  ember: `A spark, no bigger than a seed, trapped in the heart of the door. It pulses faintly, as if it remembers being a fire and wants to again.`,
  ferns: `Frost-ferns, delicate as lace. They grow toward you, toward your breath. Toward heat.`,
  frost: `Frost-ferns, delicate as lace. They grow toward you, toward your breath. Toward heat.`,
  breath: `Cold, slow, patient. Whatever sleeps behind the door does not stir at noise or light. It is the cold itself that keeps it under.`,
  spellbook: `Four pages, four words, written in your own hand:
  LUMEN: a mote of pale light
  IGNIS: a breath of fire
  VENTUS: a gust of wind
  SILENTIUM: a hush that swallows sound`,
  book: "",
};
EXAMINE.book = EXAMINE.spellbook;

const FAILURES: Record<string, string[]> = {
  lumen: [
    `A mote of pale light blooms in your palm and drifts to the door. It sinks into the ice and lights it from within: a thousand frozen layers, and at the very center, a single red ember. The light fades. The door does not move.`,
    `Light again. The ember flickers brighter, for a moment, as if it was glad to be seen. But seeing is not what it needs.`,
  ],
  ventus: [
    `Wind howls from your fingertips and hurls itself at the door. Frost-ferns shatter into glitter, and the breathing beyond grows slower, colder. The ice thickens by a finger's width.`,
    `More wind. More cold. The ember in the ice gutters and nearly goes out. You stop before it does.`,
  ],
  silentium: [
    `A hush spreads from your lips. Even your heartbeat goes quiet. In the silence you hear only the slow, cold breathing beyond, utterly undisturbed. Silence was never its problem.`,
    `The hush falls again, and the world holds its breath with you. The door does not care.`,
  ],
};

const VICTORY = `You speak the word: IGNIS.

A breath of fire leaves your lips, not a blaze but a warm gold thread, and it finds the ember in the ice as if it had been looking for it all along. The ember drinks it in. It swells: red, then orange, then a white so bright you look away.

The door does not shatter. It weeps. Meltwater runs in silver ropes down its face, the frost-ferns wilt into dew, and the slow cold breathing behind it catches, stutters, and becomes a yawn.

Where the door stood there is only an archway, steaming in the morning air. Beyond it, something vast and warm and newly awake turns its head toward you and smiles.

THE END. (Type "restart" to play again.)`;

export function newGame(): GameState {
  return { version: ENGINE_VERSION, turns: 0, won: false, tried: [] };
}

function resolveSpell(word: string | undefined): string | undefined {
  if (!word) return undefined;
  return SPELLS[word] ? word : ALIASES[word];
}

export function turn(input: GameState | null, command: string): TurnResult {
  const fresh = !input || input.version !== ENGINE_VERSION;
  const s: GameState = fresh ? newGame() : structuredClone(input);
  const words = command.trim().toLowerCase().replace(/[^a-z\s]/g, "").split(/\s+/).filter(Boolean);
  const [verb, ...rest] = words;
  const noun = rest.filter((w) => !["the", "at", "a", "my", "on", "to"].includes(w))[0];

  if (fresh || verb === "restart") return { state: newGame(), output: INTRO };
  if (s.won && verb !== "look") return { state: s, output: `The archway stands open and warm. Your work here is done. (Type "restart" to play again.)` };

  s.turns++;

  if (!verb || verb === "look" || verb === "l") {
    return { state: s, output: s.won ? "The archway steams gently in the morning air. Something warm hums beyond it." : DESCRIBE };
  }
  if (verb === "help" || verb === "hint") {
    const hint = s.tried.length >= 2 ? " The ember in the door looks like it wants something." : "";
    return { state: s, output: `Try: look, examine <thing>, read spellbook, cast <word>.${hint}` };
  }
  if (verb === "examine" || verb === "x" || verb === "inspect" || verb === "read") {
    if (!noun) return { state: s, output: "Examine what?" };
    return { state: s, output: EXAMINE[noun] ?? `You see nothing special about the ${noun}.` };
  }

  // "cast ignis", "say ignis", or just "ignis".
  const spell = ["cast", "say", "speak", "use"].includes(verb) ? resolveSpell(noun) : resolveSpell(verb);
  if (["cast", "say", "speak"].includes(verb) && !spell) {
    return { state: s, output: noun ? `You shape the word "${noun}", but no magic answers. Your spellbook holds only four words.` : "Cast what?" };
  }
  if (spell === "ignis") {
    s.won = true;
    return { state: s, output: VICTORY };
  }
  if (spell) {
    const n = s.tried.filter((t) => t === spell).length;
    s.tried.push(spell);
    const lines = FAILURES[spell];
    return { state: s, output: lines[Math.min(n, lines.length - 1)] };
  }

  if (["open", "push", "pull", "break", "hit", "kick", "climb"].includes(verb)) {
    return { state: s, output: `You set your hands against the ice. The cold bites to the bone and the door does not so much as creak. This is not a lock to be forced.` };
  }
  return { state: s, output: `That does nothing. The door breathes on. (Type "help" for ideas.)` };
}
