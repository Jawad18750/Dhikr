# The apps' API (v1, frozen 2026-11-23; app name in the path, 2026-11-23)

What the apps (أذان وأذكار, مصحف الجماهيرية, مصاحف ليبيا, and مُكث from the lineup on) read,
at one versioned address. Agreed between the site and the apps (`dhikr-app/packages/quran_audio`) and
approved by the owner on 2026-11-23.

Base: `https://dhikr.ly/api/v1/app/{app}/` (`{app}` = `adhan`, `quran`, `masahif` or `mukth`; optional)

## Rules

1. **Open.** No key and no account. The app names itself as the first path segment:
   `/api/v1/app/adhan/…`, `/api/v1/app/quran/…`, `/api/v1/app/masahif/…` or
   `/api/v1/app/mukth/…` (counted since 2026-12-07), so
   Cloudflare's analytics count each app (they cannot read query strings, so `?app=` is
   accepted but not counted). Without a name, or with an unknown one, every resource still
   answers 200. Nothing is ever gated: a shipped app can't be fixed after a 401.
2. **Cached.** One URL per resource, `Cache-Control: public` with a max age, served from
   Cloudflare's edge (a cache rule on `/api/v1/app/*`). Nothing is logged per request.
   Counts are totals per app and path from the CDN, nothing per device, so the apps'
   "Data Not Collected" answer stands. Every answer carries an `ETag`; a request with a
   matching `If-None-Match` gets a `304` with no body (added 2026-12-07).
3. **Same meaning as the old files.** Every resource except the catalogue is the old file,
   passed through byte for byte. The catalogue is the v3 envelope with additions only.
4. **Frozen.** After today only additive changes: new keys, new optional fields, new
   paths. No field is renamed, retyped or removed. Old parsers ignore unknown keys.
5. **The old addresses answer forever.** `quran-audio.abdeljawad.com/api/v3/*`,
   `/timings/*`, `/tafsir/timings/*` and `qalun-timing.abdeljawad.com/timing-data-nemo/*`
   stay up for installs that never update. `build_catalog.py` stays the one writer, so
   every reciter edit reaches old and new apps alike.

## Resources

| Path | Mirrors | Max age |
|---|---|---|
| `catalogue` | `quran-audio…/api/v3/reciters`, with the additions below | 5 min |
| `lineup` | `quran-audio…/api/v3/lineup.json` (added 2026-12-07; see [Lineup](#lineup)) | 5 min |
| `prayer-data` | `quran-audio…/api/v3/prayer/manifest.json` (added 2026-12-08; see [Prayer data](#prayer-data)) | 5 min |
| `prayer-data/pack-{N}.json.br` | `quran-audio…/api/v3/prayer/pack-{N}.json.br` | immutable, 1 year |
| `timings/index` | `quran-audio…/timings/index.json` | 5 min |
| `timings/{slug}/ayahs` | `quran-audio…/timings/{slug}/ayahs.json` | 1 h |
| `timings/{slug}/{NNN}` | `quran-audio…/timings/{slug}/{NNN}.json` | 1 h |
| `word-timings/{slug}/{NNN}` | `qalun-timing…/timing-data-nemo/{slug}/{NNN}.json` | 1 h |
| `tafsir` | `quran-audio…/api/v3/tafsir` | 1 h |
| `tafsir/timings/mukhtasar/{voice}/{NNN}` | `quran-audio…/tafsir/timings/mukhtasar/{voice}/{NNN}.json` | 1 h |

`{NNN}` is the surah, three digits (`001`–`114`); `001.json` is accepted too. `{slug}` is
`[a-z0-9_]+`. Every response may be up to a day older while the edge refreshes it
(`stale-while-revalidate`). A path outside this table answers 404.

## Catalogue

The v3 envelope, unchanged:

- `reciters[]`: `id` (int), `name` (Arabic), `moshaf[]`; also `letter`, `date`
- `moshaf`:
  - `id` (int), `name`
  - `server`: the audio base URL; a surah is `server + NNN.mp3`
  - `surah_list`: `"1,2,…"`
  - `slug`: the recitation id and the on-device cache folder; never changes
  - `image`
  - `timing_surahs`: `"1,2,…"`
  - `surah_audio`: `"<surah>:<bytes>:<hash>,…"`
  - also, as in v3: `surah_total`, `rewaya_id`, `moshaf_type`, `source`, and
    `alt_source_surahs` where a recitation has one
- `ranking`: `popular[id]`, `new[{id, until}]`, `hidden[id]`
- `portraits`: `{recitation id: url | null}`
- `hidden_surahs` (added 2026-11-23): `{recitation id: [surah, …]}`: surahs not offered for
  that recitation (not listed, played or downloaded), e.g. a wrong file at the source. A top-level
  key, because the owner's panel rewrites `ranking` whole.

Additions (optional; absent or null means unknown):

- On each reciter, `names`: `{ ar, latn, cyrl, beng }`. The name in Arabic, Latin,
  Cyrillic and Bengali script. Arabic, Urdu and Persian interfaces use `ar`; Russian uses
  `cyrl`; Bengali uses `beng`; every other language uses `latn`. `name` stays the Arabic.
- On each moshaf:
  - `timing_revision`: the revision string from `timings/index`, e.g.
    `"1/2026-10-19T11:47:13Z"`. Refetch that recitation's timings when it changes.
  - `timings_url`: `https://dhikr.ly/api/v1/app/{app}/timings/{slug}/`. Add `NNN` or
    `ayahs`. It carries the app name the catalogue was fetched with.
  - `word_timings_url`: `https://dhikr.ly/api/v1/app/{app}/word-timings/{slug}/`. Add `NNN`.

Audio files stay where `server` points.

## Lineup

Added 2026-12-07 (additive). Which reciters each app offers and how: the owner's panel
(«القرّاء») is its only writer, and every publish raises `version`. Same bytes for every
`{app}`; the name in the path is only for counting. Answers `404` until the first lineup is
published, which an app reads as "keep what you have" (its bundled copy, or `ranking`).

```json
{
  "schema": 1,
  "version": 58,
  "published": "2026-12-10T09:00:00Z",
  "aliases": { "husary": "husary_qaloon", "r74": "hudhaifi_qaloon" },
  "withdrawn": {
    "yousef_alfanadi": { "reason": "التسجيل يخلط رواية قالون بغيرها", "instead": "husary_qaloon" }
  },
  "apps": {
    "quran": {
      "featured": ["husary_qaloon", "hudhaifi_qaloon", "abdulhamid_algriw"],
      "state": { "mp3quran_279_291": "hidden" },
      "unlisted": "available",
      "new": [{ "id": "fawzi_albarni", "until": "2027-01-31" }],
      "defaults": { "reciter": "husary_qaloon", "bar": "husary_qaloon" }
    },
    "masahif": { "…": "…" },
    "adhan": { "…": "…" },
    "mukth": { "…": "…" }
  }
}
```

- `schema` (int): `1`. A reader that does not know a higher schema keeps what it has.
- `version` (int, from 1): raised by every publish. **Never go backwards:** a lineup with a
  lower `version` than the one already on the device is ignored.
- `published` (ISO 8601, UTC).
- `aliases` (`{old id: id}`): ids an app stored before (مُكث's own ids, old mp3quran
  catalogue ids) and the recitation id they now mean. Read every id through it once.
- `withdrawn` (`{id: {reason, instead}}`): pulled for everyone, in every app. `reason` is
  Arabic, shown to whoever downloaded the reciter; `instead` is the id a user who had chosen
  him moves to (else the app's `defaults.reciter`).
- `apps.{app}`: one section per app, `adhan`, `quran`, `masahif`, `mukth`, and `web` for
  this site's own reciter list. A missing section means: no lineup for that app, keep
  today's behaviour (`ranking`).
  - `featured` (`[id]`): in the main tab, in this order, for anyone who has not changed it.
    Ids the catalogue does not have are skipped. An empty list (never published, but read
    defensively) falls back to the first 12 of the catalogue's order.
  - `state` (`{id: "available" | "hidden" | "withdrawn"}`): the exceptions only. Any other
    string reads as `available`.
  - `unlisted` (`"available"`): the state of any catalogue reciter the section does not name
    (a reciter added to the server later lands here, never in `featured`).
  - `new` (`[{id, until: "YYYY-MM-DD"}]`): badged «جديد» while the device's date is not
    after `until`, whatever the reciter's place.
  - `defaults.reciter`: a new install's reciter. `defaults.bar`: the reciter the reader's
    player bar starts with when nothing is chosen yet. Both are featured reciters with all
    114 surahs.

The four states:

| State | Main tab | «المزيد من القراء» | Someone who already chose or downloaded him |
|---|---|---|---|
| `featured` | yes, in order | no | keeps him |
| `available` | no | yes | keeps him in their tab |
| `hidden` | no | no | keeps him: selected, downloaded, in a playlist |
| `withdrawn` | no | no | playback stops; files stay until the user deletes them; selection moves to `instead` |

On the site (`web`) there is no «المزيد من القراء»: `featured` and `available` both mean
listed, the featured ones first in their order, the rest after; `hidden` and `withdrawn`
are left out as in the apps.

Labels («كلمة بكلمة», «آية بآية», «غير مكتمل») are never in the lineup: an app computes them
from the catalogue and `timings/index`.

Builds before the lineup keep reading `ranking` in the catalogue. The panel writes it on
every publish, derived from the lineup: `popular` is the `quran` app's `featured` then every
other reciter still visible; `hidden` is `withdrawn` plus whatever is hidden or withdrawn in
`adhan`, `quran` and `masahif` alike; `new` is the `quran` app's. A choice made for one app
only therefore reaches new builds alone.

## Prayer data

Libya's prayer pack (cities, 366-day tables, the first-Fajr rules), published by the owner's
panel («مواقيت الصلاة») and read by أذان وأذكار, مصحف الجماهيرية and مصاحف ليبيا. The format and
the checks are `dhikr-app/packages/prayer_data/SCHEMA.md` in the apps' repository.

- `prayer-data` is a signed envelope `{"manifest": "<JSON as a string>", "key": "k1", "sig":
  "<base64 Ed25519>"}`, passed through byte for byte. The apps verify the signature with the
  public key they carry before reading anything in it.
- The manifest's `url` is `prayer-data/pack-{N}.json.br`, relative to the manifest's address,
  so it resolves to this site. The pack is served as Brotli bytes with
  `Content-Type: application/octet-stream` and no `Content-Encoding`; the apps unpack it and
  check the plain JSON's `sha256` and `size` against the manifest. A version's pack never
  changes, so it is `immutable`. `{N}` is the version, digits only.
- Before the first publish both answer 404, which the apps read as "keep the bundled pack".

## Not the apps' API

`https://dhikr.ly/api/v1/{reciters,timings,word-timings}` is the developers' API: a
personal key, per-account logging, its own shapes (see dhikr.ly/developers). The apps
don't use it.
