# Unslop in Zyveriq

The upstream skill is stored in this folder and is available to Codex-compatible agent runtimes that load project skills from `.agents/skills/`.

## Use

From the repository root, ask the coding agent to:

- `$unslop audit the homepage` for a read-only review;
- `$unslop critique the homepage` for a usability review;
- `$unslop the homepage` to apply the complete design process;
- `$unslop score` only if a compatible scoring implementation is installed.

For a real browser snapshot, install Playwright and Chromium in the environment running the agent:

```bash
npm install -D playwright
npx playwright install chromium
```

The snapshot helper is `scripts/snapshot.mjs`. Story videos additionally require ffmpeg and are optional.

This is an agent skill, not a hosted service or an autonomous design daemon. Results depend on the agent and on browser verification. Do not claim a visual audit is complete from source inspection alone.

## Attribution

Unslop by Damir Sokolovsky, licensed CC BY 4.0. Preserve the credit and license in `SKILL.md` and `UPSTREAM-LICENSE.txt`.
