# as-it-was

## Magic

Spells take the form `As <image>, so <command>.` and are graded in `lib/magic`
(Scaleway Generative APIs: `qwen3-embedding-8b`, `qwen3-235b-a22b-instruct-2507`).
Power = 4 × nature × craft (0–4): nature is how well the image catches the scene's
hidden true nature, craft is the spell's place on a ladder of example spells.
Every cast has a side effect; with chance p it backfires (p² catastrophic, …).

The app needs `SCALEWAY_API_KEY` at runtime. In deployment it comes from the GitHub
secret `SCALEWAY_API_KEY`, or `SCW_SECRET_KEY` if that is not set; it reaches the container as a Scaleway secret environment variable (encrypted at rest, never in the image or the logs).
