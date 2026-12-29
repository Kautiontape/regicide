<script lang="ts">
	import { dailyNumber } from '#lib/daily.js';
	import { describeRun, formatDuration, tierFor, type GameRecord } from '#lib/history.js';
	import Crown from './Crown.svelte';
	import Heading from './Heading.svelte';

	interface Props {
		record: GameRecord;
		/** Past runs say when they were played. */
		dated?: boolean;
	}
	let { record, dated = false }: Props = $props();

	const TOTAL_ROYALS = 12;
	const DATE = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
	const JESTERS = ['no Jesters used', 'one Jester used', 'two Jesters used'];

	const won = $derived(record.outcome === 'won');
	const heading = $derived(won ? 'victory' : record.lossReason === 'conceded' ? 'conceded' : 'defeated');
	const tier = $derived(tierFor(record));

	const top = $derived(
		[
			dated ? DATE.format(record.completedAt) : '',
			record.mode === 'daily' && record.dailyDate ? `Daily ${dailyNumber(record.dailyDate)}` : '',
			record.attemptCount > 1 ? `attempt ${record.attemptCount}` : '',
			record.tutorial ? 'with the tutorial' : ''
		].filter(Boolean)
	);
	const tally = $derived([
		['Damage dealt', record.damageDealt],
		['Damage taken', record.damageTaken],
		['Exact kills', record.exactKills],
		['♥ Healed', record.healed],
		['♦ Drawn', record.drawn],
		['♠ Shield', record.shielded]
	] as const);
</script>

<!-- The score sheet: filled in when a run ends, and pulled out again from past runs. -->
<div class="sheet score">
	{#if top.length > 0}<p class="faint">{top.join(', ')}</p>{/if}
	<h2 class={{ lost: heading === 'defeated' }}><Heading kind={heading} /></h2>
	<p>
		{#if heading === 'defeated'}<b>{describeRun(record)}</b><br />{/if}
		{won ? `${record.turns} turns` : `Turn ${record.turns}`}, {formatDuration(record.elapsedMs)}{#if won}, {JESTERS[
				record.jestersUsed
			]}{/if}
	</p>

	{#if tier}
		<div class="seal {tier}"><span aria-hidden="true">★</span><b>{tier}</b></div>
	{/if}

	<div class="crowns" aria-hidden="true">
		{#each { length: TOTAL_ROYALS }, i (i)}
			<span class={{ untaken: i >= record.royalsDefeated }}><Crown /></span>
		{/each}
	</div>
	<p>{record.royalsDefeated} of {TOTAL_ROYALS} crowns taken</p>

	<dl>
		{#each tally as [name, n] (name)}
			<div><dt>{name}</dt><dd>{n}</dd></div>
		{/each}
	</dl>
</div>

<style>
	.score {
		position: relative;
		/* Everything on it grows with its text. */
		--heading: 2.4em;
		font-size: var(--sheet-text, 0.875rem);
		width: 24em;
		max-width: 100%;
		margin-inline: auto;
		line-height: 1.35;
	}
	h2 {
		margin: 0.15rem 0 0.5rem;
	}
	.lost {
		color: #b3283a;
	}
	.faint {
		color: rgb(31 41 55 / 0.75);
	}
	.crowns {
		display: grid;
		grid-template-columns: repeat(12, 1fr);
		gap: 0.2rem;
		margin: 1em 0 0.4em;
	}
	/* A crown nobody took is only a mark on the paper. */
	.untaken {
		filter: grayscale(1);
		opacity: 0.22;
	}
	dl {
		display: grid;
		grid-template-columns: 1fr 1fr;
		column-gap: 1.1rem;
		margin-top: 0.8em;
	}
	dl > div {
		display: flex;
		justify-content: space-between;
		padding: 0.22em 0;
		border-top: 1px solid rgb(31 41 55 / 0.18);
	}
	dd {
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	/* Pressed into the corner of a winning sheet. */
	.seal {
		position: absolute;
		top: -0.9rem;
		right: 0;
		width: 5.6em;
		height: 5.6em;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		rotate: 11deg;
		font-size: 0.93em;
		line-height: 1.1;
		text-transform: capitalize;
		box-shadow:
			0 3px 8px rgb(0 0 0 / 0.4),
			inset 0 0 0 4px rgb(255 255 255 / 0.35);
	}
	.seal span {
		font-size: 1.5em;
	}
	.gold {
		background: #f5b82e;
		color: #3d2600;
	}
	.silver {
		background: #c3cbd3;
		color: #1f2937;
	}
	.bronze {
		background: #cd8650;
		color: #2c1303;
	}
</style>
