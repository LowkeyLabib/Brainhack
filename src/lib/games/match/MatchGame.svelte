<script lang="ts">
	// Match: tap a word, then its meaning. 4 pairs per board, as many boards as you can.
	import { onDestroy, onMount } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { comboMultiplier } from '#lib/engine/scoring.ts';
	import { progress } from '#lib/state/progress.svelte.ts';
	import { playFeedback } from '#lib/state/feedback-audio.ts';
	import { LEGACY_MATCH_BOARDS, MATCH_BOARDS, type MatchBoard } from '../data/match.ts';
	import { makeRng, newSeed, shuffle, type Rng } from '../rng.ts';
	import { gameXp, games } from '../store.svelte.ts';
	import CountdownRing from '../ui/CountdownRing.svelte';
	import GameHeader from '../ui/GameHeader.svelte';
	import GameIntro from '../ui/GameIntro.svelte';
	import GameOver from '../ui/GameOver.svelte';
	import { readChallenge, type Challenge } from '../challenge.ts';

	const PAIR_POINTS = 10;
	const CLEAN_BOARD_BONUS = 20;
	const LETTERS = ['A', 'B', 'C', 'D'];

	type Phase = 'intro' | 'play' | 'over';
	type Side = 'word' | 'meaning';
	type Tile = { side: Side; pair: number };
	let phase = $state<Phase>('intro');
	let order: MatchBoard[] = [];
	let boardNo = $state(0);
	/** Pair indexes in the order each column shows them. */
	let wordOrder = $state<number[]>([]);
	let meaningOrder = $state<number[]>([]);
	let board = $state<MatchBoard | null>(null);
	let matched = $state<boolean[]>([]);
	let sel = $state<Tile | null>(null);
	let wrong = $state<{ word: number; meaning: number; k: number } | null>(null);
	let boardMisses = 0;
	let points = $state(0);
	let pairs = $state(0);
	let misses = $state(0);
	let boards = $state(0);
	let streak = $state(0);
	let maxStreak = $state(0);
	let left = $state(90);
	let announce = $state('');
	let result = $state({ xp: 0, newBest: false });
	let bonusFlash = $state(0);

	let rng: Rng = Math.random;
	let endAt = 0;
	let clock: ReturnType<typeof setInterval> | undefined;
	let nextTimer: ReturnType<typeof setTimeout> | undefined;
	let drag: { pointer: number; tile: Tile; x: number; y: number; moved: boolean } | undefined;
	let suppressClick = false;

	let challenge = $state<Challenge>();
	let seed = $state(0);
	const pace = $derived(challenge?.pace ?? progress.data.settings.timerMode);
	const duration = $derived(pace === 'relaxed' ? 180 : 90);
	const bank = $derived(!challenge || challenge.bank === 2 ? 2 : undefined);

	function loadBoard() {
		if (order.length === 0 || boardNo % order.length === 0) {
			order = shuffle(rng, bank === 2 ? MATCH_BOARDS : LEGACY_MATCH_BOARDS);
		}
		const b = order[boardNo % order.length]!;
		board = b;
		wordOrder = shuffle(rng, [0, 1, 2, 3]);
		meaningOrder = shuffle(rng, [0, 1, 2, 3]);
		matched = [false, false, false, false];
		sel = null;
		wrong = null;
		boardMisses = 0;
	}

	function beginDrag(e: PointerEvent & { currentTarget: HTMLButtonElement }, side: Side, pair: number) {
		if (!e.isPrimary || e.button !== 0) return;
		suppressClick = false;
		drag = { pointer: e.pointerId, tile: { side, pair }, x: e.clientX, y: e.clientY, moved: false };
		e.currentTarget.setPointerCapture(e.pointerId);
	}

	function moveDrag(e: PointerEvent) {
		if (!drag || drag.pointer !== e.pointerId || drag.moved) return;
		if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
		drag.moved = true;
		sel = drag.tile;
	}

	function endDrag(e: PointerEvent) {
		if (!drag || drag.pointer !== e.pointerId) return;
		const source = drag;
		drag = undefined;
		if (!source.moved) return;
		suppressClick = true;
		const target = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLButtonElement>('button[data-match-side]');
		if (!target || target.disabled || target.dataset.matchSide === source.tile.side) {
			sel = null;
			return;
		}
		choose(source.tile.side === 'word' ? 'meaning' : 'word', Number(target.dataset.matchPair));
	}

	function cancelDrag(e: PointerEvent) {
		if (!drag || drag.pointer !== e.pointerId) return;
		if (drag.moved) sel = null;
		drag = undefined;
	}

	function clickTile(e: MouseEvent, side: Side, pair: number) {
		if (e.detail && suppressClick) {
			suppressClick = false;
			return;
		}
		choose(side, pair);
	}

	function start() {
		games.init();
		seed = challenge?.seed ?? newSeed();
		rng = makeRng(seed);
		order = [];
		boardNo = 0;
		points = pairs = misses = boards = streak = maxStreak = 0;
		bonusFlash = 0;
		loadBoard();
		left = duration;
		endAt = performance.now() + duration * 1000;
		phase = 'play';
		announce = 'Go! Pick a word, then its meaning.';
		clearInterval(clock);
		clock = setInterval(() => {
			left = Math.max(0, (endAt - performance.now()) / 1000);
			if (left <= 0) finish();
		}, 100);
	}

	function choose(side: Side, pair: number) {
		if (phase !== 'play' || !board || matched[pair]) return;
		if (!sel || sel.side === side) {
			sel = sel && sel.side === side && sel.pair === pair ? null : { side, pair };
			return;
		}
		const word = side === 'word' ? pair : sel.pair;
		const meaning = side === 'meaning' ? pair : sel.pair;
		sel = null;
		playFeedback(word === meaning);
		if (word === meaning) {
			matched[word] = true;
			streak += 1;
			pairs += 1;
			maxStreak = Math.max(maxStreak, streak);
			const gained = Math.round(PAIR_POINTS * comboMultiplier(streak));
			points += gained;
			const p = board.pairs[word]!;
			announce = `Match! ${p.term}: ${p.meaning}. Plus ${gained}.`;
			if (matched.every(Boolean)) boardDone();
		} else {
			streak = 0;
			misses += 1;
			boardMisses += 1;
			wrong = { word, meaning, k: misses };
			announce = 'Not a match. Try again.';
		}
	}

	function boardDone() {
		boards += 1;
		if (boardMisses === 0) {
			points += CLEAN_BOARD_BONUS;
			bonusFlash = boards;
			announce += ` Clean board, plus ${CLEAN_BOARD_BONUS}.`;
		}
		clearTimeout(nextTimer);
		nextTimer = setTimeout(() => {
			if (phase !== 'play') return;
			boardNo += 1;
			loadBoard();
		}, 450);
	}

	function finish() {
		if (phase !== 'play') return;
		clearInterval(clock);
		clearTimeout(nextTimer);
		left = 0;
		const xp = gameXp(points);
		progress.addXp(xp);
		result = { xp, newBest: games.recordRun('match', points) };
		phase = 'over';
		announce = `Time! ${points} points.`;
	}

	function onKey(e: KeyboardEvent) {
		if (phase !== 'play' || e.metaKey || e.ctrlKey || e.altKey) return;
		const k = e.key.toUpperCase();
		const wi = ['1', '2', '3', '4'].indexOf(k);
		const mi = LETTERS.indexOf(k);
		if (wi >= 0) choose('word', wordOrder[wi]!);
		else if (mi >= 0) choose('meaning', meaningOrder[mi]!);
		else if (e.key === 'Escape') sel = null;
		else return;
		e.preventDefault();
	}

	onMount(() => {
		games.init();
		challenge = readChallenge(location.search);
	});
	onDestroy(() => {
		clearInterval(clock);
		clearTimeout(nextTimer);
	});
</script>

<svelte:window onkeydown={onKey} />
<div class="sr-only" aria-live="polite">{announce}</div>

<GameHeader title="Match">
	{#if phase === 'play'}<span class="chip">Board {boards + 1}</span>{/if}
</GameHeader>

{#if phase === 'intro'}
	<GameIntro
		target={challenge?.target}
		icon="link"
		name="Match"
		blurb="Pair vocabulary words with their meanings before the clock runs out."
		rules={[
			'Tap a word, then tap its meaning (or the other way round).',
			'You can also drag a tile to its match.',
			'Each board has 4 pairs. Clear it to get the next one.',
			'No misses on a board earns a +20 clean-board bonus.'
		]}
		keys="1–4 pick a word, A–D pick a meaning, Esc clears your pick."
		best={games.data.games.match.best}
		onStart={start}
	/>
{:else if phase === 'play' && board}
	<main class="wrap play">
		<div class="hud">
			<div class="stat">
				<span class="lbl">Score</span>
				<strong class="val">{points}</strong>
				{#key bonusFlash}{#if bonusFlash}<span class="bonus">Clean +{CLEAN_BOARD_BONUS}</span>{/if}{/key}
			</div>
			<div class="stat mid">
				<span class="lbl">Combo</span>
				{#key streak}
					<strong class="val combo" class:hot={streak >= 3}>
						{#if streak >= 3}<Icon name="flame" size={18} />×{comboMultiplier(streak)}{:else}{streak}{/if}
					</strong>
				{/key}
			</div>
			<CountdownRing {left} total={duration} size={72} />
		</div>

		{#key boardNo}
			<div class="board">
				<div class="col" role="group" aria-label="Words">
					{#each wordOrder as pi, i (pi)}
						{@const done = matched[pi]}
						<button
							class="tile word"
							class:sel={sel?.side === 'word' && sel.pair === pi}
							class:done
							class:wrong={wrong?.word === pi}
							disabled={done}
							aria-pressed={sel?.side === 'word' && sel.pair === pi}
							data-match-side="word"
							data-match-pair={pi}
							onpointerdown={(e) => beginDrag(e, 'word', pi)}
							onpointermove={moveDrag}
							onpointerup={endDrag}
							onpointercancel={cancelDrag}
							onlostpointercapture={cancelDrag}
							onclick={(e) => clickTile(e, 'word', pi)}
							onanimationend={() => {
								if (wrong?.word === pi) wrong = null;
							}}
						>
							<span class="key" aria-hidden="true">{#if done}<Icon name="check" size={14} stroke={3.2} />{:else}{i + 1}{/if}</span>
							<span class="txt">{board.pairs[pi]!.term}</span>
						</button>
					{/each}
				</div>
				<div class="col" role="group" aria-label="Meanings">
					{#each meaningOrder as pi, i (pi)}
						{@const done = matched[pi]}
						<button
							class="tile meaning"
							class:sel={sel?.side === 'meaning' && sel.pair === pi}
							class:done
							class:wrong={wrong?.meaning === pi}
							disabled={done}
							aria-pressed={sel?.side === 'meaning' && sel.pair === pi}
							data-match-side="meaning"
							data-match-pair={pi}
							onpointerdown={(e) => beginDrag(e, 'meaning', pi)}
							onpointermove={moveDrag}
							onpointerup={endDrag}
							onpointercancel={cancelDrag}
							onlostpointercapture={cancelDrag}
							onclick={(e) => clickTile(e, 'meaning', pi)}
						>
							<span class="key" aria-hidden="true">{#if done}<Icon name="check" size={14} stroke={3.2} />{:else}{LETTERS[i]}{/if}</span>
							<span class="txt">{board.pairs[pi]!.meaning}</span>
						</button>
					{/each}
				</div>
			</div>
		{/key}
		<p class="dim hint">
			{#if sel}Now pick its {sel.side === 'word' ? 'meaning' : 'word'}.{:else}Pick a word or a meaning.{/if}
		</p>
	</main>
{:else if phase === 'over'}
	<GameOver
		game="match"
		{seed}
		{pace}
		{bank}
		target={challenge?.target}
		title="Time!"
		{points}
		best={games.data.games.match.best}
		newBest={result.newBest}
		xp={result.xp}
		stats={[
			{ label: 'Pairs', value: `${pairs}` },
			{ label: 'Boards', value: `${boards}` },
			{ label: 'Misses', value: `${misses}` },
			{ label: 'Best combo', value: `${maxStreak}` }
		]}
		onReplay={start}
	/>
{/if}

<style>
	.play {
		display: grid;
		gap: 14px;
		padding-bottom: 32px;
	}
	.hud {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		align-items: center;
		gap: 8px;
	}
	.stat {
		position: relative;
		display: grid;
		gap: 2px;
	}
	.lbl {
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	.val {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.9rem;
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.combo {
		display: inline-flex;
		align-items: center;
		gap: 2px;
		animation: bh-pop 0.35s ease;
	}
	.combo.hot {
		color: var(--flame);
	}
	.bonus {
		position: absolute;
		top: 100%;
		left: 0;
		font-size: 0.78rem;
		font-weight: 800;
		color: var(--good);
		white-space: nowrap;
		animation: bh-pop 0.4s ease both;
	}

	.board {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 10px;
		animation: bh-rise 0.3s ease;
	}
	.col {
		display: grid;
		gap: 10px;
		align-content: start;
	}
	.tile {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 72px;
		padding: 8px 10px;
		border-radius: var(--radius-sm);
		border: 2px solid var(--border);
		background: var(--surface);
		box-shadow: 0 4px 0 var(--border);
		text-align: left;
		cursor: pointer;
		transition:
			transform 0.08s,
			box-shadow 0.08s,
			border-color 0.15s,
			background 0.15s,
			opacity 0.3s;
		touch-action: pan-y;
		user-select: none;
	}
	.tile:hover:not(:disabled) {
		border-color: var(--primary-soft);
	}
	.tile:active:not(:disabled) {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--border);
	}
	.word .txt {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.08rem;
		overflow-wrap: anywhere;
	}
	.meaning .txt {
		font-size: 0.92rem;
		line-height: 1.3;
	}
	.key {
		flex: none;
		display: grid;
		place-items: center;
		width: 26px;
		height: 26px;
		border-radius: 8px;
		background: var(--surface-2);
		color: var(--text-dim);
		font-size: 0.78rem;
		font-weight: 800;
	}
	.tile.sel {
		border-color: var(--primary);
		background: color-mix(in srgb, var(--primary) 18%, var(--surface));
		box-shadow: 0 4px 0 var(--primary-edge);
		transform: translateY(-2px);
	}
	.tile.sel .key {
		background: var(--primary);
		color: #fff;
	}
	.tile.done {
		border-color: var(--good);
		background: var(--good-bg);
		box-shadow: 0 4px 0 var(--good-edge);
		cursor: default;
		animation: match-pop 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.4);
	}
	.tile.done .key {
		background: var(--good);
		color: var(--on-good);
	}
	.tile.wrong {
		border-color: var(--bad);
		background: var(--bad-bg);
		animation: bh-shake 0.4s ease;
	}
	@keyframes match-pop {
		0% {
			transform: scale(1);
		}
		40% {
			transform: scale(1.08);
			box-shadow:
				0 4px 0 var(--good-edge),
				0 0 0 8px color-mix(in srgb, var(--good) 30%, transparent);
		}
		100% {
			transform: scale(1);
		}
	}
	.hint {
		margin: 0;
		text-align: center;
		font-size: 0.9rem;
	}
</style>
