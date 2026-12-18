// Pure engine: (state, input) -> (state, output). No I/O, no framework.
export const ENGINE_VERSION = 1;

export type GameState = { version: number; room: string; turns: number; inventory: string[] };
export type TurnResult = { state: GameState; output: string };

const ROOMS: Record<string, { text: string; exits: Record<string, string>; item?: string }> = {
  hall: { text: "A dusty hall. Doors lead north and east.", exits: { north: "library", east: "kitchen" } },
  library: { text: "Shelves of crumbling books. A brass key glints on a desk.", exits: { south: "hall" }, item: "key" },
  kitchen: { text: "A cold kitchen. A locked door leads out.", exits: { west: "hall", out: "garden" } },
  garden: { text: "Sunlight. You are free. The end.", exits: {} },
};

export function newGame(): GameState {
  return { version: ENGINE_VERSION, room: "hall", turns: 0, inventory: [] };
}

export function describe(s: GameState): string {
  const r = ROOMS[s.room];
  return `${r.text}\nExits: ${Object.keys(r.exits).join(", ") || "none"}`;
}

export function turn(input: GameState | null, command: string): TurnResult {
  const s: GameState = input && input.version === ENGINE_VERSION ? structuredClone(input) : newGame();
  const [verb, noun] = command.trim().toLowerCase().split(/\s+/);
  const room = ROOMS[s.room];
  s.turns++;

  if (!verb || verb === "look") return { state: s, output: describe(s) };
  if (verb === "restart") return { state: newGame(), output: describe(newGame()) };
  if (verb === "take" && noun && room.item === noun && !s.inventory.includes(noun)) {
    s.inventory.push(noun);
    return { state: s, output: `You take the ${noun}.` };
  }
  if (verb === "inventory" || verb === "i") return { state: s, output: s.inventory.length ? `You carry: ${s.inventory.join(", ")}` : "You carry nothing." };
  const dir = verb === "go" ? noun : verb;
  if (dir && room.exits[dir]) {
    if (dir === "out" && !s.inventory.includes("key")) return { state: s, output: "The door is locked." };
    s.room = room.exits[dir];
    return { state: s, output: describe(s) };
  }
  return { state: s, output: "Nothing happens. Try: look, go <dir>, take <item>, inventory, restart." };
}
