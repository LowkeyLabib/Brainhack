import { readFileSync } from 'node:fs';
import { neon } from '@neondatabase/serverless';

const connection = process.env.DATABASE_URL;
if (!connection) throw new Error('Set DATABASE_URL in the server environment first.');
const sql = neon(connection);
const schema = readFileSync(new URL('../server/accounts.sql', import.meta.url), 'utf8');
const statements = schema.split(';').map((part) => part.trim()).filter(Boolean);
await sql.transaction(statements.map((statement) => sql.query(statement)));
console.log('Brainhack account schema is ready.');
