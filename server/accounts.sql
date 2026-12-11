create schema if not exists brainhack;

create table if not exists brainhack.accounts (
	id uuid primary key,
	username text not null unique check (username ~ '^[a-z0-9_]{3,24}$'),
	password_hash text not null
);

create table if not exists brainhack.sessions (
	token_hash text primary key,
	account_id uuid not null references brainhack.accounts(id) on delete cascade,
	expires_at timestamptz not null
);

create index if not exists brainhack_sessions_expires
	on brainhack.sessions(expires_at);

create table if not exists brainhack.progress (
	account_id uuid primary key references brainhack.accounts(id) on delete cascade,
	revision integer not null check (revision > 0),
	backup jsonb not null
);

create table if not exists brainhack.login_limits (
	key text primary key,
	hits integer not null,
	expires_at timestamptz not null
);

create index if not exists brainhack_login_limits_expires
	on brainhack.login_limits(expires_at);
