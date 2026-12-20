// Run with: NODE_USE_ENV_PROXY=1 node scripts/probe-pull.mjs (the proxy supplies the key)
// Probe: "<thing>'s <quality>" against a goal, using raw embedding similarity.
// has = sim(thing, quality)  fit = sim(quality, goal)  also sim(whole phrase, goal)
// Each is also shown as a z-score against a pool of neutral qualities, since raw cosines are compressed.
const API = "https://api.scaleway.ai/v1";
async function embed(texts) {
  const r = await fetch(`${API}/embeddings`, { method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${process.env.SCALEWAY_API_KEY ?? "x"}` },
    body: JSON.stringify({ model: "qwen3-embedding-8b", input: texts }) });
  if (!r.ok) throw new Error(await r.text());
  const { data } = await r.json();
  return data.sort((a, b) => a.index - b.index).map(({ embedding: v }) => { const n = Math.hypot(...v); return v.map((x) => x / n); });
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const POOL = ["blueness","weight","silence","age","roundness","sharpness","wetness","softness","speed","loudness","bitterness","smoothness","darkness","height","stillness","emptiness","patience","order","grief","pride"];

const SCENES = [
  { goal: "melt the ice sealing the doorway", probes: [
    ["the dead fire","heat"],["the kettle","boil"],["the coat","warmth"],["the linen tablecloth","warmth"],
    ["the guest","welcome"],["the doorway","opening"],["the swept flagstones","clearness"],["the kettle","patience"] ]},
  { goal: "make the old fiddler play music", probes: [
    ["the cider","cheer"],["the dancers","restlessness"],["the harvest","plenty"],["the fiddle","strings"],
    ["the fiddle","longing"],["the barn","echo"],["the dancers","rhythm"],["the cider barrel","emptiness"] ]},
];
const lines = [];
for (const s of SCENES) {
  const texts = [s.goal, ...POOL, ...s.probes.flatMap(([t, q]) => [t, q, `${t}'s ${q}`])];
  const [g, ...rest] = await embed(texts);
  const pool = rest.slice(0, POOL.length), pv = rest.slice(POOL.length);
  const fitBase = pool.map((p) => dot(p, g));
  const mean = (a) => a.reduce((x, y) => x + y) / a.length, sd = (a) => Math.sqrt(mean(a.map((x) => (x - mean(a)) ** 2)));
  const z = (x, base) => (x - mean(base)) / sd(base);
  lines.push(`\nGOAL: ${s.goal}`);
  lines.push("  probe                               has   (z)    fit   (z)    phrase→goal");
  s.probes.forEach(([t, q], i) => {
    const [tv, qv, phv] = pv.slice(i * 3, i * 3 + 3);
    const has = dot(tv, qv), hasBase = pool.map((p) => dot(tv, p));
    const fit = dot(qv, g), ph = dot(phv, g);
    lines.push(`  ${`${t}'s ${q}`.padEnd(34)} ${has.toFixed(2)} (${z(has, hasBase).toFixed(1).padStart(4)})  ${fit.toFixed(2)} (${z(fit, fitBase).toFixed(1).padStart(4)})  ${ph.toFixed(2)}`);
  });
}
console.log(lines.join("\n"));
