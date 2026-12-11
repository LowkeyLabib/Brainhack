<script lang="ts" module>
	export interface RoundLog {
		id: string;
		correct: boolean;
		xp: number;
		timeMs: number;
	}
</script>

<script lang="ts">
	import Stars from './Stars.svelte';
	import Icon from './Icon.svelte';
	import { onMount } from 'svelte';
	import { Tween, prefersReducedMotion } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { techniques } from '#lib/content/techniques.ts';
	import { stars, TIER_LABEL, type Tier } from '#lib/engine/rating.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	let {
		title,
		backHref,
		backLabel,
		bonusNote,
		starsFromAccuracy = false,
		log,
		bonus,
		maxCombo,
		levelBefore,
		levelAfter,
		tierBefore,
		tierAfter,
		newCards,
		onReplay
	}: {
		/** Skill or round name, shown under the headline. */
		title: string;
		backHref: string;
		backLabel: string;
		/** Extra line when a one-off bonus (e.g. Daily Brainhack) was paid. */
		bonusNote?: string;
		/** Mixed rounds have no single skill tier, so stars come from accuracy instead. */
		starsFromAccuracy?: boolean;
		log: RoundLog[];
		bonus: number;
		maxCombo: number;
		levelBefore: number;
		levelAfter: number;
		tierBefore: Tier;
		tierAfter: Tier;
		newCards: string[];
		onReplay?: () => void;
	} = $props();

	const correct = $derived(log.filter((l) => l.correct).length);
	const misses = $derived(log.length - correct);
	const xp = $derived(log.reduce((n, l) => n + l.xp, 0) + bonus);
	const avgSec = $derived(log.length ? Math.round(log.reduce((n, l) => n + l.timeMs, 0) / log.length / 1000) : 0);
	const headline = $derived(
		correct === log.length ? 'Perfect round!' : correct / log.length >= 0.75 ? 'Round clear!' : 'Round done'
	);

	const heroStars = $derived.by((): 0 | 1 | 2 | 3 => {
		if (!starsFromAccuracy) return stars(tierAfter);
		const acc = correct / Math.max(1, log.length);
		return acc === 1 ? 3 : acc >= 0.75 ? 2 : acc >= 0.5 ? 1 : 0;
	});

	const celebrate = $derived(correct / Math.max(1, log.length) >= 0.75);

	// XP counts up once the screen appears.
	const shown = new Tween(0, { duration: 900, easing: cubicOut });
	onMount(() => {
		const still = prefersReducedMotion.current || progress.data.settings.reducedMotion;
		shown.set(xp, { duration: still ? 0 : 900, delay: still ? 0 : 350 });
	});

	const CONFETTI = Array.from({ length: 26 }, (_, k) => ({
		left: (k * 37) % 100,
		delay: ((k * 53) % 90) / 100,
		dur: 1.6 + ((k * 29) % 70) / 100,
		color: ['#c6f432', '#6c47ff', '#ff5c7a', '#ffcb47', '#3ddc97'][k % 5],
		rot: (k * 47) % 360
	}));
</script>


<section class="results" aria-labelledby="results-title">
	<div class="hero" class:celebrate>
		{#if celebrate}
			<div class="confetti" aria-hidden="true">
				{#each CONFETTI as c, k (k)}
					<i
						style:left="{c.left}%"
						style:background={c.color}
						style:animation-delay="{c.delay}s"
						style:animation-duration="{c.dur}s"
						style:--r="{c.rot}deg"
					></i>
				{/each}
			</div>
		{/if}
		<Stars count={heroStars} size={52} pop />
		<h1 id="results-title" tabindex="-1">{headline}</h1>
		<p class="sub">{title} · {correct} of {log.length} correct</p>
		<p class="xp" aria-label="{xp} XP earned">+{Math.round(shown.current)} <span>XP</span></p>
		{#if levelAfter > levelBefore || tierAfter !== tierBefore}
			<div class="badges">
				{#if levelAfter > levelBefore}
					<span class="badge level">Level up! Lv {levelAfter}</span>
				{/if}
				{#if tierAfter !== tierBefore}
					<span class="badge tier">{TIER_LABEL[tierBefore]} → {TIER_LABEL[tierAfter]}</span>
				{/if}
			</div>
		{/if}
	</div>

	<dl class="stats">
		<div class="stat"><dt>Accuracy</dt><dd>{correct}/{log.length}</dd></div>
		<div class="stat"><dt>Max combo</dt><dd>{maxCombo}</dd></div>
		<div class="stat"><dt>Avg time</dt><dd>{avgSec}s</dd></div>
		<div class="stat"><dt>Round bonus</dt><dd>+{bonus}</dd></div>
	</dl>

	{#if bonusNote}
		<div class="note">
			<span class="note-icon" aria-hidden="true"><Icon name="bolt" size={20} /></span>
			<span><strong>{bonusNote}</strong></span>
		</div>
	{/if}

	{#if newCards.length}
		<div class="note card-note">
			<span class="note-icon" aria-hidden="true"><Icon name="cards" size={20} stroke={2} /></span>
			<span>
				<strong>New trick {newCards.length === 1 ? 'card' : 'cards'}</strong>
				<span class="dim">{newCards.map((id) => techniques[id]?.name ?? id).join(', ')}</span>
			</span>
		</div>
	{/if}

	{#if misses > 0}
		<div class="note">
			<span class="note-icon review" aria-hidden="true"><Icon name="refresh" size={20} stroke={2} /></span>
			<span>
				{misses} missed {misses === 1 ? 'question comes' : 'questions come'} back for review tomorrow.
			</span>
		</div>
	{/if}

	<div class="actions">
		{#if onReplay}
			<button class="btn btn-primary btn-block" onclick={onReplay}>Next round <Icon name="arrow" size={18} /></button>
		{/if}
		<a class="btn {onReplay ? 'btn-ghost' : 'btn-primary'} btn-block" href={backHref}>{backLabel}</a>
	</div>
</section>

<style>
	.results {
		display: grid;
		gap: 14px;
	}
	.hero {
		position: relative;
		overflow: hidden;
		text-align: center;
		padding: 36px 16px 24px;
		border-radius: 24px;
		background: var(--surface);
		border: 1px solid var(--border);
		display: grid;
		justify-items: center;
		gap: 6px;
	}
	.hero.celebrate {
		background:
			radial-gradient(circle at 50% 0%, color-mix(in srgb, var(--primary) 45%, transparent), transparent 70%),
			var(--surface);
	}
	.confetti {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.confetti i {
		position: absolute;
		top: -14px;
		width: 8px;
		height: 14px;
		border-radius: 2px;
		opacity: 0;
		animation-name: fall;
		animation-timing-function: ease-in;
		animation-iteration-count: 2;
	}
	@keyframes fall {
		0% {
			opacity: 1;
			transform: translateY(0) rotate(var(--r));
		}
		100% {
			opacity: 0.2;
			transform: translateY(380px) rotate(calc(var(--r) + 540deg));
		}
	}
	h1 {
		font-size: 2.4rem;
		margin-top: 10px;
		outline: none;
		animation: stamp 0.5s 0.75s cubic-bezier(0.2, 0.9, 0.3, 1.4) both;
	}
	@keyframes stamp {
		0% {
			opacity: 0;
			transform: scale(1.8) rotate(-6deg);
		}
		100% {
			opacity: 1;
			transform: scale(1) rotate(-2deg);
		}
	}
	.sub {
		margin: 0;
		color: var(--text-dim);
	}
	.xp {
		margin: 8px 0 0;
		font-family: var(--display);
		font-size: 3rem;
		font-weight: 800;
		line-height: 1;
		color: var(--accent-ink);
		font-variant-numeric: tabular-nums;
	}
	.xp span {
		font-size: 1.3rem;
	}
	.badges {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		margin-top: 10px;
	}
	.badge {
		padding: 6px 14px;
		border-radius: 999px;
		font-weight: 800;
		font-size: 0.9rem;
		animation: bh-pop 0.5s 1.3s ease both;
	}
	.badge.level {
		background: var(--accent);
		color: var(--on-accent);
		transform: rotate(-3deg);
	}
	.badge.tier {
		background: var(--gold);
		color: #3a2600;
		transform: rotate(2deg);
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
		margin: 0;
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
		letter-spacing: 0.06em;
		text-transform: uppercase;
		color: var(--text-dim);
	}
	dd {
		margin: 0;
		font-family: var(--display);
		font-size: 1.6rem;
		font-weight: 800;
	}
	.note {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
		border-radius: var(--radius-sm);
		background: var(--surface);
		border: 1px solid var(--border);
	}
	.note > span:last-child {
		display: flex;
		flex-direction: column;
	}
	.card-note {
		background: var(--paper);
		border-color: transparent;
		color: var(--ink);
	}
	.card-note .dim {
		color: #5d5878;
	}
	.note-icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--primary);
		color: var(--accent);
		transform: rotate(-6deg);
	}
	.note-icon.review {
		background: var(--surface-2);
		color: var(--text-dim);
		transform: none;
	}
	.actions {
		display: grid;
		gap: 12px;
		margin-top: 4px;
	}
</style>
