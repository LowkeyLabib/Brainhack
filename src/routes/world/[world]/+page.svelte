<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { masteryPct, stars, tier, TIER_LABEL } from '#lib/engine/rating.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { onMount } from 'svelte';
	import { games } from '#lib/games/store.svelte.ts';
	import { worldBossUnlock } from '#lib/games/unlock.ts';

	let { data } = $props();
	const world = $derived(data.world);

	// The path winds between these horizontal positions (percent of the map width).
	const XS = [24, 62, 76, 38];
	const ROW = 124;
	const BOSS_ROW = 190;

	const nodes = $derived(
		world.skills.map((s, i) => {
			const st = progress.skill(world.exam, s.id);
			const t = tier(st);
			return {
				skill: s,
				i,
				x: XS[i % XS.length]!,
				y: i * ROW + ROW / 2,
				open: s.itemCount > 0,
				tier: t,
				stars: stars(t),
				mastery: st ? Math.round(masteryPct(st.rating) * 100) : null
			};
		})
	);

	// "You are here": the last skill played in this world, else the first open skill not yet at Gold.
	const current = $derived.by(() => {
		const lp = progress.data.lastPlayed;
		const open = nodes.filter((n) => n.open);
		if (lp?.world === world.id) {
			const n = open.find((o) => o.skill.id === lp.skill);
			if (n) return n.i;
		}
		return (open.find((n) => n.stars < 3) ?? open[0])?.i ?? -1;
	});

	const bossY = $derived(nodes.length * ROW + 56);
	const height = $derived(nodes.length * ROW + BOSS_ROW);

	function seg(ax: number, ay: number, bx: number, by: number) {
		const my = (ay + by) / 2;
		return `M${ax} ${ay} C${ax} ${my} ${bx} ${my} ${bx} ${by}`;
	}
	const segments = $derived([
		...nodes.slice(1).map((n, k) => ({ d: seg(nodes[k]!.x, nodes[k]!.y, n.x, n.y), lit: n.i <= current || n.stars > 0 })),
		...(nodes.length ? [{ d: seg(nodes.at(-1)!.x, nodes.at(-1)!.y, 50, bossY), lit: false }] : [])
	]);

	// Boss node (M4): unlock progress, and the trophy once won.
	const boss = $derived(worldBossUnlock(world));
	const trophy = $derived(games.data.trophies[world.id]);
	const bossReady = $derived(boss.unlocked || (games.data.bossTries[world.id] ?? 0) > 0);
	const bossReview = $derived(!!games.data.bossReview[world.id]);
	onMount(() => games.init());

	const earned = $derived(nodes.filter((n) => n.open).reduce((a, n) => a + n.stars, 0));
	const maxStars = $derived(nodes.filter((n) => n.open).length * 3);
</script>

<svelte:head>
	<title>{world.name} · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap">
	<a class="chip back" href={resolve('/')}><Icon name="back" size={16} /> Home</a>

	<header class="head">
		<p class="eyebrow">{world.sectionName} world</p>
		<h1>{world.name}</h1>
		<p class="dim blurb">{world.blurb}</p>
		{#if maxStars}
			<p class="tally">
				<span class="chip"><Icon name="star" size={15} class="gold" /> {earned} / {maxStars}</span>
				<span class="chip">{world.itemCount} questions</span>
			</p>
		{/if}
	</header>

	<ol class="map" style:height="{height}px" aria-label="{world.name} skill path">
		<svg class="trail" viewBox="0 0 100 {height}" preserveAspectRatio="none" aria-hidden="true">
			{#each segments as s, k (k)}
				<path d={s.d} class:lit={s.lit} vector-effect="non-scaling-stroke" />
			{/each}
		</svg>

		{#each nodes as n (n.skill.id)}
			{@const side = n.x < 50 ? 'right' : 'left'}
			{@const here = n.i === current}
			<li
				class="stop {side}"
				class:here
				class:locked={!n.open}
				style:top="{n.y}px"
				style:--x="{n.x}%"
				style:--d="{n.i * 70}ms"
			>
				{#if n.open}
					<a href={resolve('/play/[world]/[skill]', { world: world.id, skill: n.skill.id })}>
						<span class="node tier-{n.tier}">
							{#if n.stars === 3}<Icon name="star" size={28} />{:else}{n.i + 1}{/if}
						</span>
						<span class="label">
							{#if here}<span class="here-tag"><Icon name="play" size={11} /> Play</span>{/if}
							<strong>{n.skill.name}</strong>
							<span class="meta">
								<Stars count={n.stars} size={14} />
								{TIER_LABEL[n.tier]}{#if n.mastery !== null} · {n.mastery}%{/if}
							</span>
						</span>
					</a>
				{:else}
					<div aria-disabled="true">
						<span class="node"><Icon name="lock" size={22} stroke={2} /></span>
						<span class="label">
							<strong>{n.skill.name}</strong>
							<span class="meta">Coming soon</span>
						</span>
					</div>
				{/if}
			</li>
		{/each}

		<li class="stop boss" class:ready={bossReady} class:won={!!trophy} style:top="{bossY}px" style:--x="50%" style:--d="{nodes.length * 70}ms">
			{#if bossReady}
				<a href={resolve('/boss/[world]', { world: world.id })}>
					<span class="node"><Icon name={trophy ? 'trophy' : 'shield'} size={30} stroke={2} /></span>
					<span class="label">
						<span class="boss-tag">{bossReview ? 'Review to retry' : trophy ? 'Cleared' : 'Boss ready'}</span>
						<strong>{world.name} Gauntlet</strong>
						<span class="meta">{bossReview ? 'Complete one review round' : trophy ? 'Trophy won · fight again for XP' : 'Up to 10 hard questions · 3 hearts'}</span>
					</span>
				</a>
			{:else}
				<div aria-disabled="true">
					<span class="node"><Icon name="shield" size={30} stroke={2} /></span>
					<span class="label">
						<span class="boss-tag">Boss</span>
						<strong>{world.name} Gauntlet</strong>
						<span class="meta">
							{#if boss.total}Silver on {boss.met} of {boss.need} skills to unlock{:else}Unlocks at Silver on 70% of this world's skills{/if}
						</span>
						{#if boss.total}<span class="boss-bar" aria-hidden="true"><span style:width="{(boss.met / boss.need) * 100}%"></span></span>{/if}
					</span>
				</div>
			{/if}
		</li>
	</ol>
</main>

<BottomNav />

<style>
	main {
		padding-bottom: 32px;
	}
	.back {
		margin-bottom: 14px;
		color: var(--text-dim);
	}
	.back:hover {
		color: var(--text);
	}
	.eyebrow {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}
	h1 {
		font-size: 2.3rem;
		margin: 4px 0 6px;
	}
	.blurb {
		margin: 0;
	}
	.tally {
		display: flex;
		gap: 8px;
		margin: 14px 0 0;
	}
	.tally :global(.gold) {
		color: var(--gold);
	}

	.map {
		position: relative;
		list-style: none;
		margin: 18px 0 0;
		padding: 0;
	}
	.trail {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.trail path {
		fill: none;
		stroke: var(--border);
		stroke-width: 5;
		stroke-linecap: round;
		stroke-dasharray: 2 12;
	}
	.trail path.lit {
		stroke: var(--accent);
		stroke-dasharray: none;
		opacity: 0.85;
	}

	.stop {
		position: absolute;
		left: 0;
		right: 0;
		height: 0;
		animation: bh-rise 0.45s ease both;
		animation-delay: var(--d);
	}
	.stop > a,
	.stop > div {
		position: absolute;
		top: 0;
		display: flex;
		align-items: center;
		gap: 12px;
		transform: translateY(-50%);
		color: var(--text);
		text-decoration: none;
	}
	.stop.right > a,
	.stop.right > div {
		left: calc(var(--x) - 36px);
		right: 0;
	}
	.stop.left > a,
	.stop.left > div {
		right: calc(100% - var(--x) - 36px);
		left: 0;
		flex-direction: row-reverse;
		text-align: right;
	}

	.node {
		flex: none;
		display: grid;
		place-items: center;
		width: 72px;
		height: 72px;
		border-radius: 50%;
		background: var(--surface-2);
		border: 4px solid var(--border);
		box-shadow: 0 6px 0 var(--border);
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.6rem;
		color: var(--text-dim);
		transition: transform 0.15s ease;
	}
	a:hover .node {
		transform: translateY(-3px) scale(1.04);
	}
	.node.tier-none {
		background: var(--primary);
		border-color: var(--primary-soft);
		box-shadow: 0 6px 0 var(--primary-edge);
		color: #fff;
	}
	.node.tier-bronze {
		background: var(--surface);
		border-color: var(--bronze);
		box-shadow: 0 6px 0 color-mix(in srgb, var(--bronze) 55%, black);
		color: var(--bronze);
	}
	.node.tier-silver {
		background: var(--surface);
		border-color: var(--silver);
		box-shadow: 0 6px 0 color-mix(in srgb, var(--silver) 55%, black);
		color: var(--silver);
	}
	.node.tier-gold,
	.node.tier-mastered {
		background: var(--gold);
		border-color: color-mix(in srgb, var(--gold) 70%, white);
		box-shadow: 0 6px 0 color-mix(in srgb, var(--gold) 55%, black);
		color: #3a2600;
	}
	.here .node {
		background: var(--accent);
		border-color: color-mix(in srgb, var(--accent) 70%, white);
		box-shadow: 0 6px 0 var(--accent-edge);
		color: var(--on-accent);
		animation: bh-ring 1.9s ease-out infinite;
	}
	.locked .node {
		background: transparent;
		border-style: dashed;
		box-shadow: none;
	}

	.label {
		display: flex;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
		max-width: 230px;
	}
	.left .label {
		align-items: flex-end;
	}
	.label strong {
		font-size: 1rem;
		line-height: 1.25;
	}
	.meta {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
		font-size: 0.82rem;
		color: var(--text-dim);
	}
	.left .meta {
		justify-content: flex-end;
	}
	.locked .label strong {
		color: var(--text-dim);
	}
	.here-tag,
	.boss-tag {
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 2px 9px;
		border-radius: 999px;
		font-size: 0.7rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		background: var(--accent);
		color: var(--on-accent);
	}
	.left .here-tag {
		align-self: flex-end;
	}

	.boss > div,
	.boss > a {
		left: 0;
		right: 0;
		flex-direction: column;
		text-align: center;
		transform: translateY(-40px);
	}
	.boss .node {
		width: 84px;
		height: 84px;
		border-color: var(--bad);
		border-style: dashed;
		background: var(--bad-bg);
		color: var(--bad);
		box-shadow: none;
	}
	.boss .label {
		align-items: center;
		max-width: 280px;
	}
	.boss-tag {
		align-self: center;
		background: var(--bad);
		color: #fff;
	}
	.boss-bar {
		display: block;
		width: 140px;
		height: 6px;
		margin-top: 4px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.boss-bar span {
		display: block;
		height: 100%;
		background: var(--silver);
	}
	.boss.ready .node {
		border-style: solid;
		background: var(--bad);
		color: #fff;
		box-shadow: 0 6px 0 color-mix(in srgb, var(--bad) 55%, black);
		animation: boss-pulse 1.9s ease-out infinite;
	}
	.boss.won .node {
		background: var(--gold);
		border-color: color-mix(in srgb, var(--gold) 70%, white);
		color: #3a2600;
		box-shadow: 0 6px 0 color-mix(in srgb, var(--gold) 55%, black);
		animation: none;
	}
	.boss.won .boss-tag {
		background: var(--gold);
		color: #3a2600;
	}
	@keyframes boss-pulse {
		0% {
			box-shadow:
				0 6px 0 color-mix(in srgb, var(--bad) 55%, black),
				0 0 0 0 color-mix(in srgb, var(--bad) 55%, transparent);
		}
		70%,
		100% {
			box-shadow:
				0 6px 0 color-mix(in srgb, var(--bad) 55%, black),
				0 0 0 16px color-mix(in srgb, var(--bad) 0%, transparent);
		}
	}
</style>
