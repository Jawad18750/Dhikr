import type { IconType } from 'react-icons';
import {
  IoDownloadOutline,
  IoGlobeOutline,
  IoLaptopOutline,
  IoLogoApple,
  IoLogoGooglePlaystore,
  IoLogoWindows,
} from 'react-icons/io5';

import type { Store, StoreLink } from '@/lib/family-apps';

/** Each store: its glyph, its name on the button, and the device it serves (for readers of the label). */
const STORES: Record<Store, { Icon: IconType; name: string; device: string }> = {
  appStore: { Icon: IoLogoApple, name: 'App Store', device: 'للآيفون والآيباد' },
  googlePlay: { Icon: IoLogoGooglePlaystore, name: 'Google Play', device: 'لأندرويد' },
  macAppStore: { Icon: IoLaptopOutline, name: 'Mac App Store', device: 'للماك' },
  windows: { Icon: IoLogoWindows, name: 'Windows', device: 'تنزيل لويندوز' },
  web: { Icon: IoGlobeOutline, name: 'الموقع', device: 'في المتصفح' },
  androidTv: { Icon: IoLogoGooglePlaystore, name: 'Android TV', device: 'من Google Play' },
  tvBox: { Icon: IoDownloadOutline, name: 'تنزيل TV box', device: 'تنزيل مباشر لأجهزة TV box' },
};

/*
 * The visitor's own store, once PlatformHint has marked <html data-platform>: a gold
 * ring, nothing louder. Written out in full so Tailwind sees each class.
 */
const OWN: Partial<Record<Store, string>> = {
  appStore: '[[data-platform=ios]_&]:border-gold [[data-platform=ios]_&]:shadow-[0_0_0_1px_var(--gold)]',
  googlePlay: '[[data-platform=android]_&]:border-gold [[data-platform=android]_&]:shadow-[0_0_0_1px_var(--gold)]',
  macAppStore: '[[data-platform=mac]_&]:border-gold [[data-platform=mac]_&]:shadow-[0_0_0_1px_var(--gold)]',
  windows: '[[data-platform=windows]_&]:border-gold [[data-platform=windows]_&]:shadow-[0_0_0_1px_var(--gold)]',
};

const TONE = {
  plain: 'border-border bg-surface text-ink hover:border-border-strong',
  hero: 'border-on-hero/20 bg-on-hero/[0.06] text-on-hero hover:border-on-hero/45',
};

/** An app's store buttons: plain links of one size, every one visible on every device. */
export function StoreButtons({
  app,
  links,
  tone = 'plain',
}: {
  app: string;
  links: StoreLink[];
  tone?: keyof typeof TONE;
}) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
      {links.map(({ store, href }) => {
        const { Icon, name, device } = STORES[store];
        return (
          <li key={store} className="min-w-0">
            <a
              href={href}
              aria-label={`${app}: ${name}، ${device}`}
              className={`flex h-12 min-w-0 items-center justify-center gap-2 rounded-full border px-4 text-[15px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold sm:min-w-[172px] sm:px-5 ${TONE[tone]} ${OWN[store] ?? ''}`}
            >
              <Icon className="h-[19px] w-[19px] shrink-0" aria-hidden="true" />
              <bdi className="truncate">{name}</bdi>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
