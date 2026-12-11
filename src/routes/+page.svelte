<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import DailyCard from '#lib/components/DailyCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { catalog, findWorld } from '#lib/content/load.ts';
	import { stars, tier } from '#lib/engine/rating.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import GamesEntry from '#lib/games/GamesEntry.svelte'; // M4: games entry block

	const exam = catalog.exams[0]!;

	const GLYPHS: Record<string, string> = {
		algebra: 'x²',
		'advanced-math': 'f(x)',
		'problem-solving-data': '%',
		'geometry-trig': 'π',
		conventions: 'Aa',
		vocabulary: 'Ww'
	};
	const glyph = (domain: string, name: string) => GLYPHS[domain] ?? name.slice(0, 2);

	const goalPct = $derived(Math.min(1, progress.dailyXp / progress.data.dailyGoal));
	const toGo = $derived(Math.max(0, progress.data.dailyGoal - progress.dailyXp));

	const next = $derived.by(() => {
		const lp = progress.data.lastPlayed;
		if (lp) {
			const w = findWorld(lp.world);
			const s = w?.skills.find((k) => k.id === lp.skill);
			if (w && s && s.itemCount > 0) return { world: w, skill: s, label: 'Continue' };
		}
		for (const w of exam.worlds) {
			const s = w.skills.find((k) => k.itemCount > 0);
			if (s) return { world: w, skill: s, label: 'Start here' };
		}
		return null;
	});
	const nextStars = $derived(next ? stars(tier(progress.skill(next.world.exam, next.skill.id))) : 0);

	function worldStars(worldId: string) {
		const w = findWorld(worldId)!;
		const playable = w.skills.filter((s) => s.itemCount > 0);
		if (!playable.length) return { earned: 0, max: 0 };
		const earned = playable.reduce((n, s) => n + stars(tier(progress.skill(w.exam, s.id))), 0);
		return { earned, max: playable.length * 3 };
	}

	const sections = $derived(
		[...new Set(exam.worlds.map((w) => w.sectionName))].map((name) => {
			const worlds = exam.worlds.filter((w) => w.sectionName === name);
			return { name, worlds, open: worlds.filter((w) => w.itemCount > 0).length };
		})
	);
</script>

<svelte:head>
	<title>Brainhack · Game-like SAT prep</title>
</svelte:head>

<TopBar />

<main class="wrap home">
	<DailyCard />

	<section class="card goal" aria-label="Daily goal">
		<div class="goal-row">
			<strong>Daily goal</strong>
			<span class="goal-num">{progress.dailyXp} / {progress.data.dailyGoal} XP</span>
		</div>
		<div
			class="bar"
			role="progressbar"
			aria-label="Daily goal progress"
			aria-valuemin={0}
			aria-valuemax={progress.data.dailyGoal}
			aria-valuenow={progress.dailyXp}
		>
			<span class="shine" style:width="{Math.max(goalPct, 0.03) * 100}%"></span>
		</div>
		<p class="goal-note">
			{#if progress.goalMetToday}
				<Icon name="flame" size={15} /> Goal met. Your {progress.streak.count}-day streak is safe today.
			{:else if progress.streak.count > 0}
				{toGo} XP more keeps your {progress.streak.count}-day streak alive.
			{:else}
				Hit {progress.data.dailyGoal} XP today to start a streak.
			{/if}
		</p>
	</section>

	{#if next}
		<a class="hero" href={resolve('/play/[world]/[skill]', { world: next.world.id, skill: next.skill.id })}>
			<span class="hero-bolt" aria-hidden="true"><Icon name="bolt" size={110} /></span>
			<span class="eyebrow">{next.label}</span>
			<h1>{next.skill.name}</h1>
			<span class="hero-meta">
				{next.world.name} · <Stars count={nextStars} size={15} /> · {next.skill.itemCount} questions
			</span>
			<span class="play"><Icon name="play" size={16} /> Play round</span>
		</a>
	{/if}

	<GamesEntry />
	<a class="btn btn-ghost btn-block" href={resolve('/practice')}><Icon name="cards" size={18} /> More practice</a>

	{#each sections as section (section.name)}
		<div class="section-head">
			<h2>{exam.name} {section.name}</h2>
			<span class="dim small">{section.open} of {section.worlds.length} open</span>
		</div>
		<ul class="worlds">
			{#each section.worlds as w (w.id)}
				{@const ws = worldStars(w.id)}
				<li>
					{#if w.itemCount === 0}
						<a class="world soon" href={resolve('/world/[world]', { world: w.id })}>
							<span class="glyph locked"><Icon name="lock" size={18} stroke={2} /></span>
							<strong>{w.name}</strong>
							<span class="small">Coming soon</span>
						</a>
					{:else}
						<a class="world" href={resolve('/world/[world]', { world: w.id })}>
							<span class="glyph">{glyph(w.domain, w.name)}</span>
							<strong>{w.name}</strong>
							<span class="mini-bar"><span style:width="{ws.max ? (ws.earned / ws.max) * 100 : 0}%"></span></span>
							<span class="small dim">{ws.earned}/{ws.max} ★ · {w.itemCount} Qs</span>
						</a>
					{/if}
				</li>
			{/each}
		</ul>
	{/each}

	<footer class="dim small foot">
		<p>{exam.disclaimer}</p>
		<p>
			Your progress is saved in this browser only.{#if !progress.storageOk}
				<strong> Saving is blocked in this browser, so progress will be lost when you leave.</strong>{/if}
		</p>
	</footer>
</main>

<BottomNav />

<style>
	.home {
		display: grid;
		gap: 16px;
		padding-bottom: 24px;
	}
	.goal {
		padding: 14px 16px;
		display: grid;
		gap: 10px;
	}
	.goal-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
	}
	.goal-num {
		font-weight: 800;
		font-size: 0.95rem;
		color: var(--accent-ink);
	}
	.bar {
		height: 14px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background-color: var(--accent);
		transition: width 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	.goal-note {
		margin: 0;
		font-size: 0.9rem;
		color: var(--text-dim);
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.goal-note :global(svg) {
		color: var(--flame);
	}

	.hero {
		position: relative;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		gap: 4px;
		padding: 20px;
		border-radius: 24px;
		background: var(--primary);
		box-shadow: 0 6px 0 var(--primary-edge);
		color: #fff;
		text-decoration: none;
		margin-bottom: 6px;
		transition: transform 0.12s ease;
	}
	.hero:hover {
		transform: translateY(-2px);
	}
	.hero-bolt {
		position: absolute;
		right: -14px;
		top: -12px;
		color: rgb(255 255 255 / 0.16);
		animation: bh-float 3.4s ease-in-out infinite;
	}
	.eyebrow {
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #e3dbff;
	}
	.hero h1 {
		font-size: 2rem;
		max-width: 80%;
		margin: 2px 0;
	}
	.hero-meta {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
		font-size: 0.92rem;
		color: #e3dbff;
	}
	.play {
		margin-top: 12px;
		align-self: flex-start;
		display: inline-flex;
		align-items: center;
		gap: 8px;
		padding: 12px 22px;
		border-radius: 14px;
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 800;
		box-shadow: 0 4px 0 var(--accent-edge);
		animation: bh-ring 1.9s ease-out infinite;
	}

	.section-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		margin-top: 6px;
	}
	.section-head h2 {
		font-size: 1.3rem;
	}
	.worlds {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	.world {
		height: 100%;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 14px;
		border-radius: 18px;
		background: var(--surface);
		border: 2px solid var(--border);
		color: var(--text);
		text-decoration: none;
		transition:
			transform 0.12s ease,
			border-color 0.15s ease;
	}
	.world:not(.soon):hover {
		transform: translateY(-3px);
		border-color: var(--accent);
	}
	.world strong {
		font-size: 1.02rem;
		line-height: 1.25;
	}
	.glyph {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--accent);
		color: var(--on-accent);
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.05rem;
	}
	.world.soon {
		background: transparent;
		border-style: dashed;
		color: var(--text-dim);
	}
	.world.soon strong {
		color: var(--text);
		opacity: 0.8;
	}
	.glyph.locked {
		background: var(--surface-2);
		color: var(--text-dim);
	}
	.mini-bar {
		height: 6px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.mini-bar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
	}
	.small {
		font-size: 0.82rem;
	}
	.foot p {
		margin: 4px 0;
	}
</style>
