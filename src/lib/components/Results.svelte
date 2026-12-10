<script lang="ts" module>
	export interface RoundLog {
		id: string;
		correct: boolean;
		xp: number;
		timeMs: number;
	}
</script>

<script lang="ts">
	import { resolve } from '$app/paths';
	import Stars from './Stars.svelte';
	import { catalog } from '#lib/content/load.ts';
	import type { SkillInfo, WorldInfo } from '#lib/content/types.ts';
	import { stars, TIER_LABEL, type Tier } from '#lib/engine/rating.ts';

	let {
		world,
		skill,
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
		world: WorldInfo;
		skill: SkillInfo;
		log: RoundLog[];
		bonus: number;
		maxCombo: number;
		levelBefore: number;
		levelAfter: number;
		tierBefore: Tier;
		tierAfter: Tier;
		newCards: string[];
		onReplay: () => void;
	} = $props();

	const correct = $derived(log.filter((l) => l.correct).length);
	const misses = $derived(log.length - correct);
	const xp = $derived(log.reduce((n, l) => n + l.xp, 0) + bonus);
	const avgSec = $derived(log.length ? Math.round(log.reduce((n, l) => n + l.timeMs, 0) / log.length / 1000) : 0);
	const headline = $derived(
		correct === log.length ? 'Perfect round!' : correct / log.length >= 0.75 ? 'Round clear!' : 'Round done'
	);
</script>

<section class="results" aria-labelledby="results-title">
	<div class="card hero">
		<h1 id="results-title" tabindex="-1">{headline}</h1>
		<Stars count={stars(tierAfter)} size={30} />
		<p class="xp">+{xp} XP</p>
		{#if levelAfter > levelBefore}
			<p class="level-up">Level up! You're now level {levelAfter}.</p>
		{/if}
		{#if tierAfter !== tierBefore}
			<p class="tier">{skill.name}: {TIER_LABEL[tierBefore]} → <strong>{TIER_LABEL[tierAfter]}</strong></p>
		{/if}
	</div>

	<dl class="stats">
		<div class="card"><dt>Accuracy</dt><dd>{correct}/{log.length}</dd></div>
		<div class="card"><dt>Max combo</dt><dd>{maxCombo}</dd></div>
		<div class="card"><dt>Avg time</dt><dd>{avgSec}s</dd></div>
		<div class="card"><dt>Round bonus</dt><dd>+{bonus}</dd></div>
	</dl>

	{#if misses > 0}
		<p class="card note">
			<span aria-hidden="true">🔁</span>
			{misses} missed {misses === 1 ? 'question comes' : 'questions come'} back for review tomorrow.
		</p>
	{/if}

	{#if newCards.length}
		<div class="card note">
			<strong>New trick {newCards.length === 1 ? 'card' : 'cards'}:</strong>
			{newCards.map((id) => catalog.techniques[id]?.name ?? id).join(', ')}
		</div>
	{/if}

	<div class="actions">
		<button class="btn btn-primary btn-block" onclick={onReplay}>Next round</button>
		<a class="btn btn-ghost btn-block" href={resolve('/world/[world]', { world: world.id })}>Back to {world.name}</a>
	</div>
</section>

<style>
	.results {
		display: grid;
		gap: 14px;
	}
	.hero {
		text-align: center;
		padding: 24px 16px;
		display: grid;
		justify-items: center;
		gap: 8px;
	}
	h1 {
		font-size: 1.8rem;
		outline: none;
	}
	.xp {
		margin: 0;
		font-size: 2rem;
		font-weight: 900;
		color: var(--primary);
		animation: pop 0.5s ease;
	}
	.level-up {
		margin: 0;
		font-weight: 800;
		background: var(--accent);
		color: var(--on-accent);
		padding: 4px 12px;
		border-radius: 999px;
	}
	.tier {
		margin: 0;
	}
	.stats {
		display: grid;
		grid-template-columns: repeat(2, 1fr);
		gap: 10px;
		margin: 0;
	}
	.stats .card {
		padding: 12px;
	}
	dt {
		font-size: 0.85rem;
		color: var(--text-dim);
	}
	dd {
		margin: 0;
		font-size: 1.4rem;
		font-weight: 800;
	}
	.note {
		margin: 0;
		padding: 12px 14px;
	}
	.actions {
		display: grid;
		gap: 10px;
	}
	@keyframes pop {
		0% {
			transform: scale(0.6);
			opacity: 0;
		}
		70% {
			transform: scale(1.1);
		}
		100% {
			transform: scale(1);
			opacity: 1;
		}
	}
</style>
