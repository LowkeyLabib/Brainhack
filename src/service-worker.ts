/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
// Offline mode (PLAN.md §2 "Offline"). After the first visit, everything the site needs is
// cached: the app's JS/CSS (including each world's question chunk), fonts, KaTeX assets and
// every prerendered page. Keep one older cache for tabs finishing a round after an update.
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';

const sw = self as unknown as ServiceWorkerGlobalScope;
const PREFIX = 'bh-cache-';
const CACHE = `${PREFIX}${version}`;
const cacheNames = async () => (await caches.keys()).filter((key) => key.startsWith(PREFIX));

// Manifest paths are relative to the app's base path ("_app/immutable/…", "start", "" for home).
const toPath = (p: string) => new URL(p, sw.registration.scope).pathname;
// App code and static files must all cache, or the install fails and the old version stays.
const CORE = [...immutable, ...assets].map((f) => toPath(f.path));
const IMMUTABLE = toPath('_app/immutable/');
// Pages are cached best effort: one missing page shouldn't block offline play for the rest.
const PAGES = new Set(prerendered.map((f) => pageKey(new URL(f.path, sw.registration.scope))));
const KNOWN = new Set([...CORE, ...PAGES]);

sw.addEventListener('install', (event) => {
	event.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			await cache.addAll(CORE);
			await Promise.all([...PAGES].map((p) => cache.add(new Request(p, { cache: 'reload' })).catch(() => undefined)));
		})()
	);
});

sw.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			const old = (await cacheNames()).filter((key) => key !== CACHE).slice(0, -1);
			await Promise.all(old.map((key) => caches.delete(key)));
			await sw.clients.claim();
		})()
	);
});

sw.addEventListener('message', (event) => {
	if (event.data?.type === 'SKIP_WAITING') event.waitUntil(sw.skipWaiting());
});

/** Page paths are cached without a trailing slash ("/world/sat-algebra"). */
function pageKey(url: URL): string {
	return url.pathname.length > 1 ? url.pathname.replace(/\/$/, '') : url.pathname;
}

sw.addEventListener('fetch', (event) => {
	const req = event.request;
	if (req.method !== 'GET') return;
	const url = new URL(req.url);
	if (url.origin !== sw.location.origin) return;

	// Built assets and static files never change within a version: cache first.
	if (req.mode !== 'navigate' && (KNOWN.has(url.pathname) || url.pathname.startsWith(IMMUTABLE))) {
		event.respondWith(
			(async () => {
				const path = url.pathname;
				const hit = await caches.match(path, { cacheName: CACHE });
				if (hit) return hit;
				if (path.startsWith(IMMUTABLE)) {
					for (const name of (await cacheNames()).filter((key) => key !== CACHE)) {
						const earlier = await caches.match(path, { cacheName: name });
						if (earlier) return earlier;
					}
				}
				return fetch(req);
			})()
		);
		return;
	}

	// Pages: network first so a new deploy shows up straight away, cached copy when offline.
	if (req.mode === 'navigate') {
		event.respondWith(
			(async () => {
				const cache = await caches.open(CACHE);
				try {
					// A navigation may return a newer build. Leave this worker's offline HTML with its own assets.
					return await fetch(req);
				} catch {
					const hit = (await cache.match(pageKey(url))) ?? (await cache.match(url.pathname));
					if (hit) return hit;
					return new Response(OFFLINE_HTML, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } });
				}
			})()
		);
	}
});

const OFFLINE_HTML = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Offline · Brainhack</title><body style="margin:0;min-height:100dvh;display:grid;place-items:center;background:#0f0b24;color:#f4f1ff;font:17px/1.5 system-ui,sans-serif;text-align:center;padding:24px">
<div><h1 style="margin:0 0 8px">You’re offline</h1><p style="color:#a9a3c9;margin:0 0 20px">This page wasn’t saved for offline play yet.</p>
<a href="/" style="display:inline-block;padding:14px 22px;border-radius:14px;background:#c6f432;color:#1a1438;font-weight:800;text-decoration:none">Go to home</a></div></body></html>`;
