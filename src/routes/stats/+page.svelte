<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { catalog } from '#lib/content/load.ts';
	import { availableAvatar, avatars } from '#lib/engine/cosmetics.ts';
	import type { Tier } from '#lib/engine/rating.ts';
	import { levelProgress } from '#lib/engine/levels.ts';
	import { masteryPct, stars, tier, TIER_LABEL } from '#lib/engine/rating.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	onMount(() => progress.init());

	const TIER_ORDER: Tier[] = ['none', 'bronze', 'silver', 'gold', 'mastered'];
	const exam = catalog.exams[0]!;
	const lp = $derived(levelProgress(progress.data.xp));
	const avatar = $derived(availableAvatar(progress.data.settings.avatar, lp.level));

	const worlds = $derived(
		exam.worlds.map((w) => {
			const skills = w.skills.map((s) => {
				const st = progress.skill(w.exam, s.id);
				const t = tier(st);
				return {
					world: w,
					skill: s,
					open: s.itemCount > 0,
					played: !!st && st.attempts > 0,
					rating: st?.rating ?? 1000,
					attempts: st?.attempts ?? 0,
					accuracy: st && st.attempts ? st.correct / st.attempts : 0,
					mastery: st && st.attempts > 0 ? masteryPct(st.rating) : 0,
					tier: t
				};
			});
			const open = skills.filter((s) => s.open);
			const mastery = open.length ? open.reduce((n, s) => n + s.mastery, 0) / open.length : 0;
			const worldTier = open.length
				? open.reduce<Tier>((lo, s) => (TIER_ORDER.indexOf(s.tier) < TIER_ORDER.indexOf(lo) ? s.tier : lo), 'mastered')
				: 'none';
			return { world: w, skills, open: open.length, mastery, tier: worldTier };
		})
	);

	const playable = $derived(worlds.flatMap((w) => w.skills.filter((s) => s.open)));
	const weakest = $derived.by(() => {
		const played = playable.filter((s) => s.played).sort((a, b) => a.rating - b.rating);
		return played[0] ?? playable[0] ?? null;
	});
	const totals = $derived.by(() => {
		const played = playable.filter((s) => s.played);
		const attempts = played.reduce((n, s) => n + s.attempts, 0);
		const correct = played.reduce((n, s) => n + s.accuracy * s.attempts, 0);
		return { attempts, accuracy: attempts ? Math.round((correct / attempts) * 100) : null };
	});
</script>

<svelte:head>
	<title>Me · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap page">
	<header>
		<p class="eyebrow">Your stats</p>
		<h1>Skill map</h1>
	</header>

	<section class="card level" aria-label="Level">
		<span class="lv-badge">
			<Icon name={avatar} size={21} label={avatars[avatar].label + ' avatar'} />
			<span><span class="sr-only">Level</span><span aria-hidden="true">Lv</span> {lp.level}</span>
		</span>
		<div class="lv-body">
			<div class="lv-row">
				<strong>{progress.data.xp.toLocaleString()} XP total</strong>
				<span class="dim small">{lp.needed - lp.into} to Lv {lp.level + 1}</span>
			</div>
			<div
				class="bar"
				role="progressbar"
				aria-label="Progress to level {lp.level + 1}"
				aria-valuemin={0}
				aria-valuemax={lp.needed}
				aria-valuenow={lp.into}
			>
				<span class="shine" style:width="{Math.max(lp.pct, 0.03) * 100}%"></span>
			</div>
		</div>
	</section>

	<dl class="tiles">
		<div class="tile">
			<dt><Icon name="flame" size={16} class="flame" /> Streak</dt>
			<dd>{progress.streak.count}<span> days</span></dd>
		</div>
		<div class="tile">
			<dt><Icon name="star" size={16} class="gold" /> Best streak</dt>
			<dd>{progress.bestStreak}<span> days</span></dd>
		</div>
		<div class="tile">
			<dt><Icon name="target" size={16} /> Accuracy</dt>
			<dd>{totals.accuracy === null ? '–' : `${totals.accuracy}%`}</dd>
		</div>
		<div class="tile">
			<dt><Icon name="check" size={16} /> Answered</dt>
			<dd>{totals.attempts}</dd>
		</div>
	</dl>

	{#if weakest}
		<a class="weakest" href={resolve('/play/[world]/[skill]', { world: weakest.world.id, skill: weakest.skill.id })}>
			<span class="w-text">
				<span class="w-eyebrow">{weakest.played ? 'Weakest skill' : 'Start here'}</span>
				<strong>{weakest.skill.name}</strong>
				<span class="w-meta">
					{weakest.world.name}{#if weakest.played} · {Math.round(weakest.mastery * 100)}% mastery{/if}
				</span>
			</span>
			<span class="w-play"><Icon name="play" size={16} /> Play</span>
		</a>
	{/if}

	{#each worlds as w (w.world.id)}
		<section class="card world" aria-labelledby="w-{w.world.id}">
			<header class="w-head">
				<h2 id="w-{w.world.id}">{w.world.name}</h2>
				{#if w.open}
					<span class="tier tier-{w.tier}">{TIER_LABEL[w.tier]}</span>
				{:else}
					<span class="tier soon">Coming soon</span>
				{/if}
			</header>
			{#if w.open}
				<div
					class="bar big"
					role="progressbar"
					aria-label="{w.world.name} mastery"
					aria-valuemin={0}
					aria-valuemax={100}
					aria-valuenow={Math.round(w.mastery * 100)}
					aria-valuetext="{Math.round(w.mastery * 100)}%"
				>
					<span style:width="{w.mastery * 100}%"></span>
				</div>
				<ul class="skills">
					{#each w.skills.filter((s) => s.open) as s (s.skill.id)}
						<li>
							<div class="s-row">
								<span class="s-name">{s.skill.name}</span>
								<Stars count={stars(s.tier)} size={13} />
							</div>
							<div class="s-row">
								<span class="mini" aria-hidden="true"><span class="tier-{s.tier}" style:width="{s.mastery * 100}%"></span></span>
								<span class="s-meta dim">
									{s.played ? `${Math.round(s.mastery * 100)}%` : '–'} · {TIER_LABEL[s.tier]}
								</span>
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	{/each}
</main>

<BottomNav />

<style>
	.page {
		display: grid;
		gap: 14px;
		padding-bottom: 24px;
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
		font-size: 2.2rem;
		margin-top: 4px;
	}
	.small {
		font-size: 0.85rem;
	}
	.level {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 16px;
	}
	.lv-badge {
		flex: none;
		display: grid;
		place-items: center;
		width: 64px;
		height: 64px;
		border-radius: 18px;
		background: var(--primary);
		box-shadow: 0 5px 0 var(--primary-edge);
		color: var(--accent);
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.3rem;
		transform: rotate(-4deg);
	}
	.lv-body {
		flex: 1;
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.lv-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 8px;
		flex-wrap: wrap;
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
		border-radius: inherit;
		background-color: var(--accent);
		transition: width 0.6s ease;
	}
	.tiles {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 10px;
	}
	@media (min-width: 560px) {
		.tiles {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	.tile {
		padding: 12px 14px;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
	}
	dt {
		display: flex;
		align-items: center;
		gap: 5px;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	dt :global(.flame) {
		color: var(--flame);
	}
	dt :global(.gold) {
		color: var(--gold);
	}
	dd {
		margin: 2px 0 0;
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.7rem;
		line-height: 1.1;
	}
	dd span {
		font-size: 0.9rem;
		color: var(--text-dim);
	}
	.weakest {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 16px;
		border-radius: 20px;
		background: var(--primary);
		box-shadow: 0 6px 0 var(--primary-edge);
		color: #fff;
		text-decoration: none;
		transition: transform 0.12s ease;
	}
	.weakest:hover {
		transform: translateY(-2px);
	}
	.w-text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
	}
	.w-eyebrow {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: #e3dbff;
	}
	.w-text strong {
		font-family: var(--display);
		font-size: 1.35rem;
		line-height: 1.15;
	}
	.w-meta {
		font-size: 0.88rem;
		color: #e3dbff;
	}
	.w-play {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 11px 18px;
		border-radius: 14px;
		background: var(--accent);
		color: var(--on-accent);
		font-weight: 800;
		box-shadow: 0 4px 0 var(--accent-edge);
	}
	.world {
		padding: 16px;
		display: grid;
		gap: 12px;
	}
	.w-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 10px;
	}
	.w-head h2 {
		font-size: 1.2rem;
	}
	.tier {
		flex: none;
		padding: 3px 10px;
		border-radius: 999px;
		font-size: 0.75rem;
		font-weight: 800;
		background: var(--surface-2);
		color: var(--text-dim);
	}
	.tier.tier-bronze {
		background: color-mix(in srgb, var(--bronze) 22%, transparent);
		color: var(--bronze);
	}
	.tier.tier-silver {
		background: color-mix(in srgb, var(--silver) 22%, transparent);
		color: var(--text);
	}
	.tier.tier-gold,
	.tier.tier-mastered {
		background: var(--gold);
		color: #3a2600;
	}
	.tier.soon {
		background: transparent;
		border: 1px dashed var(--border);
	}
	.bar.big {
		height: 14px;
	}
	.skills {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 12px;
	}
	.skills li {
		display: grid;
		gap: 4px;
	}
	.s-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.s-name {
		font-weight: 700;
		font-size: 0.95rem;
	}
	.mini {
		flex: 1;
		height: 8px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.mini span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--primary-soft);
	}
	.mini .tier-bronze {
		background: var(--bronze);
	}
	.mini .tier-silver {
		background: var(--silver);
	}
	.mini .tier-gold,
	.mini .tier-mastered {
		background: var(--gold);
	}
	.s-meta {
		flex: none;
		font-size: 0.8rem;
		min-width: 120px;
		text-align: right;
	}
</style>
