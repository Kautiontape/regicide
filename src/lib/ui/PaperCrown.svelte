<script lang="ts">
	import { back, front, VIEW_BOX } from './paper-crown.js';

	interface Props {
		/** 'back' goes behind whatever is wearing it and 'front' over it. */
		part: 'back' | 'front';
	}
	let { part }: Props = $props();
	const id = $props.id();
</script>

<!-- A crown something can wear. Crown.svelte is the flat one, for printed marks and tallies. -->
<svg viewBox={VIEW_BOX} aria-hidden="true" class="block w-full overflow-visible">
	{#if part === 'back'}
		<linearGradient id="{id}-in" x2="0" y2="1">
			<stop stop-color="#e6d3a3" />
			<stop offset="1" stop-color="#a98a52" />
		</linearGradient>
		<path d={back.paper} fill="url(#{id}-in)" />
		{#each back.dots as d, i (i)}<ellipse cx={d.x} cy={d.y} rx={d.rx} ry={d.ry} fill="#a11722" />{/each}
	{:else}
		<linearGradient id="{id}-gold">
			<stop stop-color="#d98c0a" />
			<stop offset="0.3" stop-color="#fdc52f" />
			<stop offset="0.55" stop-color="#fbbf24" />
			<stop offset="1" stop-color="#c97c06" />
		</linearGradient>
		<linearGradient id="{id}-band">
			<stop stop-color="#c06f05" />
			<stop offset="0.3" stop-color="#f7a516" />
			<stop offset="0.55" stop-color="#f59e0b" />
			<stop offset="1" stop-color="#b06204" />
		</linearGradient>
		<path d={front.paper} fill="url(#{id}-gold)" />
		{#each front.folds as d, i (i)}<path {d} fill="#8a4b04" opacity="0.13" />{/each}
		<path d={front.band} fill="url(#{id}-band)" />
		<path d={front.seam} stroke="#8a4b04" stroke-width="0.7" opacity="0.6" />
		{#each front.dots as d, i (i)}<ellipse cx={d.x} cy={d.y} rx={d.rx} ry={d.ry} fill="#d3202c" />{/each}
	{/if}
</svg>
