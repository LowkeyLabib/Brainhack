<script lang="ts">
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
	<p class="answer"><span class="dim">Answer</span> <strong class="rich">{@html answerHtml}</strong></p>

	<div class="trick">
		<h3 id="sc-title-{item.id}">
			<span aria-hidden="true">⚡</span> Shortcut{#if technique}: {technique.name}{/if}
			{#if newCard}<span class="new">New card!</span>{/if}
		</h3>
		<p class="rich">{@html item.shortcut.trickHtml}</p>
		<ol class="steps">
			{#each item.shortcut.stepsHtml as step, i (i)}
				<li class="rich">{@html step}</li>
			{/each}
		</ol>
	</div>

	<div class="trap">
		<h3><span aria-hidden="true">⚠</span> Trap{#if item.format === 'mcq' && item.shortcut.trapChoice}: choice {item.shortcut.trapChoice}{/if}</h3>
		<p class="rich">{@html item.shortcut.trapHtml}</p>
	</div>

	<details>
		<summary>Full solution</summary>
		<div class="rich solution">{@html item.explanationHtml}</div>
	</details>
</section>

<style>
	.shortcut {
		display: grid;
		gap: 12px;
	}
	.answer {
		margin: 0;
	}
	h3 {
		font-size: 0.95rem;
		margin-bottom: 4px;
		display: flex;
		align-items: center;
		gap: 6px;
		flex-wrap: wrap;
	}
	.trick,
	.trap {
		border-radius: var(--radius-sm);
		padding: 12px 14px;
	}
	.trick {
		background: var(--surface-2);
		border-left: 4px solid var(--primary);
	}
	.trick p,
	.trap p {
		margin: 0;
	}
	.trap {
		background: var(--warn-bg);
		border-left: 4px solid var(--warn);
	}
	.steps {
		margin: 8px 0 0;
		padding-left: 1.4em;
	}
	.steps li {
		margin: 4px 0;
	}
	.new {
		font-size: 0.72rem;
		font-weight: 800;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--accent);
		color: var(--on-accent);
	}
	details summary {
		cursor: pointer;
		font-weight: 600;
		color: var(--primary);
		min-height: 32px;
	}
	.solution {
		padding-top: 8px;
	}
</style>
