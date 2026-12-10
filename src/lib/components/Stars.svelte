<script lang="ts">
	let { count, size = 18, pop = false }: { count: 0 | 1 | 2 | 3; size?: number; pop?: boolean } = $props();
</script>

<span class="stars" class:pop role="img" aria-label="{count} of 3 stars" style:--s="{size}px">
	{#each [1, 2, 3] as i (i)}
		<svg viewBox="0 0 24 24" aria-hidden="true" class:on={i <= count} style:--i={i}>
			<path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
		</svg>
	{/each}
</span>

<style>
	.stars {
		display: inline-flex;
		gap: 2px;
		vertical-align: middle;
	}
	svg {
		width: var(--s);
		height: var(--s);
		fill: color-mix(in srgb, currentColor 22%, transparent);
	}
	svg.on {
		fill: var(--gold);
	}
	.pop {
		gap: 6px;
	}
	.pop svg {
		animation: bh-pop 0.5s ease both;
		animation-delay: calc(var(--i) * 0.18s + 0.2s);
	}
	.pop svg:nth-child(2) {
		transform: translateY(-10px);
		animation-name: star-mid;
	}
	@keyframes star-mid {
		0% {
			transform: translateY(-10px) scale(0.6);
			opacity: 0;
		}
		70% {
			transform: translateY(-10px) scale(1.15);
			opacity: 1;
		}
		100% {
			transform: translateY(-10px) scale(1);
		}
	}
</style>
