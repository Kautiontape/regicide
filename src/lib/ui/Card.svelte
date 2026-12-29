<script lang="ts">
	import type { Card } from '#lib/engine/index.js';

	interface Props {
		card: Card;
		selected?: boolean;
		disabled?: boolean;
		/** Can't join the current selection. */
		dim?: boolean;
		/** The royal is immune to this suit: the card still hits, its power doesn't fire. */
		blocked?: boolean;
		/** 'suggest' = what Auto-pick would choose, 'recommend' = what the tutorial is asking for. */
		emphasis?: 'suggest' | 'recommend' | null;
		onclick?: () => void;
		/** Hover, keyboard focus or a long press asks about the card. */
		onhint?: (on: boolean) => void;
	}

	let {
		card,
		selected = false,
		disabled = false,
		dim = false,
		blocked = false,
		emphasis = null,
		onclick,
		onhint
	}: Props = $props();

	const SUIT_GLYPH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;
	const glyph = $derived(card.suit ? SUIT_GLYPH[card.suit] : '');
	const isRed = $derived(card.suit === 'hearts' || card.suit === 'diamonds');

	let longPressTimer: number | null = null;
	let longPressFired = false;
	const LONG_PRESS_MS = 450;

	function handleClick() {
		if (disabled) return;
		// Suppress the click that follows a long-press release on touch.
		if (longPressFired) {
			longPressFired = false;
			return;
		}
		onclick?.();
	}

	function onPointerDown(e: PointerEvent) {
		// Long-press is a touch-only affordance. Mouse and pen use standard click.
		if (disabled || e.pointerType !== 'touch') return;
		longPressFired = false;
		clearLongPress();
		longPressTimer = window.setTimeout(() => {
			longPressFired = true;
			onhint?.(true);
		}, LONG_PRESS_MS);
	}

	function onPointerEnd(e: PointerEvent) {
		if (e.pointerType !== 'touch') return;
		clearLongPress();
		// Leave it up a moment after release so it can be read without a thumb over it.
		if (longPressFired) window.setTimeout(() => onhint?.(false), 1500);
	}

	function clearLongPress() {
		if (longPressTimer) clearTimeout(longPressTimer);
		longPressTimer = null;
	}

	function onPointerEnter(e: PointerEvent) {
		if (e.pointerType !== 'touch') onhint?.(true);
	}
	function onPointerLeave(e: PointerEvent) {
		if (e.pointerType === 'touch') onPointerEnd(e);
		else onhint?.(false);
	}
	function onFocus(e: FocusEvent) {
		// Keyboard focus only, not the focus that follows a tap.
		if ((e.target as HTMLElement).matches(':focus-visible')) onhint?.(true);
	}
</script>

<button
	type="button"
	onclick={handleClick}
	onpointerenter={onPointerEnter}
	onpointerleave={onPointerLeave}
	onpointerdown={onPointerDown}
	onpointerup={onPointerEnd}
	onpointercancel={onPointerEnd}
	oncontextmenu={(e) => e.preventDefault()}
	onfocus={onFocus}
	onblur={() => onhint?.(false)}
	class="playing-card {isRed ? 'text-red-600' : 'text-slate-900'} {emphasis ?? ''}"
	class:selected
	class:dim={dim && !selected}
	{disabled}
	aria-pressed={selected}
	aria-label="{card.rank} of {card.suit}{blocked ? ', power blocked' : ''}"
>
	<span class="corner">{card.rank}<br />{glyph}</span>
	<span class="pip" class:blocked>{glyph}</span>
	<span class="corner flip">{card.rank}<br />{glyph}</span>
</button>

<style>
	/* Sized by --cw, so the same card works in a hand, a pile or a dialog. */
	.playing-card {
		position: relative;
		flex: none;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		border-radius: calc(var(--cw) * 0.12);
		background: white;
		font-weight: 700;
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.4);
		transition:
			transform 0.12s,
			background-color 0.12s;
		touch-action: manipulation;
		-webkit-touch-callout: none;
		user-select: none;
	}
	.corner {
		position: absolute;
		left: calc(var(--cw) * 0.08);
		top: calc(var(--cw) * 0.07);
		font-size: max(11px, calc(var(--cw) * 0.21));
		line-height: 1.02;
		text-align: center;
	}
	.flip {
		left: auto;
		top: auto;
		right: calc(var(--cw) * 0.08);
		bottom: calc(var(--cw) * 0.07);
		rotate: 180deg;
	}
	.pip {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: calc(var(--cw) * 0.42);
		font-weight: 400;
		line-height: 1;
	}
	/* Only the suit is struck: the power is off, the card still plays. */
	.pip.blocked {
		opacity: 0.42;
	}
	.pip.blocked::after {
		content: '';
		position: absolute;
		width: 56%;
		height: max(2px, 4%);
		border-radius: 2px;
		background: currentColor;
		rotate: -45deg;
	}
	/* Dimming tints the card instead of fading it: in an overlapped hand a see-through card
	   would show its neighbour. */
	.dim {
		background: #7d958c;
		color: #29453b;
	}
	.selected {
		transform: translateY(-14px);
		box-shadow:
			0 0 0 4px #ffb900,
			0 8px 18px rgb(0 0 0 / 0.5);
	}
	.suggest:not(.selected) {
		box-shadow:
			0 0 0 3px rgb(255 185 0 / 0.6),
			0 2px 6px rgb(0 0 0 / 0.4);
	}
	.recommend:not(.selected) {
		/* Stands on its own when motion is turned off. */
		box-shadow: 0 0 0 4px #fcd34d;
		animation: glow 1.4s ease-in-out infinite;
	}
	@keyframes glow {
		0%,
		100% {
			box-shadow: 0 0 6px 2px rgb(252 211 77 / 0.85);
		}
		50% {
			box-shadow: 0 0 12px 5px rgb(252 211 77);
		}
	}
	@media (hover: hover) {
		.playing-card:hover:not(:disabled, .selected) {
			transform: translateY(-5px);
		}
	}
</style>
