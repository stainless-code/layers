---
description: Lessons — read when relevant; lift durable corrections into rules/skills
alwaysApply: true
---

# Lessons Convention

## Rules

1. **Read when relevant** — skim when the task matches a bullet below; the file is always attached but read selectively, not a mandatory full read every session.
2. **Append only durable, non-obvious corrections** — not session trivia already in a rule, skill, or reference doc.
3. **Prefer lifting** — when a lesson becomes policy, move it to `.agents/rules/` or the relevant skill and remove the bullet here (or supersede with one line pointing at the rule).
4. **Keep entries atomic** — one lesson per bullet. One sentence.
5. **No duplicates** — merge or supersede instead of appending near-duplicates.
6. **Supersede, don't accumulate** — outdated lesson → one replacement bullet; don't leave both.

<!-- Append durable corrections below, one bullet per line. Keep this file
     short — lift into rules/skills when a lesson becomes policy. -->

- npm trusted publishing (OIDC) needs npm ≥ 11.5.1 + Node ≥ 22.14; oven-sh/setup-bun leaves npm 10.x in PATH, so a release job running `changeset publish`/`npm publish` must also run actions/setup-node (Node 24 → npm 11) or OIDC isn't detected → ENEEDAUTH.
- Release git auth: GitHub App on the `release` environment (`RELEASE_APP_CLIENT_ID` + `RELEASE_APP_PRIVATE_KEY`, Workflows write) — `permissions.workflows` on `GITHUB_TOKEN` is invalid in workflow YAML (startup_failure) and cannot tag when the tip touched `.github/workflows/*`.
- Release `git tag -a` needs `user.name`/`user.email` — `changesets/action` `commitMode: github-api` does not set them; publish can succeed then die on tag (retry must still tag on skip).
- Don't pin a GitHub action to a moving major tag's commit SHA (e.g. setup-node@<v6-tag-commit>) — the tag moves and orphans/GCs the commit → "unable to find version"; pin to an immutable release-tag commit or use the moving @vN tag.
- Format `apps/docs` non-content files at `printWidth: 80` — oxfmt uses **nearest-config-wins per file**, so the nested `apps/docs/.oxfmtrc.json` (ignore-only → default printWidth 100) shadows root `.oxfmtrc.json` (80) for every `apps/docs/*` file regardless of CLI scope; fix by adding `"printWidth": 80` to `apps/docs/.oxfmtrc.json` (or `-c .oxfmtrc.json --disable-nested-config`). `content/**` stays excluded by the nested ignore so writes won't collapse `:::note` callouts.
- The layers repo has tracked `.oxlintrc.json` + root `.oxfmtrc.json` (since the initial commit) with real plugins/rules/ignorePatterns (`.oxlintrc.json` ignores `**/*.svelte` and `**/*.vue`); merge additions into them — never overwrite/replace. Verify tracked lint/format configs via `git ls-files '*.oxlintrc*' '*oxfmt*'` before touching (3 tracked today: `.oxlintrc.json`, `.oxfmtrc.json`, `apps/docs/.oxfmtrc.json`); the "no oxlint config" explore report was wrong.
- A blume version bump needs `rm -rf .blume .blume-verify` (or a dev-server restart) before trusting build/preview output — `blume build --isolated` always regenerates the runtime, but incremental `writeIfChanged` skips, `ensureDepsLink` no-ops, `blume preview` serving an existing build, and `.blume/.astro` caches can persist stale output and silently mask new markdown/transformer features (e.g. 1.0.4 `blume:table-wrap`), reading as a false upstream regression.
- Blume draws islands only for React, Vue and Svelte, so the live examples on the site are React and load through `components/docs/Live.astro`; every other framework has its own whole program in `apps/examples`, run by Playwright in a real browser (`bun run test:browser`).
- A type check doesn't prove that an example works: old Vue and Angular examples passed it and were all broken. Run each in a browser, one framework at a time locally: `ONLY=vue bunx playwright test --project vue` in `apps/examples`.
- `components.ts` of the docs app is read by Blume without running it: no spreads, no imports of lists. In frontmatter, `slug` keeps a file name that starts with `0-` (`changelog/0-2-5.mdx`), which Blume otherwise cuts.
- `blume audit` runs with `--skip html_too_large`, because the generated API pages are long.
- A browser closes a `<dialog>` on the second Escape even when `cancel` was prevented (`cancelable` is `false` then), and file fields and inner dialogs send a `cancel` that reaches the outer one; the `Modal` files in `apps/examples/modal` handle all three.
- After a merge from an older branch, deleted pages can come back into `apps/docs/content`: `bun run docs:content` fails for a page that isn't in `navigation.ts`.
