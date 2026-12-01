// Prayer time calculation (astronomical formulas from PrayTimes.org, reduced to what the app needs).
// Works fully offline from latitude/longitude; the time zone (with summer time) comes from the device.

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const dsin = (d) => Math.sin(rad(d));
const dcos = (d) => Math.cos(rad(d));
const dtan = (d) => Math.tan(rad(d));
const darcsin = (x) => deg(Math.asin(x));
const darccos = (x) => deg(Math.acos(Math.max(-1, Math.min(1, x))));
const darctan2 = (y, x) => deg(Math.atan2(y, x));
const darccot = (x) => deg(Math.atan(1 / x));
const fix = (a, b) => { a -= b * Math.floor(a / b); return a < 0 ? a + b : a; };
const fixAngle = (a) => fix(a, 360);
const fixHour = (a) => fix(a, 24);

export const METHODS = {
  egypt: { name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5 },
  makkah: { name: 'أم القرى (مكة المكرمة)', fajr: 18.5, ishaMin: 90 },
  mwl: { name: 'رابطة العالم الإسلامي', fajr: 18, isha: 17 },
  karachi: { name: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18, isha: 18 },
  isna: { name: 'أمريكا الشمالية (ISNA)', fajr: 15, isha: 15 },
};

function julian(year, month, day) {
  if (month <= 2) { year -= 1; month += 12; }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + B - 1524.5;
}

function sunPosition(jd) {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * dsin(g) + 0.020 * dsin(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = darctan2(dcos(e) * dsin(L), dcos(L)) / 15;
  const eqt = q / 15 - fixHour(RA);
  const decl = darcsin(dsin(e) * dsin(L));
  return { decl, eqt };
}

/**
 * Prayer times for one calendar day.
 * @param {Date} date  any moment on the wanted local day
 * @param {{lat:number,lng:number}} loc
 * @param {{method?:string, asr?:'shafii'|'hanafi', offsets?:Object<string,number>}} opts
 * @returns {{fajr:Date,sunrise:Date,dhuhr:Date,asr:Date,maghrib:Date,isha:Date}}
 */
export function prayerTimes(date, loc, opts = {}) {
  const m = METHODS[opts.method] || METHODS.egypt;
  const y = date.getFullYear(), mo = date.getMonth(), d = date.getDate();
  const tz = -new Date(y, mo, d, 12).getTimezoneOffset() / 60;
  const { lat, lng } = loc;
  const jDate = julian(y, mo + 1, d) - lng / (15 * 24);

  const midDay = (t) => fixHour(12 - sunPosition(jDate + t).eqt);
  const sunAngleTime = (angle, t, ccw) => {
    const decl = sunPosition(jDate + t).decl;
    const noon = midDay(t);
    const T = darccos((-dsin(angle) - dsin(decl) * dsin(lat)) / (dcos(decl) * dcos(lat))) / 15;
    return noon + (ccw ? -T : T);
  };
  const asrTime = (factor, t) => {
    const decl = sunPosition(jDate + t).decl;
    const angle = -darccot(factor + dtan(Math.abs(lat - decl)));
    return sunAngleTime(angle, t);
  };

  // Two passes: the first estimate feeds the sun position used for the second.
  let t = { fajr: 5, sunrise: 6, dhuhr: 12, asr: 13, sunset: 18, isha: 18 };
  for (let i = 0; i < 2; i++) {
    const p = {}; for (const k in t) p[k] = t[k] / 24;
    t = {
      fajr: sunAngleTime(m.fajr, p.fajr, true),
      sunrise: sunAngleTime(0.833, p.sunrise, true),
      dhuhr: midDay(p.dhuhr),
      asr: asrTime(opts.asr === 'hanafi' ? 2 : 1, p.asr),
      sunset: sunAngleTime(0.833, p.sunset),
      isha: m.ishaMin ? 0 : sunAngleTime(m.isha, p.isha),
    };
  }
  const adj = tz - lng / 15;
  for (const k in t) t[k] += adj;
  if (m.ishaMin) t.isha = t.sunset + m.ishaMin / 60;

  const off = opts.offsets || {};
  const toDate = (h, key) => {
    const mins = Math.round(h * 60) + (Number(off[key]) || 0);
    return new Date(y, mo, d, 0, mins, 0, 0);
  };
  return {
    fajr: toDate(t.fajr, 'fajr'),
    sunrise: toDate(t.sunrise, 'sunrise'),
    dhuhr: toDate(t.dhuhr, 'dhuhr'),
    asr: toDate(t.asr, 'asr'),
    maghrib: toDate(t.sunset, 'maghrib'),
    isha: toDate(t.isha, 'isha'),
  };
}

export const CITIES = [
  { id: 'cairo', name: 'القاهرة', lat: 30.0444, lng: 31.2357 },
  { id: 'giza', name: 'الجيزة', lat: 30.0131, lng: 31.2089 },
  { id: 'alex', name: 'الإسكندرية', lat: 31.2001, lng: 29.9187 },
  { id: 'qalyubia', name: 'بنها (القليوبية)', lat: 30.4659, lng: 31.1848 },
  { id: 'tanta', name: 'طنطا (الغربية)', lat: 30.7865, lng: 31.0004 },
  { id: 'mansoura', name: 'المنصورة (الدقهلية)', lat: 31.0409, lng: 31.3785 },
  { id: 'zagazig', name: 'الزقازيق (الشرقية)', lat: 30.5877, lng: 31.502 },
  { id: 'shebin', name: 'شبين الكوم (المنوفية)', lat: 30.5594, lng: 31.0115 },
  { id: 'damanhour', name: 'دمنهور (البحيرة)', lat: 31.0341, lng: 30.4682 },
  { id: 'kafr', name: 'كفر الشيخ', lat: 31.1107, lng: 30.9388 },
  { id: 'damietta', name: 'دمياط', lat: 31.4165, lng: 31.8133 },
  { id: 'portsaid', name: 'بورسعيد', lat: 31.2653, lng: 32.3019 },
  { id: 'ismailia', name: 'الإسماعيلية', lat: 30.5965, lng: 32.2715 },
  { id: 'suez', name: 'السويس', lat: 29.9668, lng: 32.5498 },
  { id: 'fayoum', name: 'الفيوم', lat: 29.3084, lng: 30.8428 },
  { id: 'benisuef', name: 'بني سويف', lat: 29.0661, lng: 31.0994 },
  { id: 'minya', name: 'المنيا', lat: 28.1099, lng: 30.7503 },
  { id: 'assiut', name: 'أسيوط', lat: 27.1783, lng: 31.1859 },
  { id: 'sohag', name: 'سوهاج', lat: 26.5591, lng: 31.6957 },
  { id: 'qena', name: 'قنا', lat: 26.1551, lng: 32.716 },
  { id: 'luxor', name: 'الأقصر', lat: 25.6872, lng: 32.6396 },
  { id: 'aswan', name: 'أسوان', lat: 24.0889, lng: 32.8998 },
  { id: 'hurghada', name: 'الغردقة', lat: 27.2579, lng: 33.8116 },
  { id: 'sharm', name: 'شرم الشيخ', lat: 27.9158, lng: 34.33 },
  { id: 'arish', name: 'العريش', lat: 31.1316, lng: 33.7984 },
  { id: 'marsa', name: 'مرسى مطروح', lat: 31.3543, lng: 27.2373 },
  { id: 'kharga', name: 'الخارجة (الوادي الجديد)', lat: 25.4390, lng: 30.5586 },
  { id: 'makkah', name: 'مكة المكرمة', lat: 21.3891, lng: 39.8579 },
  { id: 'madinah', name: 'المدينة المنورة', lat: 24.5247, lng: 39.5692 },
  { id: 'riyadh', name: 'الرياض', lat: 24.7136, lng: 46.6753 },
  { id: 'jeddah', name: 'جدة', lat: 21.4858, lng: 39.1925 },
  { id: 'dubai', name: 'دبي', lat: 25.2048, lng: 55.2708 },
  { id: 'kuwait', name: 'الكويت', lat: 29.3759, lng: 47.9774 },
  { id: 'doha', name: 'الدوحة', lat: 25.2854, lng: 51.531 },
  { id: 'amman', name: 'عمّان', lat: 31.9454, lng: 35.9284 },
];
