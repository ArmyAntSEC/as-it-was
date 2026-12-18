import { turn, SCENE, BACKFIRE_P, type GameState } from "@/lib/engine";
import { cast, isSpell } from "@/lib/magic";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { state?: GameState | null; input?: string };
  const state = body.state ?? null, input = String(body.input ?? "");
  if (state && !state.won && isSpell(input)) {
    try {
      return Response.json(turn(state, input, await cast(SCENE, input, BACKFIRE_P)));
    } catch (e) {
      console.error(e);
      return Response.json({ state, output: "The words leave your lips, but the world does not answer. (The magic service is unreachable; try again.)" });
    }
  }
  return Response.json(turn(state, input));
}
