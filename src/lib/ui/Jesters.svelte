<script lang="ts">
	import { game } from '#lib/store.svelte.js';
	import Dialog from './Dialog.svelte';
	import JesterFace from './JesterFace.svelte';

	const gs = $derived(game.state);
	const total = $derived(gs?.config.jesters ?? 0);
	const remaining = $derived(gs?.jestersRemaining ?? 0);
	const canUse = $derived(remaining > 0 && (gs?.phase === 'play' || gs?.phase === 'damage'));

	let asking = $state(false);

	function onKey(e: KeyboardEvent) {
		// Asks first, so a stray key can't spend one.
		if (e.key === '0' && canUse) {
			e.preventDefault();
			asking = true;
		}
	}

	function use() {
		asking = false;
		game.activateJester();
	}
</script>

<svelte:window onkeydown={onKey} />

{#if total > 0}
	<div class="jesters flex">
		{#each { length: total }, i (i)}
			<div class="relative flex flex-col items-center gap-1.5" style="view-transition-name: jester-{i}; z-index: {total - i}">
				{#if i < remaining}
					<button
						type="button"
						disabled={!canUse}
						onclick={() => (asking = true)}
						class="jester-card"
						aria-label="Use a Jester, {remaining} left"
					>
						<JesterFace />
					</button>
					{#if i === 0}<kbd class="key">0</kbd>{/if}
				{:else}
					<span class="card-back spent" title="Used Jester"></span>
				{/if}
			</div>
		{/each}
	</div>
{/if}

{#if asking && gs}
	<Dialog title="Play a Jester?" bare dismiss="Cancel" onclose={() => (asking = false)}>
		<div class="held-up">
			<JesterFace />
			<p class="slip">
				<b>Discard your whole hand and draw up to {gs.config.handSize} new cards.</b><br />
				{remaining} of {gs.config.jesters} left. The royal's immunity stays.
			</p>
		</div>
		{#snippet actions()}
			<button type="button" class="btn btn-go" data-autofocus onclick={use}>Play Jester</button>
		{/snippet}
	</Dialog>
{/if}

<style>
	.held-up {
		--cw: clamp(7rem, 24dvh, 11rem);
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.held-up p {
		position: relative;
		max-width: 20rem;
		margin-top: -2.6rem;
		padding: 0.6rem 1rem;
		text-align: center;
		rotate: -1.5deg;
	}
	.jester-card {
		transition: transform 0.12s;
	}
	@media (hover: hover) {
		.jester-card:hover:not(:disabled) {
			transform: translateY(-5px);
		}
	}
	.spent {
		display: block;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		/* Darkened, not faded, so nothing shows through where they overlap. */
		filter: brightness(0.4) saturate(0.6);
	}
</style>
