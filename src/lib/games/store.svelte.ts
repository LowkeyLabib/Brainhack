// Mini-game best scores and boss trophies. Kept under their own localStorage key so the
// main progress format (bh:v1) stays untouched. XP still goes through progress.addXp.
import { browser } from '$app/env';
import { announceProgressSave } from '#lib/state/progress-events.ts';

export const GAMES_KEY = 'bh:games:v1';

export type GameId = 'speed' | 'match' | 'spot';

export interface GameStats {
	best: number;
	plays: number;
	lastPlayed: string | null;
}

export interface Trophy {
	wonAt: string;
	/** Most hearts left in a win. */
	bestHearts: number;
	wins: number;
}

export interface GamesData {
	version: 1;
	games: Record<GameId, GameStats>;
	/** keyed by world id */
	trophies: Record<string, Trophy>;
	/** keyed by world id: boss attempts (wins and losses) */
	bossTries: Record<string, number>;
	/** Missed item IDs for each boss that requires a review before a rematch. */
	bossReview: Record<string, string[]>;
}

const emptyStats = (): GameStats => ({ best: 0, plays: 0, lastPlayed: null });

export function defaultGames(): GamesData {
	return {
		version: 1,
		games: { speed: emptyStats(), match: emptyStats(), spot: emptyStats() },
		trophies: {},
		bossTries: {},
		bossReview: {}
	};
}

export function migrateGames(raw: unknown): GamesData {
	const base = defaultGames();
	if (!raw || typeof raw !== 'object') return base;
	const g = raw as Partial<GamesData>;
	if (g.version !== 1) return base;
	return {
		version: 1,
		games: {
			speed: { ...base.games.speed, ...g.games?.speed },
			match: { ...base.games.match, ...g.games?.match },
			spot: { ...base.games.spot, ...g.games?.spot }
		},
		trophies: { ...g.trophies },
		bossTries: { ...g.bossTries },
		bossReview: Object.fromEntries(Object.entries(g.bossReview ?? {}).flatMap(([world, ids]) =>
			Array.isArray(ids) ? [[world, ids.filter((id): id is string => typeof id === 'string')]] : []
		))
	};
}

/** XP for a mini-game run: a tenth of the points, capped so games don't swamp the daily goal. */
export function gameXp(points: number): number {
	if (points <= 0) return 0;
	return Math.min(60, Math.max(2, Math.round(points / 10)));
}

class GamesStore {
	data = $state<GamesData>(defaultGames());
	ready = $state(false);

	init(reload = false) {
		if (!browser || (this.ready && !reload)) return;
		try {
			const s = localStorage.getItem(GAMES_KEY);
			this.data = s ? migrateGames(JSON.parse(s)) : defaultGames();
		} catch {
			this.data = defaultGames();
		}
		this.ready = true;
	}

	private save() {
		if (!browser) return;
		try {
			localStorage.setItem(GAMES_KEY, JSON.stringify(this.data));
		} catch {
			// Storage blocked: scores just won't be remembered.
		}
		announceProgressSave();
	}

	/** Record a finished run. Returns true when it beats the previous best. */
	recordRun(game: GameId, points: number): boolean {
		this.init();
		const s = this.data.games[game];
		const isBest = points > s.best;
		s.plays += 1;
		s.lastPlayed = new Date().toISOString();
		if (isBest) s.best = points;
		this.save();
		return isBest;
	}

	/** Record a boss fight. Returns true when this is the first win (a new trophy). */
	recordBoss(world: string, won: boolean, hearts: number, missed: readonly string[]): boolean {
		this.init();
		this.data.bossTries[world] = (this.data.bossTries[world] ?? 0) + 1;
		let first = false;
		if (won) {
			delete this.data.bossReview[world];
			const t = this.data.trophies[world];
			if (!t) {
				first = true;
				this.data.trophies[world] = { wonAt: new Date().toISOString(), bestHearts: hearts, wins: 1 };
			} else {
				t.wins += 1;
				t.bestHearts = Math.max(t.bestHearts, hearts);
			}
		} else {
			this.data.bossReview[world] = [...new Set(missed)];
		}
		this.save();
		return first;
	}

	completeBossReview(world: string) {
		delete this.data.bossReview[world];
		this.save();
	}
}

export const games = new GamesStore();
