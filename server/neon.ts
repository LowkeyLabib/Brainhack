import { neon } from '@neondatabase/serverless';
import type { AccountDatabase } from './accounts.ts';

export function neonAccounts(connection: string): AccountDatabase {
	const sql = neon(connection);
	return { query: (text, parameters) => sql.query(text, parameters) };
}
