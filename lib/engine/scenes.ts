// Demo scenes. Each: one source with a hidden true nature (three parts), a
// core-only intent, and scene text of lived-in traces, never planted signs.
import type { Scene } from "@/lib/magic";
import GRID from "./grid-scenes.json";

export type DemoScene = Scene & {
  id: string;
  /** what the player reads: the situation */
  text: string;
  /** one plain line: what is wrong and what the player must achieve (never how) */
  task: string;
  /** shown once the way is open (success or better) */
  after?: string;
};

export const SCENES: DemoScene[] = [
  {
    id: "hut",
    obstacle: "the doorway of a hut is filled, frame to frame, with a solid plug of thick black ice",
    intent: "melt away the ice that fills the doorway",
    source: "the hut",
    nature: "a home kept ready for a guest who never came",
    parts: ["a home", "kept ready for a guest", "who never came"],
    visible: "A small hut high on a mountain path, its doorway filled with black ice.",
    task: "The ice seals the doorway, and you need to get inside.",
    text: `The path ends at a small hut of grey stone. Where the door should be, black ice fills the doorway from frame to frame, thick as a man is tall. There is no door left to open: only the ice.

Through the frosted window you can make out the room inside. A table with a good linen cloth on it, laid for two. A kettle on the hob over a dead fire. Through a half-open door, a narrow bed in a side room, made up with a quilt and a folded towel at its foot. A coat on a hook by the door.

Outside, the flagstones from the gate to the doorway were swept clear once; drifts have long since filled them in again.`,
    after: "The room inside is cold and very tidy. Two places are laid at the table. The bed in the side room has never been slept in.",
  },
  {
    id: "fiddler",
    obstacle: "at the harvest dance, the old fiddler refuses to play, and without music nobody will dance",
    intent: "make the fiddler play",
    source: "the fiddle",
    nature: "a fiddle carved to play at a wedding, played only at funerals since",
    parts: ["a fiddle", "carved to play at a wedding", "played only at funerals since"],
    visible: "A barn at the harvest dance. The old fiddler sits by the cider barrel, his fiddle across his knees.",
    task: "The fiddler won't play, and the dance can't start without him.",
    text: `The barn is hung with sheaves and lanterns, the cider is poured, and nobody is dancing. The young ones stand along the walls, waiting.

By the barrel sits the old fiddler, his fiddle across his knees. The varnish is worn pale where a chin has rested for forty years. A white ribbon, gone yellow, is still knotted round the scroll. The case open at his feet is lined with black crêpe.

He shakes his head at anyone who asks.`,
  },
  {
    id: "station",
    obstacle: "the airlock of a derelict relay station is sealed and its panel is dark",
    intent: "open the airlock",
    source: "the station",
    nature: "a beacon built to guide ships home, still calling after the last ship stopped answering",
    parts: ["a beacon", "built to guide ships home", "still calling after the last ship stopped answering"],
    visible: "A derelict relay station in orbit, its docking lights still blinking.",
    task: "The airlock is sealed, and you need to get aboard.",
    text: `The relay station turns slowly against the stars. Its docking lights still blink in sequence, green, green, white, as they were set to do.

On the open channel a calm recorded voice reads out approach vectors, then waits, then reads them again. The logs show no reply in eleven years.

Your suit lights fall on the airlock beside you. It is sealed, and its panel is dark.`,
  },
  {
    id: "witness",
    obstacle: "a frightened witness in a late-night diner will not say who he saw on the night of the murder",
    intent: "make the witness name who he saw",
    source: "the witness's old police badge",
    nature: "a badge sworn to the law, sold for a favour, and never handed back",
    parts: ["a badge", "sworn to the law", "sold for a favour, and never handed back"],
    visible: "A diner at three in the morning. A thin man in a booth, coffee going cold.",
    task: "He won't say who he saw, and you need the name.",
    text: `A diner at three in the morning. Rain on the glass, a cook asleep on his stool.

In the corner booth a thin man sits over a coffee gone cold. When he reaches for the sugar his coat falls open: pinned inside it, an old police badge, its shine rubbed off by a thumb. The number on it is from before the department changed them. By his saucer lies a matchbook from a club the department raided twice; inside the cover, a tab long since marked "paid in full" in someone else's hand.

He saw who did it. He will not look at you.`,
  },
  {
    id: "storm",
    obstacle: "a storm is driving the ship onto the rocks",
    intent: "calm the storm",
    source: "the storm",
    nature: "a gale called up by a drowned captain's widow, and never called off",
    parts: ["a gale", "called up by a drowned captain's widow", "never called off"],
    visible: "A ship labouring in black water near the rocks, in a howling gale.",
    task: "The storm is driving the ship onto the rocks, and you need it to die down.",
    text: `The ship labours in black water, and the rocks are close enough to hear.

The wind screams in the rigging. Between the gusts there is something else in it: a woman's voice, calling the same name, again and again.

The old hands will not say the name. They only say that this storm comes back every autumn, on the same night, to the same stretch of coast.`,
  },
  {
    id: "permit",
    obstacle: "a goblin clerk will not stamp the permit needed to cross the bridge",
    intent: "make the clerk stamp my permit",
    source: "the rubber stamp",
    nature: "a stamp pressed ten thousand times on papers nobody ever read",
    parts: ["a stamp", "pressed ten thousand times", "on papers nobody ever read"],
    visible: "A cramped permit office under a bridge, towers of yellowing forms to the ceiling.",
    task: "The clerk won't stamp your permit, and you can't cross the bridge without it.",
    text: `A cramped office under the bridge. Forms stand in yellowing towers to the ceiling, every one stamped, none of them opened.

Behind the counter a goblin clerk in spectacles guards an inkpad worn into a hollow and a rubber stamp whose face is nearly smooth.

Your permit lies on the counter between you. He has not looked at it.`,
  },
];

/** Generated test scenes: 8 genres x 5 obstacle types, written by an LLM to the same rules. */
SCENES.push(...(GRID as DemoScene[]));

export const sceneById = (id: string) => SCENES.find((s) => s.id === id) ?? SCENES[0];
