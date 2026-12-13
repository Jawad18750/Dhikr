import { IoTvOutline } from 'react-icons/io5';

import { CardMark } from '@/components/site/logo-mark';
import { PlatformHint } from '@/components/site/platform-hint';
import { ShotStrip } from '@/components/site/shot-strip';
import { StoreButtons } from '@/components/site/store-buttons';
import { FAMILY_APPS, type FamilyApp, MOSQUE_TV } from '@/lib/family-apps';
import { breadcrumbTrail } from '@/lib/seo/json-ld';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { SITE } from '@/lib/seo/site';

const TITLE = 'تطبيقاتنا: أذان وأذكار، ومصحف الجماهيرية، ومصاحف ليبيا | ذكر';
const DESCRIPTION =
  'تطبيقات ذكر للآيفون والآيباد وأندرويد والماك وويندوز وشاشة المسجد: مواقيت الصلاة والأذان والأذكار، ومصحف الجماهيرية كما طُبع، ومصاحف ليبيا.';

export const metadata = buildPageMetadata({
  locale: 'ar',
  path: '/apps',
  title: TITLE,
  description: DESCRIPTION,
  omitLanguages: true,
});

const iconFrame = 'shrink-0 rounded-[24px] shadow-[0_0_0_1px_var(--border),0_10px_24px_-14px_rgba(0,0,0,0.35)]';

/** An app's name, line and what it is, with its icon. */
function AppHead({ app }: { app: FamilyApp }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-4 sm:gap-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={app.icon}
          alt=""
          width={104}
          height={104}
          loading="lazy"
          className={`h-[76px] w-[76px] sm:h-[104px] sm:w-[104px] sm:rounded-[28px] ${iconFrame}`}
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id={`${app.id}-name`} className="font-display text-[30px] font-black leading-[1.25] text-ink sm:text-[44px]">
              {app.name}
            </h2>
            {app.soon ? (
              <span className="rounded-full border border-gold px-3 py-0.5 text-[13px] font-bold text-gold">قريبًا</span>
            ) : null}
          </div>
          <p className="text-[15px] font-medium leading-[1.6] text-ink-muted sm:text-[18px]">{app.line}</p>
        </div>
      </div>
      <p className="max-w-[640px] text-[16px] leading-[1.9] text-ink sm:text-[18px]">{app.about}</p>
    </div>
  );
}

/** One app: its head, where to get it, its store screenshots, and its in-app tour. */
function AppSection({ app }: { app: FamilyApp }) {
  return (
    <section id={app.id} aria-labelledby={`${app.id}-name`} className="flex scroll-mt-24 flex-col gap-8 border-t border-border pt-12 sm:gap-10 sm:pt-16">
      <div className="flex flex-col gap-6 sm:gap-7">
        <AppHead app={app} />
        {app.soon ? (
          <p className="w-fit max-w-full rounded-full border border-dashed border-border-strong px-5 py-2.5 text-[14px] leading-[1.7] text-ink-muted sm:text-[15px]">
            قيد التجربة، ويُتاح للجميع قريبًا بإذن الله.
          </p>
        ) : (
          <StoreButtons app={app.name} links={app.links} />
        )}
      </div>
      <ShotStrip shots={app.store} kind="store" label={`صور ${app.name}`} />
      {app.tour.length > 0 ? (
        <ShotStrip shots={app.tour} kind="tour" label={`جولة في ${app.name}`} title="جولة في التطبيق" />
      ) : null}
    </section>
  );
}

/** The family's apps, for whoever scans the code on the mosque's screen or comes from the site. */
export default function Page() {
  const breadcrumb = breadcrumbTrail([
    { name: 'الرئيسية', url: `${SITE.url}/` },
    { name: 'تطبيقاتنا', url: `${SITE.url}/apps` },
  ]);
  const family = [
    ...FAMILY_APPS.map((app) => ({ id: app.id, name: app.name, line: app.line, icon: app.icon, soon: app.soon })),
    { id: MOSQUE_TV.id, name: MOSQUE_TV.name, line: MOSQUE_TV.line, icon: null, soon: false },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-12 overflow-x-clip px-4 pb-20 pt-6 text-foreground sm:gap-16 sm:px-6 sm:pt-10">
      <PlatformHint />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, '\\u003c') }}
      />

      <section
        data-header-tone="dark"
        className="relative isolate flex flex-col gap-8 overflow-hidden rounded-[28px] bg-hero p-6 text-on-hero sm:rounded-[36px] sm:p-10 lg:p-12"
      >
        <CardMark />
        <div className="flex flex-col gap-3">
          <p className="text-[14px] font-bold text-hero-gold">تطبيقات ذكر</p>
          <h1 className="font-display text-[36px] font-black leading-[1.2] sm:text-[56px]">تطبيقاتنا</h1>
          <p className="max-w-[760px] text-[17px] leading-[1.85] text-on-hero/75 sm:text-[19px]">
            مواقيت الصلاة والأذكار، والمصحف كما طُبع، على الهاتف واللوحي والحاسوب وشاشة المسجد.
          </p>
        </div>
        <nav aria-label="التطبيقات" className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          {family.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="group flex items-center gap-3 rounded-[20px] border border-on-hero/10 bg-on-hero/[0.05] p-2.5 transition-colors hover:border-on-hero/30 hover:bg-on-hero/[0.08] sm:gap-4 sm:rounded-[22px] sm:p-4"
            >
              {item.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.icon}
                  alt=""
                  width={64}
                  height={64}
                  className="h-11 w-11 shrink-0 rounded-[12px] transition-transform duration-300 group-hover:scale-105 sm:h-16 sm:w-16 sm:rounded-[18px]"
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-on-hero/10 text-hero-gold transition-transform duration-300 group-hover:scale-105 sm:h-16 sm:w-16 sm:rounded-[18px]">
                  <IoTvOutline className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                </span>
              )}
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[14px] font-bold leading-[1.4] sm:text-[17px]">
                  {item.name}
                  {item.soon ? <span className="block text-[12px] font-bold text-hero-gold sm:ms-2 sm:inline">قريبًا</span> : null}
                </span>
                <span className="hidden text-[13px] leading-[1.5] text-on-hero/55 sm:block">{item.line}</span>
              </span>
            </a>
          ))}
        </nav>
      </section>

      <div className="flex flex-col gap-12 sm:gap-16">
        {FAMILY_APPS.map((app) => (
          <AppSection key={app.id} app={app} />
        ))}
      </div>

      <section
        id={MOSQUE_TV.id}
        aria-labelledby="tv-name"
        data-header-tone="dark"
        className="relative isolate flex scroll-mt-24 flex-col gap-8 overflow-hidden rounded-[28px] bg-hero p-6 text-on-hero sm:rounded-[36px] sm:p-10 lg:p-12"
      >
        <div className="flex flex-col gap-6 sm:gap-7">
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4 sm:gap-5">
              <span className="flex h-[76px] w-[76px] shrink-0 items-center justify-center rounded-[24px] bg-on-hero/10 text-hero-gold sm:h-[104px] sm:w-[104px] sm:rounded-[28px]">
                <IoTvOutline className="h-9 w-9 sm:h-12 sm:w-12" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col gap-1.5">
                <h2 id="tv-name" className="font-display text-[30px] font-black leading-[1.25] sm:text-[44px]">
                  {MOSQUE_TV.name}
                </h2>
                <p className="text-[15px] font-medium leading-[1.6] text-on-hero/60 sm:text-[18px]">{MOSQUE_TV.line}</p>
              </div>
            </div>
            <p className="max-w-[640px] text-[16px] leading-[1.9] text-on-hero/85 sm:text-[18px]">{MOSQUE_TV.about}</p>
          </div>
          <StoreButtons app={`${MOSQUE_TV.name}، أذان وأذكار`} links={MOSQUE_TV.links} tone="hero" />
        </div>
        {MOSQUE_TV.shots.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4">
            {MOSQUE_TV.shots.map((shot) => (
              <li key={shot.src}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={shot.src}
                  srcSet={shot.srcSet}
                  sizes="(min-width: 640px) 50vw, 100vw"
                  alt={shot.alt}
                  width={shot.width}
                  height={shot.height}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full rounded-[16px] sm:rounded-[20px]"
                />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex aspect-[16/9] items-center justify-center rounded-[20px] border border-dashed border-on-hero/20 text-[15px] text-on-hero/50">
            صورة الشاشة قريبًا
          </div>
        )}
      </section>
    </div>
  );
}
