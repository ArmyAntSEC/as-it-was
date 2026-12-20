import { outcome, sceneById, BACKFIRE_P } from "@/lib/engine";
import { cast, isSpell } from "@/lib/magic";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { spell?: string; scene?: string };
  const spell = String(body.spell ?? "").trim();
  const scene = sceneById(String(body.scene ?? ""));
  if (!isSpell(spell)) {
    return Response.json({ error: `A spell must take the old form: "As <image>, so <command>."` });
  }
  try {
    return Response.json({ outcome: outcome(scene, await cast(scene, spell, BACKFIRE_P)) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "The words leave your lips, but the world does not answer. (The magic service is unreachable; try again.)" });
  }
}
