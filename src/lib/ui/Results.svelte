<script lang="ts">
	import { loadDailyAttempt } from '#lib/daily.js';
	import type { GameState, Royal } from '#lib/engine/index.js';
	import { buildRecord } from '#lib/history.js';
	import Deck from './Deck.svelte';
	import PaperCrown from './PaperCrown.svelte';
	import RoyalFace from './RoyalFace.svelte';
	import RunSheet from './RunSheet.svelte';
	import ShareButton from './ShareButton.svelte';

	interface Props {
		state: GameState;
		onPlayAgain: () => void;
		onMenu: () => void;
	}
	let { state, onPlayAgain, onMenu }: Props = $props();

	const attempt = $derived(state.config.mode === 'daily' ? loadDailyAttempt() : null);
	const record = $derived(buildRecord(state, attempt?.attemptCount ?? 1));
	const won = $derived(record.outcome === 'won');

	// The royal that ended it. On a win it's the last one beaten, which is the last card moved:
	// onto the tavern for an exact kill, or onto the discard.
	const royal = $derived.by(() => {
		if (state.currentEnemy) return state.currentEnemy;
		const exact = /exact/i.test(state.log.findLast((e) => e.kind === 'defeat')?.text ?? '');
		return (exact ? state.tavernDeck : state.discardPile).at(-1) as Royal | undefined;
	});

	const shield = $derived(
		state.playedThisBattle.filter((c) => c.suit === 'spades').reduce((s, c) => s + c.value, 0)
	);
	const owed = $derived(Math.max(0, (state.currentEnemy?.attack ?? 0) - shield));
	const had = $derived(state.hand.reduce((s, c) => s + c.value, 0));

	const SUIT_GLYPH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;
	/** "Q♥", for the share text. */
	const enemyTag = $derived(
		record.lastRoyal ? `${record.lastRoyal.rank}${SUIT_GLYPH[record.lastRoyal.suit]}` : undefined
	);

	// Paper confetti. Fixed offsets, so it falls the same way every time.
	const PALETTE = ['#fbbf24', '#60a5fa', '#f87171', '#34d399', '#f5f5f5'];
	const confetti = Array.from({ length: 24 }, (_, i) => ({
		x: (i * 37) % 100,
		delay: ((i * 53) % 100) / 100,
		duration: 2.4 + ((i * 17) % 100) / 100,
		drift: ((i * 29) % 60) - 30,
		rot: (i * 23) % 360,
		color: PALETTE[i % PALETTE.length],
		size: 6 + (i % 4) * 2
	}));
</script>

<main class="results felt">
	{#if won}
		<div class="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
			{#each confetti as p, i (i)}
				<span
					class="confetti"
					style="left: {p.x}%; width: {p.size}px; height: {p.size *
						0.4}px; background: {p.color}; animation-delay: {p.delay}s; animation-duration: {p.duration}s; --drift: {p.drift}px; --rot: {p.rot}deg"
				></span>
			{/each}
		</div>
	{/if}

	{#if royal}
		<div class="end">
			<div class="royal"><RoyalFace rank={royal.rank as Royal['rank']} suit={royal.suit!} crowned={!won} /></div>
			{#if won}
				<div class="fallen"><PaperCrown part="back" /><div><PaperCrown part="front" /></div></div>
			{:else if record.lossReason === 'overwhelmed'}
				<p class="slip blow">
					Hits for <b class="text-red-700">{state.currentEnemy?.attack}</b>
					{#if shield > 0}<span class="text-blue-700">− {shield} shield</span> = <b class="text-red-700">{owed}</b>{/if}<br />
					<span class="big">You only had <b class="text-red-700">{had}</b></span>
				</p>
			{:else if record.lossReason === 'outOfCards'}
				<p class="slip blow">You had no cards left,<br />and no Jesters.</p>
			{/if}
		</div>
	{/if}

	<div class="paper dialog-in" role="status"><RunSheet {record} /></div>

	<div class="next">
		<div class="again"><Deck go first onclick={onPlayAgain}>Play again</Deck></div>
		<div class="others">
			<ShareButton {record} lastEnemy={enemyTag} />
			<button type="button" class="btn btn-quiet" onclick={onMenu}>Menu</button>
		</div>
	</div>
</main>

<style>
	/* The table after the last card: the royal that ended it, the score sheet, and the next deck. */
	.results {
		--rw: clamp(4.5rem, 13dvh, 9rem);
		position: relative;
		min-height: 100dvh;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: clamp(0.9rem, 3dvh, 2rem);
		overflow: clip;
	}
	.end {
		--cw: var(--rw);
		position: relative;
		padding-top: calc(var(--rw) * 0.32);
	}
	.royal {
		view-transition-name: royal;
	}
	/* Knocked off, and lying beside the card. */
	.fallen {
		position: absolute;
		width: 84%;
		right: -68%;
		bottom: 2%;
		rotate: 24deg;
		filter: drop-shadow(0 3px 4px rgb(0 0 0 / 0.4));
	}
	.fallen > div {
		position: absolute;
		inset: 0;
	}
	.end:has(.fallen) {
		padding-top: 0;
		rotate: -3deg;
	}
	.blow {
		position: absolute;
		left: 50%;
		bottom: -0.5rem;
		transform: translateX(-50%) rotate(-2deg);
		width: max-content;
		padding: 0.45rem 0.9rem;
		text-align: center;
		font-size: 0.8125rem;
		line-height: 1.4;
	}
	.big {
		font-size: 1.0625rem;
	}
	.paper {
		position: relative;
		display: flex;
		justify-content: center;
		width: 100%;
	}
	.next {
		display: flex;
		align-items: center;
		gap: 1.75rem;
	}
	.again {
		--cw: clamp(4.75rem, 13dvh, 9.5rem);
		--band: clamp(1rem, 2.4dvh, 1.5rem);
		view-transition-name: tavern;
	}
	.others {
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}

	/* Wide windows, and phones on their side: laid out across the table. */
	@media (min-aspect-ratio: 1 / 1) {
		.results {
			--rw: clamp(5rem, 22dvh, 13rem);
			flex-direction: row;
			gap: clamp(2rem, 6vw, 6.5rem);
		}
		.paper {
			--sheet-text: clamp(0.875rem, 2dvh, 1.3rem);
			width: calc(24 * var(--sheet-text));
			flex: none;
		}
		.blow {
			font-size: clamp(0.8125rem, 1.8dvh, 1.1rem);
		}
		.big {
			font-size: 1.3em;
		}
		.end:has(.fallen) {
			margin-right: calc(var(--rw) * 0.35);
		}
		.next {
			flex-direction: column;
			gap: 1.4rem;
		}
		.again {
			--cw: clamp(5.5rem, 20dvh, 11rem);
			--band: clamp(1rem, 3dvh, 1.75rem);
		}
	}
	@media (max-height: 30rem) and (min-aspect-ratio: 1 / 1) {
		.others {
			flex-direction: row;
		}
		.results {
			gap: 1.75rem;
		}
		.end:has(.fallen) {
			margin-right: calc(var(--rw) * 0.62);
		}
		/* The slip is wider than the card here. */
		.end:has(.blow) {
			margin-inline: 2.2rem;
		}
	}

	.confetti {
		position: absolute;
		top: 0;
		border-radius: 1px;
		opacity: 0;
		animation: confetti-fall linear infinite;
	}
	@keyframes confetti-fall {
		from {
			transform: translate3d(0, -10vh, 0);
			opacity: 0;
		}
		15% {
			opacity: 0.95;
		}
		100% {
			transform: translate3d(var(--drift), 110vh, 0) rotate(calc(var(--rot) + 360deg));
			opacity: 0;
		}
	}
</style>
