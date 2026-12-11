<script lang="ts">
	import { onMount, tick } from 'svelte';
	import BottomNav from '#lib/components/BottomNav.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import MathStyles from '#lib/components/MathStyles.svelte';
	import TopBar from '#lib/components/TopBar.svelte';
	import { techniques } from '#lib/content/techniques.ts';
	import type { Technique } from '#lib/content/types.ts';
	import { progress } from '#lib/state/progress.svelte.ts';

	onMount(() => progress.init());

	const all = Object.values(techniques);
	const owned = $derived(new Set(progress.data.cards));
	const count = $derived(all.filter((t) => owned.has(t.id)).length);

	let open = $state<Technique | null>(null);
	let dialog = $state<HTMLDialogElement>();
	let opener: HTMLElement | null = null;

	async function show(t: Technique, e: MouseEvent) {
		opener = e.currentTarget as HTMLElement;
		open = t;
		await tick();
		dialog?.showModal();
	}
	function close() {
		dialog?.close();
	}
	function onClose() {
		open = null;
		opener?.focus();
	}
</script>

<svelte:head>
	<title>Trick Deck · Brainhack</title>
</svelte:head>

<TopBar />
<MathStyles />

<main class="wrap page">
	<header class="head">
		<div>
			<p class="eyebrow">Collection</p>
			<h1>Trick Deck</h1>
		</div>
		<p class="tally" aria-label="{count} of {all.length} cards collected">
			<span class="have">{count}</span><span class="of"> / {all.length}</span>
		</p>
	</header>
	<div
		class="bar"
		role="progressbar"
		aria-label="Cards collected"
		aria-valuemin={0}
		aria-valuemax={all.length}
		aria-valuenow={count}
	>
		<span style:width="{all.length ? (count / all.length) * 100 : 0}%"></span>
	</div>
	<p class="dim lede">Open a shortcut during a round to collect its trick card. Tap a card to study it.</p>

	<ul class="deck">
		{#each all as t, i (t.id)}
			<li style:--d="{Math.min(i, 12) * 30}ms">
				{#if owned.has(t.id)}
					<button class="card-t" onclick={(e) => show(t, e)} aria-haspopup="dialog">
						<span class="badge" aria-hidden="true"><Icon name="bolt" size={16} /></span>
						<strong class="name">{t.name}</strong>
						<span class="rich one">{@html t.oneLinerHtml}</span>
					</button>
				{:else}
					<div class="card-t locked">
						<span class="badge" aria-hidden="true"><Icon name="lock" size={16} stroke={2.2} /></span>
						<span class="sr-only">Locked card.</span>
						<span class="ghost-lines" aria-hidden="true"><i></i><i></i><i></i></span>
						<span class="hint">Not found yet</span>
					</div>
				{/if}
			</li>
		{/each}
	</ul>
</main>

<BottomNav />

<dialog bind:this={dialog} onclose={onClose} aria-labelledby="trick-title" onclick={(e) => e.target === dialog && close()}>
	{#if open}
		<article class="detail">
			<header>
				<span class="badge big" aria-hidden="true"><Icon name="bolt" size={22} /></span>
				<h2 id="trick-title">{open.name}</h2>
				<button class="x" onclick={close} aria-label="Close card"><Icon name="x" size={20} /></button>
			</header>
			<div class="rich lead">{@html open.oneLinerHtml}</div>
			<section>
				<h3>When to use it</h3>
				<div class="rich">{@html open.whenToUseHtml}</div>
			</section>
			<section class="ex">
				<h3>Example</h3>
				<div class="rich">{@html open.exampleHtml}</div>
			</section>
		</article>
	{/if}
</dialog>

<style>
	.page {
		display: grid;
		gap: 12px;
		padding-bottom: 24px;
	}
	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
	}
	.eyebrow {
		margin: 0;
		font-size: 0.75rem;
		font-weight: 800;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--accent-ink);
	}
	h1 {
		font-size: 2.2rem;
		margin-top: 4px;
	}
	.tally {
		margin: 0;
		font-family: var(--display);
		font-weight: 800;
		white-space: nowrap;
	}
	.have {
		font-size: 2.2rem;
		color: var(--accent-ink);
	}
	.of {
		font-size: 1.2rem;
		color: var(--text-dim);
	}
	.bar {
		height: 10px;
		border-radius: 999px;
		background: var(--surface-2);
		overflow: hidden;
	}
	.bar span {
		display: block;
		height: 100%;
		border-radius: inherit;
		background: var(--accent);
		transition: width 0.6s ease;
	}
	.lede {
		margin: 0 0 4px;
		font-size: 0.92rem;
	}
	.deck {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 12px;
	}
	@media (min-width: 560px) {
		.deck {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	.deck li {
		animation: bh-rise 0.35s ease both;
		animation-delay: var(--d);
	}
	.card-t {
		width: 100%;
		height: 100%;
		min-height: 150px;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		padding: 14px;
		border-radius: 16px;
		text-align: left;
		font: inherit;
	}
	button.card-t {
		--ink: #1a1438;
		background: var(--paper);
		color: var(--ink);
		border: 0;
		box-shadow: 0 5px 0 #d9c9a0;
		cursor: pointer;
		transition: transform 0.12s ease;
	}
	button.card-t:hover {
		transform: translateY(-3px) rotate(-1deg);
	}
	button.card-t:active {
		transform: translateY(3px);
		box-shadow: 0 2px 0 #d9c9a0;
	}
	.badge {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border-radius: 10px;
		background: #6c47ff;
		color: #c6f432;
		transform: rotate(-6deg);
	}
	.name {
		font-family: var(--display);
		font-size: 1.05rem;
		line-height: 1.15;
	}
	.one {
		font-size: 0.82rem;
		color: #5d5878;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.locked {
		background: color-mix(in srgb, var(--surface) 60%, transparent);
		border: 2px dashed var(--border);
		color: var(--text-dim);
	}
	.locked .badge {
		background: var(--surface-2);
		color: var(--text-dim);
		transform: none;
	}
	.ghost-lines {
		display: grid;
		gap: 6px;
		width: 100%;
	}
	.ghost-lines i {
		height: 10px;
		border-radius: 999px;
		background: var(--surface-2);
	}
	.ghost-lines i:nth-child(1) {
		width: 70%;
		height: 14px;
	}
	.ghost-lines i:nth-child(3) {
		width: 55%;
	}
	.hint {
		margin-top: auto;
		font-size: 0.75rem;
		font-weight: 700;
	}

	dialog {
		width: min(92vw, 440px);
		padding: 0;
		border: 0;
		border-radius: 22px;
		background: transparent;
		color: inherit;
	}
	dialog::backdrop {
		background: rgb(8 5 24 / 0.7);
		backdrop-filter: blur(3px);
	}
	.detail {
		--ink: #1a1438;
		display: grid;
		gap: 14px;
		padding: 20px;
		border-radius: 22px;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 6px 0 #d9c9a0;
		animation: bh-pop 0.3s ease;
	}
	.detail header {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.badge.big {
		flex: none;
		width: 44px;
		height: 44px;
		border-radius: 12px;
	}
	.detail h2 {
		flex: 1;
		font-size: 1.45rem;
		color: var(--ink);
	}
	.x {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		border: 0;
		background: rgb(26 20 56 / 0.08);
		color: var(--ink);
		cursor: pointer;
	}
	.lead {
		font-weight: 600;
		font-size: 1.05rem;
	}
	.detail h3 {
		font-size: 0.78rem;
		font-family: var(--font);
		letter-spacing: 0.1em;
		text-transform: uppercase;
		color: #5d5878;
		margin-bottom: 4px;
	}
	.ex {
		padding: 10px 12px;
		border-radius: 12px;
		background: rgb(26 20 56 / 0.06);
	}
	.detail :focus-visible {
		outline-color: #6c47ff;
	}
</style>
