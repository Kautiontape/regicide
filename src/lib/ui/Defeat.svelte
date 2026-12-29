<script lang="ts">
	import { lossReason, type GameState } from '#lib/engine/index.js';
	import { buildRecord, formatDuration, royalName } from '#lib/history.js';
	import { dailyNumber, loadDailyAttempt } from '#lib/daily.js';
	import ShareButton from './ShareButton.svelte';

	interface Props {
		state: GameState;
		onPlayAgain: () => void;
		onMenu: () => void;
	}
	let { state, onPlayAgain, onMenu }: Props = $props();

	const elapsedMs = $derived(
		Math.max(0, (state.endedAt ?? Date.now()) - state.startedAt)
	);

	const enemy = $derived(state.currentEnemy);
	const reason = $derived(lossReason(state));
	const baseAttack = $derived(enemy?.attack ?? 0);
	const shield = $derived(
		state.playedThisBattle.filter((c) => c.suit === 'spades').reduce((s, c) => s + c.value, 0)
	);
	const damageOwed = $derived(Math.max(0, baseAttack - shield));
	const handTotal = $derived(state.hand.reduce((s, c) => s + c.value, 0));
	const shortBy = $derived(Math.max(0, damageOwed - handTotal));
	const royalsRemaining = $derived(state.castleDeck.length + (enemy ? 1 : 0));

	const isDaily = $derived(state.config.mode === 'daily');
	const dailyAttempt = $derived(isDaily ? loadDailyAttempt() : null);
	const record = $derived(buildRecord(state, dailyAttempt?.attemptCount ?? 1));

	const SUIT_GLYPH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;
	// Compact "Q♥"-style enemy label fed into the share text. Skipped when there's no current
	// enemy (concede before any royal was revealed — the share still works without it).
	const enemyTag = $derived(enemy ? `${enemy.rank}${SUIT_GLYPH[enemy.suit]}` : undefined);
</script>

<div
	class="fixed inset-0 z-40 flex flex-col items-center justify-center p-6 overflow-hidden felt"
	role="status"
	aria-live="polite"
>
	<div class="relative flex flex-col items-center gap-4 sm:gap-5 max-w-md w-full">
		<div class="text-center">
			<div class="text-4xl sm:text-5xl font-bold tracking-tight defeat-pop {reason === 'conceded' ? 'text-slate-100' : 'text-red-300'}">
				{reason === 'conceded' ? 'You conceded' : 'Defeated'}
			</div>
			{#if isDaily && state.config.dailyDate}
				<div class="mt-1 text-xs text-amber-300/80 font-semibold tracking-wide">
					Daily #{dailyNumber(state.config.dailyDate)}{#if record.attemptCount > 1}
						<span class="text-felt-text"> · 🔁 attempt {record.attemptCount}</span>
					{/if}
				</div>
			{/if}
			<div class="text-sm sm:text-base text-slate-300 mt-1">
				{#if reason === 'outOfCards'}
					No cards left to play, and no Jesters.
				{:else if reason === 'overwhelmed' && enemy}
					The {royalName(enemy)} hits harder than you can block.
				{/if}
			</div>
			{#if record.tutorial}
				<div class="text-xs text-felt-text mt-1">📖 with tutorial</div>
			{/if}
		</div>

		<!-- Damage math: shows exactly why this play could not be defended. -->
		{#if enemy && reason === 'overwhelmed'}
			<div class="w-full bg-black/30 rounded-xl p-4 flex flex-col gap-1.5 text-sm sm:text-base">
				<div class="flex justify-between text-slate-300">
					<span>Royal attack</span>
					<span class="font-mono text-red-300 font-bold">{baseAttack}</span>
				</div>
				{#if shield > 0}
					<div class="flex justify-between text-felt-text">
						<span>− Shield</span>
						<span class="font-mono text-blue-300">{shield}</span>
					</div>
				{/if}
				<div class="flex justify-between text-slate-200 border-t border-white/15 pt-1.5 mt-0.5">
					<span class="font-semibold">Damage owed</span>
					<span class="font-mono font-bold text-red-300">{damageOwed}</span>
				</div>
				<div class="flex justify-between text-slate-300 mt-2">
					<span>Your whole hand</span>
					<span class="font-mono text-slate-200 font-bold">{handTotal}</span>
				</div>
				{#if shortBy > 0}
					<div class="flex justify-between text-red-300 border-t border-white/15 pt-1.5 mt-0.5">
						<span class="font-semibold">Short by</span>
						<span class="font-mono font-bold">{shortBy}</span>
					</div>
				{/if}
			</div>
		{/if}

		<div class="text-sm text-slate-200 text-center">
			{royalsRemaining} royal{royalsRemaining === 1 ? '' : 's'} still standing
			<span class="text-felt-text">·</span>
			Turn {state.turn}
			<span class="text-felt-text">·</span>
			<span class="font-mono tabular-nums">{formatDuration(elapsedMs)}</span>
		</div>

		<div class="mt-2 flex flex-wrap gap-2 items-center justify-center">
			<button type="button" onclick={onMenu} class="btn btn-quiet">Menu</button>
			<ShareButton {record} lastEnemy={enemyTag} />
			<button type="button" onclick={onPlayAgain} class="btn btn-go">Play again</button>
		</div>
	</div>
</div>

<style>
	@keyframes defeat-pop {
		0% {
			opacity: 0;
			transform: translateY(-8px);
		}
		100% {
			opacity: 1;
			transform: translateY(0);
		}
	}
	:global(.defeat-pop) {
		animation: defeat-pop 0.35s ease-out both;
	}
</style>
