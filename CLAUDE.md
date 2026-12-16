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

Built so far: the StatLab shell, `sql/` (engines, dataset, dialects, teaching engine incl. subqueries, set
operations, window functions, INSERT/UPDATE/DELETE and CREATE/ALTER/DROP TABLE), `editor/SqlPanel`, the step visuals, missions (with state
goals for DML) and the sandbox. All 15 chapters are built; PLAN.md's backlog holds further examples.

- **`src/lib/sql/`**: UI-free TypeScript (except `dialect.svelte.ts`). Types in `types.ts`.
  - `engines/`: a common `Engine` interface (`exec` → one `StatementResult` per statement, SQL errors returned as
    `ok: false`, never thrown; with `{ continueOnError }` a run goes on and failures become results with `error`).
    Both engines run a script one statement at a time (`split.ts`), so without BEGIN each statement commits on
    its own, as in psql; every outcome reports `transaction` (`none` / `open` / `failed`, the last only in
    PostgreSQL, which then refuses everything but ROLLBACK; nothing rolls back for you) over PGlite (`pglite.ts`) and sql.js (`sqlite.ts`). In the browser they live in one
    Web Worker (`engine.worker.ts`, created on the first `runSql`/`resetDatabase` call in `client.ts`). There is one
    engine per dialect **and named database** (`DbName`: `lessons` for module panels, `mission`, `sandbox`,
    `scratch` for runs with `{ fresh: true }`: reset + run as one queued job), so changes never leak between them; each is created lazily (≈ 20 MB and 0.5 s per extra PGlite), loads the dataset
    on start, and its requests are queued. Tests use `node.ts` (`createNodeEngine`).
    Normalisation: PostgreSQL dates stay ISO strings (custom parsers), bigint → number, NUMERIC stays a string;
    SQLite column kinds are inferred from values. `vite.config.ts` excludes PGlite from dep optimisation.
  - `dialects/`: `features.ts` (syntax per dialect + `{en,de}` note; claims are checked against both engines in
    `engines.test.ts`, so add a check when you add a feature) and `snippet.ts`. Content passes SQL as a
    `SqlSnippet`: a string, or `{ sql, postgres?, sqlite?, mysql?, mysqlEquivalent?, features? }`. MySQL has no
    engine: it shows the `mysql` text and runs the PostgreSQL text (or `mysqlEquivalent`, a PostgreSQL query that
    gives MySQL's result where the PostgreSQL text wouldn't), and the UI says so.
  - `teach/`: the teaching engine, pure TS. `lexer.ts` → `parser.ts` (`parseStatement`: a query or one
    INSERT/UPDATE/DELETE; AST in `ast.ts`, clause `spans` for highlighting) → `evaluate.ts` → `run.ts`
    (DML in `dml.ts`: FROM/WHERE via `runSelect`, then an insert/update/delete step, constraints checked with
    each dialect's message; UPDATE … FROM / MySQL's UPDATE … JOIN join the other tables after the target, a
    hidden row-position column leads joined rows back; an upsert adds a 'conflict' step, RETURNING a 'returning' step (`run.returned`); DDL in `ddl.ts`: CREATE TABLE (also `… AS SELECT`) becomes a `TableDef`, ALTER TABLE adds columns and
    constraints (checked against the existing rows) or changes a type; every run returns `tables`,
    the schema afterwards, and `script.ts`'s `applyScript` chains statements, e.g. a module's `setup`) (`runTeach(sql, { dialect, tables })` →
    one `Step` per clause in
    logical order FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT; each step has an
    annotated `view` table and the `out` table it passes on; rows keep a stable `id`, their position in the first
    table; rows a join adds get new ids, a group carries the id of its first row). The rows are a relation of
    qualified columns (`alias.column`, ambiguity errors per dialect). Join views mark rows kept / `padded` (outer
    join, NULL-filled) / dropped; group views give each row a `group`; HAVING views have one row per group with a
    verdict. Errors are a `TeachError` with `kind` `syntax` / `unsupported` (valid SQL from a later chapter:
    subqueries, UNION, WITH, window functions, DML…; the UI says "can't show this yet") / `runtime` (worded like
    the engine's error).
    The crosscheck runs a DML example on a fresh engine and compares the table after it and the row count.
    It models the dialects where they differ and values carry types (`Typed` in `evaluate.ts`): PostgreSQL/MySQL
    use declared column types and exact decimals, SQLite the stored value and binary floats (`15.00 / 2` = 7.5 vs 7;
    `ROUND(26.775, 2)` = 26.78 vs 26.77). Also LIKE case, ILIKE, NULL sort order, MySQL collation and `||`, CAST
    (round vs truncate; MySQL's SIGNED), dates (`Typed.date`: PostgreSQL date ± days, MySQL date → 20240105 in
    arithmetic, SQLite text → number prefix), functions that exist only in some dialects, GROUP BY rules
    (PostgreSQL/MySQL reject ungrouped columns unless the primary key is grouped; SQLite takes the MIN/MAX row or
    the first row) and MySQL's missing FULL JOIN.
    Extending it for a new chapter: AST + parser (remove the keyword from `LATER`), a new step kind in `run.ts`,
    explanation strings in `StepPlayer`, corpus queries in `corpus.ts`.
  - `dataset/`: the bookshop schema and rows as data (`bookshop.ts`), rendered to DDL/INSERT per dialect
    (`render.ts`). Components that draw tables import the rows from here, so visuals and the SQL panel always agree.
  - `compare.ts`: result-set comparison (order-sensitive only when the reference uses ORDER BY; normalises types/NULL).
- **Invariants:**
  - The teaching engine is never the source of truth. `teach/crosscheck.test.ts` runs `corpus.ts` and every
    module's `examples.ts` on the teaching engine, PGlite and SQLite (a corpus entry with `only` on one of them); the results must match (order too if the
    query sorts or limits, so an example's ORDER BY must sort completely: add `, id`).
  - `missions/missions.test.ts` plays every mission on both real engines: all goal queries as one script reach every
    goal, each returns rows, and neither the start query nor `SELECT * FROM <table>` reaches all goals.
  - The dialect is one global store (`sql/dialect.svelte.ts`: `dialect.current`, `dialect.set()`), loaded from
    localStorage in the `[lang]` layout and switched by `ui/DialectSwitch` in the header.
- **Modules**: the StatLab pattern. A module is a folder `src/lib/modules/<chapter>/<slug>/` with `meta.ts`,
  `content.{en,de}.md`, `examples.ts` (`export default { name: 'SELECT …' }`: every query a `StepPlayer` shows; the
  content imports it; an entry can be a per-dialect `SqlSnippet`, and each dialect's text is cross-checked on its
  own engine; an optional `export const setup` (e.g. CREATE TABLE) runs before each example, also in
  `<StepPlayer setup={setup}>`), optional module-local components such as `Lesson.svelte` (own state; local `{en,de}`
  strings) and `Art.svelte`. `filtering/where` is the reference module to copy. `registry.ts`
  discovers modules via `import.meta.glob`, so adding a module never touches routes. Shared UI strings go in
  `src/lib/i18n/{en,de}.ts`, which must have the same keys. `registry.test.ts` checks that every module has
  content in both languages. Chapters are fixed in `chapters.ts`. Tile art (`Art.svelte`, `ui/ChapterArt.svelte`)
  uses `ui/TableArt.svelte` + the `art.css` vocabulary.
- **Missions** (`src/lib/missions/`, one file per chapter, listed in `index.ts`): `{ id: '<chapter>-<slug>', story,
goals, hints, success, start }`, texts `{en,de}` with `code`/**bold** (rendered by `ui/RichText`). A goal is a
  reference query: it's reached when one of your result sets matches its result (`check.ts`, via `compare.ts`;
  ordered only if the reference sorts, column names only with `names: true`, so avoid ties in ordered goals and
  don't sort in a goal whose dialect variants differ in sorting). The page (`routes/[lang]/missions/[id]/Mission.svelte`)
  resets the `mission` database and computes the references before your first run on an engine. A goal with
  `change` is a state goal (missions that change data): its `query` runs on your mission database after each
  run and is compared with the same query after the reference changes on a fresh `scratch` database; `feedback()` names
  the closest open goal and what differs. Progress (reached goal ids) in localStorage (`progress.svelte.ts`).
  **Sandbox** (`routes/[lang]/sandbox`): `sandbox` database, schema diagram, history in localStorage.
- **editor/**: `SqlPanel` (`<SqlPanel snippet={…} />` in content; `fresh` for examples that change data:
  every run starts from the original data on `scratch`) is the one place where SQL gets run. CodeMirror is
  set up in `codemirror.ts` and imported dynamically on mount; a `<pre>` shows the query until then (prerender).
  The panel follows the dialect switch until you edit the query. Props for pages: `db`, `prepare` (awaited before a
  run), `onran`, `onreset`, `lines`, a `status` snippet (shown above the result); `setQuery()` via `bind:this`.
  `ResultGrid` renders one result set.
- **viz/**: `StepPlayer` (`<StepPlayer sql={examples.x} start="where" />`: clause highlight, step chips, explanation,
  back/next/play, live editing; `sql` may be a `SqlSnippet` and follows the dialect switch until edited; reads it
  once, so wrap it in `{#key}` if a control changes the query), `TableView` (one `StepTable`; rows keyed by id with
  `animate:flip`; verdict column, used/new/sort-key columns, dropped, duplicate and padded rows, a group column,
  per-table column colours for joins), `SchemaDiagram` (clickable ER diagram, `bind:selected`), `format.ts`. Svelte renders
  the SVG and d3 supplies only scales and shapes. Theme colours are CSS tokens from
  `src/app.css`; never use raw hex in components.

## Verifying UI changes

Run `npm run dev` (or build + `vite preview`), then use the headless-Chrome helpers. **Restart `vite preview` after
every rebuild**: it indexes `build/` at startup, so new hashed CSS/JS files return 404 and pages render unstyled
(an audit of such pages is meaningless).

- `node scripts/screenshot.mjs <url> <out.png> "<js>" [waitMs]`: runs JS in the page (inside an async function; it
  must `return` a value), saves a screenshot and prints the return value and console messages. Env: `W`/`H` window
  size, `HOVER=x,y`, `CDP_PORT` when running several at once.
- `find build/en build/de -name index.html | sed -e 's#build##' -e 's#index.html##' | xargs node scripts/a11y-audit.mjs http://localhost:4173/SQLLab101 dark`
  (with a `BASE_PATH=/SQLLab101` build in `vite preview`): axe-core audit of all pages. Run it for `light` and `dark`
  and keep it at zero violations. In zsh an unquoted `$(…)` list is not word-split, hence `xargs`.

Check both languages, both themes, a narrow width (`W=500`) and every dialect. `/dev/sql`, `/dev/steps` and `/dev/schema` (dev server only) are test benches; `/dev/sql` has SQL
panels for every case: same/different per dialect, DML, several statements, an error. To switch the dialect in a
script, set the header `select`'s value and dispatch a `change` event with `bubbles: true` (Svelte delegates it to the root). Don't reload the page: that ends the script.

## Subagents

Prefer cheaper models for delegated work: Sonnet for implementing a module that follows an existing sibling and for
EN/DE content; Haiku for boilerplate and consistency checks (i18n keys, links, dialect table coverage). Keep the
design of the teaching engine and the engine interface, and the review of SQL/dialect correctness, in the main session.

## Git

Commit after each finished step (a phase item or a module), once `check`, `lint` and `test` pass.
