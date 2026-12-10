<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { masteryPct, stars, tier, TIER_LABEL } from '#lib/engine/rating.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let { data } = $props();
	const world = $derived(data.world);
</script>

<svelte:head>
	<title>{world.name} · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap">
	<nav class="crumbs dim"><a href={resolve('/')}>Home</a> › {world.sectionName}</nav>
	<h1>{world.name}</h1>
	<p class="dim blurb">{world.blurb}</p>

	<ol class="path">
		{#each world.skills as s, i (s.id)}
			{@const st = progress.skill(world.exam, s.id)}
			{@const t = tier(st)}
			<li class="node" class:soon={s.itemCount === 0} style:--offset={i % 2 ? '1' : '0'}>
				{#if s.itemCount > 0}
					<a class="card node-card" href={resolve('/play/[world]/[skill]', { world: world.id, skill: s.id })}>
						<span class="badge tier-{t}" aria-hidden="true">{i + 1}</span>
						<span class="info">
							<strong>{s.name}</strong>
							<span class="dim small">
								{TIER_LABEL[t]}{#if st} · {Math.round(masteryPct(st.rating) * 100)}% mastery{/if} · {s.itemCount} questions
							</span>
						</span>
						<Stars count={stars(t)} />
					</a>
				{:else}
					<div class="card node-card" aria-disabled="true">
						<span class="badge" aria-hidden="true">{i + 1}</span>
						<span class="info">
							<strong>{s.name}</strong>
							<span class="dim small">Coming soon</span>
						</span>
					</div>
				{/if}
			</li>
		{/each}
		<li class="node boss soon">
			<div class="card node-card" aria-disabled="true">
				<span class="badge" aria-hidden="true">👑</span>
				<span class="info">
					<strong>Boss round</strong>
					<span class="dim small">Unlocks at Silver on 70% of this world's skills</span>
				</span>
			</div>
		</li>
	</ol>
</main>

<style>
	main {
		padding-bottom: 48px;
	}
	.crumbs {
		font-size: 0.9rem;
		margin-bottom: 6px;
	}
	.crumbs a {
		color: inherit;
	}
	h1 {
		font-size: 1.8rem;
	}
	.blurb {
		margin: 4px 0 20px;
	}
	.path {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.node {
		padding-left: calc(var(--offset, 0) * 24px);
		transition: padding 0.2s;
	}
	.node-card {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
		color: var(--text);
		text-decoration: none;
	}
	a.node-card:hover {
		border-color: var(--primary);
		transform: translateY(-1px);
	}
	.soon .node-card {
		opacity: 0.55;
	}
	.badge {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		font-weight: 800;
		background: var(--surface-2);
		color: var(--text-dim);
		border: 3px solid var(--border);
	}
	.tier-bronze {
		border-color: var(--bronze);
		color: var(--text);
	}
	.tier-silver {
		border-color: var(--silver);
		color: var(--text);
	}
	.tier-gold,
	.tier-mastered {
		border-color: var(--gold);
		color: var(--text);
	}
	.info {
		flex: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
	}
	.small {
		font-size: 0.85rem;
	}
	@media (max-width: 380px) {
		.node {
			padding-left: 0;
		}
	}
</style>
