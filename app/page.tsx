import { RULES, SCENES } from "@/lib/engine";
import Spell from "./spell";

// A new scene at random on every load.
export const dynamic = "force-dynamic";

export default function Home() {
  const scene = SCENES[Math.floor(Math.random() * SCENES.length)];
  return (
    <main className="game">
      <header>As It Was</header>
      <div className="log">
        <p>{scene.text}</p>
        <p>{RULES}</p>
        <Spell scene={scene.id} />
      </div>
    </main>
  );
}
