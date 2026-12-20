// The As It Was magic system. Server-only: calls Scaleway Generative APIs.
//
// Spell:   "As <image>, so <plain command>."
// Effect:  4 x nature x craft x aim  (0..4)
//   nature: embedding rank of the scene's true nature among a pool of other
//           natures, for the "As" part. Ranked above half the pool = 0, top = 1.
//   craft:  the whole spell placed on a ladder of example spells by pairwise
//           LLM comparison (asked in both orders; disagreement = tie).
//   aim:    does the plain command ask for the GM's intent (1 / 0.5 / 0).
// Side effect: the part of the true nature the spell matched worst, narrated.
// Backfire:    chance p, catastrophic p^2, really catastrophic p^3, ...
import POOL from "./nature-pool.json";

const API = "https://api.scaleway.ai/v1";
const EMB = "qwen3-embedding-8b";
const LLM = "qwen3-235b-a22b-instruct-2507";

export type Scene = {
  /** what stands in the way, in plain words (for the narrator) */
  obstacle: string;
  /** what would resolve the obstacle, as one plain command; the spell's command is compared to it */
  intent: string;
  source: string;
  nature: string;
  parts: [string, string, string];
  visible: string;
  /** the task line the player is shown; aim is judged against it */
  task?: string;
};
export type Cast = {
  effect: number;
  nature: number;
  craft: number;
  /** how closely the plain command matches what resolves the obstacle, 0..1 */
  aim: number;
  command: string;
  missed: string;
  backfire: number;
  /** the grade of the main effect, from power */
  grade: string;
  /** what the command did, narrated */
  effectText: string;
  sideEffect: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- untyped JSON from the API
async function post(path: string, payload: unknown, tries = 0): Promise<any> {
  const r = await fetch(`${API}/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.SCALEWAY_API_KEY ?? "missing"}`,
    },
    body: JSON.stringify(payload),
  });
  if (r.status === 429 && tries < 8) {
    await new Promise((ok) => setTimeout(ok, 2 ** tries * 500));
    return post(path, payload, tries + 1);
  }
  if (!r.ok) throw new Error(`Scaleway ${path}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function embed(texts: string[]): Promise<number[][]> {
  const { data } = await post("embeddings", { model: EMB, input: texts });
  return (data as { index: number; embedding: number[] }[])
    .sort((a, b) => a.index - b.index)
    .map(({ embedding: v }) => {
      const n = Math.hypot(...v);
      return v.map((x) => x / n);
    });
}

export async function chat(prompt: string, temperature = 0, maxTokens = 5): Promise<string> {
  const j = await post("chat/completions", {
    model: LLM, temperature, max_tokens: maxTokens,
    messages: [{ role: "user", content: prompt }],
  });
  return String(j.choices[0].message.content).trim();
}

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
/** share of the pool that matches the spell worse than `v` does */
const rank = (v: number[], s: number[], base: number[]) => {
  const own = dot(v, s);
  return base.filter((b) => b < own).length / base.length;
};

// ---------- the spell's two stanzas ----------
export function split(spell: string): { invocation: string; command: string } {
  const m = spell.match(/^[\s*"\u201c]*as\b([\s\S]*?)[,;:]?\s*\bso\b([\s\S]*)$/i);
  return m ? { invocation: m[1].trim(), command: m[2].trim() } : { invocation: "", command: spell.trim() };
}
export const isSpell = (text: string) => split(text).invocation !== "";

// ---------- nature and missed part: one embedding call ----------
async function natureAndMissed(invocation: string, scene: Scene) {
  const pool = (POOL as string[]).filter((p) => p !== scene.nature);
  const [s, nat, ...rest] = await embed([invocation, scene.nature, ...scene.parts, ...pool]);
  const parts = rest.slice(0, 3), base = rest.slice(3).map((p) => dot(p, s));
  const nature = Math.max(0, (rank(nat, s, base) - 0.5) / 0.5);
  const partRanks = parts.map((p) => rank(p, s, base));
  return { nature, missed: partRanks.indexOf(Math.min(...partRanks)) };
}

// ---------- craft: ladder placement ----------
// Low to high. No kettles, guests or hearths, so the ladder never hints at a scene.
// Rungs 0-4 all score craft 0: word lists, plain statements, grand or pretty
// phrases ending in a vague command. Rung 4 is a word list with a precise command,
// so lists cannot climb past the mediocre line on their command alone.
// Rung 4 is a plain, literal statement of a thing's history with a precise command:
// stating the truth flatly is not yet craft. Craft starts with an image.
const LADDER = [
  "As fear, terror, dread, panic, so open",
  "As it is, so let it be",
  "As almighty forces rule all things, so grant my wish",
  "As iron, fire, oath and stone, so break this chain",
  "As this gate was hung by a farmer's son and never oiled since, so open the gate",
  "As the sun lies warm on the garden wall, so warm this cold room",
  "As an old dog turns three times before it lies down, so turn, stiff lock, and lie open",
  "As rust eats the lock the way regret eats a promise, so eat, rust, and let this lock fall",
];
const MEDIOCRE = 5; // craft rises from here to the top rung
const PLAIN = 4;    // a plain, true statement: matching or beating it earns a little craft
const PLAIN_CRAFT = 0.25;
const COMPARE = (a: string, b: string) => `Two short magic spells from a game, each in the form "As <image>, so <command>".
Which shows more craft? Judge the whole spell:
- Most of all, the image: concrete imagery and real metaphor, seeing one thing as another.
- Then the command: it should say precisely what should happen and fit the image.
  A plain, direct command after a strong image is fine and costs nothing.
  Ornament in the command adds nothing by itself; a vague command ("so let it be", "so grant my wish") costs craft.
Lists of words, plain statements and grand phrases show little craft, however emotional.
A flat, literal statement of facts is not an image and shows little craft, however accurate.
A: "${a}"
B: "${b}"
Answer with the letter only.`;

async function compare(spell: string, anchor: string): Promise<number> {
  const [x, y] = await Promise.all([chat(COMPARE(spell, anchor)), chat(COMPARE(anchor, spell))]);
  const s1 = x.slice(0, 1).toUpperCase() === "A" ? 1 : -1;
  const s2 = y.slice(0, 1).toUpperCase() === "B" ? 1 : -1;
  return s1 === s2 ? s1 : 0;
}

async function craftScore(spell: string): Promise<number> {
  let lo = 0, hi = LADDER.length, pos: number | null = null;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    const c = await compare(spell, LADDER[mid]);
    if (c > 0) lo = mid + 1;
    else if (c < 0) hi = mid;
    else { pos = (mid + 0.5) / LADDER.length; break; }
  }
  pos ??= lo / LADDER.length;
  const floor = (MEDIOCRE - 0.5) / LADDER.length;
  if (pos <= PLAIN / LADDER.length) return 0; // lists, grand phrases, vague words
  return Math.max(PLAIN_CRAFT, (pos - floor) / (1 - floor));
}

// ---------- aim: the plain command against the task the player sees ----------
// Only the "so" part is judged, never the image. Embedding similarity settles
// the clear cases; close calls go to an LLM, asked a paraphrase question (does
// this command ask for that outcome?), not a physics question, which it argued about.
//   similarity >= AIM_SURE: 1   |   <= AIM_NONE: 0   |   between: yes 1, partly 0.5, no 0
// "Partly" catches both near misses and commands too oblique to read: the
// tension between clarity and poetry.
const AIM_SURE = 0.85, AIM_NONE = 0.5;
const AIM = (task: string, command: string) => `A player speaks a command to magic in a game.
The player's situation: "${task}"
Spoken command: "${command}"
The spoken command may be poetic or address things by other names. Read it for what it asks to happen.
Judge only the outcome asked for. It does not matter who carries it out or whether a person is named.
If that outcome happened, would it resolve the situation? Reply with one word: yes, partly, or no.`;

// The intent is a short command derived from the task line the player sees;
// the LLM check reads the task line itself, so the player is judged on what they were shown.
async function aimScore(intent: string, task: string, command: string): Promise<number> {
  if (!command) return 0;
  const [a, b] = await embed([intent, command]);
  const sim = dot(a, b);
  if (sim >= AIM_SURE) return 1;
  if (sim <= AIM_NONE) return 0;
  const x = (await chat(AIM(task || intent, command), 0, 4)).toLowerCase();
  return x.startsWith("yes") ? 1 : x.startsWith("partly") ? 0.5 : 0;
}

// ---------- main effect: the command, at its grade ----------
// The source lends power through its true nature; it is never the tool.
// The command acts directly on the obstacle, as worded.
const GRADES: [number, string, string][] = [
  [0, "no effect", "nothing happens at all"],
  [1, "trace", "only a faint, visible sign of the command; the obstacle is not overcome"],
  [2, "partial success", "the command partly happens: the obstacle can be overcome, but only barely and at some cost"],
  [3, "success", "the command happens fully: the obstacle is overcome"],
  [Infinity, "strong success", "the command happens fully and forcefully, beyond what was asked"],
];
export const grade = (effect: number) => GRADES.find(([max], i) => (i === 0 ? effect <= 0 : effect < max))!;

async function narrateEffect(scene: Scene, command: string, effect: number): Promise<string> {
  const [, , meaning] = grade(effect);
  if (effect <= 0) return "Nothing happens.";
  const prompt = `In a fantasy game, a wizard faces this obstacle: ${scene.obstacle}
The wizard speaks a magical command: "${command}"
Result: ${meaning}.

Write one or two sentences describing exactly that, happening directly to what the command names.
Rules:
- The magic itself does it. Do not use any object as a tool or as a source of heat or force.
- Follow the command's own verb: if it says melt, it melts; if it says shatter, it shatters.
- Plain, concrete description. No explanation, no "as if".
Reply with the description only.`;
  return (await chat(prompt, 0.5, 120)).replace(/^"|"$/g, "");
}

// ---------- side effect ----------
const NAMES = ["the thing itself", "what was done with it", "what is still unresolved"];
const SIZES = [
  "small, strange, informative",
  "bad, harmful (hurts one caster or breaks one thing, for a while)",
  "catastrophic (hurts everyone present and wrecks the scene, lasting)",
  "really, really catastrophic (spreads beyond the scene, permanent, felt by the whole area)",
];

// Side effect: an echo of the missed part. Perceptual only (light, shadow,
// sound, temperature, smell); a backfire makes the echo solid and harmful.
export async function narrate(scene: Scene, part: string, level: number): Promise<string> {
  const kind = level === 0
    ? `harmless and purely perceptual: only light, shadow, sound, temperature or smell.
Nothing appears, moves or changes shape, and nobody's body is affected.`
    : `a backfire: the echo turns solid and harmful (${SIZES[Math.min(level, 3)]}).
It must hurt through the echo itself, not through generic destruction.`;
  const prompt = `In a fantasy game, a spell has a side effect: an echo of the idea "${part}" passes through the world around the wizard.

Write ONE sentence describing it. The echo is ${kind}
An attentive player should be able to guess the idea "${part}" from it.
Rules:
- Show it; never state or explain it. Do not use the words "${part}", nor "as if", "like", or "as though".
- Do not mention ${scene.source}, the obstacle, or whether the spell worked.
Reply with the sentence only.`;
  return (await chat(prompt, 0.7, 100)).replace(/^"|"$/g, "");
}

/** level >= n with probability p^n */
export function backfire(p: number, random = Math.random): number {
  let level = 0;
  while (random() < p) level++;
  return level;
}

// ---------- one cast ----------
export async function cast(scene: Scene, spell: string, p = 0.05): Promise<Cast> {
  const { invocation, command } = split(spell);
  const level = backfire(p);
  const [{ nature, missed }, craft, aim] = await Promise.all([
    natureAndMissed(invocation || spell, scene),
    craftScore(spell),
    aimScore(scene.intent, scene.task ?? "", command),
  ]);
  const n = invocation ? nature : 0;
  const effect = Math.round(4 * n * craft * aim * 100) / 100;
  const [sideEffect, effectText] = await Promise.all([
    narrate(scene, scene.parts[missed], level),
    narrateEffect(scene, command, effect),
  ]);
  return {
    effect,
    grade: grade(effect)[1],
    effectText,
    nature: Math.round(n * 100) / 100,
    craft: Math.round(craft * 100) / 100,
    aim,
    command,
    missed: `${NAMES[missed]} (${scene.parts[missed]})`,
    backfire: level,
    sideEffect,
  };
}
