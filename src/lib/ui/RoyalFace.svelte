<script lang="ts">
	import type { Suit } from '#lib/engine/index.js';
	import Crown from './Crown.svelte';

	interface Props {
		rank: 'J' | 'Q' | 'K';
		/** Missing on runs saved before the last royal was kept. */
		suit?: Suit;
		crowned?: boolean;
	}
	let { rank, suit, crowned = false }: Props = $props();

	const SUIT_GLYPH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;
	const NAME = { J: 'Jack', Q: 'Queen', K: 'King' } as const;
	const glyph = $derived(suit ? SUIT_GLYPH[suit] : '');
	const isRed = $derived(suit === 'hearts' || suit === 'diamonds');
</script>

<div class="face {isRed ? 'text-red-600 border-red-200' : 'text-slate-900 border-slate-300'}">
	<span class="corner">{rank}<br />{glyph}</span>
	<span class="middle"><span class="pip">{glyph}</span><span class="name">{NAME[rank]}</span></span>
	<span class="corner flip">{rank}<br />{glyph}</span>
	{#if crowned}<div class="crown"><Crown /></div>{/if}
</div>

<style>
	/* Sized by --cw, like Card. */
	.face {
		position: relative;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		border-radius: calc(var(--cw) * 0.08);
		border-width: max(2px, calc(var(--cw) * 0.025));
		background: white;
		font-weight: 700;
		box-shadow: 0 5px 16px rgb(0 0 0 / 0.45);
	}
	.corner {
		position: absolute;
		left: 5%;
		top: 3%;
		font-size: calc(var(--cw) * 0.15);
		line-height: 1.02;
		text-align: center;
	}
	.flip {
		left: auto;
		top: auto;
		right: 5%;
		bottom: 3%;
		rotate: 180deg;
	}
	.middle {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		line-height: 1;
	}
	.pip {
		font-size: calc(var(--cw) * 0.42);
		font-weight: 400;
	}
	.name {
		margin-top: 6%;
		font-size: max(11px, calc(var(--cw) * 0.105));
	}
	.crown {
		position: absolute;
		width: 62%;
		left: 19%;
		bottom: 95%;
		rotate: -4deg;
		filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.35));
	}
</style>
