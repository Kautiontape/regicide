<script lang="ts">
	const rows = [
		{ glyph: '♥', color: 'text-red-300', name: 'Heal', text: 'That many discarded cards go under the tavern.' },
		{ glyph: '♦', color: 'text-amber-200', name: 'Draw', text: 'Draw that many cards, up to a full hand.' },
		{ glyph: '♣', color: 'text-emerald-200', name: 'Double', text: 'This attack does twice the damage.' },
		{ glyph: '♠', color: 'text-blue-200', name: 'Shield', text: 'The royal hits for that much less, all battle. Adds up.' }
	];
</script>

<div class="space-y-2.5">
	{#each rows as r (r.glyph)}
		<div class="flex gap-3">
			<span class="{r.color} text-xl leading-none w-5 text-center" aria-hidden="true">{r.glyph}</span>
			<span><b>{r.name}.</b> {r.text}</span>
		</div>
	{/each}
	<p class="pt-1 text-felt-text">
		Every card also does its value in damage. A royal is immune to its own suit: those cards still hit, but
		their power does nothing.
	</p>
</div>
