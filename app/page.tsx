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

  return (
    <main style={{ maxWidth: 680, margin: "2rem auto", fontFamily: "monospace", padding: "0 1rem" }}>
      <h1>As It Was</h1>
      <div style={{ whiteSpace: "pre-wrap", minHeight: "50vh" }}>
        {log.map((l, i) => <p key={i}>{l}</p>)}
        {busy > 0 && <p style={{ opacity: 0.6 }}>The world considers your words…</p>}
        <div ref={endRef} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); if (input.trim()) send(input); setInput(""); }}>
        <input autoFocus value={input} onChange={(e) => setInput(e.target.value)} style={{ width: "100%", font: "inherit", padding: 8 }} placeholder="What do you do?" />
      </form>
    </main>
  );
}
