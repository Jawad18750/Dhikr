/**
 * Our audio server's address: the recitations, the reciters' photos, the timings.
 *
 * It moved to dhikr.ly on 2026-12-29. The old address answers with the same files and stays
 * up for the installed apps, and the catalogue they share with the site still names it, so
 * the site turns every address it reads there into the new one. What a visitor saved for
 * offline before that is kept under the old address: it is looked up under both, never moved.
 */
export const AUDIO_BASE = 'https://audio.dhikr.ly';
export const OLD_AUDIO_BASE = 'https://quran-audio.abdeljawad.com';

const swap = (url: string, from: string, to: string) =>
  url.startsWith(`${from}/`) ? to + url.slice(from.length) : url;

/** [url] at the new address; anything that is not ours comes back as it is. */
export function movedAudio<T extends string | null | undefined>(url: T): T {
  return (typeof url === 'string' ? swap(url, OLD_AUDIO_BASE, AUDIO_BASE) : url) as T;
}

/** The addresses a saved copy of [url] may be kept under, the new one first. */
export function savedAddresses(url: string): string[] {
  const now = movedAudio(url);
  const before = swap(now, AUDIO_BASE, OLD_AUDIO_BASE);
  return before === now ? [now] : [now, before];
}

/** The saved copy of [url], under whichever address it was saved at. */
export async function savedCopy(
  cache: Pick<Cache, 'match'>,
  url: string
): Promise<Response | undefined> {
  for (const address of savedAddresses(url)) {
    const copy = await cache.match(address);
    if (copy) return copy;
  }
  return undefined;
}
