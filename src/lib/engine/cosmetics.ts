export const themes = {
	dark: { label: 'Neon (dark)', level: 1 },
	light: { label: 'Daylight', level: 1 },
	system: { label: 'Match device', level: 1 },
	ocean: { label: 'Deep Sea', level: 4 },
	ember: { label: 'Ember', level: 7 }
} as const;

export const avatars = {
	bolt: { label: 'Bolt', level: 1 },
	target: { label: 'Target', level: 3 },
	shield: { label: 'Shield', level: 5 },
	trophy: { label: 'Trophy', level: 8 }
} as const;

export type Theme = keyof typeof themes;
export type Avatar = keyof typeof avatars;

export function availableTheme(choice: unknown, level: number): Theme {
	if (typeof choice !== 'string' || !Object.hasOwn(themes, choice)) return 'dark';
	const theme = choice as Theme;
	return level >= themes[theme].level ? theme : 'dark';
}

export function availableAvatar(choice: unknown, level: number): Avatar {
	if (typeof choice !== 'string' || !Object.hasOwn(avatars, choice)) return 'bolt';
	const avatar = choice as Avatar;
	return level >= avatars[avatar].level ? avatar : 'bolt';
}
