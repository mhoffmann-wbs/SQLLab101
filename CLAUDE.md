# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

SQLLab101 is an interactive, bilingual (EN/DE) web app that teaches SQL to complete beginners. It is a sister app
of `../StatLab101` and copies that app's stack, conventions and module pattern. The missions and sandbox idea comes
from `../MLOps_Explorer`. Every concept is shown visually and step by step. You can then run real SQL in the browser
and switch dialects (PostgreSQL, SQLite, MySQL); dialect differences are highlighted. The app is deployed as a static
site to GitHub Pages.

- `PLAN.md` holds the agreed decisions, the target architecture, the chapter list and the phased roadmap. **Check it for
  the current phase before starting work, and tick off items when they're done.** StatLab101 is the reference for any shared
  piece (ui, viz, routes, scripts): copy it from there and adapt it, don't reinvent it.

Content rules: the text addresses the reader as "you"/"du" and never names a target audience (no "students",
"bootcamp" etc.). Every module ships with both `en` and `de` content. SQL identifiers and data stay English in both
languages. Module text structure: short intuition → visual step-through → run it yourself (SQL panel) → `<TryThis>`
tasks → dialect notes → short takeaway. As in StatLab, ship a module with **one** example first and put further example
ideas in the "Additional examples" backlog in PLAN.md.

## Commands

```bash
npm run dev                     # dev server
npm run check                   # svelte-check (types)
npm run lint                    # prettier --check + eslint; `npm run format` fixes formatting
npm test                        # vitest, all tests once
npx vitest run src/lib/modules/registry.test.ts -t "content in every language"   # single file / single test
BASE_PATH=/SQLLab101 npm run build && BASE_PATH=/SQLLab101 npx vite preview   # build as served on GitHub Pages
```

CI (`.github/workflows/deploy.yml`) runs check, lint, test and build. On `main` it then deploys `build/` to Pages.

## SvelteKit 3 specifics (differ from older docs and training data)

- Kit config lives in `vite.config.ts` inside `sveltekit({...})`. There is no `svelte.config.js`.
- The lib alias is `#lib` (Node subpath import, set in package.json), **not** `$lib`. Imports of `.ts` files need the
  extension: `import { t } from '#lib/i18n/index.ts'`. `.svelte` imports already have one.
- Param matchers are defined in one file, `src/params.ts`, via `defineParams` from `@sveltejs/kit/params`. There is no
  `src/params/` directory.
- `base` is gone from `$app/paths`. Use `resolve()`; in practice, use the helpers in `src/lib/paths.ts`. They add the base
  path and the trailing slash (`trailingSlash = 'always'`).
- The `Handle` type comes from `@sveltejs/kit/hooks`.
- Every page is prerendered. Code that touches browser APIs (`localStorage`, `Worker`, WASM engines,
  `requestAnimationFrame`) must run in `$effect`/`onMount` or event handlers, never at component top level.
- mdsvex: a bare `<` or `>` in markdown prose breaks the compile; write `&lt;` / `&gt;`. Bare braces are Svelte
  expressions, so SQL inside content goes in JS strings (`String.raw`) passed as props.

## Architecture

Built so far (Phase 0): the StatLab shell (routes, i18n, theme, `ui/`, `viz/` basics, registry) and one placeholder
module. Everything under `sql/`, `editor/`, `missions/` and the sandbox is **planned** (see PLAN.md); update this
section as it gets built.

- **`src/lib/sql/`** (planned): UI-free TypeScript.
  - `engines/`: a common `Engine` interface over PGlite (PostgreSQL) and SQLite, running in one lazily created Web
    Worker. The same adapters run in Node for tests.
  - `dialects/`: the feature table (syntax per dialect + `{en,de}` note). MySQL has no engine. It is shown as
    syntax plus notes and mapped to an equivalent that runs, and the UI must say that the equivalent ran.
  - `teach/`: the teaching engine (tokenizer → subset parser → step planner) that emits an intermediate table with row
    provenance per logical step (FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT).
    The visuals animate these steps.
  - `dataset/`: the storyline schema and seed rows as data, rendered to DDL/INSERT per dialect, with chapter snapshots.
  - `compare.ts`: result-set comparison (order-sensitive only when the reference uses ORDER BY; normalises types/NULL).
- **Invariants:**
  - The teaching engine is never the source of truth. Every visualised example query is tested on the teaching engine,
    PGlite and SQLite, and the results must match.
  - Every mission's reference solution is played in Vitest on both real engines. Each goal must pass, and at least one
    goal must be open at the start.
  - The dialect is one global, persisted store.
- **Modules**: the StatLab pattern. A module is a folder `src/lib/modules/<chapter>/<slug>/` with `meta.ts`,
  `content.{en,de}.md`, `Lesson.svelte` (owns the state; local `{en,de}` strings) and `Art.svelte`. `registry.ts`
  discovers modules via `import.meta.glob`, so adding a module never touches routes. Shared UI strings go in
  `src/lib/i18n/{en,de}.ts`, which must have the same keys. `registry.test.ts` checks that every module has
  content in both languages. Chapters are fixed in `chapters.ts`. Tile art (`Art.svelte`, `ui/ChapterArt.svelte`)
  uses `ui/TableArt.svelte` + the `art.css` vocabulary.
- **Missions** (planned, `src/lib/missions/`): story, start snapshot, goals, progressive hints `{en,de}`, reference solution;
  progress in localStorage. **Sandbox**: full DB, schema browser, query history, reset.
- **viz/ui/editor**: Svelte renders the SVG and d3 supplies only scales and shapes. Theme colours are CSS tokens from
  `src/app.css`; never use raw hex in components. `SqlPanel` (CodeMirror 6) is the one place where SQL gets run.

## Verifying UI changes

Run `npm run dev` (or build + `vite preview`), then use the headless-Chrome helpers:

- `node scripts/screenshot.mjs <url> <out.png> "<js>" [waitMs]`: runs JS in the page (inside an async function; it
  must `return` a value), saves a screenshot and prints the return value and console messages. Env: `W`/`H` window
  size, `HOVER=x,y`, `CDP_PORT` when running several at once.
- `find build/en build/de -name index.html | sed -e 's#build##' -e 's#index.html##' | xargs node scripts/a11y-audit.mjs http://localhost:4173/SQLLab101 dark`
  (with a `BASE_PATH=/SQLLab101` build in `vite preview`): axe-core audit of all pages. Run it for `light` and `dark`
  and keep it at zero violations. In zsh an unquoted `$(…)` list is not word-split, hence `xargs`.

Check both languages, both themes, a narrow width (`W=500`) and both runnable dialects.

## Subagents

Prefer cheaper models for delegated work: Sonnet for implementing a module that follows an existing sibling and for
EN/DE content; Haiku for boilerplate and consistency checks (i18n keys, links, dialect table coverage). Keep the
design of the teaching engine and the engine interface, and the review of SQL/dialect correctness, in the main session.

## Git

Commit after each finished step (a phase item or a module), once `check`, `lint` and `test` pass.
