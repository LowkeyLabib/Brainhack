<script lang="ts">
	// "Ready?" card shown before a run starts.
	import { onMount, tick } from 'svelte';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';

	let {
		icon,
		name,
		blurb,
		rules,
		keys,
		best,
		target,
		onStart
	}: {
		icon: IconName;
		name: string;
		blurb: string;
		rules: string[];
		keys: string;
		best: number;
		target?: number;
		onStart: () => void;
	} = $props();

	let startBtn = $state<HTMLButtonElement>();
	onMount(() => tick().then(() => startBtn?.focus()));
</script>

<section class="intro wrap">
	<div class="card hero">
		<span class="badge" aria-hidden="true"><Icon name={icon} size={40} stroke={2} /></span>
		<h2>{name}</h2>
		<p class="dim">{blurb}</p>
		{#if target !== undefined}<p><strong>Friend challenge</strong> · Score {target} points to match it.</p>{/if}
		{#if best > 0}<p class="chip best"><Icon name="trophy" size={15} stroke={2.2} /> Best {best} pts</p>{/if}
	</div>
	<ul class="rules">
		{#each rules as r (r)}
			<li><Icon name="check" size={16} stroke={3} /> <span>{r}</span></li>
		{/each}
	</ul>
	<p class="keys dim"><kbd>Keyboard</kbd> {keys}</p>
	<button class="btn btn-accent btn-block go" bind:this={startBtn} onclick={onStart}>
		<Icon name="play" size={18} /> Start
	</button>
</section>

<style>
	.intro {
		display: grid;
		gap: 14px;
		padding-bottom: 40px;
		animation: bh-rise 0.3s ease;
	}
	.hero {
		display: grid;
		justify-items: center;
		gap: 6px;
		padding: 26px 18px 20px;
		text-align: center;
		border-radius: 24px;
	}
	.badge {
		display: grid;
		place-items: center;
		width: 76px;
		height: 76px;
		border-radius: 22px;
		background: var(--primary);
		color: var(--accent);
		box-shadow: 0 6px 0 var(--primary-edge);
		transform: rotate(-6deg);
		margin-bottom: 8px;
	}
	h2 {
		font-size: 2rem;
	}
	.hero p {
		margin: 0;
	}
	.best {
		margin-top: 8px !important;
		color: var(--gold);
	}
	.rules {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.rules li {
		display: flex;
		gap: 10px;
		align-items: baseline;
	}
	.rules :global(svg) {
		flex: none;
		color: var(--good);
		transform: translateY(2px);
	}
	.keys {
		margin: 0;
		font-size: 0.9rem;
	}
	kbd {
		font-family: var(--font);
		font-size: 0.72rem;
		font-weight: 800;
		letter-spacing: 0.06em;
		text-transform: uppercase;
		padding: 2px 8px;
		border-radius: 6px;
		background: var(--surface-2);
		color: var(--text);
		margin-right: 4px;
	}
</style>
