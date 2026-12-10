<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import TopBar from '#lib/components/TopBar.svelte';
	import Logo from '#lib/components/Logo.svelte';
</script>

<svelte:head>
	<title>{page.status} · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap err">
	<span class="bolt"><Logo size={92} /></span>
	<p class="code">{page.status}</p>
	<h1>{page.status === 404 ? 'This level doesn’t exist' : 'Something glitched'}</h1>
	<p class="dim">{page.error?.message ?? 'Unknown error'}</p>
	<a class="btn btn-primary" href={resolve('/')}>Back to home</a>
</main>

<style>
	.err {
		display: grid;
		justify-items: center;
		text-align: center;
		gap: 8px;
		padding-top: 48px;
		padding-bottom: 48px;
	}
	.bolt {
		display: grid;
		place-items: center;
		animation: bh-float 3.4s ease-in-out infinite;
	}
	.code {
		margin: 12px 0 0;
		font-family: var(--display);
		font-weight: 800;
		font-size: 3.4rem;
		line-height: 1;
		color: var(--accent-ink);
	}
	h1 {
		font-size: 1.7rem;
	}
	.dim {
		margin: 0 0 12px;
	}
</style>
