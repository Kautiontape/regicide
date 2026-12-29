<script lang="ts">
	import type { Forecast, Royal } from '#lib/engine/index.js';
	import { royalName } from '#lib/history.js';
	import RoyalFace from './RoyalFace.svelte';

	interface Props {
		royal: Royal;
		shield: number;
		immunityCancelled: boolean;
		/** What the selected cards would do. Shown on the royal itself while cards are selected. */
		forecast: Forecast | null;
		/** Set while the royal's hit is waiting to be paid. */
		hit: { owed: number; picked: number; have: number } | null;
	}

	let { royal, shield, immunityCancelled, forecast, hit }: Props = $props();

	const SUIT_GLYPH = { hearts: '♥', diamonds: '♦', clubs: '♣', spades: '♠' } as const;

	const hp = $derived(royal.maxHealth - royal.damageTaken);
	const attack = $derived(Math.max(0, royal.attack - shield));
	const plan = $derived(forecast?.combo.ok ? forecast : null);
	const hpAfter = $derived(plan ? plan.enemyHpAfter : hp);
	const pct = (n: number) => `${(n / royal.maxHealth) * 100}%`;

	// Asking about the royal (hover, tap or keyboard) explains its immunity, on the same slip.
	let asked = $state(false);
	const immunityText = $derived(
		immunityCancelled
			? 'Its immunity is gone.'
			: `Immune to ${royal.suit}. They still hit, but their power does nothing.`
	);
</script>

<div class="flex flex-col items-center gap-2 select-none" style="--cw: var(--rw)">
	<button
		type="button"
		class="royal relative rounded-xl"
		aria-label="{royalName(royal)}. {hp} of {royal.maxHealth} health, hits for {attack}. {immunityText}"
		onpointerenter={(e) => e.pointerType !== 'touch' && (asked = true)}
		onpointerleave={() => (asked = false)}
		onblur={() => (asked = false)}
		onclick={() => (asked = !asked)}
	>
		<RoyalFace rank={royal.rank} suit={royal.suit} crowned />
	</button>

	<!-- The slip lies across the royal only when there's something to know. -->
	<div class="relative h-0 w-0 self-center" role="status" aria-live="polite">
		{#if hit}
			<div class="slip slip-in note">
				{#if hit.owed === 0}
					<b class="big text-blue-700">Fully blocked</b>
				{:else}
					<span>
						Hits for <b class="text-red-700">{royal.attack}</b>
						{#if shield > 0}<span class="text-blue-700">− {shield} shield</span> = <b class="text-red-700">{hit.owed}</b>{/if}
					</span>
					{#if hit.have < hit.owed}
						<span class="big">You only have <b class="text-red-700">{hit.have}</b></span>
					{:else}
						<span class="big" class:text-emerald-700={hit.picked >= hit.owed}>
							<b>{hit.picked}</b> of {hit.owed} covered
						</span>
					{/if}
				{/if}
			</div>
		{:else if forecast && !forecast.combo.ok}
			<div class="slip slip-in note">{forecast.combo.reason}</div>
		{:else if plan}
			<div class="slip slip-in note">
				<span class="big">
					<b class="text-red-700">{plan.damage}</b> damage{#if plan.defeated}<b class="kills">{plan.defeated.exact ? '★ EXACT' : 'KILLS'}</b>{/if}
				</span>
				{#each plan.powers as p (p.suit)}
					<span class:line-through={p.suppressed} class:opacity-60={p.suppressed}>{p.summary}</span>
				{/each}
			</div>
		{:else if asked}
			<div class="slip slip-in note">{immunityText}</div>
		{/if}
	</div>

	<div class="w-40 sm:w-48 text-xs tabular-nums">
		<div class="flex justify-between mb-1">
			<span>Health</span>
			<span>
				{#if hpAfter !== hp}{hp} → <b class="text-red-200">{hpAfter}</b>{:else}{hp}{/if} / {royal.maxHealth}
			</span>
		</div>
		<div class="relative h-2 rounded-full bg-black/40 overflow-hidden">
			<div class="absolute inset-y-0 left-0 bg-red-200/70" style="width: {pct(hp)}"></div>
			<div class="absolute inset-y-0 left-0 bg-red-500 transition-all" style="width: {pct(hpAfter)}"></div>
		</div>
	</div>

	<div class="flex gap-4 text-sm tabular-nums">
		<span>
			<span class="text-red-300" aria-hidden="true">⚔</span>
			{#if plan?.defeated}
				<b>no hit back</b>
			{:else if plan && plan.newEnemyAtk !== attack}
				hits for {attack} → <b class="text-blue-200">{plan.newEnemyAtk}</b>
			{:else}
				hits for <b>{attack}</b>
			{/if}
			{#if shield > 0}<span class="text-blue-200">(♠ {shield})</span>{/if}
		</span>
		{#if !immunityCancelled}
			<span class="text-felt-text">immune to <b class="text-white">{SUIT_GLYPH[royal.suit]}</b></span>
		{/if}
	</div>
</div>

<style>
	.royal {
		/* Room for the crown. */
		margin-top: calc(var(--rw) * 0.46);
		view-transition-name: royal;
	}
	.note {
		position: absolute;
		z-index: 10;
		left: 50%;
		/* Lands across the foot of the card, below its name and above the health bar. */
		bottom: -0.35rem;
		transform: translateX(-50%) rotate(-1.5deg);
		width: max-content;
		min-width: calc(var(--rw) * 1.25);
		max-width: 15.5rem;
		padding: 0.4rem 0.85rem;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		font-size: 0.8125rem;
		line-height: 1.35;
		pointer-events: none;
	}
	.big {
		font-size: 1.0625rem;
	}
	.kills {
		margin-left: 0.5rem;
		padding: 0.05rem 0.4rem;
		border-radius: 3px;
		background: #ffb900;
		color: #1f1300;
	}
</style>
