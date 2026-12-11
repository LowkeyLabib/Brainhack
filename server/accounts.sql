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

create table if not exists brainhack.league_members (
	week_start date not null,
	account_id uuid not null references brainhack.accounts(id) on delete cascade,
	primary key (week_start, account_id)
);

create table if not exists brainhack.league_solved (
	week_start date not null,
	account_id uuid not null,
	item_id text not null,
	primary key (week_start, account_id, item_id),
	foreign key (week_start, account_id) references brainhack.league_members(week_start, account_id) on delete cascade
);

create table if not exists brainhack.sample_receipts (
	event_id uuid primary key
);

create table if not exists brainhack.question_counts (
	item_id text not null,
	revision integer not null,
	attempts integer not null,
	correct integer not null,
	primary key (item_id, revision),
	check (attempts >= correct and correct >= 0)
);

create or replace view brainhack.question_calibration as
	select item_id, revision, attempts, correct, correct::numeric / attempts as accuracy
	from brainhack.question_counts
	where attempts >= 30;
