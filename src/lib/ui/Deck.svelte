<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		onclick: () => void;
		/** An amber band: the deck that starts the next game. */
		go?: boolean;
		/** Outlined as the one to press. */
		first?: boolean;
		/** What the paper band round the deck says. */
		children: Snippet;
	}
	let { onclick, go = false, first = false, children }: Props = $props();
</script>

<button type="button" class={['deck', { go, first }]} {onclick}>
	<span class="card-back"></span><span class="card-back"></span><span class="card-back"></span>
	<span class="band">{@render children()}</span>
</button>

<style>
	/* Sized by --cw, like Card. --band sets the band's text size. */
	.deck {
		position: relative;
		display: block;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		transition: translate 0.14s;
	}
	@media (hover: hover) {
		.deck:hover {
			translate: 0 -5px;
		}
	}
	.card-back {
		position: absolute;
		inset: 0;
	}
	.card-back:nth-child(1) {
		translate: calc(var(--cw) * -0.06) calc(var(--cw) * 0.06);
	}
	.card-back:nth-child(2) {
		translate: calc(var(--cw) * -0.03) calc(var(--cw) * 0.03);
	}
	.first .card-back:nth-child(3) {
		outline: max(3px, calc(var(--cw) * 0.026)) solid #ffb900;
	}
	.band {
		position: absolute;
		left: -6%;
		right: -6%;
		top: 50%;
		transform: translateY(-50%);
		padding: calc(var(--cw) * 0.085) 0;
		border-radius: 3px;
		box-shadow: 0 3px 8px rgb(0 0 0 / 0.45);
		font-size: var(--band);
		line-height: 1.25;
		text-align: center;
		background: var(--color-paper);
		color: var(--color-ink);
	}
	.go .band {
		font-weight: 700;
		background: #ffb900;
		color: #1f1300;
	}
</style>
