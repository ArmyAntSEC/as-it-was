"use client";
import { useEffect, useRef, useState } from "react";
import type { GameState } from "@/lib/engine";

const KEY = "as-it-was:state";

export default function Home() {
  const [log, setLog] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(0);
  const endRef = useRef<HTMLDivElement>(null);
  const queue = useRef<Promise<void>>(Promise.resolve());

  // Serialize turns: each one must read the state the previous turn wrote.
  function send(command: string) {
    queue.current = queue.current.then(() => runTurn(command)).catch(console.error);
  }

  async function runTurn(command: string) {
    setBusy((b) => b + 1);
    try { await doTurn(command); } finally { setBusy((b) => b - 1); }
  }

  async function doTurn(command: string) {
    const raw = localStorage.getItem(KEY);
    const state: GameState | null = raw ? JSON.parse(raw) : null;
    const res = await fetch("/api/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ state, input: command }) });
    const data = await res.json();
    localStorage.setItem(KEY, JSON.stringify(data.state));
    setLog((l) => [...l, ...(command ? [`> ${command}`] : []), data.output]);
  }

  useEffect(() => { send("look"); }, []);
  useEffect(() => { endRef.current?.scrollIntoView(); }, [log, busy]);

  function submit() {
    if (input.trim()) send(input.trim());
    setInput("");
  }

  return (
    <main className="game">
      <header>As It Was</header>
      <div className="log">
        {log.map((l, i) => <p key={i} className={l.startsWith("> ") ? "you" : undefined}>{l.startsWith("> ") ? l.slice(2) : l}</p>)}
        {busy > 0 && <p className="busy">The world considers your words…</p>}
        <div ref={endRef} />
      </div>
      <div className="quick">
        {["look", "help", "examine door", "restart"].map((c) => <button key={c} type="button" onClick={() => send(c)}>{c}</button>)}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <textarea
          value={input}
          rows={2}
          enterKeyHint="send"
          placeholder="As …, so …"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
        />
        <button type="submit" disabled={!input.trim()}>Send</button>
      </form>
    </main>
  );
}
