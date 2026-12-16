'use strict';
/**
 * Hijri (Islamic) calendar helpers for DailyFlow.
 * Uses the platform Intl islamic calendar; dates are plain YYYY-MM-DD
 * (Gregorian/Shamsi) strings evaluated at UTC noon so the result never
 * shifts with the server timezone. The user's "today" is resolved in
 * Asia/Karachi by helpers.nowParts before it reaches here.
 * Note: computed Hijri dates can differ by ±1 day in Pakistan depending
 * on moon sighting — the UI says so.
 */

const HIJRI_MONTHS = {
  en: ['Muharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Jumada al-Awwal', 'Jumada al-Thani',
    'Rajab', "Sha'ban", 'Ramadan', 'Shawwal', 'Dhul-Qa\'dah', 'Dhul-Hijjah'],
  ur: ['محرم', 'صفر', 'ربیع الاول', 'ربیع الثانی', 'جمادی الاول', 'جمادی الثانی',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذوالقعدہ', 'ذوالحجہ'],
};

/* Important Islamic dates: Hijri month/day -> i18n key */
const ISLAMIC_EVENTS = [
  { month: 1, day: 1, key: 'ev_islamic_new_year' },
  { month: 1, day: 10, key: 'ev_ashura' },
  { month: 3, day: 12, key: 'ev_mawlid' },
  { month: 7, day: 27, key: 'ev_miraj' },
  { month: 8, day: 15, key: 'ev_shab_e_barat' },
  { month: 9, day: 1, key: 'ev_ramadan_begins' },
  { month: 9, day: 27, key: 'ev_laylat_al_qadr' },
  { month: 10, day: 1, key: 'ev_eid_al_fitr' },
  { month: 12, day: 9, key: 'ev_arafah' },
  { month: 12, day: 10, key: 'ev_eid_al_adha' },
];

const dtf = new Intl.DateTimeFormat('en-u-ca-islamic', {
  timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric',
});

function parseYmd(s) { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d, 12)); }
function toYmd(dt) { return dt.toISOString().slice(0, 10); }
function addDays(ymd, n) { const dt = parseYmd(ymd); dt.setUTCDate(dt.getUTCDate() + n); return toYmd(dt); }
function diffDays(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 86400000); }

/** { day, month, year } in Hijri for a Gregorian YYYY-MM-DD string. */
function hijriParts(ymd) {
  const parts = dtf.formatToParts(parseYmd(ymd));
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  return { day: get('day'), month: get('month'), year: get('year') };
}

function hijriMonthName(month, lang = 'en') {
  return (HIJRI_MONTHS[lang] || HIJRI_MONTHS.en)[month - 1] || '';
}

/** e.g. "7 Rajab 1448 AH" / Urdu: "۷ رجب ۱۴۴۸ ہجری" */
function formatHijri(ymd, lang = 'en') {
  if (!ymd) return '';
  const h = hijriParts(ymd);
  if (lang === 'ur') {
    const urNum = (n) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
    return `${urNum(h.day)} ${hijriMonthName(h.month, 'ur')} ${urNum(h.year)} ہجری`;
  }
  return `${h.day} ${hijriMonthName(h.month, 'en')} ${h.year} AH`;
}

/** i18n keys of important events falling on this Gregorian date. */
function eventsFor(ymd) {
  const h = hijriParts(ymd);
  return ISLAMIC_EVENTS.filter((e) => e.month === h.month && e.day === h.day).map((e) => e.key);
}

function isRamadan(ymd) { return hijriParts(ymd).month === 9; }

/** First Gregorian date of the Hijri month containing ymd. */
function hijriMonthStart(ymd) {
  const h = hijriParts(ymd);
  return addDays(ymd, -(h.day - 1));
}

/** Anchor date (1st) of the Hijri month n months away from ymd's month. */
function shiftHijriMonth(ymd, n) {
  let start = hijriMonthStart(ymd);
  if (n > 0) { for (let i = 0; i < n; i++) start = hijriMonthStart(addDays(start, 32)); }
  if (n < 0) { for (let i = 0; i < -n; i++) start = hijriMonthStart(addDays(start, -1)); }
  return start;
}

/** Next `count` important events on/after fromYmd, with countdown days. */
function upcomingEvents(fromYmd, count = 8) {
  const out = [];
  for (let i = 0; i < 400 && out.length < count; i++) {
    const ymd = addDays(fromYmd, i);
    for (const key of eventsFor(ymd)) out.push({ key, date: ymd, hijri: hijriParts(ymd), inDays: i });
  }
  return out;
}

module.exports = {
  HIJRI_MONTHS, ISLAMIC_EVENTS,
  hijriParts, hijriMonthName, formatHijri, eventsFor, isRamadan,
  hijriMonthStart, shiftHijriMonth, upcomingEvents, addDays, diffDays,
};
