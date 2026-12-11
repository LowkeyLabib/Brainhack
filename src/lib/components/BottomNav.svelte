<script lang="ts">
	// App tab bar: Home, Review (with due badge), Deck, Me. Fixed to the bottom, safe-area aware.
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import Icon, { type IconName } from './Icon.svelte';
	import type { QuestionItem } from '#lib/content/types.ts';
	import { isDue } from '#lib/engine/review.ts';
	import { countDue, filterReported } from '#lib/engine/select.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	type Tab = { href: string; label: string; icon: IconName; match: (p: string) => boolean };
	// Match on the route id, which doesn't depend on the deploy base path.
	const under = (...ids: string[]) => (r: string) => ids.some((id) => r === id || r.startsWith(`${id}/`));
	const tabs: Tab[] = [
		{ href: resolve('/'), label: 'Home', icon: 'home', match: (r) => r === '/' || under('/world', '/daily')(r) },
		{ href: resolve('/review'), label: 'Review', icon: 'refresh', match: under('/review') },
		{ href: resolve('/deck'), label: 'Deck', icon: 'cards', match: under('/deck') },
		{ href: resolve('/stats'), label: 'Me', icon: 'user', match: under('/stats') }
	];

	const path = $derived(page.route.id ?? '');
	let now = $state(Date.now());
	let pool = $state<QuestionItem[] | null>(null);
	const hasDue = $derived(progress.ready && Object.values(progress.data.items).some((state) => isDue(state, now)));
	const due = $derived(hasDue && pool ? countDue(filterReported(pool, progress.data.hidden), progress.data.items, now) : 0);
	afterNavigate(() => (now = Date.now()));
	$effect(() => {
		if (hasDue && !pool) {
			void import('#lib/practice/review-bank.ts').then(({ loadReviewQuestions }) => loadReviewQuestions())
				.then((items) => (pool = items)).catch(() => undefined);
		}
	});
</script>

<div class="spacer" aria-hidden="true"></div>
<nav class="bottom-nav" aria-label="Main">
	<ul class="wrap">
		{#each tabs as t (t.href)}
			{@const active = t.match(path)}
			<li>
				<a href={t.href} class:active aria-current={active ? 'page' : undefined}>
					<span class="ico">
						<Icon name={t.icon} size={22} stroke={2.2} />
						{#if t.icon === 'refresh' && due > 0}
							<span class="badge" aria-hidden="true">{due > 99 ? '99+' : due}</span>
						{/if}
					</span>
					<span class="label">{t.label}</span>
					{#if t.icon === 'refresh' && due > 0}<span class="sr-only">, {due} due</span>{/if}
				</a>
			</li>
		{/each}
	</ul>
</nav>

<style>
	.spacer {
		height: calc(76px + env(safe-area-inset-bottom, 0px));
	}
	.bottom-nav {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 20;
		background: color-mix(in srgb, var(--bg-raised) 92%, transparent);
		backdrop-filter: blur(10px);
		border-top: 1px solid var(--border);
		padding-bottom: env(safe-area-inset-bottom, 0px);
	}
	ul {
		list-style: none;
		margin: 0 auto;
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
		padding-top: 6px;
		padding-bottom: 6px;
	}
	a {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		min-height: 56px;
		border-radius: 14px;
		color: var(--text-dim);
		text-decoration: none;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.02em;
		transition:
			color 0.15s,
			background 0.15s;
	}
	a:hover {
		color: var(--text);
	}
	a.active {
		color: var(--accent-ink);
		background: color-mix(in srgb, var(--primary) 18%, transparent);
	}
	a:focus-visible {
		outline-offset: -2px;
	}
	.ico {
		position: relative;
		display: grid;
		place-items: center;
	}
	a.active .ico {
		animation: bh-pop 0.3s ease;
	}
	.badge {
		position: absolute;
		top: -6px;
		left: 14px;
		min-width: 19px;
		height: 19px;
		padding: 0 5px;
		border-radius: 999px;
		background: var(--bad);
		color: var(--on-bad);
		font-size: 0.68rem;
		font-weight: 800;
		line-height: 19px;
		text-align: center;
		box-shadow: 0 0 0 2px var(--bg-raised);
	}
</style>
