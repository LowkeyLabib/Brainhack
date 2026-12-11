<script lang="ts">
	import { onDestroy } from 'svelte';
	import { resolve } from '$app/paths';
	import TopBar from '#lib/components/TopBar.svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import EvidenceFigure from '#lib/components/EvidenceFigure.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MathStyles from '#lib/components/MathStyles.svelte';
	import { allWorlds, loadAllQuestions } from '#lib/content/load.ts';
	import type { QuestionItem } from '#lib/content/types.ts';
	import { isGridCorrect } from '#lib/engine/answer.ts';
	import type { DifficultyFor } from '#lib/engine/calibration.ts';
	import { mockModule, mockSections, nextBand, type MockSection, type ModuleBand } from '#lib/engine/mock.ts';
	import { filterReported } from '#lib/engine/select.ts';
	import { newSeed } from '#lib/games/rng.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { recordOnlineAttempt } from '#lib/state/attempts.ts';
	import { currentDifficulty, refreshDifficulty } from '#lib/state/difficulty.ts';

	type Phase = 'intro' | 'module' | 'break' | 'done';
	let section = $state<MockSection>('math');
	let phase = $state<Phase>('intro');
	let loading = $state(false);
	let message = $state('');
	let band = $state<ModuleBand>('standard');
	let moduleNumber = $state(1);
	let idx = $state(0);
	let items = $state<QuestionItem[]>([]);
	let answers = $state<Record<string, string>>({});
	let flags = $state<Record<string, boolean>>({});
	let total = $state(0);
	let correct = $state(0);
	let marks = $state<{ correct: number; total: number }[]>([]);
	let remaining = $state(0);
	let confirming = $state(false);
	let original = new Set<string>();
	let pool: QuestionItem[] = [];
	let difficultyFor: DifficultyFor = item => item.difficulty;
	let seed = 0;
	let deadline = 0;
	let clock: ReturnType<typeof setInterval> | undefined;
	let disposed = false;

	const specs = $derived(mockSections[section]);
	const current = $derived(items[idx]);
	const timed = $derived(progress.data.settings.timerMode === 'normal');
	const answered = $derived(items.filter(item => answers[item.id]?.trim()).length);

	async function start(which: MockSection) {
		section = which;
		loading = true;
		message = '';
		try {
			const [bank] = await Promise.all([loadAllQuestions(), refreshDifficulty()]);
			const worlds = new Set(allWorlds().filter(world => world.exam === 'sat' && world.section === which).map(world => world.id));
			const practice = which === 'rw' ? (await import('#lib/practice/reading.ts')).readingQuestions('sat') : [];
			if (disposed) return;
			pool = filterReported([...bank.filter(item => worlds.has(item.world)), ...practice], progress.data.hidden);
			if (pool.length < specs.questions * 2) {
				message = 'This section needs more available questions for two full modules.';
				return;
			}
			original = new Set();
			difficultyFor = currentDifficulty();
			seed = newSeed();
			band = 'standard';
			moduleNumber = 1;
			total = correct = 0;
			marks = [];
			openModule();
		} catch {
			message = 'Couldn’t load the mock questions. Try again when you’re online.';
		} finally {
			loading = false;
		}
	}

	function openModule() {
		items = mockModule(pool, specs.questions, band, seed + moduleNumber, original, section, difficultyFor);
		for (const item of items) original.add(item.id);
		answers = {};
		flags = {};
		idx = 0;
		confirming = false;
		phase = 'module';
		deadline = Date.now() + specs.minutes * 60_000;
		remaining = specs.minutes * 60;
		clearInterval(clock);
		if (timed) clock = setInterval(() => {
			remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
			if (remaining === 0) finishModule();
		}, 250);
	}

	function finishModule() {
		if (phase !== 'module') return;
		clearInterval(clock);
		let right = 0;
		for (const item of items) {
			const selected = answers[item.id]?.trim();
			if (!selected) continue;
			const matches = item.format === 'mcq' ? selected === item.answer : isGridCorrect(selected, item.answer);
			if (matches) right++;
			progress.recordAnswer(item, matches);
			recordOnlineAttempt(item.id, item.rev, selected, matches);
		}
		marks.push({ correct: right, total: items.length });
		correct += right;
		total += items.length;
		confirming = false;
		if (moduleNumber === 1) {
			band = nextBand(right, items.length);
			phase = 'break';
		} else {
			phase = 'done';
		}
	}

	function onKey(event: KeyboardEvent) {
		if (!current || phase !== 'module' || confirming || event.metaKey || event.ctrlKey || event.altKey) return;
		if (event.target instanceof HTMLInputElement && event.target.type === 'text') return;
		if (current.format === 'mcq') {
			const keys: Record<string, string> = { a: 'A', b: 'B', c: 'C', d: 'D', '1': 'A', '2': 'B', '3': 'C', '4': 'D' };
			const choice = keys[event.key.toLowerCase()];
			if (choice) {
				answers[current.id] = choice;
				event.preventDefault();
			}
		}
	}

	onDestroy(() => {
		disposed = true;
		clearInterval(clock);
	});
</script>

<svelte:head><title>Adaptive SAT mock · Brainhack</title></svelte:head>
<svelte:window onkeydown={onKey} />

{#if phase === 'module' && current}
	<MathStyles />
	<main class="wrap mock">
		<header class="bar">
			<a class="chip" href={resolve('/practice')} aria-label="Leave mock"><Icon name="back" size={16} /> Leave</a>
			<strong>Module {moduleNumber} of 2</strong>
			{#if timed}
				<span class="chip" aria-label="Time remaining">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</span>
			{/if}
		</header>
		<section class="card panel">
			<p class="dim">Question {idx + 1} of {items.length}</p>
			{#if current.passageHtml || (current.format === 'mcq' && current.figure)}
				{@const figure = current.format === 'mcq' ? current.figure : undefined}
				<div class="passage rich">
					{#if current.passageHtml}<div>{@html current.passageHtml}</div>{/if}
					{#if figure}<EvidenceFigure data={figure} />{/if}
				</div>
			{/if}
			<h1 class="question" id="mock-stem">{@html current.stemHtml}</h1>
			{#if current.format === 'mcq'}
				<fieldset aria-labelledby="mock-stem">
					{#each current.choices as choice (choice.id)}
						<label class="answer">
							<input type="radio" name="mock-choice" value={choice.id} checked={answers[current.id] === choice.id}
								onchange={() => { if (current) answers[current.id] = choice.id; }} />
							<span class="rich">{@html choice.html}</span>
						</label>
					{/each}
				</fieldset>
			{:else}
				<label class="answer" for="mock-grid">Your answer</label>
				<input id="mock-grid" type="text" inputmode="decimal" value={answers[current.id] ?? ''}
					oninput={(event) => { if (current) answers[current.id] = event.currentTarget.value; }} />
			{/if}
			<button class="btn btn-ghost" aria-pressed={!!flags[current.id]} onclick={() => { if (current) flags[current.id] = !flags[current.id]; }}>
				<Icon name="flag" size={17} /> {flags[current.id] ? 'Flagged' : 'Flag for review'}
			</button>
		</section>
		<nav class="grid" aria-label="Jump to question">
			{#each items as question, index (question.id)}
				<button class="chip" aria-current={idx === index ? 'step' : undefined} class:answered={!!answers[question.id]}
					aria-label={`Question ${index + 1}${flags[question.id] ? ', flagged' : ''}`} onclick={() => (idx = index)}>
					{index + 1}{#if flags[question.id]}<Icon name="flag" size={12} />{/if}
				</button>
			{/each}
		</nav>
		<div class="bar">
			<button class="btn btn-ghost" disabled={idx === 0} onclick={() => idx--}>Previous</button>
			<button class="btn btn-primary" disabled={idx + 1 === items.length} onclick={() => idx++}>Next</button>
			<button class="btn btn-accent" onclick={() => (confirming = true)}>Finish module</button>
		</div>
		{#if confirming}
			<section class="card panel" role="group" aria-label="Confirm module submission">
				<p>{answered} of {items.length} answered. You can review questions before submitting.</p>
				<div class="bar">
					<button class="btn btn-ghost" onclick={() => (confirming = false)}>Keep reviewing</button>
					<button class="btn btn-accent" onclick={finishModule}>Submit module</button>
				</div>
			</section>
		{/if}
	</main>
{:else}
	<TopBar />
	<main class="wrap mock">
		<a class="chip back" href={resolve('/practice')}>More practice</a>
		<section class="card panel">
			{#if phase === 'intro'}
				<h1>Adaptive SAT mock</h1>
				<p class="dim">Choose a section. Your first module sets the difficulty of your second.</p>
				{#each Object.entries(mockSections) as [key, option] (key)}
					<button class="btn btn-primary btn-block choice" disabled={loading} onclick={() => start(key as MockSection)}>
						{option.title} · {option.questions} questions per module
					</button>
				{/each}
				{#if message}<p role="status">{message}</p>{/if}
			{:else if phase === 'break'}
				<h1>Ready for module two?</h1>
				<p class="dim">Take a breath. The second module adjusts to your first module’s performance.</p>
				<button class="btn btn-accent" onclick={() => { moduleNumber = 2; openModule(); }}>Start module two</button>
			{:else}
				<h1>Mock results</h1>
				<p class="score">{correct} / {total} {specs.title} questions correct</p>
				{#each marks as mark, index (index)}
					<p>Module {index + 1} · {mark.correct} / {mark.total}</p>
				{/each}
				<p class="dim">Your answers were added to your practice progress.</p>
				<button class="btn btn-primary" onclick={() => (phase = 'intro')}>Choose another mock</button>
			{/if}
		</section>
	</main>
	<BottomNav />
{/if}

<style>
	.mock { display: grid; gap: 14px; padding-bottom: 28px; }
	.bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }
	.panel { padding: 20px; border-radius: 20px; }
	.back { justify-self: start; }
	.choice + .choice { margin-top: 10px; }
	.passage { display: grid; gap: .75rem; }
	.question { font-family: var(--display); font-size: clamp(1.15rem, 4vw, 1.7rem); margin-block: 12px 16px; }
	.grid { display: flex; flex-wrap: wrap; gap: 6px; }
	.grid [aria-current] { outline: 2px solid var(--primary-soft); }
	.grid .answered { background: var(--good-bg); color: var(--good); }
	fieldset { border: 0; padding: 0; margin: 0; }
	.answer { display: flex; align-items: baseline; gap: 8px; padding-block: 5px; }
	#mock-grid { border: 1px solid var(--border); border-radius: 10px; padding: 8px; font: inherit; color: var(--text); background: var(--bg); }
	.score { font-family: var(--display); font-weight: 800; font-size: 1.5rem; }
</style>
