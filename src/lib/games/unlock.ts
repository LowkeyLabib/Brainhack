// Boss unlock state for a world, read from the player's skill tiers.
// Call it inside $derived so it updates as progress changes.
import type { WorldInfo } from '#lib/content/types.ts';
import { tier } from '#lib/engine/rating.ts';
import { progress } from '#lib/state/progress.svelte.ts';
import { bossUnlock, type Unlock } from './boss.ts';

export function worldBossUnlock(world: WorldInfo): Unlock {
	const tiers = world.skills.filter((s) => s.itemCount > 0).map((s) => tier(progress.skill(world.exam, s.id)));
	return bossUnlock(tiers);
}
