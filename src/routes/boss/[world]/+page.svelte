<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import BossRound from '#lib/games/boss/BossRound.svelte';
	import { worldBossUnlock } from '#lib/games/unlock.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { data } = $props();
	const unlock = $derived(worldBossUnlock(data.world));
	// Once the fight starts it stays open, even if a miss drops a skill below Silver mid-fight.
	let entered = $state(false);
	$effect(() => {
		if (progress.ready && unlock.unlocked && data.pool.length >= 3) entered = true;
	});
</script>

<svelte:head>
	<title>{data.world.name} Gauntlet · Brainhack</title>
</svelte:head>

{#if entered}
	{#key data.world.id}
		<BossRound world={data.world} pool={data.pool} />
	{/key}
{:else if !progress.ready}
	<main class="wrap"><p class="dim">Loading…</p></main>
{:else}
	<TopBar />
	<main class="wrap locked">
		<a class="chip back" href={resolve('/world/[world]', { world: data.world.id })}><Icon name="back" size={16} /> {data.world.name}</a>
		<div class="card box">
			<span class="seal" aria-hidden="true"><Icon name="lock" size={34} stroke={2} /></span>
			<h1>{data.world.name} Gauntlet</h1>
			{#if unlock.total === 0 || data.pool.length < 3}
				<p class="dim">This world's boss arrives once its questions do.</p>
			{:else}
				<p class="dim">Reach Silver on {unlock.need} of this world's {unlock.total} skills to unlock the boss.</p>
				<p class="count"><strong>{unlock.met}</strong> / {unlock.need} at Silver</p>
				<div class="bar" aria-hidden="true"><span style:width="{(unlock.met / Math.max(1, unlock.need)) * 100}%"></span></div>
			{/if}
			<a class="btn btn-primary btn-block" href={resolve('/world/[world]', { world: data.world.id })}>Train on the map</a>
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
