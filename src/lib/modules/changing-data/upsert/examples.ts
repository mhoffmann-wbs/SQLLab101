// No step-through here: the teaching engine can't show ON CONFLICT yet. The module runs its upsert
// queries in SQL panels instead, so there is nothing for crosscheck.test.ts to compare.
export default {} satisfies Record<string, string>;
