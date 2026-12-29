<script lang="ts">
	import Wordmark from './Wordmark.svelte';
</script>

<!-- The box the cards came in, open and empty because they're on the table. Printed like the card backs.
     Sized by --bw, the width of its front. press/src/art.mjs draws the same box for the store art. -->
<div class="tuck">
	<div class="solid">
		<i class="inside"></i>
		<i class="lid"></i>
		<i class="flap left"></i>
		<i class="flap right"></i>
		<i class="side"></i>
		<div class="front">
			<div class="label">
				<h1 class="w-[86%]"><Wordmark /></h1>
				<p>Twelve royals.<br />Don't die.</p>
			</div>
		</div>
	</div>
</div>

<style>
	.tuck {
		--bh: calc(var(--bw) * 1.36);
		--bd: calc(var(--bw) * 0.24);
		width: var(--bw);
		height: var(--bh);
		perspective: calc(var(--bw) * 4.7);
		filter: drop-shadow(0 calc(var(--bw) * 0.03) calc(var(--bw) * 0.05) rgb(0 0 0 / 0.45));
	}
	.solid {
		position: relative;
		width: 100%;
		height: 100%;
		transform-style: preserve-3d;
		transform: rotateX(-13deg) rotateY(-22deg);
	}
	.solid > * {
		position: absolute;
		display: block;
	}
	.inside {
		inset: 0;
		background: linear-gradient(#6d5c40, #2e2415 30%);
		transform: translateZ(calc(var(--bd) / -2));
	}
	/* Hinged on the back, with the rounded tongue that tucks in. */
	.lid {
		left: 0;
		bottom: 100%;
		width: 100%;
		height: calc(var(--bd) * 1.4);
		border-radius: calc(var(--bd) * 0.42) calc(var(--bd) * 0.42) 0 0;
		background: linear-gradient(0deg, #b9ad90, #d9cfb8 14%, #e9e0cb 66%, #c4b899 68%, #efe7d4 71%);
		transform-origin: 50% 100%;
		transform: translateZ(calc(var(--bd) / -2)) rotateX(12deg);
	}
	.flap {
		bottom: 100%;
		width: var(--bd);
		height: calc(var(--bd) * 0.8);
		background: linear-gradient(0deg, #b9ad90, #d9cfb8 25%, #efe7d4);
		clip-path: polygon(0 100%, 8% 12%, 18% 0, 82% 0, 92% 12%, 100% 100%);
		transform-origin: 50% 100%;
	}
	.left {
		left: calc(var(--bd) / -2);
		transform: rotateY(-90deg) rotateX(-52deg);
	}
	.right {
		right: calc(var(--bd) / -2);
		transform: rotateY(90deg) rotateX(-52deg);
	}
	.side,
	.front {
		--check: calc(var(--bw) * 0.048);
		background: repeating-conic-gradient(#8f1d2c 0 25%, #b3283a 0 50%) 50% / var(--check) var(--check);
	}
	.side {
		top: 0;
		right: calc(var(--bd) / -2);
		width: var(--bd);
		height: 100%;
		box-shadow:
			inset 0 0 0 calc(var(--bw) * 0.028) #fdfaf2,
			inset 0 0 0 var(--bw) rgb(20 5 0 / 0.32);
		transform: rotateY(90deg);
	}
	.front {
		inset: 0;
		display: flex;
		justify-content: center;
		align-items: flex-start;
		box-shadow: inset 0 0 0 calc(var(--bw) * 0.045) #fdfaf2;
		/* The thumb notch. */
		mask: radial-gradient(
			circle calc(var(--bw) * 0.13) at 50% 0,
			transparent calc(100% - 1px),
			#000 100%
		);
		transform: translateZ(calc(var(--bd) / 2));
	}
	.label {
		width: 84%;
		margin-top: calc(var(--bw) * 0.24);
		padding: calc(var(--bw) * 0.075) 0 calc(var(--bw) * 0.07);
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: calc(var(--bw) * 0.045);
		background: var(--color-paper);
		color: var(--color-ink);
		border-radius: calc(var(--bw) * 0.045);
		box-shadow:
			inset 0 0 0 calc(var(--bw) * 0.018) var(--color-paper),
			inset 0 0 0 calc(var(--bw) * 0.026) #b3283a;
	}
	.label p {
		font-size: max(11px, calc(var(--bw) * 0.076));
		line-height: 1.25;
		text-align: center;
	}
</style>
