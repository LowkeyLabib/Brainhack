<script lang="ts">
	// Small "Games" entry block for the home page. Self-contained so the home page edit stays one line.
	import { resolve } from '$app/paths';
	import Icon from '#lib/components/Icon.svelte';
</script>

<a class="games-entry card" href={resolve('/games')}>
	<span class="icons" aria-hidden="true">
		<span><Icon name="bolt" size={18} /></span>
		<span><Icon name="link" size={18} /></span>
		<span><Icon name="target" size={18} /></span>
	</span>
	<span class="txt">
		<strong>Games</strong>
		<span class="dim">Speed Math · Match · Spot the Error</span>
	</span>
	<Icon name="arrow" size={18} />
</a>

<style>
	.games-entry {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px 14px;
		color: var(--text);
		text-decoration: none;
		box-shadow: 0 5px 0 var(--border);
		transition: transform 0.12s ease;
	}
	.games-entry:hover {
		transform: translateY(-2px);
		border-color: var(--primary-soft);
	}
	.icons {
		flex: none;
		display: flex;
	}
	.icons span {
		display: grid;
		place-items: center;
		width: 34px;
		height: 34px;
		margin-right: -8px;
		border-radius: 50%;
		background: var(--primary);
		color: var(--accent);
		border: 2px solid var(--surface);
	}
	.txt {
		flex: 1;
		min-width: 0;
		display: grid;
		margin-left: 8px;
	}
	.txt strong {
		font-family: var(--display);
		font-size: 1.1rem;
	}
	.txt .dim {
		font-size: 0.86rem;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
