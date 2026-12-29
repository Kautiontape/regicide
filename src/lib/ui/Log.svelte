<script lang="ts">
	import type { LogEntry } from '#lib/engine/index.js';

	interface Props {
		entries: LogEntry[];
		/** Written on a sheet instead of on the felt, so in ink. */
		paper?: boolean;
	}
	let { entries, paper = false }: Props = $props();

	const recent = $derived(entries.slice(-30).reverse());

	const ICON: Record<LogEntry['kind'], string> = {
		play: '▶',
		jester: '🃏',
		heal: '♥',
		draw: '♦',
		shield: '♠',
		double: '♣',
		damage: '⚔',
		defeat: '✓',
		newRoyal: '👑',
		win: '🏆',
		lose: '💀',
		discard: '–'
	};

	/** Suit lines already start with their suit, which the icon column shows. */
	const words = (e: LogEntry) => (e.text.startsWith(ICON[e.kind]) ? e.text.slice(ICON[e.kind].length).trim() : e.text);

	const COLOR: Partial<Record<LogEntry['kind'], string>> = {
		heal: 'text-red-400',
		draw: 'text-amber-300',
		shield: 'text-blue-300',
		double: 'text-emerald-300',
		damage: 'text-red-300',
		defeat: 'text-amber-300',
		newRoyal: 'text-amber-200',
		win: 'text-amber-300',
		lose: 'text-red-400',
		jester: 'text-purple-300'
	};
	const INK: Partial<Record<LogEntry['kind'], string>> = {
		damage: 'text-red-700',
		lose: 'text-red-700',
		shield: 'text-blue-700',
		defeat: 'font-bold text-ink',
		win: 'font-bold text-ink'
	};
</script>

<div class="log flex-1 min-h-0 flex flex-col overflow-hidden">
	<div class="lines flex-1 overflow-y-auto text-xs space-y-1 pr-1 pb-6">
		{#each recent as e}
			<div class="flex gap-2 {(paper ? INK : COLOR)[e.kind] ?? (paper ? 'text-ink' : 'text-slate-200')}">
				<span class="opacity-70 w-4 text-center">{ICON[e.kind]}</span>
				<span class="flex-1 leading-snug first-letter:uppercase">{words(e)}</span>
			</div>
		{/each}
	</div>
</div>

<style>
	/* Older lines fade out, so nothing is cut through the middle. */
	.lines {
		mask-image: linear-gradient(black calc(100% - 2rem), transparent);
	}
</style>
