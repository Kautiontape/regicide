<script lang="ts">
	import { onMount } from 'svelte';
	import { game } from '#lib/store.svelte.js';
	import type { RuleId } from '#lib/engine/index.js';

	/* ───────── persistence ───────── */

	const DONE_KEY = 'regicide:tutorialDone:v1';
	const ACKED_KEY = 'regicide:tutorialAcked:v1';

	function loadAcked(): Set<string> {
		if (typeof localStorage === 'undefined') return new Set();
		try {
			const raw = localStorage.getItem(ACKED_KEY);
			if (!raw) return new Set();
			const arr = JSON.parse(raw);
			if (!Array.isArray(arr)) return new Set();
			return new Set(arr.filter((x) => typeof x === 'string'));
		} catch {
			return new Set();
		}
	}

	function saveAcked(set: Set<string>) {
		if (typeof localStorage === 'undefined') return;
		localStorage.setItem(ACKED_KEY, JSON.stringify([...set]));
	}

	function markTutorialDone() {
		if (typeof localStorage === 'undefined') return;
		localStorage.setItem(DONE_KEY, '1');
	}

	let acked = $state<Set<string>>(new Set());

	onMount(() => {
		acked = loadAcked();
	});

	function ack(id: string) {
		const next = new Set(acked);
		next.add(id);
		acked = next;
		saveAcked(next);
	}

	/** Mark every rule the scripted Jack-of-Hearts run already taught the player as
	 *  acknowledged, so the contextual one-shots don't re-explain them after the tutorial. */
	function ackTutorialCoveredRules() {
		const covered = ['spadesShield', 'diamondsDraw', 'clubsDouble', 'companion', 'suitImmunity', 'exactKill'];
		const next = new Set(acked);
		for (const id of covered) next.add(`rule:${id}`);
		next.add('script:end');
		acked = next;
		saveAcked(next);
	}

	/* ───────── prompt definitions ───────── */

	type Prompt = {
		id: string;
		title: string;
		body: string;
		/** Optional callback fired on dismiss in addition to the standard ack. */
		onDismiss?: () => void;
	};

	const gs = $derived(game.state);
	const inTutorial = $derived(!!gs?.config.tutorial);
	/** True only while the scripted run is still in progress. config.tutorial stays set for
	 *  the whole game, but once the End message is dismissed the player should get the full
	 *  contextual-prompt experience like any normal run. */
	const tutorialActive = $derived(inTutorial && !acked.has('script:end'));

	/** Rule-firing one-shots: each shows once when seenRules transitions from 0 → 1. The acked
	 *  set persists across games so the player only sees each lesson the first time the rule
	 *  ever fires for them. */
	function ruleOneShot(rule: RuleId, prompt: Omit<Prompt, 'id'>): Prompt | null {
		const id = `rule:${rule}`;
		if (acked.has(id)) return null;
		if (game.ruleSeen(rule) === 0) return null;
		return { id, ...prompt };
	}

	/* ───────── scripted prompts (tutorial mode only) ───────── */

	function scriptedPrompt(): Prompt | null {
		if (!gs || !inTutorial) return null;
		if (gs.phase === 'won' || gs.phase === 'lost') return null;
		// Scripted prompts are gated on the ack set so each step only shows once per game.
		const skip = (id: string) => acked.has(id);

		// Once the Jack falls, run the wrap-up — but only after the three rule one-shots that
		// fire on T4 (companion, suitImmunity, exactKill) have each been acknowledged. Letting
		// the End message preempt them would skip the scripted teaching beats.
		const jackDown = gs.turn >= 5 || (gs.currentEnemy && gs.currentEnemy.rank !== 'J');
		if (jackDown) {
			const t4Lessons = ['rule:companion', 'rule:suitImmunity', 'rule:exactKill'];
			const allAcked = t4Lessons.every((id) => acked.has(id));
			if (!allAcked) return null;
			if (acked.has('script:end')) return null;
			return {
				id: 'script:end',
				title: "You're ready",
				body: "That's the core loop. Eleven royals to go, and the deck won't be this kind to you. Good luck.",
				onDismiss: () => {
					markTutorialDone();
					ackTutorialCoveredRules();
				}
			};
		}

		if (gs.turn === 1 && gs.phase === 'play' && !skip('script:t1-pre')) {
			return {
				id: 'script:t1-pre',
				title: 'Your turn',
				body: 'Pick the 5 of spades, then Play.'
			};
		}
		if (gs.turn === 1 && gs.phase === 'damage' && !skip('script:t1-damage')) {
			return {
				id: 'script:t1-damage',
				title: '♠ Shield',
				body:
					"Your ♠ takes 5 off the Jack's 10, all battle. Now discard 5 or more to cover the rest."
			};
		}
		if (gs.turn === 2 && gs.phase === 'play' && !skip('script:t2-pre')) {
			return { id: 'script:t2-pre', title: 'Your turn', body: 'Diamonds draw. Play the 4 of diamonds.' };
		}
		if (gs.turn === 2 && gs.phase === 'damage' && !skip('script:t2-damage')) {
			return {
				id: 'script:t2-damage',
				title: '♦ Draw',
				body:
					"That filled your hand. Your shield is still up, so it's 5 to cover again."
			};
		}
		if (gs.turn === 3 && gs.phase === 'play' && !skip('script:t3-pre')) {
			return { id: 'script:t3-pre', title: 'Your turn', body: 'Clubs hit twice as hard. Play the 3 of clubs.' };
		}
		if (gs.turn === 3 && gs.phase === 'damage' && !skip('script:t3-damage')) {
			return {
				id: 'script:t3-damage',
				title: '♣ Double',
				body:
					'That 3 hit for 6. Save big clubs for when it counts.'
			};
		}
		if (gs.turn === 4 && gs.phase === 'play' && !skip('script:t4-pre')) {
			return {
				id: 'script:t4-pre',
				title: 'Big finish',
				body: 'An Ace joins any card. Pick the Ace of spades and the 4 of hearts together.'
			};
		}
		return null;
	}

	/* ───────── contextual one-shots ───────── */

	function contextualPrompt(): Prompt | null {
		if (!gs) return null;

		// New royal tier — surface as the player enters the play phase against them, so the
		// stat reminder lands before they pick cards.
		if (gs.phase === 'play' && gs.currentEnemy?.rank === 'Q' && !acked.has('royal:queen')) {
			return {
				id: 'royal:queen',
				title: 'Queen',
				body: 'The Queens have 30 health and hit for 15.'
			};
		}
		if (gs.phase === 'play' && gs.currentEnemy?.rank === 'K' && !acked.has('royal:king')) {
			return {
				id: 'royal:king',
				title: 'King',
				body: 'The Kings have 40 health and hit for 20.'
			};
		}

		// Selection-time hint: same-rank combo. Fires the moment a legal multi-card selection
		// appears, before commit, so the player notices it as a choice rather than as a fact.
		// Suppressed while the script is still running — the player is following turn-specific
		// instructions and shouldn't get a curveball mid-script.
		if (!tutorialActive && gs.phase === 'play' && game.selected.length >= 2 && !acked.has('hint:sameRankPicked')) {
			const sel = gs.hand.filter((c) => game.selected.includes(c.id));
			if (sel.length >= 2 && sel.every((c) => c.rank === sel[0].rank) && sel[0].rank !== 'A') {
				const sum = sel.reduce((s, c) => s + c.value, 0);
				if (sum <= 10) {
					return {
						id: 'hint:sameRankPicked',
						title: 'Same-rank combo',
						body:
							'These play as one card: the damage adds up and every power fires.'
					};
				}
			}
		}

		// Rule-firing one-shots (after a play has resolved). Order matters: most "wow" rules first.
		const order: Array<[RuleId, Omit<Prompt, 'id'>]> = [
			[
				'companion',
				{
					title: 'Animal Companion',
					body:
						'Pair an Ace with any one card: the damage adds up and both powers fire.',
				}
			],
			[
				'suitImmunity',
				{
					title: 'Suit immunity',
					body: 'That card hit, but its power did nothing. Royals are immune to their own suit.',
				}
			],
			[
				'exactKill',
				{
					title: 'Exact kill',
					body:
						'Hit a royal for exactly its health and it goes on top of the tavern. Draw it, and it fights for you.',
				}
			],
			[
				'overkill',
				{
					title: 'Overkill',
					body: 'More damage than it had health, so the royal goes to the discard, not the tavern.'
				}
			],
			[
				'sameRankCombo',
				{
					title: 'Same-rank combo',
					body: 'These play as one card: the damage adds up and every power fires.'
				}
			],
			[
				'heartsHeal',
				{
					title: '♥ Hearts heal',
					body: 'That many cards went from the discard to the bottom of the tavern.'
				}
			],
			[
				'jesterAbility',
				{ title: 'New hand', body: 'That Jester is spent. The royal is still immune to its suit.' }
			]
		];
		// While the script is still running, only the T4 lessons (companion / immunity /
		// exactKill) should be allowed to surface as contextual prompts. Everything else —
		// overkill from a deviating play, sameRankCombo from an experimental selection, etc.
		// — would otherwise interrupt the script with off-topic teaching beats. Those rules
		// will resurface naturally on later plays once the End message is dismissed.
		const T4_LESSONS: RuleId[] = ['companion', 'suitImmunity', 'exactKill'];
		for (const [rule, prompt] of order) {
			if (tutorialActive && !T4_LESSONS.includes(rule)) continue;
			const p = ruleOneShot(rule, prompt);
			if (p) return p;
		}

		return null;
	}

	/* ───────── selection ─────────
	 * Priority: scripted (tutorial only) → contextual. */

	const current = $derived<Prompt | null>(scriptedPrompt() ?? contextualPrompt());

	function dismiss() {
		const c = current;
		if (!c) return;
		ack(c.id);
		c.onDismiss?.();
	}
</script>

{#if current}
	<!-- A small rule card. The board puts it in the gap between the royal and the hand. -->
	<div class="slip slip-in flex items-start gap-3 max-w-md px-4 py-3" role="status">
		<div class="text-sm leading-snug">
			<b class="block">{current.title}</b>
			{current.body}
		</div>
		<button
			type="button"
			onclick={dismiss}
			class="shrink-0 rounded px-3 py-1.5 text-xs font-bold bg-ink text-white hover:bg-black"
		>
			OK
		</button>
	</div>
{/if}
