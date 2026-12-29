// Server only: read by the reciter page.

import { DHIKR_LY_ZONE } from './app-traffic';
import { AUDIO_BASE, OLD_AUDIO_BASE } from './audio-address';

/**
 * How often each recitation was heard or saved in the last 30 days: Cloudflare's count
 * of requests for its MP3s on the audio host (most are served from Cloudflare's cache,
 * so the origin's own log would miss them). Requests, not plays: a phone streaming one
 * surah may ask several times, so the figure is shown rounded.
 *
 * The same files answer at two addresses, each in a zone of its own: the old one, which
 * the installed apps keep, and audio.dhikr.ly, which the site and the newer versions ask. Both are
 * counted, or the figures would sink as people update. When either does not answer there
 * is no new count at all, never half of one.
 *
 * The key (CF_ANALYTICS_TOKEN) can only read these zones' analytics. Without it, or
 * when Cloudflare does not answer, there is simply no count.
 */
const OLD_HOST = new URL(OLD_AUDIO_BASE).hostname;
const NEW_HOST = new URL(AUDIO_BASE).hostname;
const WINDOW_DAYS = 30;
const KEEP_MS = 6 * 3600_000;

type Group<D> = { count: number; dimensions: D };

/** The requests under [path] on both addresses, grouped by [dimension]; null without an answer. */
async function requestsBy<D>(
  dimension: string,
  path: string,
  { limit, timeoutMs }: { limit: number; timeoutMs: number }
): Promise<Group<D>[] | null> {
  const token = process.env.CF_ANALYTICS_TOKEN;
  const oldZone = process.env.CF_ANALYTICS_ZONE;
  if (!token || !oldZone) return null;
  const now = new Date();
  const since = new Date(now.getTime() - WINDOW_DAYS * 86_400_000);
  const ask = async (zone: string, host: string): Promise<Group<D>[] | null> => {
    const query = `{ viewer { zones(filter: { zoneTag: "${zone}" }) {
    httpRequestsAdaptiveGroups(limit: ${limit}, orderBy: [count_DESC], filter: {
      datetime_geq: "${since.toISOString()}", datetime_lt: "${now.toISOString()}",
      clientRequestHTTPHost: "${host}", clientRequestPath_like: "${path}"
    }) { count dimensions { ${dimension} } }
  } } }`;
    const response = await fetch('https://api.cloudflare.com/client/v4/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      data?: { viewer?: { zones?: { httpRequestsAdaptiveGroups?: Group<D>[] }[] } };
    };
    return data.data?.viewer?.zones?.[0]?.httpRequestsAdaptiveGroups ?? null;
  };
  const [old, fresh] = await Promise.all([ask(oldZone, OLD_HOST), ask(DHIKR_LY_ZONE, NEW_HOST)]);
  return old && fresh ? [...old, ...fresh] : null;
}

let held: { at: number; counts: Map<string, number> } | null = null;
let pending: Promise<Map<string, number> | null> | null = null;

async function fetchCounts(): Promise<Map<string, number> | null> {
  const groups = await requestsBy<{ clientRequestPath: string }>('clientRequestPath', '/audio/%', {
    limit: 10000,
    timeoutMs: 10_000,
  });
  if (!groups) return null;
  const counts = new Map<string, number>();
  for (const group of groups) {
    const slug = /^\/audio\/([a-z0-9_]+)\/\d{3}\.mp3$/.exec(group.dimensions.clientRequestPath)?.[1];
    if (slug) counts.set(slug, (counts.get(slug) ?? 0) + group.count);
  }
  return counts;
}

/** The recitation's requests over the last 30 days, or null when there is no count. */
export async function listenCount(slug: string): Promise<number | null> {
  if (!held || Date.now() - held.at > KEEP_MS) {
    pending ??= fetchCounts()
      .catch(() => null)
      .finally(() => {
        pending = null;
      });
    const counts = await pending;
    if (counts) held = { at: Date.now(), counts };
  }
  return held?.counts.get(slug) ?? null;
}

const countryCache = new Map<string, { at: number; codes: string[] }>();

/** The countries this recitation is most heard in over 30 days (ISO codes, most first). */
export async function listenCountries(slug: string, top = 5): Promise<string[]> {
  const held = countryCache.get(slug);
  if (held && Date.now() - held.at < KEEP_MS) return held.codes;
  if (!/^[a-z0-9_]+$/.test(slug)) return [];
  try {
    // Every country of both addresses: a country's place comes from the two together.
    const groups = await requestsBy<{ clientCountryName: string }>(
      'clientCountryName',
      `/audio/${slug}/%`,
      { limit: 300, timeoutMs: 8000 }
    );
    if (!groups) return held?.codes ?? [];
    const counts = new Map<string, number>();
    for (const { count, dimensions } of groups) {
      const code = dimensions.clientCountryName;
      // Cloudflare's own codes for unknown and Tor are not countries.
      if (!/^[A-Z]{2}$/.test(code) || code === 'XX' || code === 'T1') continue;
      counts.set(code, (counts.get(code) ?? 0) + count);
    }
    const codes = [...counts]
      .sort((a, b) => b[1] - a[1])
      .slice(0, top)
      .map(([code]) => code);
    countryCache.set(slug, { at: Date.now(), codes });
    return codes;
  } catch {
    return held?.codes ?? [];
  }
}
