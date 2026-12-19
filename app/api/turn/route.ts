import { outcome, SCENE, BACKFIRE_P } from "@/lib/engine";
import { cast, isSpell } from "@/lib/magic";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { spell?: string };
  const spell = String(body.spell ?? "").trim();
  if (!isSpell(spell)) {
    return Response.json({ output: `A spell must take the old form: "As <image>, so <command>."` });
  }
  try {
    return Response.json({ output: outcome(await cast(SCENE, spell, BACKFIRE_P)) });
  } catch (e) {
    console.error(e);
    return Response.json({ output: "The words leave your lips, but the world does not answer. (The magic service is unreachable; try again.)" });
  }
}
