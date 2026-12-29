<script lang="ts">
	import { carry } from '#lib/carry.js';
	import { checkCombo, forecast, type Card as CardType } from '#lib/engine/index.js';
	import { royalName } from '#lib/history.js';
	import { game } from '#lib/store.svelte.js';
	import { tutorialAdvice } from '#lib/tutorial.js';
	import Card from './Card.svelte';
	import Defeat from './Defeat.svelte';
	import Dialog from './Dialog.svelte';
	import JesterFace from './JesterFace.svelte';
	import Jesters from './Jesters.svelte';
	import Legend from './Legend.svelte';
	import Log from './Log.svelte';
	import Pile from './Pile.svelte';
	import PilePeek from './PilePeek.svelte';
	import Royal from './Royal.svelte';
	import Timer from './Timer.svelte';
	import Tutorial from './Tutorial.svelte';
	import Victory from './Victory.svelte';

	const gs = $derived(game.state);
	const selected = $derived(game.selected);

	// Stable hand sort: suit (alternating colors for scanability) then value.
	const SUIT_ORDER = { hearts: 0, clubs: 1, diamonds: 2, spades: 3 } as const;
	const suitOrder = (c: CardType) => (c.suit ? SUIT_ORDER[c.suit] : 99);
	const sortedHand = $derived(
		gs ? [...gs.hand].sort((a, b) => suitOrder(a) - suitOrder(b) || a.value - b.value) : []
	);

	let panel = $state<'tavern' | 'discard' | 'log' | 'powers' | 'concede' | null>(null);
	const closePanel = () => (panel = null);

	const over = $derived(gs?.phase === 'won' || gs?.phase === 'lost');
	const royalsLeft = $derived(gs ? gs.castleDeck.length + (gs.currentEnemy ? 1 : 0) : 0);

	const selectedCards = $derived(gs ? gs.hand.filter((c) => selected.includes(c.id)) : []);
	const combo = $derived(selected.length > 0 ? checkCombo(selectedCards) : null);
	const plan = $derived(gs?.phase === 'play' ? forecast(gs, selected) : null);

	/** Can this card join the current selection? */
	function isAddable(c: CardType): boolean {
		if (!gs || gs.phase !== 'play' || selected.includes(c.id)) return true;
		return checkCombo([...selectedCards, c]).ok;
	}

	// Damage phase: what the hit costs, and what the picked cards cover.
	const owed = $derived(game.effectiveAttack);
	const picked = $derived(selectedCards.reduce((s, c) => s + c.value, 0));
	const have = $derived(gs ? gs.hand.reduce((s, c) => s + c.value, 0) : 0);

	// Nothing in hand can save the run, but a Jester can. Then the Jester is the thing to press.
	const needsJester = $derived(
		!!gs &&
			gs.jestersRemaining > 0 &&
			((gs.phase === 'damage' && !game.canPay) || (gs.phase === 'play' && gs.hand.length === 0))
	);

	// Pointing at Auto-pick outlines what it would discard.
	let previewing = $state(false);
	const suggested = $derived(
		previewing && gs?.phase === 'damage' && owed > 0 && selected.length === 0 ? game.suggestedDiscards : []
	);
	// What the tutorial is asking for right now. It can name cards that aren't drawn yet.
	const advice = $derived(gs ? tutorialAdvice(gs) : { play: [], discard: [] });
	const recommended = $derived(
		gs?.phase === 'play' ? advice.play : gs?.phase === 'damage' ? advice.discard : []
	);

	const blockedSuit = $derived(
		gs?.phase === 'play' && gs.currentEnemy && !gs.immunityCancelled ? gs.currentEnemy.suit : null
	);

	/* Asking about a card (hover, focus, long press) explains it above the hand. */
	let asked = $state<CardType | null>(null);
	const POWER = {
		hearts: (n: number) => `♥ Heal: ${n} discarded cards go under the tavern.`,
		diamonds: (n: number) => `♦ Draw ${n}, up to a full hand.`,
		clubs: () => '♣ Double: this attack does twice the damage.',
		spades: (n: number) => `♠ Shield: the royal hits for ${n} less, all battle.`
	};
	const cardHint = $derived.by(() => {
		if (!asked?.suit || selected.length > 0 || gs?.phase !== 'play') return null;
		return asked.suit === blockedSuit
			? `Hits for ${asked.value}. No power: this royal is immune to ${asked.suit}.`
			: `Hits for ${asked.value}. ${POWER[asked.suit](asked.value)}`;
	});

	/* What the last play did that the table alone doesn't make obvious. Shown briefly. */
	let news = $state<string | null>(null);
	$effect(() => {
		const a = game.lastAction;
		if (a?.kind !== 'play') return;
		const parts: string[] = [];
		const { defeated, state: after } = a.result;
		if (defeated) {
			// The beaten royal is the last card moved: on top of the tavern, or of the discard.
			const card = (defeated.exact ? after.tavernDeck : after.discardPile).at(-1);
			const name = card ? royalName(card as Parameters<typeof royalName>[0]) : 'Royal';
			parts.push(defeated.exact ? `Exact! The ${name} is on top of the tavern.` : `The ${name} is beaten.`);
		}
		// Once it's beaten its immunity no longer matters, and the next royal has its own.
		for (const x of defeated ? [] : a.result.activations) {
			if (x.suppressed) parts.push(`${x.suit[0].toUpperCase()}${x.suit.slice(1)} blocked.`);
		}
		if (parts.length === 0) return;
		news = parts.join(' ');
		const timer = setTimeout(() => (news = null), 3500);
		return () => {
			clearTimeout(timer);
			news = null;
		};
	});

	function autoPick() {
		const ids = game.suggestedDiscards;
		game.clearSelection();
		for (const id of ids) game.toggleSelect(id);
	}

	function selectCard(c: CardType) {
		if (!gs) return;
		// Pressing a card that can't join swaps the selection to just that card.
		if (!isAddable(c)) game.replaceSelection(c.id);
		else game.toggleSelect(c.id);
	}

	function concede() {
		closePanel();
		game.concede();
	}

	/** The main action, shared by the button and Enter. */
	function commit() {
		if (!gs) return;
		if (gs.phase === 'play' && combo?.ok) game.commitPlay();
		else if (gs.phase === 'damage' && owed === 0) game.commitDamage([]);
		else if (gs.phase === 'damage' && picked >= owed) game.commitDamage(selected);
	}

	// 1-9 pick a card, Enter or Space commits, Escape clears. Jesters handles 0, and an open
	// Dialog keeps every key to itself.
	function onKey(e: KeyboardEvent) {
		if (!gs || over) return;
		if (e.key === 'Escape') return game.clearSelection();
		if (e.key === 'Enter' || e.key === ' ') {
			// Leave the key to a focused button, unless it's a card.
			const el = e.target as HTMLElement | null;
			if (el?.closest('button') && !el.closest('.hand')) return;
			e.preventDefault();
			return commit();
		}
		const card = sortedHand[Number(e.key) - 1];
		if (card) {
			e.preventDefault();
			selectCard(card);
		}
	}
</script>

<svelte:window onkeydown={onKey} />

{#snippet piles()}
	{#if gs}
		<Pile kind="tavern" cards={gs.tavernDeck} after={plan?.newTavernSize} onclick={() => (panel = 'tavern')} />
		<Pile kind="discard" cards={gs.discardPile} after={plan?.newDiscardSize} onclick={() => (panel = 'discard')} />
	{/if}
{/snippet}

{#if gs}
	<div class="board felt">
		<header>
			<div class="flex items-center gap-x-2.5 sm:gap-x-4 tabular-nums whitespace-nowrap">
				<b>{royalsLeft} royal{royalsLeft === 1 ? '' : 's'} left</b>
				<span class="text-felt-text">Turn {gs.turn}</span>
				<span class="text-felt-text"><Timer startedAt={gs.startedAt} endedAt={gs.endedAt} /></span>
			</div>
			<nav class="flex items-center gap-1 text-felt-text">
				<button type="button" class="head-btn" onclick={() => (panel = 'powers')} aria-label="Suit powers">?</button>
				<button type="button" class="head-btn lg:hidden" onclick={() => (panel = 'log')}>Log</button>
				<button type="button" class="head-btn" onclick={() => (panel = 'concede')}>Concede</button>
			</nav>
		</header>

		<main>
			<div class="fight">
				{#if gs.currentEnemy}
					<div class="row">
						<Royal
							royal={gs.currentEnemy}
							shield={game.shield}
							immunityCancelled={gs.immunityCancelled}
							forecast={selected.length > 0 ? plan : null}
							hit={gs.phase === 'damage' ? { owed, picked, have } : null}
						/>
						{#if gs.playedThisBattle.length > 0}
							<div class="played" inert aria-label="Played this battle">
								{#each gs.playedThisBattle as c (c.id)}<div><Card card={c} /></div>{/each}
							</div>
						{/if}
					</div>
				{/if}

				<!-- News, card explanations and tips take turns in the gap above the hand. -->
				<div class="gap-tip">
					{#if news && !over}
						<div class="slip slip-in news" role="status">{news}</div>
					{:else if cardHint}
						<div class="slip slip-in px-4 py-2 text-sm text-center" role="status">{cardHint}</div>
					{:else}
						<Tutorial />
					{/if}
				</div>
			</div>

			<div class="yours">
				{#if needsJester}
					<div class="flex flex-col items-center gap-2 pb-4">
						<div class="flex items-center gap-5">
							{#if sortedHand.length > 0}
								<div class="spent-hand flex" inert>
									{#each sortedHand as c (c.id)}<div><Card card={c} dim /></div>{/each}
								</div>
								<span class="text-2xl text-felt-text" aria-hidden="true">→</span>
							{/if}
							<button type="button" class="rescue" onclick={() => game.activateJester()} aria-label="Play a Jester for a new hand">
								<JesterFace />
							</button>
						</div>
						<b class="text-center">{gs.hand.length === 0 ? 'Out of cards. ' : ''}Play a Jester for a new hand</b>
						<button type="button" class="text-sm text-felt-text underline p-1" onclick={() => (panel = 'concede')}>
							concede
						</button>
					</div>
				{:else}
					<div class="actions">
						{#if gs.phase === 'play'}
							<button type="button" class="btn btn-go" onclick={commit} disabled={!combo?.ok}>Play</button>
						{:else if gs.phase === 'damage' && owed === 0}
							<button type="button" class="btn btn-go" onclick={commit}>End turn</button>
						{:else if gs.phase === 'damage'}
							<button
								type="button"
								class="btn btn-quiet"
								onclick={autoPick}
								onpointerenter={(e) => (previewing = e.pointerType !== 'touch')}
								onpointerleave={() => (previewing = false)}
								onfocus={(e) => (previewing = e.currentTarget.matches(':focus-visible'))}
								onblur={() => (previewing = false)}
							>Auto-pick</button>
							<button type="button" class="btn btn-go" onclick={commit} disabled={picked < owed}>Discard</button>
						{/if}
						<span class="hand-count text-sm text-felt-text tabular-nums">
							Hand <b class="text-white">{gs.hand.length}{#if plan?.combo.ok && plan.newHandSize !== gs.hand.length}{' '}→ {plan.newHandSize}{/if}</b>/{gs.config.handSize}
						</span>
					</div>

					<div class="hand">
						{#each sortedHand as c, i (c.id)}
							<div class="slot">
								<Card
									card={c}
									selected={selected.includes(c.id)}
									disabled={over}
									dim={!isAddable(c)}
									blocked={c.suit === blockedSuit}
									emphasis={recommended.includes(c.id) ? 'recommend' : suggested.includes(c.id) ? 'suggest' : null}
									onclick={() => selectCard(c)}
									onhint={(on) => (asked = on ? c : asked?.id === c.id ? null : asked)}
								/>
								<kbd class="key">{i + 1}</kbd>
							</div>
						{/each}
					</div>

					<Jesters />
				{/if}
			</div>

			<aside>
				<div class="piles">{@render piles()}</div>
				<Log entries={gs.log} />
			</aside>
		</main>

		{#if gs.phase === 'won'}
			<Victory state={gs} onPlayAgain={() => game.startRun('normal')} onMenu={() => carry(game.abandon)} />
		{:else if gs.phase === 'lost'}
			<Defeat state={gs} onPlayAgain={() => game.startRun('normal')} onMenu={() => carry(game.abandon)} />
		{/if}

		{#if panel === 'tavern'}
			<PilePeek kind="tavern" cards={gs.tavernDeck} onclose={closePanel} />
		{:else if panel === 'discard'}
			<PilePeek kind="discard" cards={gs.discardPile} onclose={closePanel} />
		{:else if panel === 'powers'}
			<Dialog title="Suit powers" onclose={closePanel}><Legend /></Dialog>
		{:else if panel === 'log'}
			<Dialog title="Log" onclose={closePanel}><Log entries={gs.log} /></Dialog>
		{:else if panel === 'concede'}
			<Dialog title="Concede this run?" onclose={closePanel}>
				<p>Turn {gs.turn}, {royalsLeft} royal{royalsLeft === 1 ? '' : 's'} left.</p>
				{#snippet actions()}
					<button type="button" class="btn btn-quiet" data-autofocus onclick={closePanel}>Keep playing</button>
					<button type="button" class="btn btn-red" onclick={concede}>Concede</button>
				{/snippet}
			</Dialog>
		{/if}
	</div>
{/if}

<style>
	/* One screen, never scrolled, down to 375x667 phones and 1280x720 laptops. The royal is the
	   part that gives way when the window is short. */
	.board {
		--rw: clamp(5.25rem, 14dvh, max(8rem, 22vw));
		--hand: clamp(4rem, min(10vw, 9dvh), 6rem);
		height: 100dvh;
		min-height: 20rem;
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.4rem 0.6rem 0.4rem 0.9rem;
		font-size: 0.875rem;
	}
	.head-btn {
		min-width: 2.25rem;
		padding: 0.4rem 0.45rem;
		border-radius: 0.4rem;
	}
	.head-btn:hover {
		background: rgb(0 0 0 / 0.25);
		color: white;
	}
	main {
		position: relative;
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}
	.fight {
		position: relative;
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	.news {
		padding: 0.35rem 0.9rem;
		font-size: 0.875rem;
		text-align: center;
	}
	.row {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6rem;
		width: 100%;
	}
	/* Overlapped: they matter as a count of what you've spent, not card by card. */
	.played {
		--cw: 2.4rem;
		display: flex;
		max-width: 88%;
		padding-right: 1.4rem;
	}
	.played > div {
		flex: 0 1 1.5rem;
		min-width: 0.6rem;
	}
	.gap-tip {
		position: absolute;
		z-index: 15;
		bottom: 0;
		left: 0.6rem;
		right: 0.6rem;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}
	.gap-tip > :global(*) {
		pointer-events: auto;
	}

	.yours {
		position: relative;
		width: 100%;
		max-width: 52rem;
		margin: 0 auto;
		padding: 0.6rem 0.6rem calc(0.9rem + env(safe-area-inset-bottom, 0px));
	}
	.actions {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		min-height: 3.5rem;
		/* Clear of the Jesters, which share this row. */
		padding-left: 3.6rem;
	}
	.hand-count {
		margin-left: 0.4rem;
	}
	/* The whole hand always shows. Slots shrink as it fills and each card overlaps the one before,
	   leaving its corner clear. The last slot keeps a full card's width. */
	.hand {
		--cw: var(--hand);
		display: flex;
		justify-content: center;
		padding-top: 1.1rem;
		min-height: calc(var(--hand) * 1.5 + 1.1rem);
	}
	.slot {
		flex: 0 1 calc(var(--hand) + 0.6rem);
		min-width: 0;
	}
	.slot > :global(.key) {
		position: relative;
		left: calc((var(--cw) - 100%) / 2);
	}
	.slot:last-child {
		flex: 0 0 var(--hand);
	}
	:global(.key) {
		display: none;
	}
	.yours :global(.jesters) {
		--cw: 2.3rem;
		position: absolute;
		left: 0.6rem;
		top: 0.4rem;
	}
	.yours :global(.jesters > * + *) {
		margin-left: -1.4rem;
	}
	.spent-hand {
		--cw: 3.25rem;
	}
	.spent-hand > div {
		flex: 0 1 2rem;
		min-width: 0;
	}
	.spent-hand > div:last-child {
		flex: 0 0 3.25rem;
	}
	.rescue {
		--cw: 5rem;
		border-radius: 0.7rem;
		box-shadow:
			0 0 0 4px #ffb900,
			0 0 26px rgb(255 185 0 / 0.55);
	}

	/* Phones: the piles sit either side of the royal. */
	aside {
		--cw: 2.75rem;
		position: absolute;
		top: 2.5rem;
		left: 0;
		right: 0;
		pointer-events: none;
	}
	.piles {
		display: flex;
		justify-content: space-between;
		max-width: 30rem;
		margin: 0 auto;
		padding: 0 0.9rem;
	}
	.piles :global(button) {
		pointer-events: auto;
	}
	aside > :global(.log) {
		display: none;
	}

	@media (min-width: 64rem) {
		.board {
			--rw: clamp(7.5rem, 20dvh, 13rem);
			--hand: clamp(4rem, 10dvh, 5.75rem);
		}
		header {
			padding: 0.6rem 1.25rem;
		}
		.head-btn {
			padding: 0.4rem 0.6rem;
		}
		.actions {
			padding-left: 0;
		}
		main {
			display: grid;
			grid-template-columns: 14rem minmax(0, 1fr) 14rem;
			grid-template-rows: minmax(0, 1fr) auto;
		}
		.fight {
			grid-area: 1 / 2;
		}
		.yours {
			grid-area: 2 / 2;
			max-width: none;
		}
		.played {
			--cw: 3.4rem;
			position: absolute;
			left: calc(50% + var(--rw) / 2 + 1.75rem);
			top: calc(var(--rw) * 0.75);
			width: min(15rem, calc(50% - var(--rw) / 2 - 1.75rem));
			max-width: none;
			padding-right: 2.2rem;
		}
		.yours :global(.jesters) {
			--cw: var(--hand);
			left: auto;
			right: calc(100% + 0.5rem);
			top: auto;
			bottom: 0.9rem;
			gap: 0.6rem;
			align-items: flex-start;
		}
		.yours :global(.jesters > * + *) {
			margin-left: 0;
		}
		:global(.key) {
			display: block;
			/* Drawn as a key, so the 0 under the Jesters can't be read as a count. */
			width: 1.35rem;
			margin: 0.45rem auto 0;
			border: 1px solid rgb(255 255 255 / 0.22);
			border-bottom-width: 2px;
			border-radius: 0.25rem;
			font-size: 0.6875rem;
			line-height: 1.25;
			text-align: center;
			color: var(--color-felt-text);
		}
		aside {
			--cw: 4.5rem;
			position: static;
			grid-area: 1 / 3 / 3;
			display: flex;
			flex-direction: column;
			gap: 1.25rem;
			min-height: 0;
			padding: 1.25rem 1.25rem 1.25rem 0;
			pointer-events: auto;
		}
		.piles {
			justify-content: space-around;
			width: 100%;
			padding: 0;
		}
		aside > :global(.log) {
			display: flex;
		}
	}

	/* A phone on its side: the royal on the left, everything of yours on the right. */
	@media (max-height: 30rem) and (min-aspect-ratio: 1 / 1) {
		.board {
			--rw: 5rem;
			--hand: 4rem;
		}
		header {
			padding-block: 0.1rem;
		}
		main {
			display: grid;
			grid-template-columns: 15rem minmax(0, 1fr);
			grid-template-rows: minmax(0, 1fr) auto;
		}
		.fight {
			position: static;
			grid-area: 1 / 1 / 3;
		}
		.yours {
			grid-area: 2 / 2;
			max-width: none;
			padding-bottom: 0.6rem;
		}
		.played {
			--cw: 2rem;
		}
		.gap-tip {
			left: 14.5rem;
			right: 10.5rem;
			bottom: calc(var(--hand) * 1.5 + 5.6rem);
		}
		aside {
			--cw: 2.6rem;
			position: static;
			grid-area: 1 / 2;
			padding: 0;
		}
		.piles {
			justify-content: flex-end;
			gap: 1.25rem;
			max-width: none;
			padding: 0.5rem 1rem 0;
		}
		aside > :global(.log) {
			display: none;
		}
	}
</style>
