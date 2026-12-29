<script lang="ts">
	import type { Suit } from '#lib/engine/index.js';
	import { WORN } from './paper-crown.js';
	import PaperCrown from './PaperCrown.svelte';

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

<div class="wearer">
	{#if crowned}<div class="crown" style={WORN}><PaperCrown part="back" /></div>{/if}
	<div class="face {isRed ? 'text-red-600 border-red-200' : 'text-slate-900 border-slate-300'}">
		<span class="corner">{rank}<br />{glyph}</span>
		<span class="middle"><span class="pip">{glyph}</span><span class="name">{NAME[rank]}</span></span>
		<span class="corner flip">{rank}<br />{glyph}</span>
	</div>
	{#if crowned}<div class="crown front" style={WORN}><PaperCrown part="front" /></div>{/if}
</div>

<style>
	/* Sized by --cw, like Card. */
	.wearer {
		position: relative;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
	}
	.face {
		position: relative;
		width: 100%;
		height: 100%;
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
	/* The card's corner is inside the crown, so the two halves share one place either side of it. */
	.crown {
		pointer-events: none;
	}
	/* Its shadow on the card. */
	.front {
		filter: drop-shadow(0 calc(var(--cw) * 0.02) calc(var(--cw) * 0.018) rgb(60 25 0 / 0.45));
	}
</style>
