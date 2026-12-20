// A fresh scene written on demand by the LLM, to the same rules as the hand-written ones.
import { chat } from "@/lib/magic";
import type { DemoScene } from "./scenes";

const GENRES = ["rustic folk tale", "hard science fiction", "1940s noir", "high epic fantasy", "slapstick comedy", "gothic horror", "frontier western", "neon cyberpunk"];
const TYPES = ["a locked barrier or broken mechanism", "a person who must be persuaded", "a force of weather or the elements", "a hostile creature", "a curse, fear or block in someone's mind"];
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const PROMPT = (genre: string, type: string) => `You are a game master writing one scene for a tabletop game with sympathetic magic.
Genre: ${genre}. Obstacle type: ${type}.

How the magic works: in every scene, one SOURCE (an object or a place that is present) holds a hidden
TRUE NATURE: a short history of what it is, what was done with it, and what is still unresolved.
A wizard who sees that true nature and puts it into a spell can draw power from it to overcome the obstacle.
The source does not have to be the obstacle; it is something nearby whose story the wizard can borrow.
It lends power, never acts as a tool: choose something small enough to sit in the scene, not a monster or a weapon.

Good true natures (concrete, no feeling words, three parts, 6-12 words):
- an inkpot: "words hurled in anger and never taken back"
- a crypt: "a house of the dead, claimed by children and never given back"
- a hut: "a home kept ready for a guest who never came"
Bad: "a sad old well full of sorrow" (feelings, no history); "stone, rope and drought" (a list).

The VISIBLE text shows only lived-in traces: plain details that would naturally be there if the true
nature were true. Every part of the true nature must be supported by some trace, none contradicted.
No planted clues, nothing arranged to point at the answer; no single detail gives it away.
Example, for the hut: "Through the frosted window: a table with the good linen cloth, laid for two. A kettle
on the hob over a dead fire. In a side room, a narrow bed made up with a folded towel at its foot.
The flagstones from the gate were swept clear once; drifts have long since filled them in."

Write the scene as JSON:
{"obstacle": one plain sentence,
 "task": one plain line shown to the player: what is wrong and the outcome they need, never how (e.g. "The ice seals the doorway, and you need to get inside."),
 "intent": the outcome from the task as a short plain command, 3-7 words (e.g. "get inside"),
 "source": short noun phrase,
 "nature": the true nature,
 "parts": the true nature split into exactly 3 strings, in order, using its exact words, together making the whole of it,
 "visible": 3-5 sentences of lived-in traces, in the genre's voice}
Reply with the JSON only.`;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
const str = (x: unknown, max: number) => typeof x === "string" && x.trim() && x.length <= max;

/** Check a scene object's shape; used for generated scenes and for scenes sent back by the client. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function validScene(s: any): s is DemoScene {
  return !!s && str(s.obstacle, 400) && str(s.task, 400) && str(s.intent, 200) && str(s.source, 200)
    && str(s.nature, 300) && str(s.visible, 2000) && str(s.text, 3000)
    && Array.isArray(s.parts) && s.parts.length === 3 && s.parts.every((p: unknown) => str(p, 300))
    && norm(s.parts.join(" ")) === norm(s.nature);
}

export async function generateScene(): Promise<DemoScene> {
  const genre = pick(GENRES), type = pick(TYPES);
  for (let tries = 0; tries < 4; tries++) {
    try {
      const t = await chat(PROMPT(genre, type), 0.9, 1200);
      const s = JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
      const scene = { ...s, id: `gen-${Date.now().toString(36)}`, text: s.visible };
      if (validScene(scene)) return scene;
    } catch { /* try again */ }
  }
  throw new Error("could not generate a scene");
}
