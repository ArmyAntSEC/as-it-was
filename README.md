# as-it-was

## Magic

### Design rules

- **Source:** each scene has one source of power, an object or a place; choosing it is level design.
- **True nature:** the source's hidden meaning, in three parts: what it is + what was done with it or
  happened there + what is still unresolved. 6–12 words, no feeling words.
- **Scene text:** lived-in traces that would naturally be there if the true nature were true. No planted
  signs; no single detail gives the meaning away.
- **Images stay with the source's own world:** a figurative telling of the thing's own story catches its
  nature; a different thing with the same shape does not. (The nature score is strict about this.)
- **The source lends power; it is never the tool.** The command acts directly on what it names.
- **Intent:** the GM writes the core outcome as a short plain command ("melt the ice"), outcome only.
- **Clarity and poetry pull against each other:** an oblique command loses aim; a plain command costs
  a little craft; a poetic but clear command is best.
- **Side effect:** an echo of the part of the true nature the spell matched worst, and a hint at it.
  Perceptual only (light, shadow, sound, temperature, smell). A backfire makes the echo solid and harmful.

Spells take the form `As <image>, so <command>.` and are graded in `lib/magic`
(Scaleway Generative APIs: `qwen3-embedding-8b`, `qwen3-235b-a22b-instruct-2507`).
Power = 4 × nature × craft × aim (0–4): nature is how well the image catches the scene's
hidden true nature, craft is the spell's place on a ladder of example spells, aim is whether the command asks for the scene's intent.
Every cast has a side effect; with chance p it backfires (p² catastrophic, …).

The app needs `SCALEWAY_API_KEY` at runtime. In deployment it comes from the GitHub
secret `SCALEWAY_API_KEY`, or `SCW_SECRET_KEY` if that is not set; it reaches the container as a Scaleway secret environment variable (encrypted at rest, never in the image or the logs).
