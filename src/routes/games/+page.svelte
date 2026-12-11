<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import { allWorlds } from '#lib/content/load.ts';
	import { games, type GameId } from '#lib/games/store.svelte.ts';
	import { worldBossUnlock } from '#lib/games/unlock.ts';

	onMount(() => games.init());

	const GAMES: { id: GameId; href: '/games/speed' | '/games/match' | '/games/spot'; name: string; icon: IconName; blurb: string; tag: string }[] = [
		{ id: 'speed', href: '/games/speed', name: 'Speed Math', icon: 'bolt', blurb: '60-second mental-math sprint with combos.', tag: 'Math' },
		{ id: 'match', href: '/games/match', name: 'Match', icon: 'link', blurb: 'Pair SAT words with their meanings, fast.', tag: 'Vocab' },
		{ id: 'spot', href: '/games/spot', name: 'Spot the Error', icon: 'target', blurb: 'Find the one grammar slip in each sentence.', tag: 'Grammar' }
	];

	const bosses = $derived(
		allWorlds()
			.filter((w) => w.itemCount > 0)
			.map((w) => ({ world: w, unlock: worldBossUnlock(w), trophy: games.data.trophies[w.id] }))
	);
</script>

<svelte:head>
	<title>Games · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap hub">
	<a class="chip back" href={resolve('/')}><Icon name="back" size={16} /> Home</a>
	<header>
		<p class="eyebrow">Arcade</p>
		<h1>Games</h1>
		<p class="dim">Quick drills that still count toward your daily goal.</p>
	</header>

	<ul class="games">
		{#each GAMES as g, i (g.id)}
			{@const st = games.data.games[g.id]}
			<li style:--d="{i * 70}ms">
				<a class="game card" href={resolve(g.href)}>
					<span class="icon" aria-hidden="true"><Icon name={g.icon} size={30} stroke={2} /></span>
					<span class="body">
						<span class="tag">{g.tag}</span>
						<strong>{g.name}</strong>
						<span class="dim small">{g.blurb}</span>
					</span>
					<span class="best">
						{#if st.best > 0}
							<span class="best-num">{st.best}</span>
							<span class="dim tiny">best</span>
						{:else}
							<span class="new">New</span>
						{/if}
					</span>
				</a>
			</li>
		{/each}
	</ul>

	<section aria-labelledby="boss-title">
		<h2 id="boss-title">Boss trophies</h2>
		<ul class="bosses">
			{#each bosses as b (b.world.id)}
				<li>
					{#if b.unlock.unlocked}
						<a class="boss card" class:won={b.trophy} href={resolve('/boss/[world]', { world: b.world.id })}>
							<span class="trophy" aria-hidden="true"><Icon name={b.trophy ? 'trophy' : 'shield'} size={26} stroke={2} /></span>
							<span class="body">
								<strong>{b.world.name} Gauntlet</strong>
								<span class="dim small">{b.trophy ? `Cleared · best ${b.trophy.bestHearts} of 3 hearts` : 'Unlocked: ready to fight'}</span>
							</span>
							<Icon name="arrow" size={18} />
						</a>
					{:else}
						<div class="boss card locked">
							<span class="trophy" aria-hidden="true"><Icon name="lock" size={22} stroke={2} /></span>
							<span class="body">
								<strong>{b.world.name} Gauntlet</strong>
								<span class="dim small">Silver on {b.unlock.met} of {b.unlock.need} skills needed</span>
								<span class="mini" aria-hidden="true"><span style:width="{(b.unlock.met / Math.max(1, b.unlock.need)) * 100}%"></span></span>
							</span>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
</main>

<BottomNav />

<style>
	.hub {
		display: grid;
		gap: 16px;
		padding-bottom: 48px;
	}
	.back {
		justify-self: start;
		color: var(--text-dim);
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
	header p {
		margin: 0;
	}
	h2 {
		font-size: 1.3rem;
		margin: 8px 0 10px;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.games li {
		animation: bh-rise 0.4s ease both;
		animation-delay: var(--d);
	}
	.game,
	.boss {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 14px;
		color: var(--text);
		text-decoration: none;
		box-shadow: 0 5px 0 var(--border);
		transition: transform 0.12s ease;
	}
	a.game:hover,
	a.boss:hover {
		transform: translateY(-2px);
		border-color: var(--primary-soft);
	}
	.icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 58px;
		height: 58px;
		border-radius: 18px;
		background: var(--primary);
		color: var(--accent);
		box-shadow: 0 4px 0 var(--primary-edge);
		transform: rotate(-5deg);
	}
	.body {
		flex: 1;
		min-width: 0;
		display: grid;
		gap: 2px;
	}
	.body strong {
		font-family: var(--display);
		font-size: 1.15rem;
	}
	.tag {
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}
	.small {
		font-size: 0.88rem;
		line-height: 1.35;
	}
	.tiny {
		font-size: 0.72rem;
	}
	.best {
		flex: none;
		display: grid;
		justify-items: center;
		min-width: 52px;
	}
	.best-num {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.4rem;
		color: var(--gold);
		line-height: 1;
	}
	.new {
		padding: 3px 9px;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
		font-size: 0.72rem;
		font-weight: 800;
		text-transform: uppercase;
	}
	.trophy {
		flex: none;
		display: grid;
		place-items: center;
		width: 48px;
		height: 48px;
		border-radius: 50%;
		background: var(--bad-bg);
		color: var(--bad);
		border: 3px solid var(--bad);
	}
	.won .trophy {
		background: var(--gold);
		color: #3a2600;
		border-color: color-mix(in srgb, var(--gold) 70%, white);
	}
	.locked {
		box-shadow: none;
		border-style: dashed;
	}
	.locked .trophy {
		background: transparent;
		color: var(--text-dim);
		border: 3px dashed var(--border);
	}
	.mini {
		display: block;
		height: 6px;
		margin-top: 4px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.mini span {
		display: block;
		height: 100%;
		background: var(--silver);
	}
</style>
