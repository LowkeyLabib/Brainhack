import techniquesJson from '#lib/generated/techniques.json';
import type { Technique } from './types.ts';

export const techniques: Record<string, Technique> = techniquesJson;
