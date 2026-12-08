# Design benchmark

60 prompts across landing pages, local businesses, SaaS marketing sites, portfolios, shops,
dashboards and web apps, written the way customers type them. Each has a `mustHave` list
for completeness. Prompts, rubric and scoring live in `src/benchmark`; run files are kept in
`runs/` so scores can be compared across prompt and model changes.

Nothing here calls an AI model.

```sh
bun run bench list [category]            # the prompts
bun run bench rubric                     # how to score (8 criteria, 1–5, weighted)
bun run bench new <model> <judge>        # runs/<date>-<model>.json, every score at 3
bun run bench report <run>               # 0–100 overall, by category and criterion
bun run bench compare <before> <after>   # prompts that moved 10+ points; exits 1 on regressions
```

Run these from `packages/ai`.

## Scoring a run

1. Generate a site for each prompt with the model and prompts under test. Note the model
   name and the prompt version that `bench list` prints.
2. `bench new <model> <judge>`, then review each result at desktop and 375 px wide. Replace
   each score (1–5, using the rubric anchors) and add any hard failures:
   `buildFailed`, `blankPage`, `runtimeError`, `missingPages`, `horizontalOverflow`.
   Hard failures cap the score whatever the rest says.
3. `bench report`, then `bench compare` against the last run before the change.

Prompt ids are permanent. To change a prompt, add a new one with the next number instead,
so old runs stay comparable.
