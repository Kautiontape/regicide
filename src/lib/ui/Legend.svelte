<script lang="ts">
	const powers = [
		{ glyph: '♥', red: true, name: 'Heal', text: 'That many discarded cards go under the tavern.' },
		{ glyph: '♦', red: true, name: 'Draw', text: 'Draw that many cards, up to a full hand.' },
		{ glyph: '♣', red: false, name: 'Double', text: 'This attack does twice the damage.' },
		{ glyph: '♠', red: false, name: 'Shield', text: 'The royal hits for that much less, all battle. Adds up.' }
	];
</script>

<div class="cards">
	{#each powers as p (p.glyph)}
		<div class="power">
			<span class={['pip', p.red ? 'text-red-600' : 'text-slate-900']} aria-hidden="true">{p.glyph}</span>
			<b>{p.name}</b>
			<span>{p.text}</span>
		</div>
	{/each}
</div>
<p class="slip note">
	Every card also hits for its value. A royal is immune to its own suit: those cards still hit, but their power does
	nothing.
</p>

<style>
	.cards {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 10rem));
		justify-content: center;
		gap: 0.75rem;
	}
	@media (min-width: 40rem) {
		.cards {
			grid-template-columns: repeat(4, minmax(0, 10rem));
		}
	}
	.power {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 0.9rem 0.8rem 1.1rem;
		border-radius: 0.75rem;
		background: white;
		color: var(--color-ink);
		text-align: center;
		box-shadow: 0 5px 16px rgb(0 0 0 / 0.45);
	}
	.power:nth-child(odd) {
		rotate: -1.2deg;
	}
	.power:nth-child(even) {
		rotate: 0.9deg;
	}
	.pip {
		font-size: 2.6rem;
		line-height: 1;
	}
	b {
		margin: 0.3rem 0 0.25rem;
		font-size: 1.0625rem;
	}
	.note {
		position: relative;
		max-width: 27rem;
		margin: 0.9rem auto 0.2rem;
		padding: 0.6rem 1rem;
		text-align: center;
	}
</style>
