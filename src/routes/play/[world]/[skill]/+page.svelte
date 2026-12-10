<script lang="ts">
	import Round from '#lib/components/Round.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>{data.skill.name} · Brainhack</title>
</svelte:head>

{#key `${data.world.id}/${data.skill.id}`}
	<Round world={data.world} skill={data.skill} pool={data.pool} />
{/key}
