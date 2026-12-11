<script lang="ts">
	// Spot the Error: tap the one segment that breaks a standard-English convention,
	// then see the fix and the rule.
	import { onMount, tick } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { comboMultiplier } from '#lib/engine/scoring.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { playFeedback } from '#lib/state/feedback-audio.ts';
	import { SPOT_ITEMS, SPOT_RULES, type SpotItem } from '../data/spot.ts';
	import { makeRng, newSeed, shuffle } from '../rng.ts';
	import { gameXp, games } from '../store.svelte.ts';
	import GameHeader from '../ui/GameHeader.svelte';
	import GameIntro from '../ui/GameIntro.svelte';
	import GameOver from '../ui/GameOver.svelte';
	import { readChallenge, type Challenge } from '../challenge.ts';

	const ROUND = 8;
	const BASE = 25;
	const FAST_MS = 10000;
	const FAST_BONUS = 5;

	type Phase = 'intro' | 'play' | 'over';
	let phase = $state<Phase>('intro');
	let items = $state<SpotItem[]>([]);
	let idx = $state(0);
	let picked = $state<number | null>(null);
	let points = $state(0);
	let correct = $state(0);
	let streak = $state(0);
	let maxStreak = $state(0);
	let gained = $state(0);
	let fast = $state(false);
	let log = $state<boolean[]>([]);
	let announce = $state('');
	let result = $state({ xp: 0, newBest: false });
	let nextBtn = $state<HTMLButtonElement>();
	let shownAt = 0;
	let fastCount = $state(0);

	const item = $derived(items[idx]);
	const revealed = $derived(picked !== null);
	const right = $derived(item && picked === item.errorIndex);
	const rule = $derived(item ? SPOT_RULES[item.rule] : undefined);
	let challenge = $state<Challenge>();
	let seed = $state(0);
	const pace = $derived(challenge?.pace ?? progress.data.settings.timerMode);
	const timed = $derived(pace === 'normal');

	/** 8 sentences, at most 2 per rule, so a round mixes conventions. */
	function pickRound(seed: number): SpotItem[] {
		const rng = makeRng(seed);
		const per = new Map<string, number>();
		const out: SpotItem[] = [];
		for (const it of shuffle(rng, SPOT_ITEMS)) {
			const n = per.get(it.rule) ?? 0;
			if (n >= 2) continue;
			per.set(it.rule, n + 1);
			out.push(it);
			if (out.length === ROUND) break;
		}
		return out;
	}

	function start() {
		games.init();
		seed = challenge?.seed ?? newSeed();
		items = pickRound(seed);
		idx = 0;
		points = correct = streak = maxStreak = fastCount = 0;
		log = [];
		phase = 'play';
		show();
	}

	function show() {
		picked = null;
		shownAt = performance.now();
		const it = items[idx]!;
		announce = `Sentence ${idx + 1} of ${items.length}: ${it.segments.join(' ')} Pick the part with the error, keys 1 to ${it.segments.length}.`;
	}

	async function pick(i: number) {
		if (phase !== 'play' || !item || revealed || i >= item.segments.length) return;
		picked = i;
		const ok = i === item.errorIndex;
		playFeedback(ok);
		log.push(ok);
		gained = 0;
		fast = false;
		if (ok) {
			correct += 1;
			streak += 1;
			maxStreak = Math.max(maxStreak, streak);
			fast = timed && performance.now() - shownAt <= FAST_MS;
			if (fast) fastCount += 1;
			gained = Math.round(BASE * comboMultiplier(streak)) + (fast ? FAST_BONUS : 0);
			points += gained;
		} else {
			streak = 0;
		}
		announce = `${ok ? `Correct, plus ${gained}.` : `Not quite. The error was: ${item.segments[item.errorIndex]}.`} Fix: ${item.fix}. ${rule!.name}: ${item.why}`;
		await tick();
		nextBtn?.focus();
	}

	function next() {
		if (!revealed) return;
		if (idx + 1 >= items.length) return finish();
		idx += 1;
		show();
	}

	function finish() {
		const xp = gameXp(points);
		progress.addXp(xp);
		result = { xp, newBest: games.recordRun('spot', points) };
		phase = 'over';
		announce = `Round done. ${correct} of ${items.length}. ${points} points.`;
	}

	function onKey(e: KeyboardEvent) {
		if (phase !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
		const n = Number(e.key);
		if (!revealed && Number.isInteger(n) && n >= 1 && n <= (item?.segments.length ?? 0)) {
			e.preventDefault();
			pick(n - 1);
		} else if (revealed && (e.key === 'Enter' || e.key === 'ArrowRight') && e.target === document.body) {
			e.preventDefault();
			next();
		}
	}

	onMount(() => {
		games.init();
		challenge = readChallenge(location.search);
	});
</script>

<svelte:window onkeydown={onKey} />
<div class="sr-only" aria-live="polite">{announce}</div>

<GameHeader title="Spot the Error">
	{#if phase === 'play'}
		<span class="chip">{idx + 1}/{items.length}</span>
	{/if}
</GameHeader>

{#if phase === 'intro'}
	<GameIntro
		target={challenge?.target}
		icon="target"
		name="Spot the Error"
		blurb="Each sentence has exactly one grammar or punctuation slip. Find it."
		rules={[
			'Tap the part of the sentence that breaks the rule.',
			'You then see the fix and the rule behind it.',
			'Streaks multiply your points; answers under 10 s earn +5.'
		]}
		keys="1–5 pick a part of the sentence, Enter for the next one."
		best={games.data.games.spot.best}
		onStart={start}
	/>
{:else if phase === 'play' && item}
	<main class="wrap play">
		<div class="progress" aria-hidden="true">
			{#each items as it, i (it.id)}
				<span class:good={log[i] === true} class:bad={log[i] === false} class:current={i === idx && !revealed}></span>
			{/each}
		</div>
		<div class="topline">
			<span class="lbl">Score <strong>{points}</strong></span>
			{#key streak}
				<span class="combo" class:hot={streak >= 3}>
					{#if streak >= 3}<Icon name="flame" size={16} /> ×{comboMultiplier(streak)}{:else}Streak {streak}{/if}
				</span>
			{/key}
		</div>

		{#key item.id}
			<section class="card sentence" aria-label="Sentence {idx + 1}">
				<p class="eyebrow">Tap the error</p>
				<p class="segs">
					{#each item.segments as seg, i (i)}
						{@const isErr = i === item.errorIndex}
						<button
							class="seg"
							class:picked={picked === i}
							class:hit={revealed && isErr && right}
							class:err={revealed && isErr && !right}
							class:miss={revealed && picked === i && !isErr}
							disabled={revealed}
							onclick={() => pick(i)}
						>
							<sup class="num" aria-hidden="true">{i + 1}</sup>{seg}
						</button>{' '}
					{/each}
				</p>
			</section>
		{/key}

		{#if revealed && rule}
			<section class="sheet" class:good={right} class:bad={!right}>
				<div class="fb-head">
					<span class="burst" aria-hidden="true"><Icon name={right ? 'check' : 'x'} size={24} stroke={3.2} /></span>
					<strong class="big">{right ? 'Spotted!' : 'Not that one.'}</strong>
					{#if right}<span class="xp">+{gained}</span>{/if}
				</div>
				{#if fast && right}<span class="chip fastchip"><Icon name="bolt" size={14} /> Under 10 s +{FAST_BONUS}</span>{/if}
				<div class="fix">
					<span class="tag">Fix</span>
					<p>
						{#each item.segments as seg, i (i)}
							{#if i === item.errorIndex}<del>{seg}</del> <ins>{item.fix}</ins>{:else}{seg}{/if}{' '}
						{/each}
					</p>
				</div>
				<div class="rule">
					<h3><Icon name="bolt" size={16} /> {rule.name}</h3>
					<p>{item.why}</p>
					<p class="dim small">{rule.rule}</p>
				</div>
				<button class="btn btn-primary btn-block" bind:this={nextBtn} onclick={next}>
					{idx + 1 >= items.length ? 'See score' : 'Next sentence'} <Icon name="arrow" size={18} />
				</button>
			</section>
		{/if}
	</main>
{:else if phase === 'over'}
	<GameOver
		game="spot"
		{seed}
		{pace}
		target={challenge?.target}
		title={correct === items.length ? 'Flawless!' : correct >= items.length * 0.75 ? 'Sharp eyes!' : 'Round done'}
		{points}
		best={games.data.games.spot.best}
		newBest={result.newBest}
		xp={result.xp}
		stats={[
			{ label: 'Spotted', value: `${correct}/${items.length}` },
			{ label: 'Best streak', value: `${maxStreak}` },
			{ label: 'Fast finds', value: `${fastCount}` }
		]}
		onReplay={start}
	/>
{/if}

<style>
	.play {
		display: grid;
		gap: 14px;
		padding-bottom: 40px;
	}
	.progress {
		display: flex;
		gap: 5px;
	}
	.progress span {
		flex: 1;
		height: 10px;
		border-radius: 999px;
		background: var(--surface-2);
	}
	.progress .current {
		background: var(--primary);
	}
	.progress .good {
		background: var(--good);
		animation: bh-pop 0.35s ease;
	}
	.progress .bad {
		background: var(--bad);
		animation: bh-pop 0.35s ease;
	}
	.topline {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-weight: 700;
		color: var(--text-dim);
	}
	.topline strong {
		font-family: var(--display);
		font-size: 1.3rem;
		color: var(--text);
		margin-left: 4px;
	}
	.combo {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		font-family: var(--display);
		font-weight: 800;
		animation: bh-pop 0.35s ease;
	}
	.combo.hot {
		color: var(--flame);
	}
	.sentence {
		padding: 18px 16px 20px;
		border-radius: 24px;
		animation: bh-rise 0.3s ease;
	}
	.eyebrow {
		margin: 0 0 10px;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}
	.segs {
		margin: 0;
		font-size: 1.22rem;
		line-height: 2.3;
	}
	.seg {
		position: relative;
		display: inline;
		padding: 4px 6px 4px 4px;
		border: none;
		border-radius: 10px;
		background: var(--surface-2);
		box-shadow: inset 0 -3px 0 var(--border);
		cursor: pointer;
		font-size: inherit;
		line-height: 1.5;
		-webkit-box-decoration-break: clone;
		box-decoration-break: clone;
		transition:
			background 0.15s,
			box-shadow 0.15s;
		touch-action: manipulation;
	}
	.seg:hover:not(:disabled) {
		background: color-mix(in srgb, var(--primary) 22%, var(--surface-2));
		box-shadow: inset 0 -3px 0 var(--primary);
	}
	.seg:disabled {
		cursor: default;
		color: var(--text-dim);
	}
	.num {
		font-size: 0.62rem;
		font-weight: 800;
		color: var(--text-dim);
		margin-right: 3px;
		vertical-align: super;
	}
	.seg.hit {
		color: var(--text);
		background: var(--good-bg);
		box-shadow:
			inset 0 -3px 0 var(--good),
			0 0 0 2px var(--good);
		animation: bh-pop 0.4s ease;
	}
	.seg.err {
		color: var(--text);
		background: var(--bad-bg);
		box-shadow:
			inset 0 -3px 0 var(--bad),
			0 0 0 2px var(--bad);
	}
	.seg.miss {
		color: var(--text);
		text-decoration: line-through;
		text-decoration-color: var(--bad);
		animation: bh-shake 0.4s ease;
		display: inline-block;
	}

	.sheet {
		display: grid;
		gap: 12px;
		padding: 18px;
		border-radius: 24px;
		background: var(--surface);
		border: 2px solid var(--border);
		animation: bh-rise 0.35s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	.sheet.good {
		border-color: var(--good);
	}
	.sheet.bad {
		border-color: var(--bad);
	}
	.fb-head {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.burst {
		flex: none;
		display: grid;
		place-items: center;
		width: 42px;
		height: 42px;
		border-radius: 50%;
		animation: bh-pop 0.45s ease;
	}
	.good .burst {
		background: var(--good);
		color: var(--on-good);
	}
	.bad .burst {
		background: var(--bad);
		color: var(--on-bad);
	}
	.big {
		flex: 1;
		font-family: var(--display);
		font-size: 1.35rem;
	}
	.good .big {
		color: var(--good);
	}
	.bad .big {
		color: var(--bad);
	}
	.xp {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.3rem;
		color: var(--accent-ink);
		animation: bh-pop 0.5s ease;
	}
	.fastchip {
		justify-self: start;
	}
	.fastchip :global(svg) {
		color: var(--flame);
	}
	.fix {
		display: grid;
		gap: 6px;
		padding: 12px 14px;
		border-radius: var(--radius-sm);
		background: var(--surface-2);
	}
	.fix p {
		margin: 0;
		font-size: 1.05rem;
		line-height: 1.6;
	}
	.tag {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	del {
		color: var(--bad);
		text-decoration-thickness: 2px;
	}
	ins {
		text-decoration: none;
		padding: 1px 6px;
		border-radius: 6px;
		background: var(--good-bg);
		color: var(--good);
		font-weight: 700;
		box-shadow: inset 0 -2px 0 var(--good);
	}
	.rule h3 {
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 1.05rem;
		margin-bottom: 4px;
	}
	.rule h3 :global(svg) {
		color: var(--accent-ink);
	}
	.rule p {
		margin: 0 0 4px;
	}
	.small {
		font-size: 0.9rem;
	}
</style>
