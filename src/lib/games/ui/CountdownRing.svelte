<script lang="ts">
	// Big countdown ring: the arc empties as time runs out and turns hot in the last 10 s.
	let { left, total, size = 150 }: { left: number; total: number; size?: number } = $props();

	const R = 52;
	const C = 2 * Math.PI * R;
	const frac = $derived(Math.max(0, Math.min(1, left / total)));
	const secs = $derived(Math.ceil(left));
	const hot = $derived(left <= 10);
</script>

<div class="ring" class:hot style:--size="{size}px" role="timer" aria-label="{secs} seconds left">
	<svg viewBox="0 0 120 120" aria-hidden="true">
		<circle class="track" cx="60" cy="60" r={R} />
		<circle class="arc" cx="60" cy="60" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - frac)} />
	</svg>
	<span class="num" aria-hidden="true">{secs}</span>
</div>

<style>
	.ring {
		position: relative;
		width: var(--size);
		height: var(--size);
		display: grid;
		place-items: center;
	}
	svg {
		position: absolute;
		inset: 0;
		transform: rotate(-90deg);
	}
	circle {
		fill: none;
		stroke-width: 11;
	}
	.track {
		stroke: var(--surface-2);
	}
	.arc {
		stroke: var(--accent);
		stroke-linecap: round;
		transition:
			stroke-dashoffset 0.12s linear,
			stroke 0.3s;
	}
	.hot .arc {
		stroke: var(--bad);
	}
	.num {
		font-family: var(--display);
		font-weight: 800;
		font-size: calc(var(--size) * 0.34);
		line-height: 1;
		font-variant-numeric: tabular-nums;
	}
	.hot .num {
		color: var(--bad);
		animation: bh-pop 1s ease infinite;
	}
</style>
