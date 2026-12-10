<script lang="ts">
	// The Brainhack "brain bolt" mark. Decorative unless a label is given.
	let { size = 36, label, class: cls = '' }: { size?: number; label?: string; class?: string } = $props();
</script>

<svg
	class="logo {cls}"
	width={size}
	height={size * 0.96}
	viewBox="10 12 100 96"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
>
	<g class="left">
		<circle cx="42" cy="42" r="18" />
		<circle cx="33" cy="63" r="18" />
		<circle cx="44" cy="83" r="16" />
		<circle cx="50" cy="62" r="11" />
	</g>
	<g class="right">
		<circle cx="78" cy="42" r="18" />
		<circle cx="87" cy="63" r="18" />
		<circle cx="76" cy="83" r="16" />
		<circle cx="70" cy="62" r="11" />
	</g>
	<path class="folds" d="M30 52q8-6 14 0M28 74q8 6 16 0M90 52q-8-6-14 0M92 74q-8 6-16 0" />
	<path class="bolt" d="M68 18 46 62h14l-7 40 24-48H62z" />
</svg>

<style>
	.logo {
		display: block;
		overflow: visible;
	}
	.left {
		fill: #6c47ff;
	}
	.right {
		fill: #8f72ff;
	}
	.folds {
		fill: none;
		stroke: #0f0b24;
		stroke-width: 3.5;
		stroke-linecap: round;
	}
	.bolt {
		fill: #c6f432;
		stroke: #0f0b24;
		stroke-width: 4;
		stroke-linejoin: round;
		transform-origin: 60px 60px;
		transition: transform 0.2s ease;
	}
</style>
