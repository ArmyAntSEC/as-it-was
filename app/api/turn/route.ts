import { turn, type GameState } from "@/lib/engine";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { state?: GameState | null; input?: string };
  return Response.json(turn(body.state ?? null, String(body.input ?? "")));
}
