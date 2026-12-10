<script lang="ts">
	let { count, size = 18 }: { count: 0 | 1 | 2 | 3; size?: number } = $props();
</script>

<span class="stars" role="img" aria-label="{count} of 3 stars" style:--s="{size}px">
	{#each [1, 2, 3] as i (i)}
		<svg viewBox="0 0 24 24" aria-hidden="true" class:on={i <= count}>
			<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
		</svg>
	{/each}
</span>

<style>
	.stars {
		display: inline-flex;
		gap: 2px;
	}
	svg {
		width: var(--s);
		height: var(--s);
		fill: var(--border);
	}
	svg.on {
		fill: var(--gold);
	}
</style>
