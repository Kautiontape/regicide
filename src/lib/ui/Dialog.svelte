<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		onclose: () => void;
		/** Wider panel, for looking through a pile. */
		wide?: boolean;
		children: Snippet;
		/** Buttons, right-aligned. Mark the one Enter should press with data-autofocus. */
		actions?: Snippet;
	}
	let { title, onclose, wide = false, children, actions }: Props = $props();

	const titleId = $props.id();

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
</script>

<svelte:window onkeydowncapture={onKey} />

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center sm:p-6"
	onclick={(e) => e.target === e.currentTarget && onclose()}
>
	<div
		{@attach focusInside}
		role="dialog"
		aria-modal="true"
		aria-labelledby={titleId}
		tabindex="-1"
		class="dialog-in w-full {wide ? 'sm:max-w-3xl' : 'sm:max-w-md'} max-h-[85dvh] flex flex-col gap-4 rounded-t-2xl sm:rounded-2xl bg-felt-panel p-5 sm:p-6 shadow-2xl outline-none"
	>
		<div class="flex items-start justify-between gap-4">
			<h2 id={titleId} class="text-lg font-bold text-amber-200">{title}</h2>
			<button
				type="button"
				onclick={onclose}
				aria-label="Close"
				class="-m-2 p-2 leading-none text-xl text-felt-text hover:text-white"
			>
				✕
			</button>
		</div>
		<div class="min-h-0 overflow-y-auto text-sm text-slate-100 leading-snug">{@render children()}</div>
		{#if actions}
			<div class="flex flex-wrap gap-2 justify-end">{@render actions()}</div>
		{/if}
	</div>
</div>
