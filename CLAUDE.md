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

Built so far: the StatLab shell, `sql/` engines, dataset and dialects, and `editor/SqlPanel`. **Planned** (see PLAN.md):
`sql/teach/`, missions, sandbox. Update this section as they get built.

- **`src/lib/sql/`**: UI-free TypeScript (except `dialect.svelte.ts`). Types in `types.ts`.
  - `engines/`: a common `Engine` interface (`exec` → one `StatementResult` per statement, SQL errors returned as
    `ok: false`, never thrown) over PGlite (`pglite.ts`) and sql.js (`sqlite.ts`). In the browser they live in one
    Web Worker (`engine.worker.ts`, created on the first `runSql`/`resetDatabase` call in `client.ts`; requests are
    queued per engine, each engine loads the dataset on start). Tests use `node.ts` (`createNodeEngine`).
    Normalisation: PostgreSQL dates stay ISO strings (custom parsers), bigint → number, NUMERIC stays a string;
    SQLite column kinds are inferred from values. `vite.config.ts` excludes PGlite from dep optimisation.
  - `dialects/`: `features.ts` (syntax per dialect + `{en,de}` note; claims are checked against both engines in
    `engines.test.ts`, so add a check when you add a feature) and `snippet.ts`. Content passes SQL as a
    `SqlSnippet`: a string, or `{ sql, postgres?, sqlite?, mysql?, features? }`. MySQL has no engine: it shows the
    `mysql` text and runs the PostgreSQL text, and the UI says so.
  - `teach/`: the teaching engine (tokenizer → subset parser → step planner) that emits an intermediate table with row
    provenance per logical step (FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT).
    The visuals animate these steps.
  - `dataset/`: the bookshop schema and rows as data (`bookshop.ts`), rendered to DDL/INSERT per dialect
    (`render.ts`). Components that draw tables import the rows from here, so visuals and the SQL panel always agree.
  - `compare.ts`: result-set comparison (order-sensitive only when the reference uses ORDER BY; normalises types/NULL).
- **Invariants:**
  - The teaching engine is never the source of truth. Every visualised example query is tested on the teaching engine,
    PGlite and SQLite, and the results must match.
  - Every mission's reference solution is played in Vitest on both real engines. Each goal must pass, and at least one
    goal must be open at the start.
  - The dialect is one global store (`sql/dialect.svelte.ts`: `dialect.current`, `dialect.set()`), loaded from
    localStorage in the `[lang]` layout and switched by `ui/DialectSwitch` in the header.
- **Modules**: the StatLab pattern. A module is a folder `src/lib/modules/<chapter>/<slug>/` with `meta.ts`,
  `content.{en,de}.md`, `Lesson.svelte` (owns the state; local `{en,de}` strings) and `Art.svelte`. `registry.ts`
  discovers modules via `import.meta.glob`, so adding a module never touches routes. Shared UI strings go in
  `src/lib/i18n/{en,de}.ts`, which must have the same keys. `registry.test.ts` checks that every module has
  content in both languages. Chapters are fixed in `chapters.ts`. Tile art (`Art.svelte`, `ui/ChapterArt.svelte`)
  uses `ui/TableArt.svelte` + the `art.css` vocabulary.
- **Missions** (planned, `src/lib/missions/`): story, start snapshot, goals, progressive hints `{en,de}`, reference solution;
  progress in localStorage. **Sandbox**: full DB, schema browser, query history, reset.
- **editor/**: `SqlPanel` (`<SqlPanel snippet={…} />` in content) is the one place where SQL gets run. CodeMirror is
  set up in `codemirror.ts` and imported dynamically on mount; a `<pre>` shows the query until then (prerender).
  The panel follows the dialect switch until you edit the query. `ResultGrid` renders one result set.
- **viz/ui**: Svelte renders the SVG and d3 supplies only scales and shapes. Theme colours are CSS tokens from
  `src/app.css`; never use raw hex in components.

## Verifying UI changes

Run `npm run dev` (or build + `vite preview`), then use the headless-Chrome helpers:

- `node scripts/screenshot.mjs <url> <out.png> "<js>" [waitMs]`: runs JS in the page (inside an async function; it
  must `return` a value), saves a screenshot and prints the return value and console messages. Env: `W`/`H` window
  size, `HOVER=x,y`, `CDP_PORT` when running several at once.
- `find build/en build/de -name index.html | sed -e 's#build##' -e 's#index.html##' | xargs node scripts/a11y-audit.mjs http://localhost:4173/SQLLab101 dark`
  (with a `BASE_PATH=/SQLLab101` build in `vite preview`): axe-core audit of all pages. Run it for `light` and `dark`
  and keep it at zero violations. In zsh an unquoted `$(…)` list is not word-split, hence `xargs`.

Check both languages, both themes, a narrow width (`W=500`) and every dialect. `/dev/sql` (dev server only) has SQL
panels for every case: same/different per dialect, DML, several statements, an error. To switch the dialect in a
script, set the header `select`'s value and dispatch a `change` event. Don't reload the page: that ends the script.

## Subagents

Prefer cheaper models for delegated work: Sonnet for implementing a module that follows an existing sibling and for
EN/DE content; Haiku for boilerplate and consistency checks (i18n keys, links, dialect table coverage). Keep the
design of the teaching engine and the engine interface, and the review of SQL/dialect correctness, in the main session.

## Git

Commit after each finished step (a phase item or a module), once `check`, `lint` and `test` pass.
