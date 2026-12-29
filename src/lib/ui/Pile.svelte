<script lang="ts">
	import type { Card as CardType } from '#lib/engine/index.js';
	import Card from './Card.svelte';

	interface Props {
		kind: 'tavern' | 'discard';
		cards: CardType[];
		/** Size after the selected play, when it would change. */
		after?: number | null;
		onclick: () => void;
	}
	let { kind, cards, after = null, onclick }: Props = $props();

	const label = $derived(kind === 'tavern' ? 'Tavern' : 'Discard');
	const top = $derived(cards.at(-1));
	const layers = $derived(Math.min(3, Math.ceil(cards.length / 8)));
</script>

<button type="button" class="pile" {onclick} aria-label="Look through the {label.toLowerCase()}, {cards.length} cards">
	<span class={['stack', { carried: kind === 'tavern' }]}>
		{#if cards.length === 0}
			<span class="empty"></span>
		{:else if kind === 'tavern'}
			{#each { length: layers }, i (i)}
				<span class="card-back" style="translate: {(layers - 1 - i) * -2}px {(layers - 1 - i) * 2}px"></span>
			{/each}
		{:else if top}
			{#if cards.length > 1}<span class="under"></span>{/if}
			<span class="top" inert><Card card={top} /></span>
		{/if}
	</span>
	<span class="text-xs leading-tight text-center text-felt-text tabular-nums">
		<b class="text-base text-white">{cards.length}{#if after !== null && after !== cards.length}{' '}→ {after}{/if}</b><br />{label}
	</span>
</button>

<style>
	.pile {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.35rem;
		min-width: 4rem;
	}
	.stack {
		position: relative;
		display: block;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		transition: translate 0.12s;
	}
	.stack.carried {
		view-transition-name: tavern;
	}
	.stack > * {
		position: absolute;
		inset: 0;
	}
	.under {
		background: #d8dcd9;
		border-radius: calc(var(--cw) * 0.12);
		rotate: -7deg;
	}
	.top {
		rotate: 3deg;
	}
	.empty {
		border: 2px dashed rgb(255 255 255 / 0.25);
		border-radius: calc(var(--cw) * 0.12);
	}
	@media (hover: hover) {
		.pile:hover .stack {
			translate: 0 -3px;
		}
	}
</style>
