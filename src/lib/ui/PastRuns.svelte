<script lang="ts">
	import { dailyNumber } from '#lib/daily.js';
	import { describeRun, type GameRecord } from '#lib/history.js';
	import Crown from './Crown.svelte';
	import Dialog from './Dialog.svelte';
	import RoyalFace from './RoyalFace.svelte';
	import RunSheet from './RunSheet.svelte';
	import ShareButton from './ShareButton.svelte';

	interface Props {
		/** Oldest first, as saved. */
		history: GameRecord[];
	}
	let { history }: Props = $props();

	const SHOWN = 14;
	const SUIT_GLYPH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;
	const SHORT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

	const newestFirst = $derived([...history].reverse());
	const splay = $derived(newestFirst.slice(0, SHOWN));

	let open = $state<number | null>(null);
	const run = $derived(open === null ? null : newestFirst[open]);

	const dailyLabel = (r: GameRecord) =>
		r.mode === 'daily' && r.dailyDate ? `Daily ${dailyNumber(r.dailyDate)}` : null;
	/** Runs saved before the last royal was kept still say how far they got: Jacks, Queens, Kings. */
	const rankReached = (r: GameRecord) =>
		r.lastRoyal?.rank ?? (r.royalsDefeated < 4 ? 'J' : r.royalsDefeated < 8 ? 'Q' : 'K');
	const enemyTag = (r: GameRecord) =>
		r.lastRoyal ? `${r.lastRoyal.rank}${SUIT_GLYPH[r.lastRoyal.suit]}` : undefined;
</script>

{#snippet face(r: GameRecord)}
	{#if r.outcome === 'won'}
		<!-- A win kept the crown, so that's what the card shows. -->
		<span class="won"><span class="block w-3/5"><Crown /></span></span>
	{:else}
		<RoyalFace rank={rankReached(r)} suit={r.lastRoyal?.suit} />
	{/if}
{/snippet}

<div class="splay" role="group" aria-label="Past runs" style="--n: {splay.length}">
	{#each splay as r, i (r.startedAt)}
		<button
			type="button"
			class="run"
			style="--i: {i}"
			onclick={() => (open = i)}
			aria-label="{SHORT.format(r.completedAt)}{dailyLabel(r) ? `, ${dailyLabel(r)}` : ''}: {describeRun(r)}, {r.royalsDefeated} crowns taken"
		>
			<span class="lift">{@render face(r)}</span>
			<span class="slip caption" aria-hidden="true">
				<b>{describeRun(r)}</b><br />{SHORT.format(r.completedAt)}{dailyLabel(r) ? `, ${dailyLabel(r)}` : ''}
			</span>
		</button>
	{/each}
</div>

{#if run && open !== null}
	<Dialog title={describeRun(run)} bare onclose={() => (open = null)}>
		<div class="pulled">
			<div class="card">{@render face(run)}</div>
			<RunSheet record={run} dated />
		</div>
		{#snippet actions()}
			<!-- Newest first, so "older" goes up the list. -->
			<button type="button" class="btn btn-quiet" disabled={open === newestFirst.length - 1} onclick={() => open !== null && open++}>← Older</button>
			<button type="button" class="btn btn-quiet" disabled={open === 0} onclick={() => open !== null && open--}>Newer →</button>
			<ShareButton record={run} lastEnemy={enemyTag(run)} />
		{/snippet}
	</Dialog>
{/if}

<style>
	/* The card you picked, and its score sheet. */
	.pulled {
		--cw: clamp(4.5rem, 13dvh, 6rem);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1rem;
	}
	.pulled .card {
		rotate: -4deg;
	}
	@media (min-aspect-ratio: 1 / 1) {
		.pulled {
			--cw: clamp(6rem, 20dvh, 9rem);
			flex-direction: row;
			gap: 2rem;
		}
	}
	.splay {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		justify-content: center;
		/* Most of each card sits below the edge of the table. */
		height: calc(var(--cw) * 0.95);
		pointer-events: none;
	}
	.run {
		--mid: calc((var(--n) - 1) / 2);
		--off: calc(var(--i) - var(--mid));
		position: relative;
		flex: 0 1 calc(var(--cw) * 0.62);
		min-width: 0;
		height: calc(var(--cw) * 1.5);
		pointer-events: auto;
		/* Fanned: turned a little, and lower towards the ends. */
		rotate: calc(var(--off) * 2.2deg);
		translate: 0 calc(var(--off) * var(--off) * 0.45px);
	}
	.run:last-child {
		flex: 0 0 var(--cw);
	}
	.lift {
		display: block;
		transition: transform 0.14s;
	}
	.won {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		border-radius: calc(var(--cw) * 0.08);
		border: max(2px, calc(var(--cw) * 0.04)) solid #f59e0b;
		background: var(--color-paper);
		box-shadow: 0 5px 16px rgb(0 0 0 / 0.45);
	}
	.caption {
		position: absolute;
		z-index: 10;
		bottom: calc(100% + var(--cw) * 0.42);
		left: calc(var(--cw) / 2);
		width: max-content;
		max-width: 13rem;
		padding: 0.35rem 0.7rem;
		font-size: 0.8125rem;
		line-height: 1.3;
		rotate: calc(var(--off) * -2.2deg);
		transform: translateX(-50%);
		opacity: 0;
		pointer-events: none;
	}
	.run:focus-visible {
		outline: none;
	}
	.run:focus-visible .lift {
		transform: translateY(calc(var(--cw) * -0.4));
		outline: 3px solid #fcd34d;
	}
	.run:focus-visible .caption {
		opacity: 1;
	}
	@media (hover: hover) {
		.run:hover {
			z-index: 5;
		}
		.run:hover .lift {
			transform: translateY(calc(var(--cw) * -0.4));
		}
		.run:hover .caption {
			opacity: 1;
		}
	}
</style>
