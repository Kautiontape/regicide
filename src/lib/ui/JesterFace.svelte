<script lang="ts">
	import JesterIcon from './JesterIcon.svelte';
</script>

<!-- Sized by --cw, like Card. -->
<span class="jester bg-gradient-to-br from-purple-500 to-pink-500 text-amber-200" aria-hidden="true">
	<JesterIcon size="calc(var(--cw) * 0.56)" />
</span>

<style>
	.jester {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--cw);
		height: calc(var(--cw) * 1.5);
		border-radius: calc(var(--cw) * 0.12);
		border: 2px solid rgb(255 255 255 / 0.85);
		box-shadow: 0 2px 6px rgb(0 0 0 / 0.4);
	}
</style>
