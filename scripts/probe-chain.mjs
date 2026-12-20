// Run with: NODE_USE_ENV_PROXY=1 node scripts/probe-chain.mjs (the proxy supplies the key)
// Chain probe: "As <thing> <verb1>, so <verb2> <target>."
// link1 = sim(thing, verb1)  link2 = sim(verb1, verb2)  link3 = sim(verb2, need)
// Each link is also a z-score against a pool of neutral verbs, since raw cosines are compressed.
const API = "https://api.scaleway.ai/v1";
async function embed(texts) {
  const r = await fetch(`${API}/embeddings`, { method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer x" },
    body: JSON.stringify({ model: "qwen3-embedding-8b", input: texts }) });
  if (!r.ok) throw new Error(await r.text());
  const { data } = await r.json();
  return data.sort((a, b) => a.index - b.index).map(({ embedding: v }) => { const n = Math.hypot(...v); return v.map((x) => x / n); });
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const POOL = ["count","fold","wait","paint","borrow","listen","sort","whisper","measure","climb","lend","polish","forget","knit","read","sleep","weigh","sing","dig","swim"];
const SCENES = [
  { need: "the ice that seals the doorway is gone and the way in is open", spells: [
    ["the kettle","boils","melt"],["the kettle","boils","boil"],["the fire","burns","burn"],["the fire","burns","melt"],
    ["the guest","is welcomed","open"],["the coat","warms","thaw"],["the kettle","boils","open"],["the flagstones","are swept","clear"] ]},
  { need: "the old fiddler picks up his fiddle and plays for the dance", spells: [
    ["the dancers","keep rhythm","play"],["the cider","cheers","play"],["the fiddle","sings","sing"],["the fiddle","sings","play"],
    ["the dancers","sway","dance"],["the barn","echoes","play"],["the cider","flows","flow"],["the harvest","ripens","play"] ]},
];
const mean = (a) => a.reduce((x, y) => x + y) / a.length, sd = (a) => Math.sqrt(mean(a.map((x) => (x - mean(a)) ** 2)));
const z = (x, base) => (x - mean(base)) / sd(base);
const f = (x, b) => `${x.toFixed(2)} (${z(x, b).toFixed(1).padStart(4)})`;
for (const s of SCENES) {
  const words = [...new Set(s.spells.flat())];
  const [nv, ...rest] = await embed([s.need, ...POOL, ...words]);
  const pool = rest.slice(0, POOL.length), E = Object.fromEntries(words.map((w, i) => [w, rest[POOL.length + i]]));
  const base = (v) => pool.map((p) => dot(v, p));
  console.log(`\nNEED: ${s.need}`);
  console.log("  spell                                          link1         link2         link3         product(z+)");
  const rows = s.spells.map(([t, v1, v2]) => {
    const l1 = dot(E[t], E[v1]), l2 = dot(E[v1], E[v2]), l3 = dot(E[v2], nv);
    const zs = [z(l1, base(E[t])), z(l2, base(E[v1])), z(l3, base(nv))].map((x) => Math.max(0, x));
    return { label: `As ${t} ${v1}, so ${v2}`, l1, l2, l3, b: [base(E[t]), base(E[v1]), base(nv)], p: zs[0] * zs[1] * zs[2] };
  }).sort((a, b) => b.p - a.p);
  for (const r of rows) console.log(`  ${r.label.padEnd(46)} ${f(r.l1, r.b[0])}  ${f(r.l2, r.b[1])}  ${f(r.l3, r.b[2])}  ${r.p.toFixed(1)}`);
}
