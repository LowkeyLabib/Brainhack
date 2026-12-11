<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { LEAGUE_FLAG } from '#lib/state/attempts.ts';

	type League = { week: string; joined: boolean; entries: { username: string; correct: number }[] };
	let league = $state<League>();
	let signedOut = $state(false);
	let pending = $state(false);
	let message = $state('');

	async function load(method = 'GET') {
		pending = true;
		message = '';
		try {
			const endpoint = `${resolve('/').replace(/\/$/, '')}/api/account?op=league`;
			const response = await fetch(endpoint, { method, cache: 'no-store' });
			signedOut = response.status === 401;
			if (signedOut) return;
			if (!response.ok) {
				message = 'The league is unavailable. You can still practise offline.';
				return;
			}
			const next = await response.json() as League;
			league = next;
			try {
				if (next.joined) localStorage.setItem(LEAGUE_FLAG, 'yes');
				else localStorage.removeItem(LEAGUE_FLAG);
			} catch { /* Browser storage is optional. */ }
		} catch {
			message = 'The league could not load. Try again when you’re online.';
		} finally {
			pending = false;
		}
	}

	onMount(() => { void load(); });
</script>

<svelte:head><title>Weekly league · Brainhack</title></svelte:head>

<TopBar />
<main class="wrap league">
	<a class="chip back" href={resolve('/practice')}>More practice</a>
	<header>
		<h1>Weekly league</h1>
		<p class="dim">Correct answers to different practice questions count once each. Scores start over on Monday at 00:00 UTC.</p>
	</header>
	{#if signedOut}
		<a class="btn btn-primary" href={resolve('/account')}>Sign in or create an account</a>
	{:else if league}
		<div class="card panel">
			<strong>Week of {league.week}</strong>
			<p class="dim">{league.joined ? 'You’re competing this week. Answers count when you’re online.' : 'Join to put your username and score on this week’s board.'}</p>
			<button class="btn btn-primary" disabled={pending} onclick={() => load(league?.joined ? 'DELETE' : 'POST')}>
				{league.joined ? 'Leave this week’s league' : 'Join this week’s league'}
			</button>
		</div>
		{#if league.entries.length}
			<ol class="card ranks" aria-label="Weekly rankings">
				{#each league.entries as player, index (player.username)}
					<li><span class="rank">{index + 1}</span><strong>{player.username}</strong><span>{player.correct} correct</span></li>
				{/each}
			</ol>
		{:else}
			<p class="dim">The board is empty this week.</p>
		{/if}
	{/if}
	{#if message}<p class="dim" role="status">{message}</p>{:else if pending && !league}<p class="dim" aria-busy="true">Loading league…</p>{/if}
</main>
<BottomNav />

<style>
	.league { display: grid; gap: 14px; }
	.back { justify-self: start; }
	.panel { padding: 18px; border-radius: 20px; }
	.ranks { padding: 10px 16px; border-radius: 20px; margin: 0; list-style: none; }
	.ranks li { display: grid; grid-template-columns: 28px 1fr auto; gap: 8px; padding-block: 10px; align-items: center; }
	.ranks li + li { border-top: 1px solid var(--border); }
	.rank { font: 800 1.05rem var(--display); color: var(--primary-soft); }
</style>
