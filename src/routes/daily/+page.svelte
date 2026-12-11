<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Round, { type MixedRound } from '#lib/components/Round.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { loadAllQuestions } from '#lib/content/load.ts';
	import type { QuestionItem } from '#lib/content/types.ts';
	import { DAILY_BONUS, DAILY_SIZE, planDaily } from '#lib/engine/daily.ts';
	import { dayKey } from '#lib/engine/dates.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let pool = $state<QuestionItem[] | null>(null);
	let failed = $state(false);
	// Decided once on arrival, so finishing the round doesn't swap the screen for the "done" card.
	let alreadyDone = $state(false);

	onMount(() => {
		progress.init();
		alreadyDone = progress.brainhackDoneToday;
		loadAllQuestions()
			.then((p) => (pool = p))
			.catch(() => (failed = true));
	});

	let twinOf = new Map<string, string>();
	const mixed: MixedRound = {
		title: 'Daily Brainhack',
		exitHref: resolve('/'),
		exitLabel: 'Back home',
		pick: () => {
			const plan = planDaily(
				pool ?? [],
				(it) => progress.skill(it.exam, it.skill)?.rating ?? 1000,
				progress.data.items,
				dayKey(),
				Date.now(),
				DAILY_SIZE,
				progress.data.hidden
			);
			twinOf = new Map(plan.picks.filter((p) => p.twinOf).map((p) => [p.item.id, p.twinOf!]));
			return plan.picks.map((p) => p.item);
		},
		onAnswer: (item) => {
			const original = twinOf.get(item.id);
			if (original) progress.markTwinServed(original);
		},
		onFinish: () => (progress.completeBrainhack() ? DAILY_BONUS : 0),
		bonusNote: `Daily Brainhack bonus +${DAILY_BONUS} XP. Come back tomorrow for a new one.`
	};
</script>

<svelte:head>
	<title>Daily Brainhack · Brainhack</title>
</svelte:head>

{#if pool && !alreadyDone}
	<Round {mixed} />
{:else}
	<TopBar />
	<main class="wrap page">
		{#if failed}
			<p class="card pad">Couldn't load questions. Check your connection and reload.</p>
		{:else if alreadyDone}
			<section class="card pad done">
				<span class="done-icon" aria-hidden="true"><Icon name="check" size={34} stroke={3} /></span>
				<h1>Today's Brainhack is done</h1>
				<p class="dim">A new one unlocks tomorrow. Keep going with a skill round or your review queue.</p>
				<a class="btn btn-primary" href={resolve('/')}>Back home</a>
			</section>
		{:else}
			<p class="card pad dim" aria-busy="true">Building today's round…</p>
		{/if}
	</main>
{/if}

<style>
	.page {
		padding-top: 8px;
		padding-bottom: 40px;
	}
	.pad {
		padding: 24px 18px;
		margin: 0;
	}
	.done {
		display: grid;
		justify-items: center;
		text-align: center;
		gap: 10px;
	}
	.done h1 {
		font-size: 1.7rem;
	}
	.done p {
		margin: 0 0 6px;
	}
	.done-icon {
		display: grid;
		place-items: center;
		width: 68px;
		height: 68px;
		border-radius: 50%;
		background: var(--good);
		color: var(--on-good);
		animation: bh-pop 0.5s ease;
	}
</style>
