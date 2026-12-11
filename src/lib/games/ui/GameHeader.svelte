<script lang="ts">
	import { resolve } from '$app/paths';
	import type { Snippet } from 'svelte';
	import Icon from '#lib/components/Icon.svelte';

	let { title, children }: { title: string; children?: Snippet } = $props();
</script>

<header class="game-head wrap">
	<a class="exit" href={resolve('/games')} aria-label="Leave {title}">
		<Icon name="x" size={20} />
	</a>
	<h1 class="title">{title}</h1>
	<div class="right">{@render children?.()}</div>
</header>

<style>
	.game-head {
		display: flex;
		align-items: center;
		gap: 12px;
		padding-top: 14px;
		padding-bottom: 12px;
	}
	.exit {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		color: var(--text-dim);
		background: var(--surface);
		border: 1px solid var(--border);
		flex: none;
	}
	.exit:hover {
		color: var(--text);
	}
	.title {
		flex: 1;
		font-size: 1.15rem;
		letter-spacing: -0.01em;
	}
	.right {
		display: flex;
		align-items: center;
		gap: 8px;
	}
</style>
