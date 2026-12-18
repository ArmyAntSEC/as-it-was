// The As It Was magic system. Server-only: calls Scaleway Generative APIs.
//
// Spell:   "As <image>, so <plain command>."
// Effect:  4 x nature x craft  (0..4)
//   nature: embedding rank of the scene's true nature among a pool of other
//           natures, for the "As" part. Ranked above half the pool = 0, top = 1.
//   craft:  the whole spell placed on a ladder of example spells by pairwise
//           LLM comparison (asked in both orders; disagreement = tie).
// Side effect: the part of the true nature the spell matched worst, narrated.
// Backfire:    chance p, catastrophic p^2, really catastrophic p^3, ...
import POOL from "./nature-pool.json";

const API = "https://api.scaleway.ai/v1";
const EMB = "qwen3-embedding-8b";
const LLM = "qwen3-235b-a22b-instruct-2507";

export type Scene = {
  source: string;
  nature: string;
  parts: [string, string, string];
  visible: string;
};
export type Cast = {
  effect: number;
  nature: number;
  craft: number;
  command: string;
  missed: string;
  backfire: number;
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

async function chat(prompt: string, temperature = 0, maxTokens = 5): Promise<string> {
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
const LADDER = [
  "As fear, terror, dread, panic, so open",
  "As it is, so close the window",
  "As almighty forces rule all things, so grant my wish",
  "As I am tired, so let me sleep",
  "As the sun is warm and the birds are singing, so open the gate",
  "As the kettle sings and the dog sighs by the fire, so let the door open",
  "As the moon leans on the roof like a tired old cat, so lean, old door, and let us in",
  "As rust eats the lock the way regret eats a promise, so eat, rust, and let this lock fall",
];
const MEDIOCRE = 5; // the bottom rungs all count as craft 0
const COMPARE = (a: string, b: string) => `Two short magic spells from a game, each in the form "As <image>, so <command>".
Which shows more craft: concrete imagery and metaphor in the first part, and an
image that flows naturally into the command? Lists of words, plain statements and
grand phrases without images show little craft, however emotional.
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
  return Math.max(0, (pos - floor) / (1 - floor));
}

// ---------- side effect ----------
const NAMES = ["the thing itself", "what was done with it", "what is still unresolved"];
const SIZES = [
  "small, strange, informative",
  "bad, harmful (hurts one caster or breaks one thing, for a while)",
  "catastrophic (hurts everyone present and wrecks the scene, lasting)",
  "really, really catastrophic (spreads beyond the scene, permanent, felt by the whole area)",
];

async function narrate(scene: Scene, part: string, level: number, command: string): Promise<string> {
  const extra = level === 0 ? "" :
    `This is a backfire: the harm must grow directly out of "${part}", not generic destruction. `;
  const prompt = `A spell was cast in a fantasy game.
Scene: ${scene.visible}
The command: ${command}
The command happens. But a hidden truth of ${scene.source} leaks into the result: ${part}.
Write ONE sentence describing a ${SIZES[Math.min(level, 3)]} side effect in which "${part}" shows itself
in the physical world. Show it, never name it; do not use the words "${part}".
${extra}Reply with the sentence only.`;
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
  const [{ nature, missed }, craft] = await Promise.all([
    natureAndMissed(invocation || spell, scene),
    craftScore(spell),
  ]);
  const n = invocation ? nature : 0;
  const sideEffect = await narrate(scene, scene.parts[missed], level, command);
  return {
    effect: Math.round(4 * n * craft * 100) / 100,
    nature: Math.round(n * 100) / 100,
    craft: Math.round(craft * 100) / 100,
    command,
    missed: `${NAMES[missed]} (${scene.parts[missed]})`,
    backfire: level,
    sideEffect,
  };
}
