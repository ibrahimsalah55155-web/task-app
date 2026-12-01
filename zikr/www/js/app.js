import { prayerTimes, METHODS, CITIES } from './praytimes.js';
import { ADHKAR } from './adhkar.js';
import { APP_VERSION, REPO, RELEASE_TAG, APK_URL } from './version.js';

// ============================================================ data
const STORE_KEY = 'zikr.data';
const DEFAULT_SETTINGS = {
  city: 'cairo', method: 'egypt', asr: 'shafii',
  offsets: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 },
  notifyPrayers: true, adhanSound: 'full', notifyBefore: 0, notifyAdhkar: true, notifyQiyam: false,
  theme: 'auto',
};

function loadStore() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (_) {}
  s.days = s.days || {};
  s.adhkar = s.adhkar || {};
  s.settings = { ...DEFAULT_SETTINGS, ...(s.settings || {}) };
  s.settings.offsets = { ...DEFAULT_SETTINGS.offsets, ...(s.settings.offsets || {}) };
  return s;
}
const store = loadStore();
const isFirstRun = !store.firstUse;
if (!store.firstUse) store.firstUse = dkey(new Date());
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (_) {} }
save();

// What gets tracked every day.
const CAT = { fard: 'فرض', sunnah: 'سنة', nafl: 'نافلة', adhkar: 'ذكر' };
const GROUPS = [
  { id: 'fajr', name: 'الفجر', icon: 'dawn', time: 'fajr', items: [
    { id: 'fajr_sunnah', name: 'سنة الفجر', sub: 'ركعتان قبل الفرض', cat: 'sunnah' },
    { id: 'fajr', name: 'فرض الفجر', sub: 'ركعتان', cat: 'fard' },
  ] },
  { id: 'duha', name: 'الضحى', icon: 'sunSmall', time: 'duha', items: [
    { id: 'duha', name: 'صلاة الضحى', sub: 'ركعتان أو أكثر', cat: 'nafl' },
  ] },
  { id: 'dhuhr', name: 'الظهر', icon: 'sun', time: 'dhuhr', items: [
    { id: 'dhuhr_pre', name: 'السنة القبلية', sub: '٤ ركعات', cat: 'sunnah' },
    { id: 'dhuhr', name: 'فرض الظهر', sub: '٤ ركعات', cat: 'fard' },
    { id: 'dhuhr_post', name: 'السنة البعدية', sub: 'ركعتان', cat: 'sunnah' },
  ] },
  { id: 'asr', name: 'العصر', icon: 'sunLow', time: 'asr', items: [
    { id: 'asr_pre', name: 'سنة قبل العصر', sub: '٤ ركعات (مستحبة)', cat: 'nafl' },
    { id: 'asr', name: 'فرض العصر', sub: '٤ ركعات', cat: 'fard' },
  ] },
  { id: 'maghrib', name: 'المغرب', icon: 'sunset', time: 'maghrib', items: [
    { id: 'maghrib', name: 'فرض المغرب', sub: '٣ ركعات', cat: 'fard' },
    { id: 'maghrib_post', name: 'السنة البعدية', sub: 'ركعتان', cat: 'sunnah' },
  ] },
  { id: 'isha', name: 'العشاء', icon: 'moon', time: 'isha', items: [
    { id: 'isha', name: 'فرض العشاء', sub: '٤ ركعات', cat: 'fard' },
    { id: 'isha_post', name: 'السنة البعدية', sub: 'ركعتان', cat: 'sunnah' },
    { id: 'witr', name: 'الوتر', sub: 'ركعة أو أكثر', cat: 'nafl' },
  ] },
  { id: 'qiyam', name: 'قيام الليل', icon: 'stars', time: 'qiyam', items: [
    { id: 'qiyam', name: 'قيام الليل', sub: 'ولو ركعتين', cat: 'nafl' },
  ] },
  { id: 'adhkar', name: 'الأذكار', icon: 'beads', items: [
    { id: 'adhkar_morning', name: 'أذكار الصباح', sub: 'بعد الفجر', cat: 'adhkar' },
    { id: 'adhkar_evening', name: 'أذكار المساء', sub: 'بعد العصر', cat: 'adhkar' },
  ] },
];
const ITEMS = GROUPS.flatMap((g) => g.items.map((it) => ({ ...it, group: g.id })));
const PRAYER_NAMES = { fajr: 'الفجر', sunrise: 'الشروق', dhuhr: 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
const FIVE = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

// ============================================================ dates & formatting
function dkey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function fromKey(k) { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function todayKey() { return dkey(new Date()); }

const nf = new Intl.NumberFormat('ar-EG');
const num = (n) => nf.format(n);
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const fTime = new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit' });
const fWeekday = new Intl.DateTimeFormat('ar-EG', { weekday: 'long' });
const fWeekdayShort = new Intl.DateTimeFormat('ar-EG', { weekday: 'short' });
const fDate = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
const fDayMonth = new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' });
const fMonth = new Intl.DateTimeFormat('ar-EG', { month: 'long', year: 'numeric' });
let fHijri = null;
try { fHijri = new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (_) {}
const hijri = (d) => { try { return fHijri ? fHijri.format(d) : ''; } catch (_) { return ''; } };
const time = (d) => fTime.format(d);

function duration(ms) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60), mm = m % 60;
  if (!h) return `${num(mm)} دقيقة`;
  if (!mm) return `${num(h)} ساعة`;
  return `${num(h)} س و${num(mm)} د`;
}

// ============================================================ prayer times
function city() { return CITIES.find((c) => c.id === store.settings.city) || CITIES[0]; }
const timesCache = new Map();
function timesFor(date) {
  const k = dkey(date) + JSON.stringify([store.settings.city, store.settings.method, store.settings.asr, store.settings.offsets]);
  if (timesCache.has(k)) return timesCache.get(k);
  const s = store.settings;
  const t = prayerTimes(date, city(), { method: s.method, asr: s.asr, offsets: s.offsets });
  t.duha = new Date(t.sunrise.getTime() + 20 * 60000);
  const nextFajr = prayerTimes(addDays(date, 1), city(), { method: s.method, asr: s.asr, offsets: s.offsets }).fajr;
  t.qiyam = new Date(t.maghrib.getTime() + ((nextFajr - t.maghrib) * 2) / 3); // start of the last third of the night
  t.nextFajr = nextFajr;
  timesCache.set(k, t);
  return t;
}

function nextPrayer(now = new Date()) {
  const t = timesFor(now);
  for (const p of FIVE) if (t[p] > now) return { id: p, at: t[p] };
  return { id: 'fajr', at: t.nextFajr };
}
function currentPrayer(now = new Date()) {
  const t = timesFor(now);
  let cur = null;
  for (const p of FIVE) if (t[p] <= now) cur = p;
  return cur;
}

// ============================================================ day records
function day(k) { return store.days[k] || {}; }
function isDone(k, id) { return !!(store.days[k] && store.days[k][id]); }
function setDone(k, id, v) {
  const d = { ...(store.days[k] || {}) };
  if (v) d[id] = Date.now(); else delete d[id];
  if (Object.keys(d).length) store.days[k] = d; else delete store.days[k];
  if (v && k < store.firstUse) store.firstUse = k;
  save();
}
function dayProgress(k) { const d = day(k); return ITEMS.filter((i) => d[i.id]).length; }

// ============================================================ DOM helpers
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

const ICONS = {
  today: '<path d="M4 9h16M8 3v4m8-4v4"/><rect x="4" y="5" width="16" height="16" rx="4"/><path d="m9 15 2 2 4-4"/>',
  beads: '<circle cx="12" cy="5" r="2"/><circle cx="18" cy="9" r="2"/><circle cx="6" cy="9" r="2"/><circle cx="17" cy="16" r="2"/><circle cx="7" cy="16" r="2"/><path d="M12 18v3"/><circle cx="12" cy="19" r="0.6"/>',
  chart: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  dawn: '<path d="M3 18h18M6 14a6 6 0 0 1 12 0"/><path d="M12 3v3m-7.8 1.2 2 2m13.6-2-2 2"/><path d="M8 21h8"/>',
  sunSmall: '<circle cx="12" cy="13" r="3.5"/><path d="M12 5v2m6.4 1.6-1.4 1.4M5.6 8.6 7 10M3 20h18"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  sunLow: '<circle cx="15" cy="11" r="4"/><path d="M15 3v2m6 6h1.5M19.6 5.4l-1 1M3 19h18M7 15h4"/>',
  sunset: '<path d="M3 17h18M7 13a5 5 0 0 1 10 0"/><path d="M12 3v5m-3-2 3 3 3-3M8 21h8"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  stars: '<path d="M18 15.5A7 7 0 1 1 8.5 6a5.5 5.5 0 0 0 9.5 9.5z"/><path d="M17 3l.7 1.6L19.3 5l-1.6.7L17 7.3l-.7-1.6L14.7 5l1.6-.4zM21 9l.4.9.9.4-.9.4-.4.9-.4-.9-.9-.4.9-.4z"/>',
  bell: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 1 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  reset: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.6"/><path d="M4 4v4.6h4.6"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  mosque: '<path d="M4 21V11m16 10V11M2 21h20"/><path d="M7 21v-7a5 5 0 0 1 10 0v7"/><path d="M12 9V6m0 0c-1 0-2-1-2-2s2-2 2-2 2 1 2 2-1 2-2 2z"/><path d="M10 21v-3a2 2 0 0 1 4 0v3"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-9.5v.5"/>',
};
function icon(name, cls = '') {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
  s.setAttribute('class', 'ic ' + cls);
  s.innerHTML = ICONS[name] || '';
  return s;
}

function toast(msg, tone = '') {
  const el = h('div', { class: 'toast ' + tone }, msg);
  document.getElementById('toasts').append(el);
  requestAnimationFrame(() => el.classList.add('in'));
  setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 300); }, 2400);
}
function haptic(ms = 12) { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} }

function sheet(title, body, { onClose } = {}) {
  const layers = document.getElementById('layers');
  const close = () => { wrap.classList.remove('in'); setTimeout(() => wrap.remove(), 280); onClose && onClose(); };
  const panel = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'sheet-grip' }),
    h('div', { class: 'sheet-head' }, h('h2', null, title), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'إغلاق', onclick: close }, icon('x'))),
    h('div', { class: 'sheet-body' }, body));
  const wrap = h('div', { class: 'layer' }, h('div', { class: 'scrim', onclick: close }), panel);
  layers.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  return { close };
}

// The decorative eight-point star pattern used on the header cards.
const PATTERN = `<svg class="pattern" aria-hidden="true"><defs><pattern id="pt" width="56" height="56" patternUnits="userSpaceOnUse"><path d="M28 6l6.5 15.5L50 28l-15.5 6.5L28 50l-6.5-15.5L6 28l15.5-6.5z" fill="none" stroke="currentColor" stroke-width="1"/><rect x="18" y="18" width="20" height="20" transform="rotate(45 28 28)" fill="none" stroke="currentColor" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(#pt)"/></svg>`;

function ring(done, total, size = 76) {
  const r = (size - 10) / 2, c = 2 * Math.PI * r, p = total ? done / total : 0;
  const wrap = h('div', { class: 'ring', style: `width:${size}px;height:${size}px` });
  wrap.innerHTML = `<svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/></svg>`;
  wrap.append(h('div', { class: 'ring-text' }, h('b', null, num(done)), h('span', null, `من ${num(total)}`)));
  return wrap;
}

// ============================================================ state & routing
const S = { tab: 'today', date: todayKey(), month: null, adhkarKind: null, flash: null, update: null };
const root = document.getElementById('root');

function go(tab) {
  if (tab !== 'settings') stopPreview();
  S.tab = tab;
  render();
  root.firstChild && root.firstChild.classList.add('enter');
  window.scrollTo(0, 0);
}

function render() {
  const y = window.scrollY;
  root.replaceChildren(VIEWS[S.tab]());
  renderTabs();
  return y;
}
function rerender() { const y = window.scrollY; root.replaceChildren(VIEWS[S.tab]()); window.scrollTo(0, y); }

function renderTabs() {
  const tabs = [['today', 'اليوم', 'today'], ['adhkar', 'الأذكار', 'beads'], ['month', 'الإحصائيات', 'chart'], ['settings', 'الإعدادات', 'gear']];
  document.getElementById('tabs').replaceChildren(h('div', { class: 'tabs-inner' }, tabs.map(([id, label, ic]) =>
    h('button', { class: 'tab' + (S.tab === id ? ' on' : ''), type: 'button', 'aria-current': S.tab === id ? 'page' : null, onclick: () => go(id) },
      h('span', { class: 'tab-ic' }, icon(ic)), h('span', { class: 'tab-label' }, label)))));
}

// ============================================================ view: today
function viewToday() {
  const k = S.date, date = fromKey(k), tk = todayKey();
  const isToday = k === tk, isFuture = k > tk;
  const t = timesFor(date);
  const done = dayProgress(k);

  // Header
  const now = new Date();
  let nextBlock;
  if (isToday) {
    const np = nextPrayer(now);
    nextBlock = h('div', { class: 'hero-next' },
      h('span', { class: 'eyebrow' }, 'الصلاة القادمة'),
      h('div', { class: 'hero-next-row' }, h('strong', null, PRAYER_NAMES[np.id]), h('span', { class: 'hero-next-time' }, time(np.at))),
      h('span', { class: 'countdown', id: 'countdown' }, `بعد ${duration(np.at - now)}`));
  } else {
    nextBlock = h('div', { class: 'hero-next' },
      h('span', { class: 'eyebrow' }, isFuture ? 'يوم قادم' : 'يوم سابق'),
      h('button', { class: 'pill-btn', type: 'button', onclick: () => { S.date = tk; rerender(); } }, 'ارجع لليوم'));
  }
  const hero = h('header', { class: 'hero', html: PATTERN },
    h('div', { class: 'hero-top' },
      h('div', { class: 'brand' }, h('span', { class: 'brand-mark' }, 'ذِكْر'), h('span', { class: 'brand-city' }, icon('pin'), city().name))),
    h('div', { class: 'hero-main' },
      h('div', { class: 'hero-info' },
        h('div', { class: 'hero-day' }, fWeekday.format(date)),
        h('div', { class: 'hero-date' }, fDate.format(date)),
        h('div', { class: 'hero-hijri' }, hijri(date)),
        nextBlock),
      ring(done, ITEMS.length, 92)));

  // Week strip with day navigation
  const picker = h('input', { type: 'date', class: 'date-input', value: k, max: tk, 'aria-label': 'اختار يوم',
    onchange: (e) => { if (e.target.value) { S.date = e.target.value > tk ? tk : e.target.value; rerender(); } } });
  const days = [];
  for (let i = -3; i <= 3; i++) {
    const d = addDays(date, i), dk = dkey(d), fut = dk > tk;
    const p = dayProgress(dk) / ITEMS.length;
    days.push(h('button', { class: 'wday' + (dk === k ? ' on' : '') + (fut ? ' future' : '') + (dk === tk ? ' is-today' : ''), type: 'button', disabled: fut,
      onclick: () => { S.date = dk; rerender(); } },
      h('span', { class: 'wday-name' }, fWeekdayShort.format(d)),
      h('span', { class: 'wday-num' }, num(d.getDate())),
      h('span', { class: 'wday-bar' }, h('i', { style: `width:${Math.round(p * 100)}%` }))));
  }
  const strip = h('div', { class: 'week' },
    h('div', { class: 'week-head' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم السابق', onclick: () => { S.date = dkey(addDays(date, -1)); rerender(); } }, icon('right')),
      h('label', { class: 'week-title' }, icon('today'), fDayMonth.format(date), picker),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم التالي', disabled: k >= tk, onclick: () => { S.date = dkey(addDays(date, 1)); rerender(); } }, icon('left'))),
    h('div', { class: 'week-days' }, days));

  const curPrayer = isToday ? currentPrayer(now) : null;
  const cards = GROUPS.map((g) => {
    const doneN = g.items.filter((it) => isDone(k, it.id)).length;
    const full = doneN === g.items.length;
    let when = null;
    if (g.time) when = time(t[g.time]);
    let extra = null;
    if (g.id === 'fajr') extra = h('span', { class: 'pmeta' }, `الشروق ${time(t.sunrise)}`);
    if (g.id === 'qiyam') extra = h('span', { class: 'pmeta' }, 'بداية الثلث الأخير');
    if (g.id === 'duha') extra = h('span', { class: 'pmeta' }, 'بعد الشروق بثلث ساعة');
    const rows = g.items.map((it) => {
      const on = isDone(k, it.id);
      return h('button', { class: 'item' + (on ? ' on' : '') + (S.flash === it.id ? ' flash' : ''), type: 'button', role: 'checkbox', 'aria-checked': on ? 'true' : 'false',
        onclick: () => toggle(k, it, isFuture) },
        h('span', { class: 'box' }, icon('check')),
        h('span', { class: 'item-text' }, h('b', null, it.name), h('small', null, it.sub)),
        h('span', { class: 'tag ' + it.cat }, CAT[it.cat]));
    });
    const foot = g.id === 'adhkar'
      ? h('div', { class: 'card-actions' },
        h('button', { class: 'soft-btn', type: 'button', onclick: () => { S.adhkarKind = 'morning'; go('adhkar'); } }, icon('sunSmall'), 'اقرأ أذكار الصباح'),
        h('button', { class: 'soft-btn', type: 'button', onclick: () => { S.adhkarKind = 'evening'; go('adhkar'); } }, icon('moon'), 'اقرأ أذكار المساء'))
      : null;
    return h('section', { class: 'pcard' + (full ? ' full' : '') + (curPrayer === g.id ? ' current' : '') },
      h('div', { class: 'pcard-head' },
        h('span', { class: 'pic' }, icon(g.icon)),
        h('div', { class: 'ptitle' }, h('h3', null, g.name), extra),
        when ? h('span', { class: 'ptime' }, when) : null,
        h('span', { class: 'pcount' + (full ? ' full' : '') }, full ? icon('check') : `${num(doneN)}/${num(g.items.length)}`)),
      h('div', { class: 'items' }, rows), foot);
  });
  S.flash = null;

  return h('main', { class: 'view' }, hero, updateBanner(), strip,
    isFuture ? h('p', { class: 'note' }, 'ده يوم لسه مجاش، تقدر تشوف المواعيد بس.') : null,
    h('div', { class: 'cards' }, cards));
}

function toggle(k, it, isFuture) {
  if (isFuture) { toast('مينفعش تعلّم على يوم لسه مجاش'); return; }
  const v = !isDone(k, it.id);
  setDone(k, it.id, v);
  haptic(v ? 18 : 8);
  if (v) S.flash = it.id;
  rerender();
  if (v && dayProgress(k) === ITEMS.length) toast('ما شاء الله! كملت كل حاجة النهارده، تقبّل الله', 'ok');
  else if (v && it.cat === 'fard' && FIVE.every((p) => isDone(k, p))) toast('الحمد لله، صليت الفروض الخمسة', 'ok');
}

// ============================================================ view: adhkar
function defaultAdhkarKind() {
  const t = timesFor(new Date()), now = new Date();
  return now >= t.asr || now < t.fajr ? 'evening' : 'morning';
}
function adhkarState(k, kind) {
  const list = ADHKAR[kind];
  const saved = (store.adhkar[k] && store.adhkar[k][kind]) || [];
  return list.map((_, i) => saved[i] || 0);
}
function setAdhkarState(k, kind, arr) {
  store.adhkar[k] = { ...(store.adhkar[k] || {}), [kind]: arr };
  // Keep only the last 40 days of reading progress.
  const keys = Object.keys(store.adhkar).sort();
  while (keys.length > 40) delete store.adhkar[keys.shift()];
  save();
}

function viewAdhkar() {
  const kind = S.adhkarKind || defaultAdhkarKind();
  S.adhkarKind = kind;
  const k = todayKey();
  const list = ADHKAR[kind];
  const counts = adhkarState(k, kind);
  const doneN = list.filter((a, i) => counts[i] >= a.count).length;
  const itemId = kind === 'morning' ? 'adhkar_morning' : 'adhkar_evening';

  const seg = h('div', { class: 'seg', role: 'tablist' },
    [['morning', 'أذكار الصباح', 'sunSmall'], ['evening', 'أذكار المساء', 'moon']].map(([id, label, ic]) =>
      h('button', { class: 'seg-btn' + (kind === id ? ' on' : ''), type: 'button', role: 'tab', 'aria-selected': kind === id ? 'true' : 'false',
        onclick: () => { S.adhkarKind = id; rerender(); } }, icon(ic), label)));

  const head = h('header', { class: 'hero compact', html: PATTERN },
    h('div', { class: 'hero-main' },
      h('div', { class: 'hero-info' },
        h('div', { class: 'hero-day' }, kind === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'),
        h('div', { class: 'hero-hijri' }, kind === 'morning' ? 'من بعد الفجر حتى الضحى' : 'من بعد العصر حتى الليل'),
        h('div', { class: 'quote' }, '﴿ألا بذكر الله تطمئن القلوب﴾')),
      ring(doneN, list.length, 84)),
    h('div', { class: 'progress' }, h('i', { style: `width:${pct(doneN, list.length)}%` })));

  const cards = list.map((a, i) => {
    const c = counts[i], fin = c >= a.count;
    const left = a.count - c;
    const el = h('button', { class: 'dhikr' + (fin ? ' fin' : ''), type: 'button', 'data-i': i,
      onclick: () => tapDhikr(i) },
      a.title ? h('span', { class: 'dhikr-title' }, a.title) : null,
      h('p', { class: 'dhikr-text' }, a.text),
      h('div', { class: 'dhikr-foot' },
        a.note ? h('span', { class: 'dhikr-note' }, a.note) : h('span'),
        h('span', { class: 'counter' + (fin ? ' fin' : '') },
          fin ? icon('check') : h('b', null, num(left)),
          h('small', null, fin ? 'تم' : (a.count > 1 ? `من ${num(a.count)}` : 'مرة')))));
    return el;
  });

  function tapDhikr(i) {
    const arr = adhkarState(k, kind);
    const a = list[i];
    if (arr[i] >= a.count) return;
    arr[i] += 1;
    setAdhkarState(k, kind, arr);
    haptic(arr[i] >= a.count ? 30 : 10);
    const allDone = list.every((x, j) => arr[j] >= x.count);
    if (allDone && !isDone(k, itemId)) { setDone(k, itemId, true); toast(`تقبّل الله، اتعلّم على ${kind === 'morning' ? 'أذكار الصباح' : 'أذكار المساء'} في يومك`, 'ok'); }
    rerender();
    if (arr[i] >= a.count) {
      // Move on to the next unfinished dhikr.
      const next = list.findIndex((x, j) => j > i && arr[j] < x.count);
      if (next >= 0) setTimeout(() => { const n = root.querySelector(`.dhikr[data-i="${next}"]`); n && n.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
    }
  }

  const reset = h('button', { class: 'soft-btn ghost', type: 'button', onclick: () => {
    setAdhkarState(k, kind, list.map(() => 0));
    rerender(); toast('اتصفّر العداد');
  } }, icon('reset'), 'ابدأ من الأول');

  return h('main', { class: 'view' }, seg, head,
    h('p', { class: 'note center' }, 'اضغط على الذكر كل ما تقوله، والعداد هينقص لحد ما يخلص.'),
    h('div', { class: 'dhikr-list' }, cards),
    h('div', { class: 'center-row' }, reset));
}

// ============================================================ view: month statistics
function viewMonth() {
  const tk = todayKey(), today = fromKey(tk);
  if (!S.month) S.month = tk.slice(0, 7);
  const [y, m] = S.month.split('-').map(Number);
  const first = new Date(y, m - 1, 1);
  const nDays = new Date(y, m, 0).getDate();
  const keys = Array.from({ length: nDays }, (_, i) => dkey(new Date(y, m - 1, i + 1)));
  const counted = keys.filter((k) => k <= tk && k >= store.firstUse);    // days that count at all
  const past = counted.filter((k) => k < tk);                             // finished days (count as missed if not ticked)

  const stat = (id) => {
    const done = counted.filter((k) => isDone(k, id)).length;
    const missed = past.filter((k) => !isDone(k, id)).length;
    return { done, missed };
  };
  const per = Object.fromEntries(ITEMS.map((it) => [it.id, stat(it.id)]));
  const catStat = (cat) => ITEMS.filter((i) => i.cat === cat).reduce((a, i) => ({ done: a.done + per[i.id].done, missed: a.missed + per[i.id].missed, total: a.total + per[i.id].done + per[i.id].missed }), { done: 0, missed: 0, total: 0 });
  const fard = catStat('fard');
  const all = ITEMS.reduce((a, i) => ({ done: a.done + per[i.id].done, missed: a.missed + per[i.id].missed }), { done: 0, missed: 0 });
  const fullDays = counted.filter((k) => FIVE.every((p) => isDone(k, p))).length;

  const isCur = S.month === tk.slice(0, 7);
  const nav = h('div', { class: 'month-nav' },
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الشهر السابق', onclick: () => { S.month = dkey(new Date(y, m - 2, 1)).slice(0, 7); rerender(); } }, icon('right')),
    h('h2', null, fMonth.format(first)),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الشهر التالي', disabled: isCur, onclick: () => { S.month = dkey(new Date(y, m, 1)).slice(0, 7); rerender(); } }, icon('left')));

  const hero = h('header', { class: 'hero compact', html: PATTERN },
    h('div', { class: 'hero-main' },
      h('div', { class: 'hero-info' },
        h('span', { class: 'eyebrow' }, 'الصلوات المفروضة'),
        h('div', { class: 'big-stat' }, h('b', null, num(fard.done)), h('span', null, ` من ${num(fard.done + fard.missed)}`)),
        h('div', { class: 'hero-hijri' }, `${num(fullDays)} يوم صليت فيه الفروض الخمسة كاملة`)),
      ring(fard.done, fard.done + fard.missed, 92)));

  // Calendar heatmap (week starts on Saturday)
  const wd = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  const lead = (first.getDay() + 1) % 7;
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(h('span', { class: 'cal-cell empty' }));
  keys.forEach((k, i) => {
    const fut = k > tk, before = k < store.firstUse && !store.days[k];
    const p = dayProgress(k) / ITEMS.length;
    const fardAll = FIVE.every((f) => isDone(k, f));
    const lvl = fut || before ? '' : p === 0 ? ' l0' : p < 0.34 ? ' l1' : p < 0.67 ? ' l2' : p < 1 ? ' l3' : ' l4';
    cells.push(h('button', { class: 'cal-cell' + lvl + (fut ? ' future' : '') + (k === tk ? ' is-today' : ''), type: 'button', disabled: fut,
      'aria-label': fDate.format(fromKey(k)), onclick: () => { S.date = k; go('today'); } },
      h('span', null, num(i + 1)), fardAll ? h('i', { class: 'dot' }) : null));
  });
  const cal = h('section', { class: 'card' },
    h('div', { class: 'card-title' }, h('h3', null, 'أيام الشهر'), h('span', { class: 'muted' }, 'اضغط على أي يوم تفتحه')),
    h('div', { class: 'cal' }, wd.map((d) => h('span', { class: 'cal-wd' }, d.slice(0, 2) === 'ال' ? d.slice(2, 4) : d.slice(0, 2))), cells),
    h('div', { class: 'legend' }, h('span', null, 'أقل'), ['l0', 'l1', 'l2', 'l3', 'l4'].map((l) => h('i', { class: 'cal-cell mini ' + l })), h('span', null, 'أكتر'),
      h('span', { class: 'legend-dot' }, h('i', { class: 'dot' }), 'الفروض كاملة')));

  // Category totals
  const cats = [['fard', 'الفرائض'], ['sunnah', 'السنن الرواتب'], ['nafl', 'النوافل وقيام الليل'], ['adhkar', 'الأذكار']].map(([c, label]) => {
    const s = catStat(c);
    return h('div', { class: 'stat ' + c },
      h('span', { class: 'stat-label' }, label),
      h('div', { class: 'stat-nums' },
        h('span', { class: 'ok' }, icon('check'), h('b', null, num(s.done))),
        h('span', { class: 'miss' }, icon('x'), h('b', null, num(s.missed)))),
      h('div', { class: 'bar' }, h('i', { style: `width:${pct(s.done, s.total)}%` })),
      h('span', { class: 'stat-pct' }, `${num(pct(s.done, s.total))}٪`));
  });

  // Per item table
  const rows = GROUPS.map((g) => h('div', { class: 'tgroup' },
    h('div', { class: 'tgroup-name' }, icon(g.icon), g.name),
    g.items.map((it) => {
      const s = per[it.id], tot = s.done + s.missed;
      return h('div', { class: 'trow' },
        h('span', { class: 'trow-name' }, it.name, h('span', { class: 'tag ' + it.cat }, CAT[it.cat])),
        h('span', { class: 'trow-bar' }, h('i', { style: `width:${pct(s.done, tot)}%` })),
        h('span', { class: 'num ok' }, num(s.done)),
        h('span', { class: 'num miss' }, num(s.missed)));
    })));

  const counting = store.firstUse > keys[0] && store.firstUse <= keys[keys.length - 1]
    ? `الحساب من يوم ${fDayMonth.format(fromKey(store.firstUse))} (أول يوم استخدمت فيه التطبيق).` : '';

  return h('main', { class: 'view' }, nav, hero,
    h('div', { class: 'stats' }, cats),
    h('section', { class: 'card totals' },
      h('div', { class: 'total' }, h('span', null, 'إجمالي اللي عملته'), h('b', { class: 'ok' }, num(all.done))),
      h('div', { class: 'total' }, h('span', null, 'إجمالي اللي فاتك'), h('b', { class: 'miss' }, num(all.missed))),
      h('div', { class: 'total' }, h('span', null, 'أيام محسوبة'), h('b', null, num(counted.length)))),
    cal,
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', null, 'التفاصيل'),
        h('span', { class: 'thead' }, h('span', { class: 'ok' }, 'صليت'), h('span', { class: 'miss' }, 'فاتني'))),
      rows),
    h('p', { class: 'note' }, [counting, isCur ? 'النهارده بيتحسب في «صليت» بس، ومش بيتحسب في «فاتني» غير لما اليوم يخلص.' : ''].filter(Boolean).join(' ')));
}

// ============================================================ view: settings
function viewSettings() {
  const s = store.settings;
  const set = (patch) => { Object.assign(s, patch); timesCache.clear(); save(); scheduleNotifications(); rerender(); };

  const select = (value, options, onchange, label) => h('select', { class: 'select', 'aria-label': label, onchange: (e) => onchange(e.target.value) },
    options.map(([v, l]) => h('option', { value: v, selected: String(v) === String(value) }, l)));
  const sw = (on, onchange, label) => h('button', { class: 'switch' + (on ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': label, onclick: () => onchange(!on) }, h('i'));
  const row = (ic, title, sub, control) => h('div', { class: 'srow' }, h('span', { class: 'srow-ic' }, icon(ic)), h('div', { class: 'srow-text' }, h('b', null, title), sub ? h('small', null, sub) : null), control);

  const t = timesFor(new Date());
  const offsets = h('div', { class: 'offsets' }, ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map((p) => {
    const v = s.offsets[p] || 0;
    const step = (d) => set({ offsets: { ...s.offsets, [p]: Math.max(-30, Math.min(30, v + d)) } });
    return h('div', { class: 'off' },
      h('span', { class: 'off-name' }, PRAYER_NAMES[p], h('small', null, time(t[p]))),
      h('div', { class: 'stepper' },
        h('button', { type: 'button', 'aria-label': 'ناقص دقيقة', onclick: () => step(-1) }, '−'),
        h('span', null, v ? `${v > 0 ? '+' : '−'}${num(Math.abs(v))}` : num(0)),
        h('button', { type: 'button', 'aria-label': 'زائد دقيقة', onclick: () => step(1) }, '+')));
  }));

  const native = isNative();
  const exactRow = native ? h('div', { class: 'srow', id: 'exact-row' }) : null;
  if (native) fillExactRow(exactRow);

  return h('main', { class: 'view' },
    h('h1', { class: 'page-title' }, 'الإعدادات'),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', null, 'المواقيت')),
      row('pin', 'المدينة', 'المواعيد بتتحسب على مكانك', select(s.city, CITIES.map((c) => [c.id, c.name]), (v) => set({ city: v }), 'المدينة')),
      row('clock', 'طريقة الحساب', null, select(s.method, Object.entries(METHODS).map(([id, m]) => [id, m.name]), (v) => set({ method: v }), 'طريقة الحساب')),
      row('sunLow', 'وقت العصر', null, select(s.asr, [['shafii', 'الجمهور (شافعي، مالكي، حنبلي)'], ['hanafi', 'الحنفي']], (v) => set({ asr: v }), 'وقت العصر')),
      h('details', { class: 'more' }, h('summary', null, 'تعديل المواعيد بالدقيقة'), h('p', { class: 'muted' }, 'لو مواعيد مسجدك مختلفة شوية، زوّد أو قلّل دقايق لكل صلاة.'), offsets)),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', null, 'التنبيهات')),
      !native ? h('p', { class: 'note' }, 'التنبيهات والأذان بيشتغلوا في تطبيق الأندرويد بس. النسخة دي (للآيفون والمتصفح) فيها كل حاجة تانية.') : null,
      native ? [row('bell', 'تنبيه مواعيد الصلاة', 'إشعار عند دخول وقت كل صلاة', sw(s.notifyPrayers, (v) => set({ notifyPrayers: v }), 'تنبيه مواعيد الصلاة')),
      row('mosque', 'صوت التنبيه', 'اسحب الإشعار عشان توقف الأذان', select(s.adhanSound, [['full', 'الأذان كامل'], ['short', 'الأذان مختصر (التكبير)'], ['default', 'صوت الإشعار العادي']], (v) => { stopPreview(); set({ adhanSound: v }); }, 'صوت التنبيه')),
      s.adhanSound !== 'default' ? h('div', { class: 'srow' }, h('span', { class: 'srow-ic' }, icon('play')), h('div', { class: 'srow-text' }, h('b', null, 'اسمع الأذان'), h('small', null, 'بصوت القارئ عاقب عزيز')), previewButton(s.adhanSound)) : null,
      row('clock', 'تذكير قبل الأذان', 'تنبيه خفيف قبل الأذان عشان تستعد', select(s.notifyBefore, [[0, 'من غير'], [5, 'قبلها بـ ٥ دقايق'], [10, 'قبلها بـ ١٠ دقايق'], [15, 'قبلها بـ ١٥ دقيقة'], [30, 'قبلها بنص ساعة']], (v) => set({ notifyBefore: Number(v) }), 'تذكير قبل الأذان')),
      row('beads', 'تذكير بالأذكار', 'الصباح بعد الفجر، والمساء بعد العصر', sw(s.notifyAdhkar, (v) => set({ notifyAdhkar: v }), 'تذكير بالأذكار')),
      row('stars', 'تذكير بقيام الليل', 'مع بداية الثلث الأخير من الليل', sw(s.notifyQiyam, (v) => set({ notifyQiyam: v }), 'تذكير بقيام الليل')),
      exactRow] : null),
    native ? h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', null, 'التحديثات')),
      row('reset', `النسخة الحالية ${num(APP_VERSION.split('.')[0])}٫${num(APP_VERSION.split('.')[1])}`, S.update ? `فيه نسخة جديدة ${S.update}` : 'التطبيق بيدوّر على تحديث كل ما تفتحه',
        S.update ? h('button', { class: 'pill-btn solid', type: 'button', onclick: downloadUpdate }, 'حمّل التحديث')
          : h('button', { class: 'pill-btn solid', type: 'button', onclick: async (e) => { e.target.textContent = '...'; const v = await checkForUpdate(true); if (!v) toast('عندك أحدث نسخة'); rerender(); } }, 'تحقق'))) : installHint(),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', null, 'الشكل')),
      row('palette', 'المظهر', null, select(s.theme, [['auto', 'زي الموبايل'], ['light', 'فاتح'], ['dark', 'داكن']], (v) => { set({ theme: v }); applyTheme(); }, 'المظهر'))),
    h('section', { class: 'card' },
      h('div', { class: 'card-title' }, h('h3', null, 'نسخة احتياطية')),
      h('p', { class: 'muted' }, 'بياناتك متخزنة على موبايلك بس. لو هتغيّر الموبايل، انسخ النسخة الاحتياطية وابعتها لنفسك، وبعدين الصقها في التطبيق الجديد.'),
      h('div', { class: 'card-actions' },
        h('button', { class: 'soft-btn', type: 'button', onclick: exportBackup }, icon('copy'), 'نسخ البيانات'),
        h('button', { class: 'soft-btn', type: 'button', onclick: importBackup }, icon('reset'), 'استرجاع نسخة'))),
    h('p', { class: 'about' }, `ذِكْر · الإصدار ${APP_VERSION.split('.').map(num).join('٫')}`, h('br'), '«أحب الأعمال إلى الله أدومها وإن قل»', h('br'),
      h('small', null, 'صوت الأذان: Aaqib Azeez، من ويكيميديا كومنز، برخصة CC BY-SA 4.0')));
}

// ============================================================ updates (Android) and install (web)
const newer = (a, b) => {
  const x = a.split('.').map(Number), y = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); }
  return false;
};
// The latest APK is published as a GitHub release whose notes carry "version: x.y.z".
async function checkForUpdate(manual = false) {
  if (!isNative()) return null;
  try {
    const r = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${RELEASE_TAG}`, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(r.status);
    const m = /version:\s*([\d.]+)/i.exec((await r.json()).body || '');
    S.update = m && newer(m[1], APP_VERSION) ? m[1] : null;
  } catch (_) { if (manual) toast('مقدرتش أوصل للإنترنت، جرّب تاني', 'error'); }
  return S.update;
}
function downloadUpdate() {
  toast('بيتحمّل التحديث… افتحه من الإشعارات وثبّته فوق النسخة القديمة');
  setTimeout(() => { location.href = APK_URL; }, 600);
}
function updateBanner() {
  if (!S.update) return null;
  return h('button', { class: 'update', type: 'button', onclick: downloadUpdate },
    h('span', { class: 'srow-ic ok' }, icon('reset')),
    h('span', { class: 'srow-text' }, h('b', null, `نسخة جديدة متاحة (${S.update.split('.').map(num).join('٫')})`), h('small', null, 'اضغط هنا عشان تحمّلها، وبياناتك مش هتتمسح')),
    icon('left'));
}
function installHint() {
  const standalone = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone) return null;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return h('section', { class: 'card' },
    h('div', { class: 'card-title' }, h('h3', null, ios ? 'ثبّت التطبيق على الآيفون' : 'ثبّت التطبيق')),
    h('p', { class: 'muted' }, ios
      ? 'من Safari: اضغط زرار المشاركة (المربع اللي طالع منه سهم) تحت، وبعدين «إضافة إلى الشاشة الرئيسية» (Add to Home Screen). هيبقى ليه أيقونة ويفتح زي أي تطبيق، ويشتغل من غير نت.'
      : 'من قايمة المتصفح اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».'));
}

// Play the chosen adhan inside the app so the user can hear it before choosing.
let preview = null;
function stopPreview() { if (preview) { preview.pause(); preview = null; } }
function previewButton(kind) {
  const btn = h('button', { class: 'pill-btn solid', type: 'button' }, preview && !preview.paused ? 'إيقاف' : 'تشغيل');
  btn.addEventListener('click', () => {
    if (preview && !preview.paused) { stopPreview(); btn.textContent = 'تشغيل'; return; }
    stopPreview();
    preview = new Audio(kind === 'short' ? 'sounds/adhan_short.ogg' : 'sounds/adhan.ogg');
    preview.addEventListener('ended', () => { btn.textContent = 'تشغيل'; preview = null; });
    preview.play().then(() => { btn.textContent = 'إيقاف'; }, () => toast('مقدرتش أشغّل الصوت', 'error'));
  });
  return btn;
}

function applyTheme() {
  let t = store.settings.theme;
  if (t === 'auto') t = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', t);
}

function exportBackup() {
  const text = JSON.stringify({ app: 'zikr', v: 1, days: store.days, firstUse: store.firstUse, settings: store.settings });
  const done = () => toast('اتنسخت البيانات، الصقها في أي مكان تحفظها فيه', 'ok');
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => showText(text));
  else showText(text);
}
function showText(text) {
  const ta = h('textarea', { class: 'textarea', readonly: true }); ta.value = text;
  sheet('انسخ النص ده', h('div', null, ta));
  setTimeout(() => ta.select(), 300);
}
function importBackup() {
  const ta = h('textarea', { class: 'textarea', placeholder: 'الصق النسخة الاحتياطية هنا' });
  let sh;
  const btn = h('button', { class: 'primary-btn', type: 'button', onclick: () => {
    try {
      const d = JSON.parse(ta.value);
      if (!d || d.app !== 'zikr' || typeof d.days !== 'object') throw new Error();
      store.days = { ...store.days, ...d.days };
      if (d.firstUse && d.firstUse < store.firstUse) store.firstUse = d.firstUse;
      if (d.settings) store.settings = { ...store.settings, ...d.settings };
      save(); timesCache.clear(); applyTheme(); scheduleNotifications();
      sh.close(); rerender(); toast('اترجعت بياناتك', 'ok');
    } catch (_) { toast('النص ده مش نسخة احتياطية صحيحة', 'error'); }
  } }, 'استرجاع');
  sh = sheet('استرجاع نسخة احتياطية', h('div', { class: 'stack' }, ta, btn));
}

// ============================================================ notifications (Android)
const LN = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.LocalNotifications;
function isNative() { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }

async function fillExactRow(el) {
  const ln = LN(); if (!ln || !ln.checkExactNotificationSetting) { el.remove(); return; }
  let st = 'granted';
  try { st = (await ln.checkExactNotificationSetting()).exact_alarm; } catch (_) {}
  if (st === 'granted') {
    el.replaceChildren(h('span', { class: 'srow-ic ok' }, icon('check')), h('div', { class: 'srow-text' }, h('b', null, 'التنبيهات في وقتها بالظبط'), h('small', null, 'مسموح للتطبيق يظبط المنبّه بالدقيقة')));
  } else {
    el.replaceChildren(h('span', { class: 'srow-ic warn' }, icon('info')), h('div', { class: 'srow-text' }, h('b', null, 'التنبيه ممكن يتأخر شوية'), h('small', null, 'اسمح بـ «المنبّهات والتذكيرات» عشان ييجي في الوقت بالظبط')),
      h('button', { class: 'pill-btn solid', type: 'button', onclick: async () => { try { await ln.changeExactNotificationSetting(); } catch (_) {} scheduleNotifications(); fillExactRow(el); } }, 'اسمح'));
  }
}

let channelsReady = false;
async function ensureChannels(ln) {
  if (channelsReady || !ln.createChannel) return;
  try {
    await ln.createChannel({ id: 'prayers', name: 'مواعيد الصلاة (صوت الإشعار)', description: 'تنبيه عند دخول وقت كل صلاة بصوت الإشعار العادي', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#2F7D4E' });
    // Android fixes a channel's sound when it is created, so every adhan choice has its own channel.
    await ln.createChannel({ id: 'adhan_full', name: 'الأذان كامل', description: 'صوت الأذان كامل عند دخول وقت كل صلاة', sound: 'adhan.ogg', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#2F7D4E' });
    await ln.createChannel({ id: 'adhan_short', name: 'الأذان مختصر', description: 'التكبيرات الأولى من الأذان عند دخول وقت كل صلاة', sound: 'adhan_short.ogg', importance: 5, visibility: 1, vibration: true, lights: true, lightColor: '#2F7D4E' });
    await ln.createChannel({ id: 'reminders', name: 'الأذكار وقيام الليل', description: 'تذكير بأذكار الصباح والمساء وقيام الليل', importance: 4, visibility: 1, vibration: true });
    channelsReady = true;
  } catch (_) {}
}

async function ensurePermission() {
  const ln = LN(); if (!ln) return false;
  try {
    let p = await ln.checkPermissions();
    if (p.display !== 'granted') p = await ln.requestPermissions();
    return p.display === 'granted';
  } catch (_) { return false; }
}

let scheduling = Promise.resolve();
function scheduleNotifications() { scheduling = scheduling.then(doSchedule, doSchedule); return scheduling; }
async function doSchedule() {
  const ln = LN(); if (!ln) return;
  try {
    const p = await ln.checkPermissions();
    if (p.display !== 'granted') return;
    await ensureChannels(ln);
    const pending = await ln.getPending();
    if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });

    let exact = false;
    try { exact = !ln.checkExactNotificationSetting || (await ln.checkExactNotificationSetting()).exact_alarm === 'granted'; } catch (_) {}

    const s = store.settings, now = Date.now(), list = [];
    const base = { smallIcon: 'ic_stat_zikr', iconColor: '#2F7D4E', isExactNotification: exact, autoCancel: true };
    for (let i = 0; i < 10; i++) {
      const d = addDays(new Date(), i);
      const t = timesFor(d);
      const id0 = 1000 + i * 20;
      const channel = { full: 'adhan_full', short: 'adhan_short' }[s.adhanSound] || 'prayers';
      if (s.notifyPrayers) FIVE.forEach((pr, j) => {
        const at = t[pr];
        if (at.getTime() > now) list.push({ ...base, id: id0 + j, channelId: channel, title: `حان الآن موعد أذان ${PRAYER_NAMES[pr]}`, body: `${PRAYER_NAMES[pr]} ${time(at)} · ${city().name}${channel === 'prayers' ? '' : ' · اسحب الإشعار عشان توقف الصوت'}`, schedule: { at, allowWhileIdle: true }, extra: { tab: 'today' } });
        const pre = new Date(at.getTime() - (s.notifyBefore || 0) * 60000);
        if (s.notifyBefore && pre.getTime() > now) list.push({ ...base, id: id0 + 5 + j, channelId: 'reminders', title: `باقي ${num(s.notifyBefore)} دقايق على أذان ${PRAYER_NAMES[pr]}`, body: `${PRAYER_NAMES[pr]} ${time(at)} · استعد للصلاة`, schedule: { at: pre, allowWhileIdle: true }, extra: { tab: 'today' } });
      });
      if (s.notifyAdhkar) {
        const m = new Date(t.fajr.getTime() + 25 * 60000), e = new Date(t.asr.getTime() + 25 * 60000);
        if (m.getTime() > now) list.push({ ...base, id: id0 + 10, channelId: 'reminders', title: 'أذكار الصباح', body: 'ابدأ يومك بذكر الله ﴿ألا بذكر الله تطمئن القلوب﴾', schedule: { at: m, allowWhileIdle: true }, extra: { tab: 'adhkar', kind: 'morning' } });
        if (e.getTime() > now) list.push({ ...base, id: id0 + 11, channelId: 'reminders', title: 'أذكار المساء', body: 'متنساش أذكار المساء', schedule: { at: e, allowWhileIdle: true }, extra: { tab: 'adhkar', kind: 'evening' } });
      }
      if (s.notifyQiyam && t.qiyam.getTime() > now) list.push({ ...base, id: id0 + 12, channelId: 'reminders', title: 'قيام الليل', body: 'بدأ الثلث الأخير من الليل، ينزل ربنا إلى السماء الدنيا', schedule: { at: t.qiyam, allowWhileIdle: true }, extra: { tab: 'today' } });
    }
    if (list.length) await ln.schedule({ notifications: list });
  } catch (e) { console.warn('schedule failed', e); }
}

function listenNotifications() {
  const ln = LN(); if (!ln || !ln.addListener) return;
  ln.addListener('localNotificationActionPerformed', (a) => {
    const x = (a && a.notification && a.notification.extra) || {};
    if (x.tab === 'adhkar') { S.adhkarKind = x.kind || null; go('adhkar'); }
    else { S.date = todayKey(); go('today'); }
  });
}

// ============================================================ first run
function welcome() {
  let chosen = store.settings.city;
  const sel = h('select', { class: 'select wide', 'aria-label': 'المدينة', onchange: (e) => { chosen = e.target.value; } }, CITIES.map((c) => h('option', { value: c.id, selected: c.id === chosen }, c.name)));
  let sh;
  const start = h('button', { class: 'primary-btn', type: 'button', onclick: async () => {
    store.settings.city = chosen; timesCache.clear(); save();
    sh.close(); rerender();
    if (await ensurePermission()) {
      const ln = LN();
      try {
        if (ln.checkExactNotificationSetting && (await ln.checkExactNotificationSetting()).exact_alarm !== 'granted') {
          exactPrompt();
        }
      } catch (_) {}
      scheduleNotifications();
    }
  } }, 'يلا نبدأ');
  sh = sheet('أهلاً بيك في ذِكْر', h('div', { class: 'stack' },
    h('p', null, 'علّم على كل صلاة وسنة وذكر بتعمله، وفي آخر الشهر هتلاقي إجمالي اللي عملته واللي فاتك.'),
    h('label', { class: 'field' }, h('span', null, 'اختار مدينتك عشان مواعيد الصلاة'), sel),
    isNative() ? h('p', { class: 'muted' }, 'هنطلب منك إذن الإشعارات عشان ننبهك بمواعيد الصلاة.') : null,
    start));
}

function exactPrompt() {
  let sh;
  sh = sheet('عشان التنبيه ييجي في وقته', h('div', { class: 'stack' },
    h('p', null, 'أندرويد محتاج إذن «المنبّهات والتذكيرات» عشان التنبيه ييجي مع الأذان بالظبط. هتفتح صفحة الإعدادات، فعّل الإذن وارجع للتطبيق.'),
    h('button', { class: 'primary-btn', type: 'button', onclick: async () => { sh.close(); try { await LN().changeExactNotificationSetting(); } catch (_) {} scheduleNotifications(); } }, 'افتح الإعدادات'),
    h('button', { class: 'soft-btn ghost', type: 'button', onclick: () => sh.close() }, 'بعدين')));
}

// ============================================================ boot
const VIEWS = { today: viewToday, adhkar: viewAdhkar, month: viewMonth, settings: viewSettings };

function tick() {
  const el = document.getElementById('countdown');
  if (S.tab === 'today' && S.date !== todayKey() && S.lastToday && S.lastToday !== todayKey() && S.date === S.lastToday) {
    S.date = todayKey(); rerender(); // midnight passed while open on "today"
  } else if (el) {
    const np = nextPrayer();
    const txt = `بعد ${duration(np.at - new Date())}`;
    if (el.textContent !== txt) {
      // Re-render when the next prayer changes so the header and highlight follow.
      if (el.dataset.p && el.dataset.p !== np.id) rerender(); else { el.textContent = txt; el.dataset.p = np.id; }
    }
  }
  S.lastToday = todayKey();
}

render();
applyTheme();
if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (store.settings.theme === 'auto') applyTheme(); });
setInterval(tick, 15000);
S.lastToday = todayKey();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (S.lastToday !== todayKey()) { S.date = todayKey(); }
  S.lastToday = todayKey();
  rerender();
  scheduleNotifications();
});
listenNotifications();
if (isNative()) checkForUpdate().then((v) => { if (v) rerender(); });
else if ('serviceWorker' in navigator && location.protocol === 'https:') {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // A new version took over: reload once so the page runs the new code.
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (hadController && !S.reloading) { S.reloading = true; location.reload(); } });
}
if (isFirstRun) setTimeout(welcome, 400);
else scheduleNotifications();
