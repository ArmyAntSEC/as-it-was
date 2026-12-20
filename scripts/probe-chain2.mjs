// Run with: NODE_USE_ENV_PROXY=1 node scripts/probe-chain2.mjs (the proxy supplies the key)
// Chain probe, capped: each link = clamp(z / CAP, 0, 1); power = product (0..1).
// Each spell comes with small rewordings, to see how stable the score is.
const API = "https://api.scaleway.ai/v1", CAP = 4;
async function embed(texts) {
  const out = [];
  for (let i = 0; i < texts.length; i += 64) {
    const r = await fetch(`${API}/embeddings`, { method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer x" },
      body: JSON.stringify({ model: "qwen3-embedding-8b", input: texts.slice(i, i + 64) }) });
    if (!r.ok) throw new Error(await r.text());
    const { data } = await r.json();
    out.push(...data.sort((a, b) => a.index - b.index).map(({ embedding: v }) => { const n = Math.hypot(...v); return v.map((x) => x / n); }));
  }
  return out;
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const POOL = ["count","fold","wait","paint","borrow","listen","sort","whisper","measure","climb","lend","polish","forget","knit","read","sleep","weigh","sing","dig","swim"];
const NPOOL = POOL.slice(); // neutral verbs used for every link's baseline
// [thing, verb1, verb2] variants per spell; first is the original
const SCENES = [
  { need: "the ice that seals the doorway is gone and the way in is open", spells: [
    [["the fire","burns","burn"],["fire","burns","burn"],["the fire","burning","burn"],["the hearth fire","burns","burn"]],
    [["the coat","warms","thaw"],["the coat","is warm","thaw"],["the old coat","warms","thaw"],["the coat","warms","thaw out"]],
    [["the guest","is welcomed","open"],["the guest","is welcome","open"],["the guest","is welcomed","open up"],["a guest","is welcomed","open"]],
    [["the fire","burns","melt"],["the fire","burns","melt away"],["the fire","blazes","melt"],["the dead fire","burns","melt"]],
    [["the kettle","boils","melt"],["the kettle","boil","melt"],["the kettle","is boiling","melt"],["the kettle","steams","melt"]],
    [["the kettle","boils","boil"],["the kettle","boils","boil away"],["kettle","boils","boil"],["the kettle","is boiling","boil"]],
  ]},
  { need: "the old fiddler picks up his fiddle and plays for the dance", spells: [
    [["the dancers","keep rhythm","play"],["the dancers","keep the rhythm","play"],["the dancers","keep rhythm","play music"],["the dancers","keep time","play"]],
    [["the fiddle","sings","sing"],["the fiddle","sings","sing out"],["the old fiddle","sings","sing"],["the fiddle","is singing","sing"]],
    [["the fiddle","sings","play"],["the fiddle","sings","play on"],["the fiddle","sings","play the fiddle"],["the fiddle","hums","play"]],
    [["the cider","cheers","play"],["the cider","gladdens","play"],["the cider","cheers","play music"],["the cider","cheers","make merry"]],
    [["the dancers","sway","dance"],["the dancers","are swaying","dance"],["the dancers","sway","dance on"],["dancers","sway","dance"]],
  ]},
];
const mean = (a) => a.reduce((x, y) => x + y) / a.length, sd = (a) => Math.sqrt(mean(a.map((x) => (x - mean(a)) ** 2)));
const z = (x, base) => (x - mean(base)) / sd(base);
const link = (x, base) => Math.min(1, Math.max(0, z(x, base) / CAP));
for (const s of SCENES) {
  const words = [...new Set(s.spells.flat(2))];
  const [nv, ...rest] = await embed([s.need, ...NPOOL, ...words]);
  const pool = rest.slice(0, NPOOL.length), E = Object.fromEntries(words.map((w, i) => [w, rest[NPOOL.length + i]]));
  const base = (v) => pool.map((p) => dot(v, p));
  console.log(`\nNEED: ${s.need}`);
  for (const variants of s.spells) {
    const rows = variants.map(([t, v1, v2]) => {
      const l = [link(dot(E[t], E[v1]), base(E[t])), link(dot(E[v1], E[v2]), base(E[v1])), link(dot(E[v2], nv), base(nv))];
      return { label: `As ${t} ${v1}, so ${v2}`, l, p: l[0] * l[1] * l[2] };
    });
    const ps = rows.map((r) => r.p);
    console.log(`  -- spread ${Math.min(...ps).toFixed(2)}..${Math.max(...ps).toFixed(2)}`);
    for (const r of rows) console.log(`  ${r.label.padEnd(44)} ${r.l.map((x) => x.toFixed(2)).join("  ")}   power ${r.p.toFixed(2)}`);
  }
}
