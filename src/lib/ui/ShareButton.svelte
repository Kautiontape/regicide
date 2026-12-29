<script lang="ts">
	import { buildShareText, shareOrCopy } from '#lib/share.js';
	import type { GameRecord } from '#lib/history.js';

	interface Props {
		record: GameRecord;
		/** Compact "Q♥"-style label for the enemy that finished the run; only used on losses. */
		lastEnemy?: string;
	}
	let { record, lastEnemy }: Props = $props();

	let toast = $state<string | null>(null);
	let toastTimer: ReturnType<typeof setTimeout> | null = null;

	async function share() {
		const text = buildShareText(record, lastEnemy);
		const result = await shareOrCopy(text);
		// Native share sheets handle their own feedback, so the button only answers for the
		// clipboard path.
		if (result === 'copied') showToast('Copied');
		else if (result === 'failed') showToast("Couldn't share");
	}

	function showToast(text: string) {
		toast = text;
		if (toastTimer) clearTimeout(toastTimer);
		toastTimer = setTimeout(() => (toast = null), 1800);
	}
</script>

<button type="button" onclick={share} class="btn btn-quiet min-w-[7.5rem]">
	<span aria-live="polite">{toast ?? 'Share result'}</span>
</button>
