<script lang="ts">
	import Icon from './Icon.svelte';
	import type { QuestionItem, Technique } from '#lib/content/types.ts';

	let {
		item,
		technique,
		newCard = false
	}: { item: QuestionItem; technique: Technique | undefined; newCard?: boolean } = $props();

	const answerHtml = $derived(
		item.format === 'mcq'
			? `${item.answer}: ${item.choices.find((c) => c.id === item.answer)?.html ?? ''}`
			: item.answer.value
	);
</script>

<section class="shortcut" aria-labelledby="sc-title-{item.id}">
	<header class="top">
		<span class="badge-icon" aria-hidden="true"><Icon name="bolt" size={20} /></span>
		<h3 id="sc-title-{item.id}">Shortcut{#if technique}: {technique.name}{/if}</h3>
		{#if newCard}<span class="new">New card</span>{/if}
	</header>

	<p class="answer"><span>Answer</span> <strong class="rich">{@html answerHtml}</strong></p>

	<div class="rich trick">{@html item.shortcut.trickHtml}</div>
	<ol class="steps">
		{#each item.shortcut.stepsHtml as step, i (i)}
			<li><span class="n" aria-hidden="true">{i + 1}</span><span class="rich">{@html step}</span></li>
		{/each}
	</ol>

	<div class="trap">
		<h4>
			<Icon name="warn" size={16} />
			Trap{#if item.format === 'mcq' && item.shortcut.trapChoice}: choice {item.shortcut.trapChoice}{/if}
		</h4>
		<p class="rich">{@html item.shortcut.trapHtml}</p>
	</div>

	<details>
		<summary>Full solution</summary>
		<div class="rich solution">{@html item.explanationHtml}</div>
	</details>
</section>

<style>
	/* A collectible "trick card": cream paper in both themes. */
	.shortcut {
		--ink: #1a1438;
		--ink-dim: #5d5878;
		display: grid;
		gap: 12px;
		padding: 16px;
		border-radius: 18px;
		background: var(--paper);
		color: var(--ink);
		box-shadow: 0 5px 0 #d9c9a0;
		animation: bh-rise 0.4s ease;
	}
	.top {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.badge-icon {
		flex: none;
		display: grid;
		place-items: center;
		width: 36px;
		height: 36px;
		border-radius: 10px;
		background: #6c47ff;
		color: #c6f432;
		transform: rotate(-6deg);
	}
	h3 {
		flex: 1;
		font-size: 1.15rem;
		color: var(--ink);
	}
	.new {
		flex: none;
		font-size: 0.68rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		padding: 4px 9px;
		border-radius: 999px;
		background: #c6f432;
		color: var(--ink);
		animation: bh-pop 0.5s 0.2s ease both;
	}
	.answer {
		margin: 0;
		padding: 8px 12px;
		border-radius: 10px;
		background: rgb(26 20 56 / 0.06);
	}
	.answer span {
		font-size: 0.78rem;
		font-weight: 800;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--ink-dim);
		margin-right: 4px;
	}
	.trick {
		font-weight: 600;
	}
	.steps {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 8px;
	}
	.steps li {
		display: flex;
		gap: 10px;
		align-items: baseline;
	}
	.n {
		flex: none;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		background: var(--ink);
		color: var(--paper);
		font-size: 0.8rem;
		font-weight: 800;
		transform: translateY(-1px);
	}
	.trap {
		padding: 10px 12px;
		border-radius: 12px;
		background: #ffe2cc;
		border: 2px dashed #e8621a;
	}
	h4 {
		margin: 0 0 4px;
		display: flex;
		align-items: center;
		gap: 6px;
		font-size: 0.9rem;
		color: #a24a06;
	}
	.trap p {
		margin: 0;
	}
	details summary {
		cursor: pointer;
		font-weight: 700;
		color: #4a2ce8;
		min-height: 32px;
		display: flex;
		align-items: center;
	}
	.solution {
		padding-top: 6px;
	}
	:focus-visible {
		outline-color: #6c47ff;
	}
</style>
