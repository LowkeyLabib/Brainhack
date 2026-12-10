<script lang="ts">
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import { catalog, findWorld } from '#lib/content/load.ts';
	import { stars, tier } from '#lib/engine/rating.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	const exam = catalog.exams[0]!;

	const goalPct = $derived(Math.min(1, progress.dailyXp / progress.data.dailyGoal));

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

	function worldStars(worldId: string) {
		const w = findWorld(worldId)!;
		const playable = w.skills.filter((s) => s.itemCount > 0);
		if (!playable.length) return { earned: 0, max: 0 };
		const earned = playable.reduce((n, s) => n + stars(tier(progress.skill(w.exam, s.id))), 0);
		return { earned, max: playable.length * 3 };
	}

	const sections = $derived(
		[...new Set(exam.worlds.map((w) => w.sectionName))].map((name) => ({
			name,
			worlds: exam.worlds.filter((w) => w.sectionName === name)
		}))
	);
</script>

<svelte:head>
	<title>Brainhack · Game-like SAT prep</title>
</svelte:head>

<TopBar />

<main class="wrap home">
	<section class="card goal" aria-label="Daily goal">
		<div class="goal-row">
			<strong>Daily goal</strong>
			<span class="dim">{progress.dailyXp} / {progress.data.dailyGoal} XP</span>
		</div>
		<div
			class="bar"
			role="progressbar"
			aria-label="Daily goal progress"
			aria-valuemin={0}
			aria-valuemax={progress.data.dailyGoal}
			aria-valuenow={progress.dailyXp}
		>
			<span style:width="{goalPct * 100}%"></span>
		</div>
		{#if progress.goalMetToday}
			<p class="met">Goal met. Your streak is safe today. 🔥</p>
		{/if}
	</section>

	{#if next}
		<a class="card hero" href={resolve('/play/[world]/[skill]', { world: next.world.id, skill: next.skill.id })}>
			<div>
				<span class="eyebrow">{next.label}</span>
				<h1>{next.skill.name}</h1>
				<span class="dim">{next.world.sectionName} · {next.world.name}</span>
			</div>
			<span class="play" aria-hidden="true">
				<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
			</span>
		</a>
	{/if}

	{#each sections as section (section.name)}
		<h2 class="section-title">{exam.name} {section.name}</h2>
		<ul class="worlds">
			{#each section.worlds as w (w.id)}
				{@const ws = worldStars(w.id)}
				<li>
					<a class="card world" class:soon={w.itemCount === 0} href={resolve('/world/[world]', { world: w.id })}>
						<div>
							<h3>{w.name}</h3>
							<p class="dim">{w.blurb}</p>
						</div>
						<div class="meta">
							{#if w.itemCount === 0}
								<span class="tag">Coming soon</span>
							{:else}
								<span class="dim small">{ws.earned}/{ws.max} ★</span>
								<span class="dim small">{w.itemCount} questions</span>
							{/if}
						</div>
					</a>
				</li>
			{/each}
		</ul>
	{/each}

	<footer class="dim small foot">
		<p>{exam.disclaimer}</p>
		<p>Your progress is saved in this browser only.{#if !progress.storageOk}
				<strong> Saving is blocked in this browser, so progress will be lost when you leave.</strong>{/if}</p>
	</footer>
</main>

<style>
	.home {
		display: grid;
		gap: 16px;
		padding-bottom: 48px;
	}
	.goal {
		padding: 16px;
	}
	.goal-row {
		display: flex;
		justify-content: space-between;
		margin-bottom: 8px;
	}
	.bar {
		height: 12px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		background: linear-gradient(90deg, var(--primary), #b14dff);
		border-radius: inherit;
		transition: width 0.4s ease;
	}
	.met {
		margin: 8px 0 0;
		color: var(--good);
		font-weight: 600;
	}
	.hero {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		padding: 20px;
		background: linear-gradient(135deg, var(--primary), #8a3dff);
		border: none;
		color: #fff;
		text-decoration: none;
	}
	.hero .dim {
		color: rgb(255 255 255 / 0.8);
	}
	.hero h1 {
		font-size: 1.6rem;
		margin: 2px 0 4px;
	}
	.eyebrow {
		font-size: 0.8rem;
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.08em;
		color: var(--accent);
	}
	.play {
		flex: none;
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 50%;
		background: var(--accent);
	}
	.play svg {
		width: 26px;
		height: 26px;
		fill: var(--on-accent);
	}
	.section-title {
		font-size: 1rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: var(--text-dim);
		margin-top: 8px;
	}
	.worlds {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 10px;
	}
	.world {
		display: flex;
		justify-content: space-between;
		gap: 12px;
		padding: 14px 16px;
		color: var(--text);
		text-decoration: none;
	}
	.world:hover {
		border-color: var(--primary);
	}
	.world.soon {
		opacity: 0.6;
	}
	.world h3 {
		font-size: 1.05rem;
	}
	.world p {
		margin: 2px 0 0;
		font-size: 0.9rem;
	}
	.meta {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		justify-content: center;
		flex: none;
		text-align: right;
	}
	.small {
		font-size: 0.85rem;
	}
	.tag {
		font-size: 0.75rem;
		font-weight: 700;
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--surface-2);
		color: var(--text-dim);
	}
	.foot p {
		margin: 4px 0;
	}
</style>
