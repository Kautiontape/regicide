<script lang="ts">
	import { onMount } from 'svelte';
	import { game } from '#lib/store.svelte.js';
	import Table from '#lib/ui/Table.svelte';
	import Board from '#lib/ui/Board.svelte';

	onMount(() => {
		game.init();
	});
</script>

<svelte:head>
	<title>Paper Crowns</title>
</svelte:head>

{#if game.state}
	<Board />
{:else}
	<Table />
{/if}
