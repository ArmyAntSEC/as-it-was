import { generateScene } from "@/lib/engine/generate";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    return Response.json({ scene: await generateScene() });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "No new scene came. Try again." });
  }
}
