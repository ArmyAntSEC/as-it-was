"use client";
import { useEffect, useRef, useState } from "react";
import type { Outcome } from "@/lib/engine";

type Msg =
  | { from: "narrator"; text: string; task?: string; note?: boolean }
  | { from: "you"; text: string }
  | { from: "result"; outcome: Outcome };

export default function Chat({ scene, text, task, rules }: { scene: string; text: string; task: string; rules: string }) {
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "narrator", text, task },
    { from: "narrator", text: rules, note: true },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);
  useEffect(() => { // grow the input with its text, up to a limit
    const b = boxRef.current; if (!b) return;
    b.style.height = "auto"; b.style.height = `${Math.min(b.scrollHeight, 160)}px`;
  }, [input]);

  async function send() {
    const spell = input.trim();
    if (!spell || busy) return;
    setInput("");
    setMsgs((m) => [...m, { from: "you", text: spell }]);
    setBusy(true);
    try {
      const res = await fetch("/api/turn", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ spell, scene }) });
      const data = await res.json();
      setMsgs((m) => [...m, data.outcome ? { from: "result", outcome: data.outcome } : { from: "narrator", text: data.error, note: true }]);
    } catch {
      setMsgs((m) => [...m, { from: "narrator", text: "Something went wrong. Try again.", note: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      <header>
        <span>As It Was</span>
        <button type="button" onClick={() => location.reload()}>New scene</button>
      </header>
      <main>
        {msgs.map((m, i) => <Bubble key={i} m={m} />)}
        {busy && <div className="row narrator"><div className="bubble typing"><span /><span /><span /></div></div>}
        <div ref={endRef} />
      </main>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea
          ref={boxRef}
          rows={1}
          value={input}
          placeholder="As …, so …"
          enterKeyHint="send"
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
        />
        <button type="submit" aria-label="Cast" disabled={busy || !input.trim()}>↑</button>
      </form>
    </div>
  );
}

function Bubble({ m }: { m: Msg }) {
  if (m.from === "you") return <div className="row you"><div className="bubble">{m.text}</div></div>;
  if (m.from === "narrator") {
    return (
      <div className="row narrator">
        <div className={`bubble${m.note ? " note" : ""}`}>
          {m.text}
          {m.task && <p className="task">{m.task}</p>}
        </div>
      </div>
    );
  }
  const o = m.outcome;
  return (
    <div className="row narrator">
      <div className="bubble">
        <p className="grade">{o.grade}</p>
        <p>{o.effect}</p>
        {o.backfire && <p className="backfire">The magic bites back ({o.backfire}).</p>}
        <p className="side">{o.sideEffect}</p>
        <details><summary>details</summary>{o.details}</details>
      </div>
    </div>
  );
}
