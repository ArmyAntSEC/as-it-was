// Run with: NODE_USE_ENV_PROXY=1 node scripts/probe-chain4.mjs (the proxy supplies the key)
// Whole-clause chain: "As <source clause>, so <command clause>."
//   link1 = max sim(source clause, scene sentence)   is it something the scene shows?
//   link2 = sim(source clause, command clause)   does it carry over?
//   link3 = sim("<verb> it", need)   does it resolve the scene? (no target, so goal words cannot be echoed;
//           a command using a banned goal word scores 0)
// Powers are also shown rescaled so the scene's best spell = 1.
// Each link: z-score against neutral clauses, clamp(z / CAP, 0, 1); power = product.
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
const NSRC = ["the clock ticks","the cat sleeps","the ledger is balanced","the paint dries","the sheep are counted","the letter is folded","the bell is polished","the map is read","the coins are weighed","the wool is knitted"];
const NCMD = ["count the sheep","fold the letter","polish the bell","read the map","weigh the coins","knit the wool","sort the buttons","paint the fence","measure the cloth","file the papers"];
const SCENES = [
  { target: "the ice", ban: ["ice","doorway","door"],
    scene: "The path ends at a small hut of grey stone. Where the door should be, black ice fills the doorway from frame to frame. Through the frosted window: a table with a good linen cloth, laid for two. A kettle on the hob over a dead fire. A narrow bed made up with a quilt and a folded towel. A coat on a hook by the door. Outside, the flagstones from the gate were swept clear once; drifts have long since filled them in.",
    need: "the ice that seals the doorway is gone and the way in is open", spells: [
    [["the fire burns","burn"],["fire burns","burn"],["the fire burning","burn"],["the hearth fire burns","burn"]],
    [["the coat warms","thaw"],["the coat is warm","thaw"],["the old coat warms","thaw"],["the coat warms","thaw out"]],
    [["the guest is welcomed","open"],["the guest is welcome","open"],["the guest is welcomed","open up"],["a guest is welcomed","open"]],
    [["the fire burns","melt"],["the fire burns","melt away"],["the fire blazes","melt"],["the dead fire burns","melt"]],
    [["the kettle boils","melt"],["the kettle boil","melt"],["the kettle is boiling","melt"],["the kettle steams","melt"]],
    [["the kettle boils","boil"],["the kettle boils","boil away"],["kettle boils","boil"],["the kettle is boiling","boil"]],
  ]},
  { target: "for the dance", ban: ["fiddler","fiddle"],
    scene: "A barn at the harvest dance. Lanterns hang from the beams and the floor is swept for dancing. The dancers stand in their rows, tapping their feet, waiting. A cider barrel stands by the door, already half empty. The old fiddler sits beside it with his fiddle across his knees, and will not lift the bow.",
    need: "the old fiddler picks up his fiddle and plays for the dance", spells: [
    [["the dancers keep rhythm","play"],["the dancers keep the rhythm","play"],["the dancers keep rhythm","play music"],["the dancers keep time","play"]],
    [["the fiddle sings","sing"],["the fiddle sings","sing out"],["the old fiddle sings","sing"],["the fiddle is singing","sing"]],
    [["the fiddle sings","play"],["the fiddle sings","play on"],["the fiddle sings","play the fiddle"],["the fiddle sings","strike up"],["the fiddle hums","play"]],
    [["the cider cheers","play"],["the cider gladdens","play"],["the cider cheers","play music"],["the cider cheers","make merry"]],
    [["the dancers sway","dance"],["the dancers are swaying","dance"],["the dancers sway","dance on"],["dancers sway","dance"]],
  ]},
];
const mean = (a) => a.reduce((x, y) => x + y) / a.length, sd = (a) => Math.sqrt(mean(a.map((x) => (x - mean(a)) ** 2)));
const link = (x, base) => Math.min(1, Math.max(0, (x - mean(base)) / sd(base) / CAP));
for (const s of SCENES) {
  const srcs = [...new Set(s.spells.flat().map(([a]) => a))];
  const cmds = [...new Set(s.spells.flat().map(([, b]) => `${b} ${s.target}`))];
  const sents = s.scene.split(/(?<=[.:])\s+/);
  const its = [...new Set(s.spells.flat().map(([, b]) => `${b} it`))];
  const texts = [s.need, ...sents, ...NSRC, ...NCMD, ...NCMD.map((c) => c.split(" ")[0] + " it"), ...srcs, ...cmds, ...its];
  const V = await embed(texts); let k = 0;
  const take = (n) => V.slice(k, (k += n));
  const [nv] = take(1), sv = take(sents.length), ns = take(NSRC.length), nc = take(NCMD.length), ni = take(NCMD.length);
  const S = Object.fromEntries(take(srcs.length).map((v, i) => [srcs[i], v]));
  const C = Object.fromEntries(take(cmds.length).map((v, i) => [cmds[i], v]));
  const I = Object.fromEntries(take(its.length).map((v, i) => [its[i], v]));
  const best = (a) => Math.max(...sv.map((x) => dot(a, x)));
  const nsBest = ns.map(best);
  const banned = (v) => s.ban.some((w) => new RegExp(`\\b${w}`, "i").test(v));
  console.log(`\nNEED: ${s.need}`);
  const groups = s.spells.map((variants) => variants.map(([src, v]) => {
    const cmd = `${v} ${s.target}`, a = S[src], c = C[cmd], it = I[`${v} it`];
    const l = [link(best(a), nsBest), link(dot(a, c), nc.map((n) => dot(a, n))),
      banned(v) ? 0 : link(dot(it, nv), ni.map((n) => dot(n, nv)))];
    return { label: `As ${src}, so ${cmd}`, l, p: l[0] * l[1] * l[2] };
  }));
  const top = Math.max(...groups.flat().map((r) => r.p)) || 1;
  for (const rows of groups) {
    const ps = rows.map((r) => r.p / top);
    console.log(`  -- spread ${Math.min(...ps).toFixed(2)}..${Math.max(...ps).toFixed(2)}`);
    for (const r of rows) console.log(`  ${r.label.padEnd(56)} ${r.l.map((x) => x.toFixed(2)).join("  ")}   power ${r.p.toFixed(2)}  rel ${(r.p / top).toFixed(2)}`);
  }
}
