<!--
	Entity-relationship diagram of a set of tables (default: the bookshop). Boxes list the columns
	(primary keys marked "PK", foreign keys "FK"); arrows run from each foreign key to
	the column it references. Tables are buttons: selecting one highlights it and its relationships.
-->
<script lang="ts">
	import { currentLang } from '#lib/i18n/index.ts';
	import { bookshop, type TableDef } from '#lib/sql/dataset/index.ts';

	interface Props {
		tables?: TableDef[];
		/** Top-left corner of each table box. Defaults to a layout for the bookshop. */
		layout?: Record<string, { x: number; y: number }>;
		selected?: string | null;
		/** Accessible name of the diagram. */
		label: string;
	}
	let {
		tables = bookshop,
		layout = {
			authors: { x: 10, y: 10 },
			categories: { x: 10, y: 190 },
			books: { x: 230, y: 10 },
			employees: { x: 230, y: 210 },
			order_items: { x: 450, y: 10 },
			orders: { x: 670, y: 10 },
			customers: { x: 670, y: 170 }
		},
		selected = $bindable(null),
		label
	}: Props = $props();

	const lang = $derived(currentLang());
	const W = 175;
	const HEAD = 26;
	const ROW = 19;

	const boxes = $derived(
		tables.map((t, i) => {
			const pos = layout[t.name] ?? { x: 10 + (i % 4) * 220, y: 10 + Math.floor(i / 4) * 200 };
			return { table: t, ...pos, h: HEAD + t.columns.length * ROW + 6 };
		})
	);
	const size = $derived({
		w: Math.max(...boxes.map((b) => b.x + W)) + 30,
		h: Math.max(...boxes.map((b) => b.y + b.h)) + 10
	});

	const rowY = (b: { y: number }, col: number) => b.y + HEAD + col * ROW + ROW / 2 + 2;

	interface Link {
		from: string;
		to: string;
		d: string;
		key: string;
	}
	const links: Link[] = $derived(
		boxes.flatMap((b) =>
			b.table.columns.flatMap((c, ci) => {
				if (!c.references) return [];
				const [toTable, toCol] = c.references.split('.');
				const target = boxes.find((x) => x.table.name === toTable);
				if (!target) return [];
				const ti = target.table.columns.findIndex((x) => x.name === toCol);
				const y1 = rowY(b, ci);
				const y2 = rowY(target, ti);
				let d: string;
				if (target === b) {
					// Self-reference: a loop on the right edge.
					const x = b.x + W;
					d = `M${x},${y1} C${x + 40},${y1} ${x + 40},${y2} ${x},${y2}`;
				} else {
					const right = target.x > b.x;
					const x1 = right ? b.x + W : b.x;
					const x2 = right ? target.x : target.x + W;
					const bend = Math.max(30, Math.abs(x2 - x1) / 2);
					const sameColumn = target.x === b.x;
					d = sameColumn
						? `M${b.x},${y1} C${b.x - 40},${y1} ${b.x - 40},${y2} ${b.x},${y2}`
						: `M${x1},${y1} C${x1 + (right ? bend : -bend)},${y1} ${x2 + (right ? -bend : bend)},${y2} ${x2},${y2}`;
				}
				return [{ from: b.table.name, to: toTable, d, key: `${b.table.name}.${c.name}` }];
			})
		)
	);

	const isRelated = (name: string) =>
		selected !== null &&
		(name === selected ||
			links.some(
				(l) => (l.from === selected && l.to === name) || (l.to === selected && l.from === name)
			));

	function toggle(name: string) {
		selected = selected === name ? null : name;
	}
</script>

<div class="scroll">
	<svg
		viewBox="0 0 {size.w} {size.h}"
		role="group"
		aria-label={label}
		style:min-width="{size.w * 0.75}px"
	>
		<defs>
			<marker
				id="schema-arrow"
				viewBox="0 0 10 10"
				refX="9"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0,0 L10,5 L0,10 z" class="arrowhead" />
			</marker>
		</defs>
		{#each links as l (l.key)}
			<path
				class="link"
				class:hot={selected !== null && (l.from === selected || l.to === selected)}
				class:dim={selected !== null && l.from !== selected && l.to !== selected}
				d={l.d}
				marker-end="url(#schema-arrow)"
			/>
		{/each}
		{#each boxes as b (b.table.name)}
			{@const t = b.table}
			<g
				class="table"
				class:selected={selected === t.name}
				class:dim={selected !== null && !isRelated(t.name)}
				role="button"
				tabindex="0"
				aria-pressed={selected === t.name}
				aria-label="{t.name}: {t.description[lang]}"
				onclick={() => toggle(t.name)}
				onkeydown={(e) => {
					if (e.key === 'Enter' || e.key === ' ') {
						e.preventDefault();
						toggle(t.name);
					}
				}}
			>
				<rect class="box" x={b.x} y={b.y} width={W} height={b.h} rx="7" />
				<path
					class="head"
					d="M{b.x},{b.y + 7} a7,7 0 0 1 7,-7 h{W - 14} a7,7 0 0 1 7,7 v{HEAD - 7} h{-W} z"
				/>
				<text class="title" x={b.x + 10} y={b.y + 18}>{t.name}</text>
				{#each t.columns as c, ci (c.name)}
					{@const y = rowY(b, ci)}
					{@const pk = t.primaryKey.includes(c.name)}
					<text class="col" class:pk x={b.x + 10} {y} dominant-baseline="middle">{c.name}</text>
					{#if pk || c.references}
						<text
							class="key"
							class:fk={!pk}
							x={b.x + W - 8}
							{y}
							dominant-baseline="middle"
							text-anchor="end"
						>
							{pk && c.references ? 'PK FK' : pk ? 'PK' : 'FK'}
						</text>
					{/if}
				{/each}
			</g>
		{/each}
	</svg>
</div>

<style>
	.scroll {
		overflow-x: auto;
	}
	svg {
		display: block;
		width: 100%;
		height: auto;
		font-family: var(--mono);
	}
	.box {
		fill: var(--surface);
		stroke: var(--border);
		stroke-width: 1.5;
	}
	.head {
		fill: var(--surface-2);
	}
	.title {
		font: 700 13px var(--mono);
		fill: var(--ink);
	}
	.col {
		font-size: 12px;
		fill: var(--ink);
	}
	.col.pk {
		font-weight: 700;
	}
	.key {
		font: 700 10px var(--font);
		fill: var(--series-1-ink);
	}
	.key.fk {
		fill: var(--series-2-ink);
	}
	.link {
		fill: none;
		stroke: var(--ink-2);
		stroke-width: 1.4;
	}
	.arrowhead {
		/* Takes the colour of the line that uses it (highlighted links get a highlighted head). */
		fill: context-stroke;
	}
	.link.hot {
		stroke: var(--accent);
		stroke-width: 2.4;
	}
	.table {
		cursor: pointer;
		outline: none;
	}
	.table:focus-visible .box,
	.table:hover .box {
		stroke: var(--accent);
	}
	.table.selected .box {
		stroke: var(--accent);
		stroke-width: 3;
	}
	.dim {
		opacity: 0.35;
	}
	@media (prefers-reduced-motion: no-preference) {
		.link,
		.table {
			transition: opacity 0.25s;
		}
	}
</style>
