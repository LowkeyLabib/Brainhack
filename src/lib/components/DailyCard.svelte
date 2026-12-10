<script lang="ts">
	// Home card for the Daily Brainhack: today's mix (reviews + new), its bonus, or a done state.
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import Icon from './Icon.svelte';
	import { loadAllQuestions } from '#lib/content/load.ts';
	import type { QuestionItem } from '#lib/content/types.ts';
	import { DAILY_BONUS, planDaily } from '#lib/engine/daily.ts';
	import { dayKey } from '#lib/engine/dates.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let pool = $state<QuestionItem[] | null>(null);
	onMount(() => {
		loadAllQuestions()
			.then((p) => (pool = p))
			.catch(() => (pool = []));
	});

	const plan = $derived(
		pool && progress.ready
			? planDaily(pool, (it) => progress.skill(it.exam, it.skill)?.rating ?? 1000, progress.data.items, dayKey(), Date.now())
			: null
	);
	const summary = $derived(
		[
			plan?.reviews ? `${plan.reviews} ${plan.reviews === 1 ? 'review' : 'reviews'}` : '',
			plan ? `${plan.fresh} new` : '10 questions',
			`+${DAILY_BONUS} XP bonus`
		]
			.filter(Boolean)
			.join(' · ')
	);
	const done = $derived(progress.ready && progress.brainhackDoneToday);
</script>

{#if done}
	<section class="daily done" aria-labelledby="daily-title">
		<span class="seal" aria-hidden="true"><Icon name="check" size={26} stroke={3.2} /></span>
		<div class="text">
			<span class="eyebrow">Daily Brainhack</span>
			<h2 id="daily-title">Done for today</h2>
			<span class="meta">+{DAILY_BONUS} XP bonus earned. A fresh mix unlocks tomorrow.</span>
		</div>
	</section>
{:else}
	<a class="daily" href={resolve('/daily')} aria-labelledby="daily-title" aria-describedby="daily-meta">
		<span class="seal" aria-hidden="true"><Icon name="bolt" size={28} /></span>
		<span class="text">
			<span class="eyebrow">Daily Brainhack</span>
			<h2 id="daily-title">Today's mix</h2>
			<span class="meta" id="daily-meta">
				{summary}
			</span>
		</span>
		<span class="go" aria-hidden="true"><Icon name="play" size={18} /></span>
	</a>
{/if}

<style>
	.daily {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 16px;
		border-radius: 22px;
		background:
			radial-gradient(circle at 100% 0%, color-mix(in srgb, var(--accent) 22%, transparent), transparent 60%),
			var(--surface);
		border: 2px solid var(--accent);
		box-shadow: 0 6px 0 var(--accent-edge);
		color: var(--text);
		text-decoration: none;
		transition: transform 0.12s ease;
		animation: bh-rise 0.35s ease;
	}
	a.daily:hover {
		transform: translateY(-2px);
	}
	a.daily:active {
		transform: translateY(4px);
		box-shadow: 0 2px 0 var(--accent-edge);
	}
	.seal {
		flex: none;
		display: grid;
		place-items: center;
		width: 54px;
		height: 54px;
		border-radius: 16px;
		background: var(--accent);
		color: var(--on-accent);
		transform: rotate(-6deg);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 1px;
	}
	.eyebrow {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}
	h2 {
		font-size: 1.35rem;
	}
	.meta {
		font-size: 0.88rem;
		color: var(--text-dim);
	}
	.go {
		flex: none;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		background: var(--primary);
		color: #fff;
		box-shadow: 0 3px 0 var(--primary-edge);
		animation: bh-ring 1.9s ease-out infinite;
	}
	.done {
		border-color: var(--good);
		box-shadow: 0 6px 0 var(--good-edge);
		background: var(--surface);
	}
	.done .seal {
		background: var(--good);
		color: #06261a;
		transform: none;
	}
	.done .eyebrow {
		color: var(--good);
	}
</style>
