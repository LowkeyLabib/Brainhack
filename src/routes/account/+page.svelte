<script lang="ts">
	import { resolve } from '$app/paths';
	import { onMount } from 'svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { cloud } from '#lib/state/cloud.svelte.ts';

	let mode = $state<'register' | 'login'>('register');
	let username = $state('');
	let password = $state('');
	let ready = $state(false);

	onMount(() => {
		if (new URLSearchParams(location.search).get('mode') === 'login') mode = 'login';
		ready = true;
		void cloud.refresh();
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (cloud.busy) return;
		await cloud.authenticate(mode, username, password);
		if (cloud.account) password = '';
	}
</script>

<svelte:head><title>Account · Brainhack</title></svelte:head>

<TopBar />
<main class="wrap account">
	<a class="chip back" href={resolve('/')}><Icon name="back" size={16} /> Home</a>
	<section class="card panel" aria-labelledby="account-title">
		<h1 id="account-title">{cloud.account ? 'Your account' : mode === 'register' ? 'Create an account' : 'Sign in'}</h1>
		{#if cloud.account}
			<p class="dim">Signed in as <strong>{cloud.account}</strong>. Progress syncs automatically when you’re online.</p>
			{#if cloud.pending}
				<div class="conflict" role="group" aria-label="Choose your saved progress">
					<button class="btn btn-primary" onclick={() => cloud.resolveConflict(true)}>Use cloud save</button>
					<button class="btn btn-ghost" onclick={() => cloud.resolveConflict(false)}>Keep this browser’s save</button>
				</div>
			{/if}
			<button class="btn btn-ghost" disabled={cloud.busy} onclick={() => cloud.signOut()}>Sign out</button>
		{:else}
			<p class="dim">Save your XP, streaks, cards, and game scores across devices. You only need a username and password.</p>
			<form onsubmit={submit}>
				<label for="account-user">Username</label>
				<input id="account-user" bind:value={username} autocomplete="username" autocapitalize="none" spellcheck="false" required minlength="3" maxlength="24" />
				<label for="account-password">Password</label>
				<input id="account-password" type="password" bind:value={password} autocomplete={mode === 'register' ? 'new-password' : 'current-password'} required minlength="6" />
				{#if mode === 'register'}<p class="dim hint">Use at least six characters. Any characters work.</p>{/if}
				<button class="btn btn-accent btn-block" disabled={!ready || cloud.busy || cloud.available === false}>
					{cloud.busy ? 'Connecting…' : mode === 'register' ? 'Create account' : 'Sign in'}
				</button>
			</form>
			<button class="switch" onclick={() => { mode = mode === 'register' ? 'login' : 'register'; cloud.status = ''; }}>
				{mode === 'register' ? 'Already have an account? Sign in' : 'New to Brainhack? Create an account'}
			</button>
		{/if}
		{#if cloud.status}<p class="dim status" role="status">{cloud.status}</p>{/if}
	</section>
</main>
<BottomNav />

<style>
	.account { display: grid; gap: 16px; max-width: 550px; }
	.back { justify-self: start; color: var(--text-dim); }
	.panel { padding: clamp(18px, 4vw, 30px); border-radius: 24px; }
	.panel h1 { font-size: clamp(1.7rem, 5vw, 2.25rem); }
	form { display: grid; gap: 9px; margin: 18px 0; }
	form label { font-weight: 750; }
	form input { width: 100%; padding: 12px 14px; border: 1px solid var(--border); border-radius: 12px; background: var(--bg); color: var(--text); font: inherit; }
	form .btn { margin-top: 8px; }
	.hint { margin: 0; font-size: .86rem; }
	.switch { color: var(--primary-soft); border: 0; background: transparent; padding: 6px 0; font: inherit; font-weight: 700; text-align: left; }
	.status { margin-bottom: 0; }
	.conflict { display: grid; gap: 10px; margin-bottom: 14px; }
</style>
