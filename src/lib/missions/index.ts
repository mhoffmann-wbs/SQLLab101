// All missions in play order (chapter order, then the order in each chapter file).
import { chapters } from '#lib/modules/chapters.ts';
import aggregation from './aggregation.ts';
import changingData from './changing-data.ts';
import creatingTables from './creating-tables.ts';
import filtering from './filtering.ts';
import functions from './functions.ts';
import indexes from './indexes.ts';
import joins from './joins.ts';
import modelling from './modelling.ts';
import nullMissions from './null.ts';
import select from './select.ts';
import setOperations from './set-operations.ts';
import subqueries from './subqueries.ts';
import tables from './tables.ts';
import transactions from './transactions.ts';
import windowFunctions from './window-functions.ts';
import type { Mission } from './types.ts';

export type { Goal, Mission } from './types.ts';

const all = [
	...tables,
	...select,
	...filtering,
	...nullMissions,
	...functions,
	...aggregation,
	...joins,
	...subqueries,
	...setOperations,
	...windowFunctions,
	...changingData,
	...creatingTables,
	...modelling,
	...indexes,
	...transactions
];

export const missions: Mission[] = chapters.flatMap((c) => all.filter((m) => m.chapter === c.id));

export function getMission(id: string): Mission | undefined {
	return missions.find((m) => m.id === id);
}

export function missionsOf(chapter: string): Mission[] {
	return missions.filter((m) => m.chapter === chapter);
}
