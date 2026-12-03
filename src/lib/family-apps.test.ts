import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { platformFrom } from '@/components/site/platform-hint';

import { FAMILY_APPS, MOSQUE_TV } from './family-apps';

describe('family apps', () => {
  it('lists the apps in the order the page shows them', () => {
    expect(FAMILY_APPS.map((app) => app.id)).toEqual(['adhan', 'quran', 'masahif']);
  });

  it('links only to https pages, and nothing for an app still in testing', () => {
    for (const app of [...FAMILY_APPS, MOSQUE_TV]) {
      for (const link of app.links) expect(link.href).toMatch(/^https:\/\//);
    }
    const masahif = FAMILY_APPS.find((app) => app.id === 'masahif');
    expect(masahif?.soon).toBe(true);
    expect(masahif?.links).toEqual([]);
  });

  it('points only at pictures the site ships', () => {
    const files = [
      ...FAMILY_APPS.flatMap((app) => [app.icon, ...[...app.store, ...app.tour].flatMap((shot) => shot.srcSet.split(', ').map((entry) => entry.split(' ')[0]))]),
      ...MOSQUE_TV.shots.map((shot) => shot.src),
    ];
    for (const file of files) expect(existsSync(path.join('public', file)), file).toBe(true);
  });

  it('carries no em dash in its copy', () => {
    for (const app of [...FAMILY_APPS, MOSQUE_TV]) {
      expect(`${app.name}${app.line}${app.about}`).not.toContain('\u2014');
    }
  });
});

describe('platformFrom', () => {
  it('reads the device from the user agent', () => {
    expect(platformFrom('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)')).toBe('ios');
    expect(platformFrom('Mozilla/5.0 (Linux; Android 15; Pixel 9)')).toBe('android');
    expect(platformFrom('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('mac');
    expect(platformFrom('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios');
    expect(platformFrom('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBe('windows');
    expect(platformFrom('Mozilla/5.0 (X11; Linux x86_64)')).toBeNull();
  });
});
