<script lang="ts">
	import { onMount } from 'svelte';
	import { CALIBRATION_FLAG } from '#lib/state/attempts.ts';
	let enabled = $state(false);

	onMount(() => {
		try { enabled = localStorage.getItem(CALIBRATION_FLAG) === 'yes'; } catch { /* Browser storage is optional. */ }
	});

	function setEnabled(value: boolean) {
		enabled = value;
		try {
			if (enabled) localStorage.setItem(CALIBRATION_FLAG, 'yes');
			else localStorage.removeItem(CALIBRATION_FLAG);
		} catch { enabled = false; }
	}
</script>

<section class="card privacy">
	<h2>Question difficulty</h2>
	<label>
		<input type="checkbox" checked={enabled} onchange={(event) => setEnabled(event.currentTarget.checked)} />
		Share anonymous answer counts
	</label>
	<p class="dim">Brainhack counts correct and incorrect answers by question to improve difficulty estimates. These counts are stored without your account or answer text.</p>
</section>

<style>
	.privacy { padding: 18px; }
	h2 { font-size: 1.2rem; margin-bottom: 8px; }
	label { display: flex; align-items: center; gap: 8px; font-weight: 750; }
	p { margin-bottom: 0; font-size: .9rem; }
</style>
