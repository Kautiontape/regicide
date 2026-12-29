<script lang="ts">
	import type { Card as CardType } from '#lib/engine/index.js';
	import Card from './Card.svelte';
	import Dialog from './Dialog.svelte';

	interface Props {
		kind: 'tavern' | 'discard';
		cards: CardType[];
		onclose: () => void;
	}

	let { kind, cards, onclose }: Props = $props();

	const SUIT_ORDER = { hearts: 0, clubs: 1, diamonds: 2, spades: 3 } as const;
	const display = $derived(
		kind === 'discard'
			? [...cards].reverse() // most recent first
			: // The real draw order stays secret, so sort by suit then value.
				[...cards].sort((a, b) => SUIT_ORDER[a.suit!] - SUIT_ORDER[b.suit!] || a.value - b.value)
	);
	const title = $derived(
		`${kind === 'tavern' ? 'Tavern' : 'Discard'}, ${cards.length} card${cards.length === 1 ? '' : 's'}`
	);
</script>

<!-- The pile, spread out on the table. -->
<Dialog {title} bare {onclose}>
	<p class="slip label">
		<b>{title}</b>{#if cards.length > 1}<br />{kind === 'tavern' ? 'Not in draw order' : 'Most recent first'}{/if}
	</p>
	<div class="spread" inert>
		{#each display as c (c.id)}<div><Card card={c} /></div>{/each}
	</div>
</Dialog>

<style>
	.label {
		width: max-content;
		margin: 0 auto 1.1rem;
		padding: 0.45rem 1.1rem;
		text-align: center;
		rotate: -1deg;
	}
	.spread {
		--cw: 3.25rem;
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.45rem;
		max-width: 46rem;
	}
	@media (min-width: 64rem) {
		.spread {
			--cw: 4.25rem;
			gap: 0.6rem;
		}
	}
	/* Put down by hand. */
	.spread > div:nth-child(3n) {
		rotate: 1.6deg;
	}
	.spread > div:nth-child(3n + 1) {
		rotate: -1.3deg;
	}
</style>
