<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import BossRound from '#lib/games/boss/BossRound.svelte';
	import { games } from '#lib/games/store.svelte.ts';
	import { worldBossUnlock } from '#lib/games/unlock.ts';
	import { filterReported } from '#lib/engine/select.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { data } = $props();
	const unlock = $derived(worldBossUnlock(data.world));
	const pool = $derived(filterReported(data.pool, progress.data.hidden));
	const reviewRequired = $derived(!!games.data.bossReview[data.world.id]);
	const qualified = $derived(unlock.unlocked || (games.data.bossTries[data.world.id] ?? 0) > 0);
	const canFight = $derived(progress.ready && games.ready && qualified && !reviewRequired && pool.length >= 3);
	// Keep the active fight and its result visible when a loss locks the next attempt.
	let activeWorld = $state<string>();
	onMount(() => games.init());
	$effect(() => {
		if (activeWorld && activeWorld !== data.world.id) activeWorld = undefined;
	});
</script>

<svelte:head>
	<title>{data.world.name} Gauntlet · Brainhack</title>
</svelte:head>

{#if canFight || activeWorld === data.world.id}
	{#key data.world.id}
		<BossRound world={data.world} {pool} onStart={() => (activeWorld = data.world.id)} />
	{/key}
{:else if !progress.ready || !games.ready}
	<main class="wrap"><p class="dim">Loading…</p></main>
{:else}
	<TopBar />
	<main class="wrap locked">
		<a class="chip back" href={resolve('/world/[world]', { world: data.world.id })}><Icon name="back" size={16} /> {data.world.name}</a>
		<div class="card box">
			<span class="seal" aria-hidden="true"><Icon name="lock" size={34} stroke={2} /></span>
			<h1>{data.world.name} Gauntlet</h1>
			{#if reviewRequired}
				<p class="dim">Complete a review round to unlock your rematch.</p>
				<a class="btn btn-primary btn-block" href={`${resolve('/review')}?boss=${encodeURIComponent(data.world.id)}`}>Go to review</a>
			{:else if data.pool.length < 3}
				<p class="dim">This world's boss arrives once its questions do.</p>
			{:else if pool.length < 3}
				<p class="dim">At least three available questions are needed for this boss.</p>
			{:else}
				<p class="dim">Reach Silver on {unlock.need} of this world's {unlock.total} skills to unlock the boss.</p>
				<p class="count"><strong>{unlock.met}</strong> / {unlock.need} at Silver</p>
				<div class="bar" aria-hidden="true"><span style:width="{(unlock.met / Math.max(1, unlock.need)) * 100}%"></span></div>
			{/if}
			{#if !reviewRequired}
				<a class="btn btn-primary btn-block" href={resolve('/world/[world]', { world: data.world.id })}>Train on the map</a>
			{/if}
		</div>
	</main>
{/if}

<style>
	.locked {
		display: grid;
		gap: 16px;
		padding-bottom: 40px;
	}
	.back {
		justify-self: start;
		color: var(--text-dim);
	}
	.box {
		display: grid;
		justify-items: center;
		gap: 10px;
		padding: 28px 18px;
		text-align: center;
		border-radius: 24px;
	}
	.box p {
		margin: 0;
	}
	.seal {
		display: grid;
		place-items: center;
		width: 84px;
		height: 84px;
		border-radius: 50%;
		border: 4px dashed var(--bad);
		background: var(--bad-bg);
		color: var(--bad);
	}
	h1 {
		font-size: 1.8rem;
	}
	.count strong {
		font-family: var(--display);
		font-size: 1.6rem;
		color: var(--silver);
	}
	.bar {
		width: 100%;
		max-width: 280px;
		height: 10px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: var(--silver);
	}
</style>
