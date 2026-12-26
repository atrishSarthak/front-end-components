import posthog from 'posthog-js';

/**
 * Analytics (PostHog, US Cloud): which parts of the site were opened, and when. Nothing shows
 * on the page. The project token is PostHog's write-only key, safe in public code
 * (VITE_POSTHOG_KEY overrides it). Only the built, deployed site sends anything: never the
 * dev server or a local preview.
 */
const TOKEN = 'phc_tKx7B96bBnWBobzEwKKWD3arnzDo3xsqZZ6CqkqQfnGH';
const local = typeof location !== 'undefined' && /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(location.hostname);
const key = import.meta.env.DEV || local ? undefined : ((import.meta.env.VITE_POSTHOG_KEY as string | undefined) ?? TOKEN);
const host = (import.meta.env.VITE_POSTHOG_HOST as string | undefined) ?? 'https://us.i.posthog.com';

if (key) {
  posthog.init(key, {
    api_host: host,
    person_profiles: 'always',
    capture_pageview: true,
    capture_pageleave: true,
    // Only the moments below, not every click.
    autocapture: false,
  });
}

const once = new Set<string>();

/** Records one moment (with a few details). With `onlyOnce`, the first time only. */
export function track(event: string, props?: Record<string, unknown>, onlyOnce = false) {
  if (!key) return;
  if (onlyOnce) {
    if (once.has(event)) return;
    once.add(event);
  }
  posthog.capture(event, props);
}

// Anything that breaks on her device is recorded too (what, and where), a few times at most.
if (key && typeof window !== 'undefined') {
  let errors = 0;
  const report = (message: string, where?: string) => {
    if (errors++ >= 8) return;
    posthog.capture('js_error', { message: message.slice(0, 300), where, width: innerWidth, height: innerHeight });
  };
  window.addEventListener('error', (e) => report(String(e.message), `${e.filename}:${e.lineno}:${e.colno}`));
  window.addEventListener('unhandledrejection', (e) => report(String((e.reason as Error)?.stack ?? e.reason)));
}
