"use client";
import { useState } from "react";

/** One spell box. Each cast stands alone; results are listed below. */
export default function Spell({ scene }: { scene: string }) {
  const [spell, setSpell] = useState("");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<{ spell: string; output: string }[]>([]);

  async function submit() {
    const s = spell.trim();
    if (!s || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ spell: s, scene }) });
      const { output } = await res.json();
      setResults((r) => [{ spell: s, output }, ...r]);
      setSpell("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <textarea
          value={spell}
          rows={3}
          enterKeyHint="send"
          placeholder="As …, so …"
          onChange={(e) => setSpell(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
        />
        <button type="submit" disabled={busy || !spell.trim()}>{busy ? "…" : "Cast"}</button>
      </form>
      {busy && <p className="busy">The world considers your words…</p>}
      {results.map((r, i) => (
        <div key={results.length - i}>
          <p className="you">{r.spell}</p>
          <p>{r.output}</p>
        </div>
      ))}
    </>
  );
}
