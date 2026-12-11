<script lang="ts">
	// End-of-run screen shared by the three mini-games.
	import { resolve } from '$app/paths';
	import { onMount, tick } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import Icon from '#lib/components/Icon.svelte';
	import { progress, type TimerMode } from '#lib/state/progress.svelte.ts';
	import type { GameId } from '../store.svelte.ts';
	import { challengeLink } from '../challenge.ts';

	let {
		title,
		points,
		best,
		newBest,
		xp,
		stats,
		game,
		seed,
		pace,
		target,
		bank,
		onReplay
	}: {
		title: string;
		points: number;
		best: number;
		newBest: boolean;
		xp: number;
		stats: { label: string; value: string }[];
		game: GameId;
		seed: number;
		pace: TimerMode;
		target?: number;
		bank?: 2;
		onReplay: () => void;
	} = $props();

	let heading = $state<HTMLElement>();
	let shareLink = $state('');
	let copied = $state(false);

	async function copyChallenge() {
		shareLink = challengeLink(resolve(`/games/${game}`), location.href, seed, pace, points, bank);
		try {
			await navigator.clipboard.writeText(shareLink);
			copied = true;
		} catch {
			copied = false;
		}
	}
	const shown = new Tween(0, { duration: 900, easing: cubicOut });
	onMount(() => {
		const reduce = prefersReducedMotion.current || progress.data.settings.reducedMotion;
		shown.set(points, { duration: reduce ? 0 : 900, delay: reduce ? 0 : 250 });
		tick().then(() => heading?.focus());
	});
</script>

<section class="over wrap" aria-labelledby="over-title">
	<div class="hero card">
		{#if newBest}<span class="best-tag"><Icon name="trophy" size={15} stroke={2.2} /> New best!</span>{/if}
		<h1 id="over-title" tabindex="-1" bind:this={heading}>{title}</h1>
		<p class="points" aria-label="{points} points">{Math.round(shown.current)}<span>pts</span></p>
		<p class="sub dim">
			{#if newBest}Your best score yet.{:else}Best: {best} pts{/if}
		</p>
		{#if xp > 0}<p class="xp">+{xp} XP</p>{/if}
		{#if target !== undefined}<p>{points >= target ? 'Challenge matched!' : `Challenge score: ${target} pts`}</p>{/if}
	</div>

	<dl class="stats">
		{#each stats as s (s.label)}
			<div class="stat"><dt>{s.label}</dt><dd>{s.value}</dd></div>
		{/each}
	</dl>

	<div class="actions">
		<button class="btn btn-primary btn-block" onclick={onReplay}><Icon name="refresh" size={18} /> Play again</button>
		<button class="btn btn-ghost btn-block" onclick={copyChallenge}><Icon name="link" size={18} /> Copy challenge link</button>
		<a class="btn btn-ghost btn-block" href={resolve('/games')}>All games</a>
	</div>
	{#if copied}<p class="dim" role="status">Challenge link copied.</p>{:else if shareLink}
		<label>Challenge link <input class="card" type="url" readonly value={shareLink} onfocus={(e) => e.currentTarget.select()} /></label>
	{/if}
</section>

<style>
	.over {
		display: grid;
		gap: 14px;
		padding-top: 8px;
		padding-bottom: 40px;
		animation: bh-rise 0.35s ease;
	}
	.hero {
		position: relative;
		display: grid;
		justify-items: center;
		gap: 4px;
		padding: 32px 16px 22px;
		text-align: center;
		border-radius: 24px;
	}
	h1 {
		font-size: 2rem;
	}
	h1:focus {
		outline: none;
	}
	.best-tag {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		padding: 4px 12px;
		border-radius: 999px;
		background: var(--gold);
		color: #3a2600;
		font-weight: 800;
		font-size: 0.8rem;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		animation: bh-pop 0.5s 0.2s ease both;
	}
	.points {
		margin: 6px 0 0;
		font-family: var(--display);
		font-weight: 800;
		font-size: 3.6rem;
		line-height: 1;
		color: var(--accent-ink);
		font-variant-numeric: tabular-nums;
	}
	.points span {
		font-size: 1.1rem;
		margin-left: 4px;
		color: var(--text-dim);
	}
	.sub {
		margin: 0;
	}
	.xp {
		margin: 8px 0 0;
		padding: 4px 12px;
		border-radius: 999px;
		background: var(--primary);
		color: var(--on-primary);
		font-weight: 800;
	}
	.stats {
		margin: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
		gap: 10px;
	}
	.stat {
		padding: 12px 14px;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
	}
	dt {
		font-size: 0.78rem;
		font-weight: 700;
		color: var(--text-dim);
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}
	dd {
		margin: 2px 0 0;
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.4rem;
	}
	.actions {
		display: grid;
		gap: 12px;
		margin-top: 4px;
	}
</style>
