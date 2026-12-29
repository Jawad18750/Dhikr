import { createHash } from 'node:crypto';
import { brotliCompressSync, constants as zlib } from 'node:zlib';

import { reciterName } from '@/lib/reciter-names';
import { DHIKR_AUDIO_BASE } from '@/services/reciters/dhikr.adapter';

/**
 * The apps' API: what the three apps read, at one versioned address.
 *
 * Decided with the owner (2026-11-23):
 * - Open, like the files it mirrors. The app names itself in the path
 *   (/api/v1/app/{adhan|quran|masahif|mukth}/…) so Cloudflare's analytics count requests per app
 *   (they cannot read query strings); a missing or unknown name still gets a 200. Never
 *   gated: a shipped app cannot be fixed after a 401.
 * - Cacheable: one URL per resource, `Cache-Control: public`, no per-request work on a hit.
 *   No logging here; counts are totals per app from the CDN, nothing per device.
 * - Same meaning as the old files, which stay up forever for old installs. Everything but
 *   the catalogue is passed through byte for byte. The catalogue is the v3 envelope with
 *   additions only (`names` per reciter; `timing_revision`, `timings_url`,
 *   `word_timings_url` per moshaf). Old parsers ignore unknown keys.
 *
 * - `lineup` (added 2026-12-07): each app's reciter lineup (featured, states, defaults),
 *   written by the owner's panel. Passed through byte for byte like the other files.
 * - Every answer carries an ETag, and a matching If-None-Match gets a 304 (the apps check
 *   the lineup at launch; most days nothing has changed).
 * - `prayer-data` (added 2026-12-08): Libya's prayer pack, published by the owner's panel
 *   («مواقيت الصلاة»). The manifest is a signed envelope passed through byte for byte (5 min);
 *   it names its pack relative to itself, `prayer-data/pack-<version>.json.br`, which is
 *   served from here as Brotli bytes with no Content-Encoding (the apps unpack it and check
 *   its hash against the signed manifest), immutable: a version's pack never changes.
 *
 * The schema is frozen in docs/app-api.md: additive changes only.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WORD_TIMING_BASE = 'https://qalun-timing.abdeljawad.com/timing-data-nemo';
const SITE = 'https://dhikr.ly/api/v1/app';

const SLUG = /^[a-z0-9_]+$/;
const SURAH = /^(\d{3})(?:\.json)?$/;
const VOICE = /^[a-z0-9_-]+$/;

const PACK = /^pack-(\d{1,9})\.json\.br$/;
/** A version's pack never changes: a year, and never revalidated. */
const IMMUTABLE = 31_536_000;

type Upstream = { url: string; maxAge: number; transform?: 'catalogue'; binary?: true };

/** The allowlist: an app path and the file it mirrors. Anything else is a 404. */
function upstreamFor(parts: string[]): Upstream | null {
  const [head, a, b, c, d] = parts;
  const surah = (value: string | undefined) => {
    const match = value ? SURAH.exec(value) : null;
    return match && Number(match[1]) >= 1 && Number(match[1]) <= 114 ? match[1] : null;
  };
  if (head === 'catalogue' && parts.length === 1)
    return { url: `${DHIKR_AUDIO_BASE}/api/v3/reciters`, maxAge: 300, transform: 'catalogue' };
  if (head === 'lineup' && parts.length === 1)
    return { url: `${DHIKR_AUDIO_BASE}/api/v3/lineup.json`, maxAge: 300 };
  if (head === 'prayer-data' && parts.length === 1)
    return { url: `${DHIKR_AUDIO_BASE}/api/v3/prayer/manifest.json`, maxAge: 300 };
  if (head === 'prayer-data' && a && PACK.test(a) && parts.length === 2)
    return { url: `${DHIKR_AUDIO_BASE}/api/v3/prayer/${a}`, maxAge: IMMUTABLE, binary: true };
  if (head === 'tafsir' && parts.length === 1)
    return { url: `${DHIKR_AUDIO_BASE}/api/v3/tafsir`, maxAge: 3600 };
  if (head === 'tafsir' && a === 'timings' && b === 'mukhtasar' && c && VOICE.test(c) && surah(d) && parts.length === 5)
    return { url: `${DHIKR_AUDIO_BASE}/tafsir/timings/mukhtasar/${c}/${surah(d)}.json`, maxAge: 3600 };
  if (head === 'timings' && a === 'index' && parts.length === 2)
    return { url: `${DHIKR_AUDIO_BASE}/timings/index.json`, maxAge: 300 };
  if (head === 'timings' && a && SLUG.test(a) && b === 'ayahs' && parts.length === 3)
    return { url: `${DHIKR_AUDIO_BASE}/timings/${a}/ayahs.json`, maxAge: 3600 };
  if (head === 'timings' && a && SLUG.test(a) && surah(b) && parts.length === 3)
    return { url: `${DHIKR_AUDIO_BASE}/timings/${a}/${surah(b)}.json`, maxAge: 3600 };
  if (head === 'word-timings' && a && SLUG.test(a) && surah(b) && parts.length === 3)
    return { url: `${WORD_TIMING_BASE}/${a}/${surah(b)}.json`, maxAge: 3600 };
  return null;
}

type Moshaf = Record<string, unknown> & { slug?: string; server?: string };
type Catalogue = Record<string, unknown> & {
  reciters?: (Record<string, unknown> & { name?: string; moshaf?: Moshaf[] })[];
};

const slugOf = (moshaf: Moshaf) =>
  moshaf.slug ?? String(moshaf.server ?? '').replace(/\/+$/, '').split('/').pop() ?? '';

/** The v3 envelope, unchanged, plus the additions. */
async function catalogue(body: string, base: string): Promise<string> {
  const data = JSON.parse(body) as Catalogue;
  let revisions: Record<string, { revision?: string }> = {};
  try {
    const index = await fetch(`${DHIKR_AUDIO_BASE}/timings/index.json`, { next: { revalidate: 300 } });
    if (index.ok) revisions = ((await index.json()) as { reciters?: typeof revisions }).reciters ?? {};
  } catch {
    // Without the index the revisions are simply absent (additive fields are optional).
  }
  for (const reciter of data.reciters ?? []) {
    const first = reciter.moshaf?.[0];
    const slug = first ? slugOf(first) : '';
    const ar = reciter.name ?? '';
    reciter.names = {
      ar,
      latn: reciterName(slug, ar, 'en'),
      cyrl: reciterName(slug, ar, 'ru'),
      beng: reciterName(slug, ar, 'bn'),
    };
    for (const moshaf of reciter.moshaf ?? []) {
      const own = slugOf(moshaf);
      if (!own) continue;
      // A moshaf the panel added from mp3quran (MKT-66) has timings only where the panel gave
      // them, and a URL the catalogue already carries is kept; our own recordings keep ours.
      const foreign = moshaf.origin === 'mp3quran';
      if (!foreign) moshaf.timing_revision = revisions[own]?.revision ?? null;
      if (!moshaf.timings_url && !foreign) moshaf.timings_url = `${base}/timings/${own}/`;
      if (!moshaf.word_timings_url && !foreign) moshaf.word_timings_url = `${base}/word-timings/${own}/`;
    }
  }
  return JSON.stringify(data);
}

/** The resources' first segments; anything else in that place names the app. */
const RESOURCES = new Set(['catalogue', 'lineup', 'prayer-data', 'tafsir', 'timings', 'word-timings']);
const APP_NAME = /^[a-z][a-z0-9-]{0,31}$/;

/** A strong validator for a body: the same bytes always give the same tag. */
const etagOf = (body: string | Uint8Array) => `"${createHash('sha1').update(body).digest('hex').slice(0, 27)}"`;

/**
 * A pack's bytes as Brotli, whatever the origin did on the way: a server that labelled the
 * `.br` file `Content-Encoding: br` has had it unpacked by fetch, so it is packed again here
 * (the hash the apps check is of the plain JSON, which is the same either way).
 */
function brotliBytes(bytes: Uint8Array, encoded: boolean): Uint8Array {
  const first = bytes.find((b) => b !== 0x20 && b !== 0x0a && b !== 0x0d && b !== 0x09);
  if (!encoded && first !== 0x7b) return bytes;
  return new Uint8Array(
    brotliCompressSync(bytes, {
      params: { [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_LGWIN]: 24, [zlib.BROTLI_PARAM_SIZE_HINT]: bytes.length },
    })
  );
}

/** Whether an If-None-Match header names [etag] (a list, `*`, or a weak form). */
function matches(header: string | null, etag: string) {
  if (!header) return false;
  return header.split(',').some((t) => {
    const tag = t.trim().replace(/^W\//, '');
    return tag === '*' || tag === etag;
  });
}

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: raw } = await params;
  // The app may name itself in the path (/api/v1/app/adhan/catalogue), which is what
  // Cloudflare's analytics can count; ?app= is accepted too. Any name, or none, works.
  const named = raw.length > 1 && !RESOURCES.has(raw[0]) && APP_NAME.test(raw[0]) ? raw[0] : null;
  const path = named ? raw.slice(1) : raw;
  const upstream = upstreamFor(path);
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'X-License': 'CC BY-NC 4.0 (https://dhikr.ly/developers)',
  };
  if (!upstream) {
    return new Response(JSON.stringify({ error: 'not_found' }), {
      status: 404,
      headers: { ...headers, 'Cache-Control': 'public, max-age=300' },
    });
  }
  let response: Response;
  try {
    response = await fetch(upstream.url, {
      next: { revalidate: upstream.maxAge },
      ...(upstream.binary ? { headers: { 'Accept-Encoding': 'identity' } } : {}),
    });
  } catch {
    return new Response(JSON.stringify({ error: 'upstream_unavailable' }), {
      status: 502,
      headers: { ...headers, 'Cache-Control': 'no-store' },
    });
  }
  if (!response.ok) {
    return new Response(JSON.stringify({ error: response.status === 404 ? 'not_found' : 'upstream_error' }), {
      status: response.status === 404 ? 404 : 502,
      headers: { ...headers, 'Cache-Control': response.status === 404 ? 'public, max-age=300' : 'no-store' },
    });
  }
  if (upstream.binary) {
    const raw = new Uint8Array(await response.arrayBuffer());
    const bytes = brotliBytes(raw, Boolean(response.headers.get('content-encoding')));
    const etag = etagOf(bytes);
    const cache = {
      'Cache-Control': `public, max-age=${IMMUTABLE}, s-maxage=${IMMUTABLE}, immutable`,
      ETag: etag,
    };
    const binaryHeaders = { ...headers, 'Content-Type': 'application/octet-stream', ...cache };
    if (matches(request.headers.get('if-none-match'), etag)) {
      return new Response(null, { status: 304, headers: binaryHeaders });
    }
    return new Response(Buffer.from(bytes), { headers: { ...binaryHeaders, 'Content-Length': String(bytes.length) } });
  }
  const text = await response.text();
  const body = upstream.transform === 'catalogue' ? await catalogue(text, named ? `${SITE}/${named}` : SITE) : text;
  const etag = etagOf(body);
  const cache = {
    // The CDN keeps it for the max age and serves a stale copy for a day while it refreshes.
    'Cache-Control': `public, max-age=${upstream.maxAge}, s-maxage=${upstream.maxAge}, stale-while-revalidate=86400`,
    ETag: etag,
  };
  if (matches(request.headers.get('if-none-match'), etag)) {
    return new Response(null, { status: 304, headers: { ...headers, ...cache } });
  }
  return new Response(body, { headers: { ...headers, ...cache } });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Max-Age': '86400',
    },
  });
}
