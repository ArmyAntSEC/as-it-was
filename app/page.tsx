import { SCENARIO } from "@/lib/engine";
import Spell from "./spell";

export default function Home() {
  return (
    <main className="game">
      <header>As It Was</header>
      <div className="log">
        <p>{SCENARIO}</p>
        <Spell />
      </div>
    </main>
  );
}
