# SQLLab101 – Implementation Plan

An interactive, bilingual (EN/DE) web app that teaches SQL to complete beginners. Each concept is shown visually and
step by step (rows being filtered, joined, grouped, sorted). You can then run real SQL in the browser and switch
between SQL dialects; where the dialects differ, the app highlights it. Missions and a free sandbox let you practise.
Sister app of `../StatLab101` (same stack and conventions). The missions and sandbox idea comes from `../MLOps_Explorer`.

## Decisions

| Topic       | Decision                                                                                                                                                                                                   |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework   | SvelteKit 3 (Svelte 5, TypeScript) + `@sveltejs/adapter-static`, Vite, mdsvex for module content, d3 for scales/shapes only                                                                                |
| Routing     | Prerendered pages: `/{lang}/{chapter}/{module}`, plus `/{lang}/missions/`, `/{lang}/missions/{id}/`, `/{lang}/sandbox/`                                                                                    |
| Languages   | English and German, switchable on every page. All UI and prose is translated. **Table/column names and data stay English** in both languages. The text never names a target audience.                      |
| Dialects    | **PostgreSQL** (PGlite) and **SQLite** run for real in a Web Worker. **MySQL** is "notes" mode: it shows MySQL syntax, highlights the differences and runs the closest equivalent query, clearly labelled. |
| Visuals     | A pure-TS **teaching engine** for a SQL subset produces the intermediate tables per execution step, which the UI animates. Its results are cross-checked against the real engines in tests.                |
| Curriculum  | Full analyst path, from "what is a table" to transactions (see Chapters)                                                                                                                                   |
| Data        | One fictional storyline database that grows over the chapters                                                                                                                                              |
| Practice    | Result-checked **missions** (story, goals, progressive hints, solution) + a free **sandbox** (full DB, schema browser, query history, dialect switch)                                                      |
| Module text | Short intuition → visual step-through → run it yourself (SQL panel) → "Try this" tasks → dialect notes → short takeaway                                                                                    |
| Presenter   | None. The app is for self-study; the step controls in the visuals are enough.                                                                                                                              |
| Persistence | Dialect choice, mission progress, sandbox history in `localStorage` (with reset)                                                                                                                           |
| Tests       | Vitest: teaching engine, dialect table, result comparison, dataset rendering; cross-engine checks (teaching engine vs PGlite vs SQLite in Node); every mission's reference solution                        |
| Deploy      | GitHub Actions → GitHub Pages (base path `/SQLLab101`)                                                                                                                                                     |

Assumptions (change them if you like):

- English is the default language: `/` redirects to `/en/` (or `/de/` if the browser language is German).
- Light and dark themes, following the OS setting with a manual toggle (as in StatLab).
- PostgreSQL is the default dialect.

## Architecture (target)

```
src/lib/
  sql/
    engines/     Engine interface { dialect, exec(sql) → { columns, rows, rowsAffected, error }, reset(snapshot) }
                 pglite.ts, sqlite.ts; one Web Worker, engines created lazily per dialect
    dialects/    feature table: LIMIT/FETCH, string concat, ILIKE, date/time functions, SERIAL/AUTOINCREMENT,
                 booleans, identifier quoting, UPSERT, integer division, … → syntax per dialect + note {en,de};
                 MySQL = syntax + note + mapping to the equivalent that actually runs
    teach/       pure TS: tokenizer → parser (subset AST) → step planner
                 (FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT),
                 emitting an intermediate table + row provenance per step. UI-free.
    dataset/     storyline schema + seed rows as data (single source), rendered to DDL/INSERT per dialect;
                 chapter snapshots (which tables/rows exist at which point in the story)
    compare.ts   result-set comparison: order-sensitive only if the reference has ORDER BY;
                 normalises numeric types, booleans and NULL across engines
  viz/           from StatLab where useful (Chart, axes, Legend, Tooltip) + new: TableView (row/column
                 highlight, added/removed/changed states), StepPlayer (play/step/back over teach steps),
                 JoinMatrix/JoinVenn, GroupBuckets, SchemaDiagram (ER boxes + FK arrows), BTree (indexes)
  ui/            from StatLab (Slider, SegmentedControl, Button, TryThis, ThemeToggle, …) + DialectSwitch
  editor/        SqlPanel: CodeMirror 6 (SQL, dialect-aware), Run, results grid, error box,
                 "differs in <dialect>" badges from dialects/
  modules/       module = folder (meta.ts, content.{en,de}.md, Lesson.svelte, Art.svelte); registry.ts, chapters.ts
  missions/      definitions: id, chapter, story {en,de}, start snapshot, goals (reference query, or a predicate
                 query on DB state for DML/DDL), hints {en,de}[], reference solution; progress store
  i18n/, paths.ts   as in StatLab
routes/[lang=lang]/  home, [chapter]/, [chapter]/[module]/, missions/, missions/[id]/, sandbox/
```

Key rules:

- **One global dialect.** It's a store persisted in localStorage, with a switch in the header. A SQL snippet in content
  is written once, plus per-dialect overrides where needed; any override automatically shows a "differs" badge.
- **The teaching engine is never the source of truth for results.** Every example query a module visualises is run in
  Vitest on the teaching engine, PGlite and SQLite (all in Node), and the results must match.
- **MySQL is never claimed to have run.** The UI says "ran the PostgreSQL/SQLite equivalent".
- **Missions start from a fresh DB** built from a dataset snapshot. Vitest plays each mission's reference solution on
  both real engines and asserts that every goal passes and at least one goal is open at the start.
- WASM engines load only in the browser (worker), never during prerender.

## Storyline ✅

A small online bookshop (`src/lib/sql/dataset/bookshop.ts`; its header comment lists the deliberate edge cases). Its tables are `customers`, `orders`, `order_items`, `books`, `authors`,
`categories` and `employees` (`manager_id` for self-joins). The data is small enough to show whole tables in the
visuals (about 8–20 rows per table) and includes deliberate NULLs, duplicates and edge cases for the NULL and JOIN
chapters.

## Chapters

1. **Tables & databases**: table, row, column, data types, schema browser
2. **SELECT basics**: columns, `*`, aliases, expressions, `DISTINCT`, `LIMIT`
3. **Filtering & sorting**: `WHERE`, comparison, `AND/OR/NOT`, `IN`, `BETWEEN`, `LIKE`, `ORDER BY`
4. **NULL**: three-valued logic, `IS NULL`, `COALESCE`, NULL in comparisons
5. **Functions & expressions**: string, number and date functions, `CASE`, casting (the biggest dialect differences)
6. **Aggregation**: `COUNT/SUM/AVG/MIN/MAX`, `GROUP BY`, `HAVING`, logical execution order
7. **JOINs**: inner, left/right/full, self, cross; row-matching animation
8. **Subqueries & CTEs**: scalar, `IN`/`EXISTS`, correlated, `WITH`
9. **Set operations**: `UNION [ALL]`, `INTERSECT`, `EXCEPT`
10. **Window functions**: `OVER`, `PARTITION BY`, ranking, running totals, `LAG/LEAD`
11. **Changing data**: `INSERT`, `UPDATE`, `DELETE`, UPSERT per dialect
12. **Creating tables**: types, constraints, primary/foreign keys
13. **Modelling & normalisation**: relationships, 1NF–3NF by example
14. **Indexes & EXPLAIN**: full scan vs B-tree lookup, reading a plan
15. **Transactions**: `BEGIN/COMMIT/ROLLBACK`, two sessions side by side

## Phases

Each phase ends with a deployable state.

### Phase 0 – Scaffolding ✅ (2026-12-14)

- [x] Copy the StatLab setup: package.json, vite/ts/eslint/prettier configs, app.html, app.css theme tokens,
      hooks.server.ts, params.ts, paths.ts, i18n, ui/, the viz basics, registry + chapters, routes, scripts
      (screenshot, a11y-audit), deploy workflow with `BASE_PATH=/SQLLab101`. Leave out stats/, python/ and gen_fixtures.
- [x] `git init`, landing page with chapter cards, one placeholder module end to end
      (`tables/what-is-a-table`: static `books` table with row/column highlighting; replace it with the
      TableView/StepPlayer version in Phase 2). Chapter tile art is a generic `TableArt` with per-chapter variants.
      Not copied yet: the remaining StatLab viz components (copy them when a module needs them).

### Phase 1 – Engines, dataset, dialects ✅ (2026-12-14)

- [x] SQLite build: **sql.js** (sync API, runs in the worker and in Node unchanged). Engines in use:
      PostgreSQL 19 (PGlite 0.6.3), SQLite 3.54 (sql.js 1.17)
- [x] Engine worker + PGlite/SQLite adapters, lazy loading, reset to the full dataset
      (chapter snapshots: build when a chapter needs a smaller database)
- [x] Storyline dataset + per-dialect DDL/INSERT rendering; tests that both engines load it identically
- [x] Dialect feature table + DialectSwitch + persisted store; tests that check the notes against both engines
- [x] SqlPanel (CodeMirror, Run, results grid, errors, differs-badges, compare-dialects box); `compare.ts` with tests;
      dev-only test bench at `/dev/sql`

Learned in Phases 1–2 (use in the content):

- `ROUND(22.5 * 1.19, 2)` is 26.78 in PostgreSQL but 26.77 in SQLite (binary float); `price / 2` for a price of
  15.00 is 7.5 in PostgreSQL but 7 in SQLite (it stores 15.00 in a NUMERIC column as an integer). Good material
  for chapter 5 (functions & expressions).
- MySQL's default collation ignores case: `city = 'berlin'` matches 'Berlin' only there (`textEquality`).

- PostgreSQL sorts NULL as the largest value, SQLite as the smallest (`nullOrder` feature): `ORDER BY price DESC`
  puts "The Weather Book" first in PostgreSQL and last in SQLite. Good material for chapters 3 and 4.
- NUMERIC prints as `14.90` in PostgreSQL and `14.9` in SQLite (same value, different display).
- First run: PostgreSQL ≈ 1 s (≈ 3.5 MB gzipped download), SQLite ≈ 0.1 s (≈ 340 KB).

### Phase 2 – Teaching engine + chapters 1–3 ✅ (2026-12-14)

- [x] `teach/` tokenizer, parser, step planner for SELECT/WHERE/ORDER BY/LIMIT; cross-engine test harness
      (corpus + every module's `examples.ts`)
- [x] TableView, StepPlayer, SchemaDiagram
- [x] Chapters 1–3, 10 modules in EN/DE: tables/{what-is-a-table, database-schema, data-types},
      select/{select-columns, expressions-aliases, distinct, limit}, filtering/{where, and-or-not, in-between-like,
      order-by}. Module-local components: ColumnPicker, TruthTable, schema/table Lessons.
- Later: upgrade `tables/what-is-a-table` (Phase 0 placeholder) to TableView; a MySQL-mode test for the teaching
  engine's MySQL rules (no engine to cross-check against).

### Phase 3 – Missions + sandbox ✅ (2026-12-14)

- [x] Mission model, runner, goals, hints, progress; mission tests on both engines. Goals are reference queries
      compared by result; feedback names the closest open goal and what differs (columns, names, rows, order).
      Separate browser databases per use (`lessons`, `mission`, `sandbox`).
- [x] Mission pages + missions for chapters 1–3 (two per chapter, EN/DE); links from home, sidebar, chapter pages
- [x] Sandbox page (schema browser, history, reset)
- Later: "state" goals for DML/DDL missions (chapter 11+): a check query on your database vs the same query after
  the reference solution on a scratch database. A "step through your query" StepPlayer on mission pages.

### Phase 4 – Chapters 4–7 (NULL, functions, aggregation, JOINs) + their missions ✅ (2026-12-14)

- [x] Chapter 4 (NULL), 3 modules in EN/DE: null/{what-is-null, is-null, coalesce} (module-local three-valued
      TruthTable3), 2 missions (`null-customer-gaps`, `null-price-list`). No teaching-engine changes needed.
      New dialect features `nullSafeEqual` (IS DISTINCT FROM / `<=>`) and `concatNull` (CONCAT skips NULL except
      in MySQL). New `SqlSnippet.mysqlEquivalent`: the PostgreSQL query that MySQL mode runs when the PostgreSQL
      text would give a different result than MySQL.
- [x] Teaching engine for chapters 5–7: CASE, CAST/`::`, text/number/date functions per dialect, aggregates,
      GROUP BY/HAVING (group and having steps; grouping rules per dialect), joins (inner/left/right/full/cross,
      self; join step with kept/padded/dropped rows). StepPlayer takes per-dialect snippets (date examples).
      Dialect features `castInt`, `roundFloat`, `textLength`, `leftChars`, `dateDiff`, `bareColumns`,
      `aliasInHaving`; `addDays` now uses `date + 7` for PostgreSQL.
- [x] Chapter 5, 4 modules: functions/{text-functions, numbers, dates, case}; missions `functions-shelf-labels`,
      `functions-dispatch-desk`
- [x] Chapter 6, 4 modules: aggregation/{aggregates, group-by, having, execution-order}; missions
      `aggregation-shop-figures`, `aggregation-restock`
- [x] Chapter 7, 5 modules: joins/{inner-join, left-join, right-full-join, self-cross-join, multiple-joins};
      missions `joins-shelf-check`, `joins-who-ordered-what`
- Later: teaching engine gaps found while writing: SQLite accepts SELECT aliases in WHERE and HAVING
  (`WHERE d > 40` for `price * 2 AS d`), and treats `JOIN` without `ON` as a cross join; the visualiser
  reports errors there. A dedicated row-matching visual for joins (two tables with lines) beyond the step table;
  a module-local "written vs logical order" component for `aggregation/execution-order`.

### Phase 5 – Chapters 8–10 (subqueries/CTEs, set operations, window functions) + their missions ✅ (2026-12-14)

- [x] Teaching engine for chapters 8–9: `parse()` returns a `Query` (WITH list, SELECTs joined by
      UNION/INTERSECT/EXCEPT [ALL], compound ORDER BY/LIMIT); scalar subqueries, `IN (SELECT …)`, `EXISTS`,
      derived tables, CTEs (with column lists), SELECT without FROM. Uncorrelated subqueries run once and
      show their steps (one level deeper, grouped under a label in the StepPlayer) plus a 'subquery'
      result step; correlated ones run per row and the WHERE/HAVING view gets a column with their value.
      'setop' step with a source column (which SELECT) and kept/duplicate/dropped/lookup rows. Dialect
      rules: scalar subquery with several rows (SQLite takes the first), INTERSECT precedence (SQLite left
      to right), INTERSECT/EXCEPT ALL (not in SQLite), UNION type check (PostgreSQL), MySQL's derived-table
      alias and LIMIT-in-IN. Features `scalarSubqueryRows`, `derivedAlias`, `inSubqueryLimit`,
      `setOpPrecedence`, `setOpAll`, `unionTypes`.
- [x] Chapter 8, 4 modules: subqueries/{scalar-subqueries, in-subqueries, correlated-exists, with-ctes};
      missions `subqueries-price-review`, `subqueries-regulars`. Chapter tile art for chapters 8–10.
- [x] Chapter 9, 3 modules: set-operations/{union, intersect-except, combining-results}; missions
      `set-operations-reading-night`, `set-operations-seasons`
- [x] Teaching engine for chapter 10: window functions in SELECT and ORDER BY (ROW_NUMBER, RANK, DENSE_RANK,
      NTILE, LAG/LEAD, FIRST_VALUE/LAST_VALUE, aggregates; PARTITION BY, ORDER BY, ROWS/RANGE frames with
      UNBOUNDED/CURRENT ROW/n PRECEDING|FOLLOWING; also over grouped rows). A 'window' step between HAVING and
      SELECT shows the rows in partition order (Partition column) with the window values first. Error in
      WHERE as in the engines. Later: GROUPS frames, RANGE with offsets, named windows, PERCENT_RANK/CUME_DIST.
- [x] Chapter 10, 4 modules: window-functions/{over-partition, ranking, running-totals, lag-lead}; missions
      `window-functions-shelf-rankings`, `window-functions-order-diary`
- Later: a StepPlayer view of the frame (which rows the current row's window covers); highlight every
  window function's span, not only the first; a step-through of a correlated subquery for one chosen row.

### Phase 6 – Chapters 11–15 (DML, DDL, modelling, indexes/EXPLAIN, transactions) + their missions ✅ (2026-12-15)

- [x] Groundwork for changing data: `scratch` database and `runSql(…, { fresh })` (reset + run as one job);
      `<SqlPanel fresh>` (every run starts from the original data, so DML examples never change the lessons
      database). State goals for missions (`Goal.change`: reference change, `query` checks your mission
      database after each run; reference = all changes up to the goal on a fresh scratch database).
- [x] Teaching engine for chapter 11: `parseStatement()` → query or INSERT (VALUES / SELECT, column list) /
      UPDATE (SET, alias) / DELETE. UPDATE and DELETE find their rows with the SELECT machinery (FROM, WHERE
      with verdicts, subqueries), then an 'update' step (old values struck through; MySQL's count without
      unchanged rows) / 'delete' step; INSERT shows 'values' then 'insert'. Values are stored per column
      type (PostgreSQL/MySQL round and reject, SQLite keeps), SQLite numbers a NULL INTEGER PRIMARY KEY,
      constraints NOT NULL / primary key / UNIQUE (MySQL case-insensitive) / foreign keys (both directions)
      with each dialect's message. Crosscheck compares the table after the change and the row count.
      Later: UPDATE … FROM, DEFAULT (RETURNING and upserts: Phase 7; UPDATE … FROM and DEFAULT: Phase 8 ✓).
- [x] Chapter 11, 4 modules: changing-data/{insert, update, delete, upsert} (every data-changing panel is
      `fresh`; upsert without a step-through); missions `changing-data-delivery-day`,
      `changing-data-spring-cleaning` (state goals). Chapter tile art. Mission messages render `code`.
- [x] Teaching engine for chapter 12: CREATE TABLE (types per dialect: PostgreSQL/MySQL reject unknown
      names, SQLite affinity; NOT NULL, UNIQUE incl. composite, PRIMARY KEY, CHECK, DEFAULT, REFERENCES … ON
      DELETE CASCADE / SET NULL, IDENTITY / SERIAL / AUTO_INCREMENT / AUTOINCREMENT per dialect; MySQL 8
      ignores inline REFERENCES), ALTER TABLE ADD / DROP / RENAME COLUMN, RENAME TO, DROP TABLE. A 'create'
      step shows the empty table with each column's type and constraint badges; 'alter' / 'drop' steps;
      DELETE adds a 'cascade' step per table ON DELETE changed. Inserts check CHECK, VARCHAR length, NUMERIC
      precision, defaults, PostgreSQL's identity sequence. `applyScript()`; `<StepPlayer setup={…}>`;
      examples.ts may export `setup` (crosscheck runs it first). Later: CREATE TABLE … AS, ADD CONSTRAINT,
      ALTER COLUMN TYPE (Phase 8 ✓), ON UPDATE, timestamps.
- [x] Chapter 12, 4 modules: creating-tables/{create-table, constraints, foreign-keys, alter-table}; missions
      `creating-tables-reader-reviews`, `creating-tables-wishlists` (state goals that check a table's design
      through per-dialect catalog queries: PostgreSQL `pg_constraint` / `information_schema`, SQLite pragmas).
      Chapter tile art. Code blocks in content scroll instead of widening the page.
- [x] Chapter 13, 3 modules: modelling/{relationships, redundancy, normal-forms} (no engine changes: setup
      scripts build `tags`/`book_tags`, a flat `sales_flat` and a `books_flat` table; Lessons for the schema
      diagram's relationships and a 1NF/2NF/3NF before/after switch); missions `modelling-co-authors` (link
      table, INSERT … SELECT) and `modelling-publishers` (a table per fact, ALTER TABLE … REFERENCES), state
      goals with catalog checks. Chapter tile art. Fix: TableView's scroll wrapper is positioned, so the
      visually hidden texts in its cells no longer widen narrow pages (joins/where step-throughs at W=500);
      ColumnPicker's grid column can shrink (select-columns at W=500). All 186 pages measured at W=500.
- [x] Chapter 14, 3 modules: indexes/{how-indexes-work, explain, choosing-indexes} (no teaching-engine changes:
      the plans come from the real engines). Lessons: a B-tree on books.price (`=` / `>=` lookups, NULL placed
      per dialect, a slider up to 1e9 rows), a clickable annotated join plan per dialect, the entries of a
      composite index for three queries; a race (200k `visits` on `scratch`, the lookup timed before and after
      CREATE INDEX). Every panel lives in a module's `panels.ts` with expected plans per engine, checked in
      `indexes.test.ts` (`SET enable_seqscan = off` where PostgreSQL would ignore an index on a small table).
      Dialect features `explain`, `smallTablePlan`, `listIndexes`, `foreignKeyIndex`, `expressionIndex`,
      `dropIndex`. Missions `indexes-order-history` (foreign-key indexes) and `indexes-back-office` (composite
      and expression index), state goals that check an index's leading columns through `pg_indexes` /
      `sqlite_master` + `pragma_index_info`. Chapter tile art. Fix: PGlite `reset()` runs `RESET ALL`, so a
      SET no longer outlives a reset; German hyphenation never splits code.
- [x] Groundwork for transactions: both engines run a script one statement at a time (`engines/split.ts`), so
      each statement commits on its own as in psql (PGlite had run a script as one implicit transaction), and
      PostgreSQL no longer rolls back after an error, so a failed transaction stays failed. Every outcome
      reports `transaction` (`none` / `open` / `failed`); `exec(sql, { continueOnError })` and
      `<SqlPanel continueOnError>` show each failing statement in place. SqlPanel shows a banner while a
      transaction is open or failed. Dialect features `startTransaction`, `errorInTransaction`,
      `strayCommands`, `transactionalDdl`, `savepoints`, `isolationLevel`, `selectForUpdate`, checked in
      `engines.test.ts`.
- [x] Chapter 15, 3 modules: transactions/{begin-commit-rollback, errors-and-savepoints, two-sessions}. The
      browser engines have one connection each, so the lessons play two sessions on a session model
      (`transactions/sessions.ts`: a session sees the committed statements plus its own; COMMIT appends,
      ROLLBACK drops; waits and SQLite's "database is locked" are written into each dialect's scenario) on the
      teaching engine; `transactions.test.ts` replays every session's view on PGlite and SQLite. Lessons: an
      order in a transaction (you vs everyone else, end with COMMIT or ROLLBACK), the transaction state
      (none / open / failed) through an error per dialect, three two-session scenarios (uncommitted changes,
      the lost update, `stock = stock - 1`). Every panel is a `TxPanel` with the expected outcome of each
      statement per engine (`continueOnError`). Missions `transactions-new-order` and
      `transactions-cancel-order`; the mission page counts state goals only once no transaction is open and
      says so. Chapter tile art.

### Phase 7 – Follow-ups from the "Later" notes

- [x] Teaching engine: RETURNING and upserts. RETURNING after INSERT / UPDATE / DELETE is a 'returning' step,
      a SELECT over the rows inserted or changed (new values) or deleted (old values); subqueries in it see the
      tables before the statement in PostgreSQL, after it in SQLite; aggregates refused per dialect; MySQL
      rejects it as a syntax error before running. Upserts: `INSERT [AS alias] …` with `ON CONFLICT [(key)]`
      `DO NOTHING` or `DO UPDATE SET … [WHERE …]`, MySQL's `VALUES … AS new ON DUPLICATE KEY UPDATE` and
      `INSERT IGNORE` (key conflicts only; MySQL's other warnings stay errors here). A 'conflict' step tags
      each new row (key free → insert / taken → update / skip), then the INSERT step shows added and changed
      rows; MySQL's count (1 per insert, 2 per changed row) in the explanation. Modelled per dialect and
      checked against both engines: the conflict target must match a key, PostgreSQL needs one for DO
      UPDATE and calls a bare column ambiguous (SQLite reads it as the existing row), PostgreSQL refuses to
      touch a row twice (SQLite updates it again), the other keys still fail. Crosscheck compares RETURNING
      rows with the engines' (they report no count then); 12 corpus queries; MySQL rules in `teach.test.ts`.
      `changing-data/upsert` got step-throughs for DO UPDATE and DO NOTHING (per-dialect snippets).
      Fix: SQLite's aggregate-misuse message names the function as written.

### Phase 8 – Next steps (ranked)

The open "Later" notes of Phases 2–6, in the order to do them. Tick an item here and in its phase note.

- [x] Changing data and creating tables (Phase 6 "Later"). Teaching engine: `DEFAULT` in VALUES (SQLite: syntax
      error) and `DEFAULT VALUES` (MySQL: syntax error); `UPDATE … SET … FROM` (PostgreSQL, SQLite) and MySQL's
      `UPDATE … JOIN … ON` / `UPDATE a, b`, each dialect refusing the other form: the other tables are joins
      after the target, a hidden row-position column leads each joined row back to its target row, a row with
      several matches changes once and the SET step warns; qualified SET columns refused as PostgreSQL /
      SQLite do (SET with a subquery already worked). `CREATE TABLE … AS SELECT` (the query's steps, then the
      filled table; types from the result, SQLite's `id:1` for repeated names); ALTER TABLE … ADD with a
      PRIMARY KEY, UNIQUE, CHECK or FOREIGN KEY (named or not), checked against the existing rows with the
      engines' messages (SQLite 3.54 adds only a CHECK); `ALTER COLUMN … [SET DATA] TYPE … [USING …]` (PostgreSQL:
      automatic casts number ↔ number and to text, else "cannot be cast automatically") and MySQL's `MODIFY`
      (replaces the definition), converted values struck through. Constraint names are kept for table
      constraints (`TableDef.constraintNames`) and appear in later errors; PostgreSQL's generated CHECK names
      follow its rule (books_price_check / books_check). Corpus entries can be limited to one engine (`only`).
      Dialect feature `updateFrom`; `alterColumn` note corrected (SQLite adds a CHECK). Fix: SQLite's ALTER
      TABLE … ADD CHECK no longer leaks an internal result set. Content: insert module's RETURNING
      step-through on an auto-numbered `wishlist` (DEFAULT in its TryThis), update module's "Values from
      another table" (UPDATE … FROM / JOIN step-through on `deliveries`, subquery-in-SET panel); the
      table-after explanation mentions RETURNING. Unlocks the `creating-tables/*` backlog examples (CREATE
      TABLE … AS, ADD CONSTRAINT step-throughs). Later: ALTER COLUMN SET / DROP DEFAULT and NOT NULL, CREATE
      TABLE t (a, b) AS …, RETURNING with UPDATE … FROM, names of column-level constraints.
- [ ] A "step through your query" StepPlayer on mission pages (Phase 3 "Later"; `Mission.svelte`).
- [ ] Smaller teaching-engine gaps: SQLite's SELECT aliases in WHERE / HAVING and `JOIN` without `ON` as a
      cross join (Phase 4 "Later"); GROUPS frames, RANGE with offsets, named windows, PERCENT_RANK / CUME_DIST
      (Phase 5 "Later"); WITH RECURSIVE (backlog: `subqueries/with-ctes`).
- [ ] New visuals: the window frame per row; a row-matching join visual (two tables with lines); a "written vs
      logical order" component for `aggregation/execution-order` (Phase 4 "Later"); highlighting every window
      function's span; a correlated subquery stepped through for one chosen row (Phase 5 "Later").
- [ ] Content only: the examples backlog below, one module at a time (Sonnet subagents, per CLAUDE.md).
- [ ] Housekeeping: tests for the teaching engine's MySQL rules (Phase 2 "Later"); the upsert tests in
      `teach.test.ts` cover part of it, so first list what is still untested.

## Additional examples (backlog)

_(Ideas for second/third examples inside existing modules go here.)_

- `null/what-is-null`: `born_year` of author 8 (`WHERE born_year < 1980` vs `NOT …`); employees.manager_id.
- `null/is-null`: books without a category (`category_id IS NULL`), the owner without a manager.
- `null/coalesce`: `COALESCE(price, 0) * stock` as its own step-through; NULL in `||` as a StepPlayer
  (needs a per-dialect StepPlayer query, since `||` is OR in MySQL).
- `subqueries/with-ctes`: a CTE used twice (per_customer joined and in a MAX subquery); WITH RECURSIVE
  (needs teaching-engine support).
- `subqueries/correlated-exists`: the most expensive book per category as its own step-through.
- `changing-data/insert`: inserting a whole order (orders + order_items) step by step.
- `changing-data/upsert`: a counter upsert (`stock = books.stock + excluded.stock`) as its own step-through, with RETURNING; DO UPDATE … WHERE as a step-through (the 'keep' outcome).
- `changing-data/update`: SET with CASE (`price = CASE WHEN stock = 0 THEN price * 0.8 ELSE price END`); the subquery-in-SET
  version of the delivery as its own step-through.
- `changing-data/delete`: deleting duplicates (keep the lowest id); NOT EXISTS version as its own step-through.
- `creating-tables/create-table`: a table with NUMERIC(p, s) and BOOLEAN columns as a step-through; DROP TABLE as its own step-through; CREATE TABLE … AS SELECT.
- `creating-tables/constraints`: a refused INSERT shown in the step view (an error step per rule); a CHECK across two columns; UNIQUE with NULLs per dialect.
- `creating-tables/foreign-keys`: ON DELETE SET NULL as its own step-through (shows the struck-through old reference); a two-level cascade (authors → books → reviews); a composite foreign key.
- `creating-tables/alter-table`: ALTER COLUMN … TYPE / MODIFY as a step-through (values converted, PostgreSQL's USING); ADD CONSTRAINT as a step-through, and one that fails on an existing row; DROP COLUMN as its own step-through; adding a column and filling it with UPDATE in one script; the copy-the-table workaround for SQLite.
- `modelling/relationships`: a one-to-many diagram with the `categories` → `books` key; a many-to-many with a payload on the junction table (book_tags with `added_on`); a self-referencing many-to-many (friends); a one-to-one step-through with `book_details`.
- `modelling/redundancy`: the delete anomaly as its own step-through (DELETE FROM sales_flat WHERE order_id = 2); the fix as a step-through of `INSERT … SELECT DISTINCT`; spotting redundancy in `order_items.unit_price` vs `books.price` (a deliberate copy, and why).
- `modelling/normal-forms`: BCNF with a composite-key example; a repeating column group (`author1, author2`) turned into rows; denormalising on purpose for reporting (a summary table kept in step); the `cities` split done in place with ALTER TABLE.
- `indexes/how-indexes-work`: write cost measured with a race (INSERT 10k rows with 0, 1 and 3 indexes); a UNIQUE index refusing a duplicate.
- `indexes/explain`: EXPLAIN ANALYZE as its own panel (estimated vs actual rows); a plan with a Sort / USE TEMP B-TREE step and how an index removes it.
- `indexes/choosing-indexes`: `LIKE 'mia%'` uses an index in PostgreSQL but not in SQLite (case-insensitive LIKE); covering indexes (PostgreSQL INCLUDE, Index Only Scan); a partial index (`WHERE status = 'pending'`).
- `transactions/begin-commit-rollback`: a transfer between two rows (gift card balance) as a second example; what a crash before COMMIT leaves (nothing), shown as a lesson step.
- `transactions/errors-and-savepoints`: a savepoint per item in a long order (retry one item); RELEASE SAVEPOINT as its own panel; MySQL's implicit commit by DDL as a lesson step.
- `transactions/two-sessions`: a REPEATABLE READ scenario (MySQL's default: B keeps seeing the old value after A commits); a deadlock (A locks book 7 then 12, B the other way round); SELECT … FOR UPDATE as a fourth scenario.
