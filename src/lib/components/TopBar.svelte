<script lang="ts">
	import { resolve } from '$app/paths';
	import Icon from './Icon.svelte';
	import { levelProgress } from '#lib/engine/levels.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	const lp = $derived(levelProgress(progress.data.xp));
	const streak = $derived(progress.streak);
</script>

<header class="top wrap">
	<a class="brand" href={resolve('/')} aria-label="Brainhack home">
		<span class="logo"><Icon name="bolt" size={18} /></span>
		<span class="word">Brainhack</span>
	</a>
	<div class="stats" class:loading={!progress.ready}>
		<span
			class="chip streak"
			class:lit={streak.count > 0}
			title="Day streak{streak.freezes ? ` · ${streak.freezes} freeze(s)` : ''}"
		>
			<Icon name="flame" size={16} class="flame" />
			<span class="sr-only">Day streak:</span>{streak.count}
		</span>
		<span class="chip level" title="{lp.into} / {lp.needed} XP to level {lp.level + 1}">
			<span class="sr-only">Level</span><span aria-hidden="true">Lv</span>
			{lp.level}
		</span>
		<a class="chip icon" href={resolve('/settings')} aria-label="Settings">
			<Icon name="gear" size={19} stroke={1.8} />
		</a>
	</div>
</header>

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding-top: 16px;
		padding-bottom: 14px;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 9px;
		color: var(--text);
		text-decoration: none;
	}
	.logo {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		border-radius: 10px;
		background: var(--primary);
		color: var(--accent);
		box-shadow: 0 3px 0 var(--primary-edge);
		transition: transform 0.2s;
	}
	.brand:hover .logo {
		transform: rotate(-8deg) scale(1.05);
	}
	.word {
		font-family: var(--display);
		font-weight: 800;
		font-size: 1.3rem;
		letter-spacing: -0.03em;
	}
	.stats {
		display: flex;
		gap: 8px;
		transition: opacity 0.2s;
	}
	.stats.loading {
		opacity: 0;
	}
	.streak {
		color: var(--text-dim);
	}
	.streak.lit {
		color: var(--warn);
	}
	.streak.lit :global(.flame) {
		color: var(--flame);
		transform-origin: 50% 90%;
		animation: bh-flicker 1.3s ease-in-out infinite;
	}
	.level {
		color: var(--accent-ink);
	}
	.icon {
		width: 40px;
		padding: 0;
		justify-content: center;
		color: var(--text-dim);
	}
	.icon:hover {
		color: var(--text);
	}
	@media (max-width: 360px) {
		.word {
			display: none;
		}
	}
</style>
