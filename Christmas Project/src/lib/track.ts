import posthog from 'posthog-js';

/**
 * Analytics (PostHog): which parts of the site were opened, and when. Nothing shows on the
 * page. Off unless VITE_POSTHOG_KEY is set (in Vercel: Project Settings, Environment
 * Variables), so local development sends nothing.
 */
const key = import.meta.env.VITE_POSTHOG_KEY as string | undefined;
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
