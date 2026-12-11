<script lang="ts" module>
	// Small inline icon set, drawn with currentColor so icons follow the text color.
	const PATHS = {
		bolt: { fill: 'M13 2 4 14h7l-1 8 9-12h-7z' },
		flame: { fill: 'M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-6 1-9.5z' },
		play: { fill: 'M7 4v16l13-8z' },
		star: { fill: 'M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z' },
		check: { stroke: 'M5 12l5 5L20 7' },
		x: { stroke: 'M6 6l12 12M18 6 6 18' },
		lock: { stroke: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4' },
		warn: { stroke: 'M12 3 2 21h20zM12 10v5M12 18h.01' },
		back: { stroke: 'M15 5l-7 7 7 7' },
		arrow: { stroke: 'M5 12h14M13 6l6 6-6 6' },
		shield: { stroke: 'M12 2 4 6v6c0 5 3.5 8.5 8 10 4.5-1.5 8-5 8-10V6z' },
		refresh: { stroke: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5' },
		download: { stroke: 'M12 4v11M7 10l5 5 5-5M5 20h14' },
		upload: { stroke: 'M12 15V4M7 9l5-5 5 5M5 20h14' },
		flag: { stroke: 'M5 21V4M5 4h11l-2 4 2 4H5' },
		cards: { stroke: 'M4 3h13v17H4zM8 7h5M8 11h5M20 7v15H8' },
		home: { stroke: 'M3 11 12 3l9 8M5 9.5V21h5v-6h4v6h5V9.5' },
		user: { stroke: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9ZM3.5 21a8.5 8.5 0 0 1 17 0' },
		clock: { stroke: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2' },
		target: { stroke: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01' },
		heart: { fill: 'M12 20.5 4.2 12.7a4.8 4.8 0 0 1 6.8-6.8l1 1 1-1a4.8 4.8 0 0 1 6.8 6.8z' },
		trophy: { stroke: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 21h8M9.5 17h5v4h-5z' },
		timer: { stroke: 'M12 22a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 10v4l2.5 2M9 2h6' },
		erase: { stroke: 'M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5' },
		link: { stroke: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1' },
		pad: { stroke: 'M7 8h10a5 5 0 0 1 0 10c-1.6 0-2.4-1-3-2h-4c-.6 1-1.4 2-3 2A5 5 0 0 1 7 8zM8 11v4M6 13h4M15.5 12h.01M17.5 14h.01' },
		gear: {
			stroke:
				'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm7.4-2.5.1-1-.1-1 2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7 7 0 0 0-1.7 1l-2.4-1-2 3.4 2 1.6-.1 1 .1 1-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7 7 0 0 0 1.7-1l2.4 1 2-3.4z'
		}
	} as const;
	export type IconName = keyof typeof PATHS;
</script>

<script lang="ts">
	let {
		name,
		size = 20,
		stroke = 2.4,
		label,
		class: cls = ''
	}: { name: IconName; size?: number; stroke?: number; label?: string; class?: string } = $props();
	const p = $derived(PATHS[name] as { fill?: string; stroke?: string });
</script>

<svg
	class={cls}
	width={size}
	height={size}
	viewBox="0 0 24 24"
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
	fill={p.fill ? 'currentColor' : 'none'}
	stroke={p.stroke ? 'currentColor' : 'none'}
	stroke-width={p.stroke ? stroke : undefined}
	stroke-linecap="round"
	stroke-linejoin="round"
>
	<path d={p.fill ?? p.stroke} />
</svg>
