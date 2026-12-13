/**
 * The family's apps, for the /apps page: in the order the page shows them, with every
 * place each one can be had. The links are the ones the apps carry themselves
 * (dhikr-app lib/features/family_apps/family_apps.dart). An app still in testing has no
 * links at all: it shows as «قريبًا» until it is published.
 *
 * Pictures: each app's own store screenshots (iPhone, Arabic) and the screens of its
 * in-app tour, as webp at 1x and 2x under public/apps/family/<app>/.
 */

export type Store = 'appStore' | 'macAppStore' | 'googlePlay' | 'windows' | 'web' | 'androidTv' | 'tvBox';

/** The device a visitor holds, as the page reads it from the browser. */
export type Platform = 'ios' | 'mac' | 'android' | 'windows';

export type StoreLink = { store: Store; href: string };

/** One picture: `src` is the 2x file, `srcSet` both widths. */
export type Shot = { src: string; srcSet: string; width: number; height: number; alt: string };

export type FamilyApp = {
  id: string;
  name: string;
  /** One line under the name. */
  line: string;
  /** A sentence or two on what it is. */
  about: string;
  icon: string;
  /** The store screenshots, captions drawn in. */
  store: Shot[];
  /** The in-app tour's screens. */
  tour: Shot[];
  links: StoreLink[];
  soon?: boolean;
};

/** A store screenshot (1320 by 2868 at the source), at 320 and 640 px wide. */
const storeShot = (app: string, name: string, alt: string): Shot => ({
  src: `/apps/family/${app}/store-${name}-640.webp`,
  srcSet: `/apps/family/${app}/store-${name}-320.webp 320w, /apps/family/${app}/store-${name}-640.webp 640w`,
  width: 640,
  height: 1391,
  alt,
});

/** A tour screen (1080 by 1920 at the source), at 240 and 480 px wide. */
const tourShot = (app: string, name: string, alt: string): Shot => ({
  src: `/apps/family/${app}/tour-${name}-480.webp`,
  srcSet: `/apps/family/${app}/tour-${name}-240.webp 240w, /apps/family/${app}/tour-${name}-480.webp 480w`,
  width: 480,
  height: 853,
  alt,
});

export const FAMILY_APPS: readonly FamilyApp[] = [
  {
    id: 'adhan',
    name: 'أذان وأذكار',
    line: 'مواقيت الصلاة والأذان، والأذكار والقرآن',
    about:
      'مواقيت الصلاة والأذان في وقته، والأذكار والأدعية، والمصحف مع التلاوة، في تطبيق واحد يعمل معظمه دون اتصال.',
    icon: '/apps/family/adhan.webp',
    store: [
      storeShot('adhan', '01_prayer', 'مواقيت الصلاة والأذان'),
      storeShot('adhan', '02_adhkar', 'الأذكار'),
      storeShot('adhan', '03_reader', 'قارئ الأذكار'),
      storeShot('adhan', '04_mushaf', 'المصحف'),
      storeShot('adhan', '05_month', 'مواقيت الشهر'),
      storeShot('adhan', '06_library', 'المكتبة'),
      storeShot('adhan', '07_tasbih', 'المسبحة'),
      storeShot('adhan', '08_qibla', 'القبلة'),
      storeShot('adhan', '09_night_dark', 'المظهر الداكن'),
    ],
    tour: [
      tourShot('adhan', '00_home', 'الصفحة الرئيسية'),
      tourShot('adhan', '02_quran_tray', 'المصحف والتلاوة'),
      tourShot('adhan', '03_adhkar', 'الأذكار'),
      tourShot('adhan', '06_location', 'مدينتك'),
      tourShot('adhan', '07_notifications', 'التنبيهات'),
      tourShot('adhan', '08_alarm', 'منبّه الصلاة'),
    ],
    links: [
      { store: 'appStore', href: 'https://apps.apple.com/app/id6765949847' },
      { store: 'googlePlay', href: 'https://play.google.com/store/apps/details?id=com.firstelite.dhikr' },
      { store: 'macAppStore', href: 'https://apps.apple.com/app/id6765949847' },
      { store: 'windows', href: 'https://quran.abdeljawad.com/download/AdhanWaAdhkar-Setup.exe' },
    ],
  },
  {
    id: 'quran',
    name: 'مصحف الجماهيرية',
    line: 'المصحف للقراءة والاستماع والحفظ والدراسة',
    about:
      'مصحف الجماهيرية برواية قالون عن نافع كما طُبع، بصفحاته وزخارفه، مع التلاوة والتفسير ومعاني الكلمات.',
    icon: '/apps/family/quran.webp',
    store: [
      storeShot('quran', '01_read', 'القراءة والاستماع'),
      storeShot('quran', '02_page', 'الصفحة كما طُبعت'),
      storeShot('quran', '03_study', 'التفسير ومعاني الكلمات'),
      storeShot('quran', '04_index', 'الفهرس'),
      storeShot('quran', '05_listen', 'الاستماع'),
      storeShot('quran', '06_khatma', 'الختمة'),
      storeShot('quran', '07_night_dark', 'المظهر الداكن'),
    ],
    tour: [
      tourShot('quran', '01_mushaf', 'المصحف'),
      tourShot('quran', '02_ayah_actions', 'أدوات الآية'),
      tourShot('quran', '03_study_tools', 'أدوات الدراسة'),
      tourShot('quran', '06_settings', 'الإعدادات'),
    ],
    links: [
      { store: 'appStore', href: 'https://apps.apple.com/app/id6770055492' },
      {
        store: 'googlePlay',
        href: 'https://play.google.com/store/apps/details?id=com.firstelite.jamahiriyaquran',
      },
      { store: 'macAppStore', href: 'https://apps.apple.com/app/id6770055492' },
      { store: 'windows', href: 'https://quran.abdeljawad.com/download/JamahiriyaQuran-Setup.exe' },
      { store: 'web', href: 'https://mushaf.dhikr.ly' },
    ],
  },
  {
    id: 'masahif',
    name: 'مصاحف ليبيا',
    line: 'المصاحف الليبية في تطبيق واحد',
    about:
      'المصاحف الليبية برواية قالون عن نافع، كلٌّ بخطّه ورسمه كما طُبع، للقراءة والاستماع والحفظ والدراسة.',
    icon: '/apps/family/masahif.webp',
    store: [
      storeShot('masahif', '01_shelf', 'مكتبة المصاحف'),
      storeShot('masahif', '02_editions', 'المصاحف'),
      storeShot('masahif', '03_switch', 'التنقل بين المصاحف'),
      storeShot('masahif', '04_download', 'تنزيل مصحف'),
      storeShot('masahif', '05_reader', 'القراءة'),
      storeShot('masahif', '06_index', 'الفهرس'),
    ],
    tour: [],
    links: [],
    soon: true,
  },
];

/**
 * أذان وأذكار on the mosque's screen: the same Play listing installs on Android TV, and
 * TV boxes without Play take the APK directly.
 */
export const MOSQUE_TV = {
  id: 'tv',
  name: 'شاشة المسجد',
  line: 'أذان وأذكار على شاشة التلفاز',
  about:
    'مواقيت الصلاة والإقامة والأذكار على شاشة المسجد، تُضبط من الهاتف بمسح رمز يظهر على الشاشة.',
  shots: [
    {
      src: '/apps/family/tv-times.webp',
      srcSet: '/apps/family/tv-times.webp 1280w',
      width: 1280,
      height: 720,
      alt: 'مواقيت اليوم والوقت الباقي على الأذان على شاشة المسجد',
    },
    {
      src: '/apps/family/tv-iqama.webp',
      srcSet: '/apps/family/tv-iqama.webp 1280w',
      width: 1280,
      height: 720,
      alt: 'العدّ إلى إقامة صلاة الفجر على شاشة المسجد',
    },
  ] as Shot[],
  links: [
    { store: 'androidTv', href: 'https://play.google.com/store/apps/details?id=com.firstelite.dhikr' },
    { store: 'tvBox', href: 'https://quran.abdeljawad.com/download/tv.apk' },
  ] as StoreLink[],
};
