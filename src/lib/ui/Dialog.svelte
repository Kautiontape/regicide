<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		onclose: () => void;
		/** What the way out is called. */
		dismiss?: string;
		/** The contents are objects of their own (cards, a score sheet), so don't put them on paper. */
		bare?: boolean;
		children: Snippet;
		/** Buttons after the way out. Mark the one Enter should press with data-autofocus. */
		actions?: Snippet;
	}
	let { title, onclose, dismiss = 'Close', bare = false, children, actions }: Props = $props();

	/** Move focus in on open and hand it back on close. */
	function focusInside(panel: HTMLElement) {
		const before = document.activeElement as HTMLElement | null;
		(panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel).focus();
		return () => before?.focus?.();
	}

	// While a dialog is open it owns the keyboard. Stopping the event here, before it reaches
	// anything else, keeps the board from playing cards behind it. Enter and Space still press
	// the focused button, because that's the browser's own doing.
	function onKey(e: KeyboardEvent) {
		e.stopImmediatePropagation();
		if (e.key === 'Escape') {
			e.preventDefault();
			onclose();
		}
	}
	/** Pressing the table beside what's held up puts it down. */
	function onBackdrop(e: MouseEvent) {
		if ((e.target as HTMLElement).hasAttribute('data-backdrop')) onclose();
	}
</script>

<svelte:window onkeydowncapture={onKey} />

<!-- Held up over the table, with the buttons under it. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="backdrop" data-backdrop onclick={onBackdrop}>
	<div {@attach focusInside} role="dialog" aria-modal="true" aria-label={title} tabindex="-1" class="held dialog-in" data-backdrop>
		<div class={['holding', { sheet: !bare, bare }]}>
			{#if !bare}<h2>{title}</h2>{/if}
			{@render children()}
		</div>
		<div class="buttons" data-backdrop>
			<button type="button" class="btn btn-quiet" onclick={onclose}>{dismiss}</button>
			{@render actions?.()}
		</div>
	</div>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: 50;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.9rem;
		background: rgb(2 22 18 / 0.86);
	}
	.held {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.1rem;
		max-width: 100%;
		max-height: 100%;
		outline: none;
	}
	.holding {
		min-height: 0;
		max-width: 100%;
		overflow-y: auto;
		font-size: 0.875rem;
		line-height: 1.4;
	}
	.holding.sheet {
		width: 25rem;
	}
	/* Room for tilted cards, crowns and shadows inside the scrolling box. */
	.holding.bare {
		padding: 1rem 0.5rem;
	}
	h2 {
		margin-bottom: 0.5rem;
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.2;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 0.5rem;
	}
	.buttons :global(.btn-quiet) {
		background: #0d4a3d;
	}
	.buttons :global(.btn-quiet:hover) {
		background: #135c4c;
	}
	.buttons :global(.btn:disabled) {
		opacity: 0.45;
	}
</style>
