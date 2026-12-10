<script lang="ts">
	import { resolve } from '$app/paths';
	import { levelProgress } from '#lib/engine/levels.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	const lp = $derived(levelProgress(progress.data.xp));
	const streak = $derived(progress.streak);
</script>

<header class="top wrap">
	<a class="brand" href={resolve('/')} aria-label="Brainhack home">
		<svg viewBox="0 0 64 64" aria-hidden="true"
			><rect width="64" height="64" rx="16" fill="var(--primary)" /><path
				d="M36 8 18 36h12l-4 20 20-30H34z"
				fill="var(--accent)"
			/></svg
		>
		<span>Brainhack</span>
	</a>
	<div class="stats" class:loading={!progress.ready}>
		<span class="pill streak" title="Day streak{streak.freezes ? ` · ${streak.freezes} freeze(s)` : ''}">
			<span aria-hidden="true">🔥</span>
			<span class="sr-only">Streak:</span>{streak.count}
		</span>
		<span class="pill level" title="{lp.into} / {lp.needed} XP to level {lp.level + 1}">
			<span class="sr-only">Level</span><span aria-hidden="true">Lv</span>
			{lp.level}
		</span>
		<a class="pill icon" href={resolve('/settings')} aria-label="Settings">
			<svg viewBox="0 0 24 24" aria-hidden="true"
				><path
					d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-2.5.1-1-.1-1 2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6-.1 1 .1 1-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4z"
					fill="none"
					stroke="currentColor"
					stroke-width="1.6"
					stroke-linejoin="round"
				/></svg
			>
		</a>
	</div>
</header>

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding-top: 14px;
		padding-bottom: 14px;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 8px;
		font-weight: 800;
		font-size: 1.15rem;
		color: var(--text);
		text-decoration: none;
		letter-spacing: -0.01em;
	}
	.brand svg {
		width: 30px;
		height: 30px;
	}
	.stats {
		display: flex;
		gap: 8px;
		transition: opacity 0.2s;
	}
	.stats.loading {
		opacity: 0;
	}
	.pill {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 36px;
		padding: 0 12px;
		border-radius: 999px;
		background: var(--surface);
		border: 1px solid var(--border);
		font-weight: 700;
		font-size: 0.95rem;
		color: var(--text);
		text-decoration: none;
	}
	.icon {
		padding: 0 8px;
	}
	.icon svg {
		width: 20px;
		height: 20px;
	}
</style>
