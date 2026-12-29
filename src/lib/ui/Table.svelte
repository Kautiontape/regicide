<script lang="ts">
	import { carry } from '#lib/carry.js';
	import { dailyNumber, loadDailyAttempt, todayKey } from '#lib/daily.js';
	import { newGame } from '#lib/engine/index.js';
	import { describeRun, loadHistory, royalName, summarize } from '#lib/history.js';
	import { game } from '#lib/store.svelte.js';
	import Crown from './Crown.svelte';
	import Dialog from './Dialog.svelte';
	import JesterFace from './JesterFace.svelte';
	import PastRuns from './PastRuns.svelte';
	import RoyalFace from './RoyalFace.svelte';
	import ShareButton from './ShareButton.svelte';
	import Wordmark from './Wordmark.svelte';

	const history = loadHistory();
	const summary = summarize(history);
	const attempt = loadDailyAttempt();
	const dailyRun = attempt?.recordRef ? history.find((r) => r.startedAt === attempt.recordRef) : undefined;
	const daily = dailyNumber(todayKey());
	const today = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'long' }).format(new Date());

	// Never played, and never chose to skip the lesson: point at the rule card first.
	const firstTime =
		history.length === 0 && localStorage.getItem('regicide:tutorialDone:v1') !== '1';

	// The next game is already on the table: the Jack shown here is the one it starts with.
	const seed = Date.now();
	const firstRoyal = newGame({ jesters: 2, handSize: 8 }, seed).currentEnemy!;

	let askingDaily = $state(false);

	function playDaily() {
		if (attempt) askingDaily = true;
		else carry(() => game.startRun('daily'));
	}
	function replayDaily() {
		askingDaily = false;
		carry(() => game.startRun('daily'));
	}
</script>

<main class="tabletop felt">
	<div class="scene">
		<div class="box">
			<div class="box-crown"><Crown /></div>
			<h1 class="w-[84%]"><Wordmark /></h1>
			<p>Twelve royals.<br />Don't die.</p>
		</div>

		<button type="button" class="rules" class:first={firstTime} onclick={() => carry(() => game.startRun('tutorial'))}>
			<b>How to play</b>
			<i></i><i></i><i></i><i class="w-3/5"></i>
		</button>

		<div class="royal">
			<div class="under"></div>
			<div class="top"><RoyalFace rank={firstRoyal.rank} suit={firstRoyal.suit} crowned /></div>
		</div>
		<p class="royal-label"><b>{royalName(firstRoyal)}</b><br />first of twelve</p>

		<div class="jesters" aria-hidden="true">
			<div style="view-transition-name: jester-0"><JesterFace /></div>
			<div style="view-transition-name: jester-1"><JesterFace /></div>
		</div>

		<button type="button" class="deck main" class:first={!firstTime} onclick={() => carry(() => game.startRun('normal', seed))}>
			<span class="card-back"></span><span class="card-back"></span><span class="card-back top"></span>
			<span class="band">Begin</span>
		</button>

		<button type="button" class="deck daily" onclick={playDaily}>
			<span class="card-back"></span><span class="card-back"></span><span class="card-back"></span>
			<span class="band">
				<b>Daily {daily}</b><br />
				{#if dailyRun}{dailyRun.outcome === 'won' ? 'Won' : `${dailyRun.royalsDefeated} of 12 crowns`}{:else}{today}{/if}
			</span>
		</button>

		{#if summary.wins > 0}
			<p class="wins"><b>{summary.wins} win{summary.wins === 1 ? '' : 's'}</b><br />best {summary.bestTurns} turns</p>
		{/if}
	</div>

	{#if history.length > 0}<PastRuns {history} />{/if}

	<!-- The credit, the disclaimer and the buy link are one unit. See docs/itch.md. -->
	<p class="credit">
		An unofficial solo adaptation of Regicide, designed by Paul Abrahams and published by
		<a href="https://www.badgersfrommars.com/regicide" target="_blank" rel="noopener">Badgers from Mars</a>. Not
		affiliated with or endorsed by them.
		<a href="https://badgersfrommars.com/en-us/collections/regicide" target="_blank" rel="noopener">Buy a copy</a>
		to support the people who made the game.
	</p>
</main>

{#if askingDaily && attempt}
	<Dialog title="Daily {daily}" onclose={() => (askingDaily = false)}>
		{#if dailyRun}
			<p>{describeRun(dailyRun)}, {dailyRun.royalsDefeated} of 12 crowns taken.</p>
			<p class="mt-2 text-felt-text">
				Playing again replaces this result, and your share text will say it was attempt {attempt.attemptCount + 1}.
			</p>
		{:else}
			<p>You started today's daily and didn't finish. Starting over counts as attempt {attempt.attemptCount + 1}.</p>
		{/if}
		{#snippet actions()}
			{#if dailyRun}<ShareButton record={dailyRun} />{/if}
			<button type="button" class="btn btn-go" onclick={replayDaily}>{dailyRun ? 'Play again' : 'Start over'}</button>
		{/snippet}
	</Dialog>
{/if}

<style>
	/* Laid out on a fixed scene measured in --u, so the table keeps its arrangement and only its size
	   changes. Text has a floor, because scaled-down text stops being readable. */
	.tabletop {
		--u: min(100vw / 1100, 100dvh / 690);
		position: relative;
		height: 100dvh;
		min-height: 20rem;
		/* Clip, not hidden: focusing a past run must not scroll the table. */
		overflow: clip;
	}
	.scene {
		position: absolute;
		left: 50%;
		top: 0;
		width: calc(1100 * var(--u));
		height: calc(690 * var(--u));
		transform: translateX(-50%);
	}
	.scene > * {
		position: absolute;
	}
	p {
		line-height: 1.3;
	}

	.box {
		left: calc(86 * var(--u));
		top: calc(74 * var(--u));
		width: calc(204 * var(--u));
		height: calc(302 * var(--u));
		rotate: -7deg;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: calc(12 * var(--u));
		color: var(--color-ink);
		background: linear-gradient(90deg, #ece3cf, var(--color-paper) 8% 92%, #ddd2ba);
		box-shadow:
			0 12px 26px rgb(0 0 0 / 0.5),
			inset 0 0 0 calc(7 * var(--u)) var(--color-paper),
			inset 0 0 0 calc(9 * var(--u)) #b3283a;
		border-radius: 3px;
	}
	/* The thumb notch in the lid. */
	.box::before {
		content: '';
		position: absolute;
		top: 0;
		left: 32%;
		right: 32%;
		height: 6%;
		background: #b9ac8c;
		border-radius: 0 0 99px 99px;
	}
	.box-crown {
		width: 46%;
	}
	.box p {
		font-size: max(11px, calc(15 * var(--u)));
		text-align: center;
	}

	button {
		transition: translate 0.14s;
	}
	@media (hover: hover) {
		button:hover {
			translate: 0 -5px;
		}
	}

	.rules {
		left: calc(268 * var(--u));
		top: calc(338 * var(--u));
		width: calc(138 * var(--u));
		height: calc(200 * var(--u));
		rotate: 9deg;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: calc(11 * var(--u));
		padding: calc(20 * var(--u)) calc(15 * var(--u));
		text-align: left;
		color: var(--color-ink);
		background: white;
		border-radius: calc(11 * var(--u));
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.45);
	}
	.rules b {
		font-size: max(14px, calc(21 * var(--u)));
		line-height: 1.1;
	}
	.rules i {
		display: block;
		height: calc(4 * var(--u));
		border-radius: 9px;
		background: #cbd5e1;
	}
	.rules i:not(:last-child) {
		width: 100%;
	}
	/* The one to press: Begin, or the rule card on a first visit. */
	.rules.first,
	.main.first .top {
		outline: calc(4 * var(--u)) solid #ffb900;
	}

	.royal {
		--cw: calc(112 * var(--u));
		left: calc(494 * var(--u));
		top: calc(66 * var(--u));
	}
	.royal .top {
		view-transition-name: royal;
	}
	.under {
		position: absolute;
		inset: 0;
		translate: calc(-7 * var(--u)) calc(7 * var(--u));
		border-radius: calc(var(--cw) * 0.08);
		background: repeating-linear-gradient(-45deg, #d5dbd8 0 2px, #9fb0a9 2px 3px);
		box-shadow: 0 5px 14px rgb(0 0 0 / 0.4);
	}
	.royal-label {
		left: calc(628 * var(--u));
		top: calc(120 * var(--u));
		font-size: max(12px, calc(16 * var(--u)));
		color: var(--color-felt-text);
	}
	.royal-label b,
	.wins b {
		font-size: max(14px, calc(21 * var(--u)));
		color: white;
	}

	.jesters {
		--cw: calc(88 * var(--u));
		left: calc(884 * var(--u));
		top: calc(84 * var(--u));
	}
	.jesters > div {
		rotate: 10deg;
	}
	.jesters > div + div {
		position: absolute;
		left: calc(52 * var(--u));
		top: calc(14 * var(--u));
		rotate: 23deg;
	}

	.deck {
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
	}
	.deck > .card-back {
		position: absolute;
		inset: 0;
	}
	.deck > .card-back:nth-child(1) {
		translate: calc(-9 * var(--u)) calc(9 * var(--u));
	}
	.deck > .card-back:nth-child(2) {
		translate: calc(-5 * var(--u)) calc(5 * var(--u));
	}
	.main {
		--cw: calc(156 * var(--u));
		left: calc(472 * var(--u));
		top: calc(296 * var(--u));
		view-transition-name: tavern;
	}
	.band {
		position: absolute;
		left: -4%;
		right: -4%;
		top: 50%;
		transform: translateY(-50%);
		border-radius: 3px;
		box-shadow: 0 3px 8px rgb(0 0 0 / 0.45);
		text-align: center;
	}
	.main .band {
		padding: calc(13 * var(--u)) 0;
		font-size: max(18px, calc(31 * var(--u)));
		font-weight: 700;
		line-height: 1.15;
		background: #ffb900;
		color: #1f1300;
	}
	.daily {
		--cw: calc(120 * var(--u));
		left: calc(764 * var(--u));
		top: calc(322 * var(--u));
		rotate: 4deg;
	}
	.daily .band {
		padding: calc(10 * var(--u)) 0;
		font-size: max(11px, calc(14 * var(--u)));
		line-height: 1.25;
		background: var(--color-paper);
		color: var(--color-ink);
	}
	.daily b {
		font-size: max(13px, calc(19 * var(--u)));
	}
	.wins {
		left: calc(926 * var(--u));
		top: calc(388 * var(--u));
		font-size: max(12px, calc(16 * var(--u)));
		color: var(--color-felt-text);
	}

	.credit {
		position: absolute;
		right: 1rem;
		bottom: 0.8rem;
		width: 15.5rem;
		font-size: 0.6875rem;
		line-height: 1.4;
		color: var(--color-felt-text);
	}
	.credit a {
		color: white;
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.tabletop :global(.splay) {
		--cw: calc(96 * var(--u));
		left: 19rem;
		right: 19rem;
	}

	/* Phones and tall windows: the same objects, stacked. */
	@media (max-aspect-ratio: 1 / 1) {
		.tabletop {
			--u: min(100vw / 390, 100dvh / 720);
		}
		.scene {
			width: calc(390 * var(--u));
			height: calc(720 * var(--u));
		}
		.box {
			left: calc(22 * var(--u));
			top: calc(24 * var(--u));
			width: calc(140 * var(--u));
			height: calc(206 * var(--u));
			gap: calc(7 * var(--u));
			rotate: -5deg;
		}
		.royal {
			--cw: calc(84 * var(--u));
			left: calc(212 * var(--u));
			top: calc(64 * var(--u));
		}
		.royal-label {
			left: calc(212 * var(--u));
			top: calc(202 * var(--u));
		}
		.royal-label b {
			font-size: max(14px, calc(15 * var(--u)));
		}
		.jesters {
			--cw: calc(42 * var(--u));
			left: calc(316 * var(--u));
			top: calc(84 * var(--u));
		}
		.jesters > div + div {
			left: calc(14 * var(--u));
			top: calc(26 * var(--u));
		}
		.rules {
			left: calc(22 * var(--u));
			top: calc(268 * var(--u));
			width: calc(88 * var(--u));
			height: calc(130 * var(--u));
			padding: calc(13 * var(--u)) calc(10 * var(--u));
			gap: calc(8 * var(--u));
			rotate: -4deg;
		}
		.rules b {
			font-size: max(14px, calc(16 * var(--u)));
		}
		.main {
			--cw: calc(118 * var(--u));
			left: calc(134 * var(--u));
			top: calc(262 * var(--u));
		}
		.main .band {
			font-size: calc(26 * var(--u));
		}
		.daily {
			--cw: calc(86 * var(--u));
			left: calc(282 * var(--u));
			top: calc(272 * var(--u));
		}
		.daily .band {
			left: -8%;
			right: -8%;
			padding: calc(7 * var(--u)) 0;
		}
		.wins {
			left: 0;
			right: 0;
			top: calc(462 * var(--u));
			text-align: center;
		}
		.credit {
			left: 1.25rem;
			right: 1.25rem;
			width: auto;
			bottom: calc(84 * var(--u) + 1.5rem);
			text-align: center;
		}
		.tabletop :global(.splay) {
			--cw: calc(84 * var(--u));
			left: 1.25rem;
			right: 1.25rem;
		}
	}
</style>
