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
</script>

<Dialog title="{kind === 'tavern' ? 'Tavern' : 'Discard'}, {cards.length} cards" {onclose} wide>
	{#if cards.length === 0}
		<p class="py-6 text-center text-felt-text">Nothing here yet.</p>
	{:else}
		<p class="mb-3 text-felt-text">
			{kind === 'tavern' ? 'Not in draw order.' : 'Most recent first.'}
		</p>
		<div class="flex flex-wrap gap-1.5 pb-1" style="--cw: 3.25rem" inert>
			{#each display as c (c.id)}<Card card={c} />{/each}
		</div>
	{/if}
</Dialog>
