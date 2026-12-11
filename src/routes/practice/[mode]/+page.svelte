<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate } from '$app/navigation';
	import TopBar from '#lib/components/TopBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Round, { type MixedRound } from '#lib/components/Round.svelte';
	import { loadAllQuestions } from '#lib/content/load.ts';
	import type { QuestionItem } from '#lib/content/types.ts';
	import { pickRound } from '#lib/engine/select.ts';
	import { modes } from '#lib/practice/modes.ts';
	import { catQuestions } from '#lib/practice/review-bank.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { currentDifficulty, refreshDifficulty } from '#lib/state/difficulty.ts';

	let { data } = $props();
	const mode = $derived(modes[data.mode]);
	let bank = $state<QuestionItem[]>([]);
	let playing = $state(false);
	let loading = $state(false);
	let message = $state('');
	afterNavigate(() => (playing = false));

	async function start() {
		loading = true;
		message = '';
		try {
			const calibration = refreshDifficulty();
			let available: QuestionItem[];
			if (mode.exam === 'cat') {
				const pool = await loadAllQuestions();
				available = catQuestions(pool, progress.data.hidden);
			} else {
				const reading = await import('#lib/practice/reading.ts');
				switch (data.mode) {
					case 'ielts-grammar': available = reading.ieltsGrammarQuestions(); break;
					case 'ielts-vocabulary': available = reading.ieltsVocabularyQuestions(); break;
					default: available = reading.readingQuestions(mode.exam);
				}
			}
			bank = available.filter(item => !progress.isHidden(item.id));
			await calibration;
			if (bank.length) playing = true;
			else message = 'There are no available questions for this practice.';
		} catch {
			message = 'Couldn’t load these questions. Try again when you’re online.';
		} finally {
			loading = false;
		}
	}

	const mixed = $derived<MixedRound>({
		title: mode.title,
		exitHref: resolve('/practice/[mode]', { mode: data.mode }),
		exitLabel: 'Back to practice',
		pick: () => pickRound(bank.filter(item => !progress.isHidden(item.id)), 1000, progress.data.items, 8, Date.now(), Math.random, currentDifficulty()),
		replay: true
	});
</script>

<svelte:head><title>{mode.title} · Brainhack</title></svelte:head>

{#if playing}
	<Round {mixed} />
{:else}
	<TopBar />
	<main class="wrap practice">
		<a class="chip" href={resolve('/practice')}>More practice</a>
		<section class="card panel">
			<h1>{mode.title}</h1>
			<p class="dim">{mode.description}</p>
			<button class="btn btn-accent" disabled={loading} onclick={start}>{loading ? 'Loading…' : 'Start practice'}</button>
			{#if message}<p role="status">{message}</p>{/if}
			{#if data.mode === 'ielts-reading'}
				<div class="related">
					<a class="btn btn-ghost" href={resolve('/practice/[mode]', { mode: 'ielts-vocabulary' })}>Vocabulary practice</a>
					<a class="btn btn-ghost" href={resolve('/practice/[mode]', { mode: 'ielts-grammar' })}>Grammar practice</a>
				</div>
			{/if}
		</section>
	</main>
	<BottomNav />
{/if}

<style>
	.practice { display: grid; gap: 16px; }
	.practice > .chip { justify-self: start; }
	.panel { padding: 20px; border-radius: 20px; }
	.related { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
</style>
