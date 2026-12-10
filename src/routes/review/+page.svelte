<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate } from '$app/navigation';
	import { onMount } from 'svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import Round, { type MixedRound } from '#lib/components/Round.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { loadAllQuestions, skillName } from '#lib/content/load.ts';
	import type { QuestionItem } from '#lib/content/types.ts';
	import { relativeDay } from '#lib/engine/dates.ts';
	import { BOX_DAYS, isDue } from '#lib/engine/review.ts';
	import { pickReview } from '#lib/engine/select.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	const REVIEW_SIZE = 10;

	let pool = $state<QuestionItem[] | null>(null);
	let failed = $state(false);
	let playing = $state(false);
	let now = $state(Date.now());

	onMount(() => {
		progress.init();
		loadAllQuestions()
			.then((p) => (pool = p))
			.catch(() => (failed = true));
	});
	// Leaving a round (or its results) back to /review shows the queue again.
	afterNavigate(() => {
		playing = false;
		now = Date.now();
	});

	const current = (it: QuestionItem) => {
		const s = progress.data.items[it.id];
		return s && s.rev === it.rev ? s : undefined;
	};
	const inReview = $derived((pool ?? []).filter((it) => (current(it)?.box ?? 0) > 0));
	const due = $derived(inReview.filter((it) => isDue(current(it), now)));
	const nextDue = $derived(
		inReview
			.map((it) => current(it)!.due!)
			.filter((t) => t > now)
			.sort((a, b) => a - b)[0]
	);
	const bySkill = $derived.by(() => {
		const counts = new Map<string, { key: string; name: string; count: number }>();
		for (const it of due) {
			const key = `${it.world}/${it.skill}`;
			const g = counts.get(key) ?? { key, name: skillName(it.world, it.skill), count: 0 };
			g.count++;
			counts.set(key, g);
		}
		return [...counts.values()];
	});
	const boxes = $derived(BOX_DAYS.map((days, i) => ({ box: i + 1, days, count: inReview.filter((it) => current(it)!.box === i + 1).length })));

	let twinOf = new Map<string, string>();
	const mixed: MixedRound = {
		title: 'Review',
		exitHref: resolve('/review'),
		exitLabel: 'Back to review',
		pick: () => {
			const picks = pickReview(pool ?? [], progress.data.items, REVIEW_SIZE, Date.now());
			twinOf = new Map(picks.filter((p) => p.twinOf).map((p) => [p.item.id, p.twinOf!]));
			return picks.map((p) => p.item);
		},
		onAnswer: (item) => {
			const original = twinOf.get(item.id);
			if (original) progress.markTwinServed(original);
		}
	};
</script>

<svelte:head>
	<title>Review · Brainhack</title>
</svelte:head>

{#if playing && pool}
	<Round {mixed} />
{:else}
	<TopBar />
	<main class="wrap page">
		<header>
			<p class="eyebrow">Spaced review</p>
			<h1>Review queue</h1>
			<p class="dim lede">Missed questions come back after 1, 3, 7, 14 and 30 days. Get one right when it's due and it moves up a box.</p>
		</header>

		{#if failed}
			<p class="card pad">Couldn't load questions. Check your connection and reload.</p>
		{:else if !pool || !progress.ready}
			<div class="card pad hero-skel" aria-busy="true">Loading your queue…</div>
		{:else if due.length}
			<section class="card hero" aria-labelledby="due-title">
				<span class="hero-icon" aria-hidden="true"><Icon name="refresh" size={30} stroke={2.4} /></span>
				<div>
					<h2 id="due-title"><span class="num">{due.length}</span> due today</h2>
					<p class="dim small">
						{Math.min(due.length, REVIEW_SIZE)} in this round. Some come back as a twin: a new question with the same trick.
					</p>
				</div>
				<ul class="skills">
					{#each bySkill as s (s.key)}
						<li class="chip">{s.name} <span class="count">{s.count}</span></li>
					{/each}
				</ul>
				<button class="btn btn-accent btn-block" onclick={() => (playing = true)}>
					<Icon name="play" size={16} /> Start review
				</button>
			</section>
		{:else}
			<section class="card empty" aria-labelledby="empty-title">
				<span class="empty-icon" aria-hidden="true"><Icon name="check" size={34} stroke={3} /></span>
				<h2 id="empty-title">All caught up</h2>
				{#if nextDue}
					<p class="dim">
						Next review {relativeDay(nextDue, now)}:
						<strong class="when">{new Date(nextDue).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}</strong>
					</p>
				{:else}
					<p class="dim">Nothing to review yet. Questions you miss land here the next day.</p>
				{/if}
				<a class="btn btn-primary" href={resolve('/')}>Play a round <Icon name="arrow" size={18} /></a>
			</section>
		{/if}

		{#if pool && inReview.length}
			<section aria-labelledby="boxes-title">
				<h2 id="boxes-title" class="sub-h">Your boxes</h2>
				<ol class="boxes">
					{#each boxes as b (b.box)}
						<li class:filled={b.count > 0}>
							<span class="b-count">{b.count}</span>
							<span class="b-label">Box {b.box}</span>
							<span class="b-days dim">{b.days}d</span>
						</li>
					{/each}
				</ol>
			</section>
		{/if}
	</main>
	<BottomNav />
{/if}

<style>
	.page {
		display: grid;
		gap: 16px;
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
		margin: 4px 0 6px;
	}
	.lede {
		margin: 0;
	}
	.pad {
		padding: 18px;
		margin: 0;
	}
	.hero-skel {
		color: var(--text-dim);
		min-height: 160px;
	}
	.hero {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 14px 14px;
		align-items: center;
		padding: 18px;
		border: 2px solid var(--primary);
		box-shadow: 0 6px 0 var(--primary-edge);
		animation: bh-rise 0.35s ease;
	}
	.hero-icon {
		display: grid;
		place-items: center;
		width: 60px;
		height: 60px;
		border-radius: 18px;
		background: var(--primary);
		color: var(--accent);
		transform: rotate(-6deg);
	}
	.hero h2 {
		font-size: 1.5rem;
	}
	.num {
		color: var(--accent-ink);
	}
	.hero p {
		margin: 4px 0 0;
	}
	.skills,
	.hero .btn {
		grid-column: 1 / -1;
	}
	.skills {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.skills .chip {
		white-space: normal;
	}
	.count {
		display: inline-grid;
		place-items: center;
		min-width: 22px;
		height: 22px;
		padding: 0 6px;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
		font-size: 0.78rem;
	}
	.empty {
		display: grid;
		justify-items: center;
		text-align: center;
		gap: 8px;
		padding: 28px 18px;
		animation: bh-rise 0.35s ease;
	}
	.empty p {
		margin: 0 0 8px;
	}
	.empty-icon {
		display: grid;
		place-items: center;
		width: 68px;
		height: 68px;
		border-radius: 50%;
		background: var(--good);
		color: #06261a;
		animation: bh-pop 0.5s ease;
	}
	.empty h2 {
		font-size: 1.6rem;
	}
	.when {
		color: var(--text);
	}
	.sub-h {
		font-size: 1.15rem;
		margin-bottom: 10px;
	}
	.boxes {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: 8px;
	}
	.boxes li {
		display: grid;
		justify-items: center;
		gap: 2px;
		padding: 10px 4px;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 2px dashed var(--border);
	}
	.boxes li.filled {
		border-style: solid;
		border-color: var(--primary-soft);
	}
	.b-count {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.5rem;
		line-height: 1.1;
	}
	.b-label {
		font-size: 0.75rem;
		font-weight: 800;
	}
	.b-days {
		font-size: 0.72rem;
	}
	.small {
		font-size: 0.88rem;
	}
</style>
