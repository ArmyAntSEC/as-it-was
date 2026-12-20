import { outcome, sceneById, BACKFIRE_P } from "@/lib/engine";
import { cast, isSpell } from "@/lib/magic";
import { validScene } from "@/lib/engine/generate";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { spell?: string; scene?: unknown };
  const spell = String(body.spell ?? "").trim();
  // A known scene by id, or a generated scene sent back whole by the client.
  const scene = typeof body.scene === "object" ? (validScene(body.scene) ? body.scene : null) : sceneById(String(body.scene ?? ""));
  if (!scene) return Response.json({ error: "That scene could not be read." });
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
