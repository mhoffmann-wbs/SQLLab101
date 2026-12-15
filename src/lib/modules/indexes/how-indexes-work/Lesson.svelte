<!--
	A B-tree index on books.price, small enough to see whole: a root node above four leaves of four
	entries. Pick a price and = or >=: the lookup goes root → leaf (→ next leaves for >=) → table rows,
	and the counts compare it with a full scan. Below, a slider scales the table up to a billion rows.
	The entries come from the bookshop data; NULL sits where the selected dialect's index keeps it.
-->
<script lang="ts">
	import SegmentedControl from '#lib/ui/SegmentedControl.svelte';
	import Slider from '#lib/ui/Slider.svelte';
	import { currentLang } from '#lib/i18n/index.ts';
	import { dialect } from '#lib/sql/dialect.svelte.ts';
	import { bookshop } from '#lib/sql/dataset/index.ts';

	const text = {
		en: {
			op: 'Condition',
			value: 'Price',
			root: 'Root',
			leaf: 'Leaf',
			table: 'Table books',
			label: 'A B-tree index on books.price: one root node and four leaves.',
			goRoot: (t: string, why: string, n: number) =>
				`Root: ${t} ${why}, so the entries are in leaf ${n}.`,
			below: (s: string) => `is below ${s}`,
			between: (a: string, b: string) => `is at least ${a} and below ${b}`,
			above: (s: string) => `is at least ${s}`,
			found: (n: number, t: string, id: number) =>
				`Leaf ${n}: ${t} is there and points to row id ${id}.`,
			missing: (n: number, t: string) =>
				`Leaf ${n}: ${t} is not there, so no book has this price. Done.`,
			walk: (n: number, t: string, k: number, leaves: number) =>
				`Leaf ${n}: start at the first entry from ${t} and walk right along the leaves: ${k} ${k === 1 ? 'entry' : 'entries'} in ${leaves} ${leaves === 1 ? 'leaf' : 'leaves'}. NULL is not ≥ anything, so it stops there.`,
			fetch: (k: number) =>
				k === 1 ? 'Fetch that one row from the table.' : `Fetch those ${k} rows from the table.`,
			scan: 'Full scan',
			scanCount: (n: number) => `${n} rows read and checked`,
			index: 'With the index',
			indexCount: (nodes: number, rows: number) =>
				`${nodes} index ${nodes === 1 ? 'node' : 'nodes'} + ${rows} ${rows === 1 ? 'row' : 'rows'} read`,
			scale: 'Rows in the table',
			bigScan: 'Full scan reads',
			bigIndex: 'Index lookup reads',
			rows: 'rows',
			nodes: (n: number) => `${n} ${n === 1 ? 'node' : 'nodes'} + the matching rows`,
			fanout:
				'A real index node fills one page of the database file (8 KB in PostgreSQL, 4 KB in SQLite, 16 KB in MySQL) and holds a few hundred entries. Here each node holds 300, so every extra level multiplies the reach by 300.'
		},
		de: {
			op: 'Bedingung',
			value: 'Preis',
			root: 'Wurzel',
			leaf: 'Blatt',
			table: 'Tabelle books',
			label: 'Ein B-Baum-Index auf books.price: ein Wurzelknoten und vier Blätter.',
			goRoot: (t: string, why: string, n: number) =>
				`Wurzel: ${t} ${why}, also stehen die Einträge in Blatt ${n}.`,
			below: (s: string) => `ist kleiner als ${s}`,
			between: (a: string, b: string) => `ist mindestens ${a} und kleiner als ${b}`,
			above: (s: string) => `ist mindestens ${s}`,
			found: (n: number, t: string, id: number) =>
				`Blatt ${n}: ${t} steht dort und zeigt auf die Zeile mit id ${id}.`,
			missing: (n: number, t: string) =>
				`Blatt ${n}: ${t} steht nicht dort, also hat kein Buch diesen Preis. Fertig.`,
			walk: (n: number, t: string, k: number, leaves: number) =>
				`Blatt ${n}: beim ersten Eintrag ab ${t} beginnen und die Blätter nach rechts entlanglaufen: ${k} ${k === 1 ? 'Eintrag' : 'Einträge'} in ${leaves} ${leaves === 1 ? 'Blatt' : 'Blättern'}. NULL ist nicht ≥ irgendetwas, dort ist Schluss.`,
			fetch: (k: number) =>
				k === 1
					? 'Diese eine Zeile aus der Tabelle holen.'
					: `Diese ${k} Zeilen aus der Tabelle holen.`,
			scan: 'Full Scan',
			scanCount: (n: number) => `${n} Zeilen gelesen und geprüft`,
			index: 'Mit dem Index',
			indexCount: (nodes: number, rows: number) =>
				`${nodes} Indexknoten + ${rows} ${rows === 1 ? 'Zeile' : 'Zeilen'} gelesen`,
			scale: 'Zeilen in der Tabelle',
			bigScan: 'Ein Full Scan liest',
			bigIndex: 'Eine Index-Suche liest',
			rows: 'Zeilen',
			nodes: (n: number) => `${n} Knoten + die passenden Zeilen`,
			fanout:
				'Ein echter Indexknoten füllt eine Seite der Datenbankdatei (8 KB in PostgreSQL, 4 KB in SQLite, 16 KB in MySQL) und hält einige hundert Einträge. Hier hält jeder Knoten 300, jede weitere Ebene vervielfacht die Reichweite also um 300.'
		}
	};
	const lang = $derived(currentLang());
	const s = $derived(text[lang]);

	type Entry = { price: number | null; id: number; title: string };
	const books = bookshop.find((t) => t.name === 'books')!;
	const all: Entry[] = books.rows.map((r) => ({
		id: r[0] as number,
		title: r[1] as string,
		price: r[5] as number | null
	}));
	const priced = all.filter((e) => e.price !== null).sort((a, b) => a.price! - b.price!);
	const nulls = all.filter((e) => e.price === null);

	// PostgreSQL keeps NULL after the largest value in an ascending index; SQLite and MySQL before
	// the smallest.
	const nullsFirst = $derived(dialect.current !== 'postgres');
	const entries = $derived(nullsFirst ? [...nulls, ...priced] : [...priced, ...nulls]);
	const PER_LEAF = 4;
	const leaves = $derived(
		Array.from({ length: Math.ceil(entries.length / PER_LEAF) }, (_, i) =>
			entries.slice(i * PER_LEAF, (i + 1) * PER_LEAF)
		)
	);
	/** The root's keys: the first entry of every leaf but the first. */
	const separators = $derived(leaves.slice(1).map((l) => l[0].price!));

	const fmt = (v: number | null) => (v === null ? 'NULL' : v.toFixed(2));

	let op = $state<'=' | '>='>('=');
	let target = $state(13.5);
	const choices = [...priced.map((e) => e.price!), 20].sort((a, b) => a - b);

	/** Which leaf the root sends a lookup for `target` to (0-based), and which keys decided it. */
	const leafIndex = $derived.by(() => {
		let i = 0;
		while (i < separators.length && target >= separators[i]) i++;
		return i;
	});
	const why = $derived(
		leafIndex === 0
			? s.below(fmt(separators[0]))
			: leafIndex === separators.length
				? s.above(fmt(separators[leafIndex - 1]))
				: s.between(fmt(separators[leafIndex - 1]), fmt(separators[leafIndex]))
	);
	const decidingKeys = $derived(new Set([leafIndex - 1, leafIndex]));

	const hits = $derived(
		entries.filter((e) => e.price !== null && (op === '=' ? e.price === target : e.price >= target))
	);
	const hitIds = $derived(new Set(hits.map((e) => e.id)));
	/** Leaves the lookup reads: the one the root picks, then (>=) every leaf the walk reaches. */
	const leavesRead = $derived.by(() => {
		if (op === '=') return [leafIndex];
		const last = leaves.findLastIndex((l) => l.some((e) => hitIds.has(e.id)));
		return Array.from(
			{ length: Math.max(last, leafIndex) - leafIndex + 1 },
			(_, i) => leafIndex + i
		);
	});

	const steps = $derived.by(() => {
		const t = `${op === '=' ? '' : '≥ '}${fmt(target)}`;
		const out = [s.goRoot(fmt(target), why, leafIndex + 1)];
		if (op === '=') {
			out.push(
				hits.length ? s.found(leafIndex + 1, fmt(target), hits[0].id) : s.missing(leafIndex + 1, t)
			);
		} else {
			out.push(s.walk(leafIndex + 1, fmt(target), hits.length, leavesRead.length));
		}
		if (hits.length) out.push(s.fetch(hits.length));
		return out;
	});

	let exponent = $state(6);
	const bigRows = $derived(10 ** exponent);
	const levels = $derived(Math.max(1, Math.ceil(Math.log(bigRows) / Math.log(300))));
	const num = (n: number) => n.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US');
</script>

<div class="panel lesson">
	<div class="controls">
		<SegmentedControl
			label={s.op}
			options={[
				{ value: '=', label: 'price =' },
				{ value: '>=', label: 'price >=' }
			]}
			bind:value={op}
		/>
		<label class="pick">
			<span>{s.value}</span>
			<select bind:value={target}>
				{#each choices as c (c)}<option value={c}>{fmt(c)}</option>{/each}
			</select>
		</label>
	</div>

	<figure class="tree" aria-label={s.label}>
		<div class="level">
			<div class="node root visited">
				<span class="name">{s.root}</span>
				<div class="keys">
					{#each separators as k, i (i)}
						<span class="key" class:decide={decidingKeys.has(i)}>{fmt(k)}</span>
					{/each}
				</div>
			</div>
		</div>
		<div class="leaves">
			{#each leaves as leaf, li (li)}
				<div class="node leaf" class:visited={leavesRead.includes(li)}>
					<span class="name">{s.leaf} {li + 1}</span>
					<ul>
						{#each leaf as e (e.id)}
							<li class:hit={hitIds.has(e.id)}>
								<span class="price">{fmt(e.price)}</span>
								<span class="arrow" aria-hidden="true">→</span>
								<span class="id">id {e.id}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/each}
		</div>
	</figure>

	<ol class="steps">
		{#each steps as step, i (i)}<li>{step}</li>{/each}
	</ol>
	{#if hits.length}
		<ul class="rows" aria-label={s.table}>
			{#each hits as e (e.id)}
				<li><span class="id">{e.id}</span> {e.title} <span class="price">{fmt(e.price)}</span></li>
			{/each}
		</ul>
	{/if}

	<div class="compare">
		<p><strong>{s.scan}:</strong> {s.scanCount(entries.length)}</p>
		<p><strong>{s.index}:</strong> {s.indexCount(1 + leavesRead.length, hits.length)}</p>
	</div>

	<hr />

	<Slider label={s.scale} bind:value={exponent} min={1} max={9} format={(e) => num(10 ** e)} />
	<div class="compare">
		<p><strong>{s.bigScan}:</strong> {num(bigRows)} {s.rows}</p>
		<p><strong>{s.bigIndex}:</strong> {s.nodes(levels)}</p>
	</div>
	<p class="note">{s.fanout}</p>
</div>

<style>
	.lesson {
		padding: 1rem;
		margin: 1.5rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem 1.25rem;
		align-items: center;
	}
	.pick {
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		font-weight: 600;
		font-size: 0.9rem;
	}
	select {
		font: 0.9rem var(--mono);
		padding: 0.25rem 0.4rem;
		border-radius: 6px;
		border: 1px solid var(--border);
		background: var(--surface);
		color: var(--ink);
	}
	.tree {
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.9rem;
	}
	.level {
		display: flex;
		justify-content: center;
	}
	.node {
		border: 1px solid var(--border);
		border-radius: 8px;
		padding: 0.35rem 0.5rem 0.45rem;
		background: var(--surface);
	}
	.node.visited {
		border-color: var(--accent);
		box-shadow: 0 0 0 1px var(--accent);
	}
	.name {
		display: block;
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--ink-2);
		margin-bottom: 0.25rem;
	}
	.keys {
		display: flex;
		gap: 0.3rem;
	}
	.key {
		font: 0.85rem var(--mono);
		padding: 0.15rem 0.45rem;
		border-radius: 4px;
		background: var(--surface-2);
	}
	.key.decide {
		background: color-mix(in srgb, var(--accent) 18%, transparent);
	}
	.leaves {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 8.5rem), 1fr));
		gap: 0.5rem;
	}
	.leaf ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.15rem;
	}
	.leaf li {
		display: flex;
		gap: 0.35rem;
		font: 0.82rem var(--mono);
		padding: 0.1rem 0.3rem;
		border-radius: 4px;
	}
	.leaf li.hit {
		background: color-mix(in srgb, var(--series-2) 22%, transparent);
		font-weight: 700;
	}
	.price {
		min-width: 3.2rem;
		text-align: right;
	}
	.arrow,
	.id {
		color: var(--ink-2);
	}
	.steps {
		margin: 0;
		padding-left: 1.3rem;
		display: grid;
		gap: 0.25rem;
	}
	.rows {
		list-style: none;
		margin: 0;
		padding: 0.4rem 0.6rem;
		border-left: 3px solid var(--series-2);
		background: color-mix(in srgb, var(--series-2) 8%, transparent);
		font-size: 0.9rem;
		display: grid;
		gap: 0.15rem;
	}
	.rows .id {
		font-family: var(--mono);
	}
	.rows .price {
		font-family: var(--mono);
		color: var(--ink-2);
		margin-left: 0.4rem;
	}
	.compare {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
		gap: 0.25rem 1rem;
	}
	.compare p,
	.note {
		margin: 0;
	}
	.note {
		color: var(--ink-2);
		font-size: 0.9rem;
	}
	hr {
		border: none;
		border-top: 1px solid var(--border);
		margin: 0.25rem 0;
	}
</style>
