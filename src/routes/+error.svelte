<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import TopBar from '#lib/components/TopBar.svelte';
	import Icon from '#lib/components/Icon.svelte';
</script>

<svelte:head>
	<title>{page.status} · Brainhack</title>
</svelte:head>

<TopBar />

<main class="wrap err">
	<span class="bolt" aria-hidden="true"><Icon name="bolt" size={64} /></span>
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
		width: 104px;
		height: 104px;
		border-radius: 28px;
		background: var(--primary);
		color: var(--accent);
		box-shadow: 0 6px 0 var(--primary-edge);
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
