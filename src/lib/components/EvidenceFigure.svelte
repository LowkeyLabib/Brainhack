<script lang="ts">
	import type { EvidenceFigureData } from '#lib/content/types.ts';

	let { data }: { data: EvidenceFigureData } = $props();
</script>

<table class:chart={data.kind === 'bar'}>
	<caption>
		{data.title}
		{#if data.kind === 'bar'}<span class="scale" aria-hidden="true">Scale 0–{data.maximum}</span>{/if}
	</caption>
	<colgroup>
		<col class="row-label" />
		{#each data.columns as column (column)}<col />{/each}
	</colgroup>
	<thead>
		<tr>
			<th scope="col">{data.rowHeading}</th>
			{#each data.columns as column (column)}<th scope="col">{column}</th>{/each}
		</tr>
	</thead>
	<tbody>
		{#each data.rows as [label, ...values] (label)}
			<tr>
				<th scope="row">{label}</th>
				{#each values as value, column (column)}
					<td>
						{value}
						{#if data.kind === 'bar'}
							<span class="track" aria-hidden="true"><span style:width={100 * value / data.maximum + '%'}></span></span>
						{/if}
					</td>
				{/each}
			</tr>
		{/each}
	</tbody>
</table>

<style>
	table {
		width: 100%;
		table-layout: fixed;
		border-collapse: collapse;
		font-size: .9rem;
		font-variant-numeric: tabular-nums;
	}
	caption {
		text-align: left;
		font-weight: 750;
		padding: 0 0 .4rem;
	}
	.scale { display: block; font-weight: 500; color: var(--text-dim); }
	.row-label { width: 37%; }
	th, td {
		padding: .4rem .35rem;
		border-block-end: 1px solid var(--border);
		text-align: left;
		overflow-wrap: anywhere;
	}
	tbody th { font-weight: 600; }
	td { text-align: center; }
	th:not(:first-child) { text-align: center; }
	.chart td, .chart th { text-align: left; }
	.track {
		display: block;
		height: .4rem;
		margin-top: .2rem;
		background: var(--border);
		border-radius: 4px;
	}
	.track span {
		display: block;
		height: 100%;
		background: var(--primary-soft);
		border-radius: inherit;
	}
</style>
