import { progress } from './progress.svelte.ts';

let audio: AudioContext | undefined;

async function play(correct: boolean) {
	if (!progress.data.settings.sound || typeof AudioContext === 'undefined') return;
	const context = audio ??= new AudioContext();
	if (context.state === 'suspended') await context.resume();
	if (!progress.data.settings.sound || context.state !== 'running') return;

	const now = context.currentTime;
	const notes = correct ? [523.25, 659.25] : [261.63];
	for (const [index, frequency] of notes.entries()) {
		const start = now + index * 0.085;
		const end = start + 0.12;
		const voice = context.createOscillator();
		const volume = context.createGain();
		voice.type = 'triangle';
		voice.frequency.value = frequency;
		volume.gain.setValueAtTime(0.001, start);
		volume.gain.linearRampToValueAtTime(0.08, start + 0.015);
		volume.gain.exponentialRampToValueAtTime(0.001, end);
		voice.connect(volume).connect(context.destination);
		voice.onended = () => { voice.disconnect(); volume.disconnect(); };
		voice.start(start);
		voice.stop(end);
	}
}

/** Game feedback remains visual and announced even if audio is muted or unavailable. */
export function playFeedback(correct: boolean) {
	void play(correct).catch(() => undefined);
}
