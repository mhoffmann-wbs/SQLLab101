// Mission progress (the goals you have reached), persisted in localStorage. Call `progress.load()`
// once on the client before reading it (pages do it in onMount; prerendering sees no progress).
const KEY = 'sql-missions';
let done = $state<Record<string, string[]>>({});

function save() {
	try {
		localStorage.setItem(KEY, JSON.stringify(done));
	} catch {
		// Storage can be unavailable (private mode); progress still holds for this page view.
	}
}

export const progress = {
	load() {
		try {
			const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}');
			if (stored && typeof stored === 'object') done = stored;
		} catch {
			// Unreadable entry: start fresh.
		}
	},
	goals(mission: string): string[] {
		return done[mission] ?? [];
	},
	isComplete(mission: { id: string; goals: { id: string }[] }): boolean {
		const reached = done[mission.id] ?? [];
		return mission.goals.every((g) => reached.includes(g.id));
	},
	reach(mission: string, goals: string[]) {
		const current = done[mission] ?? [];
		const added = goals.filter((g) => !current.includes(g));
		if (!added.length) return;
		done = { ...done, [mission]: [...current, ...added] };
		save();
	},
	restart(mission: string) {
		done = Object.fromEntries(Object.entries(done).filter(([id]) => id !== mission));
		save();
	}
};
