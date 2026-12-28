/* My 2027 planner — plain JavaScript, no build step.
   Data lives in one object (state). It is saved to local storage on every change,
   and to Firebase (Firestore) too when config.js has your keys and you are signed in. */
{
const YEAR = 2027;
const LS_KEY = 'planner2027.v1';
const LS_META = 'planner2027.sync';                        // what this device last matched in Firestore
const LS_BEFORE = 'planner2027.before-iso-weeks';          // copy of the data as it was before week numbers changed
const JOURNAL_URL = '';                                    // paste the live address of The Art of Becoming here and its button appears
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const FB_JS = ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js'].map(f => FB + f);

/* ---------- dates ---------- */
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const DOW_LONG = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dow = d => (d.getDay() + 6) % 7;                    // Monday = 0
/* ISO weeks: Week 1 is the one with 4 January. 1 to 3 January 2027 fall in Week 53 of 2026,
   so that week comes first in the list and is number 0 here. Focus and notes are kept by the Monday's date. */
const WEEK1 = addDays(new Date(YEAR, 0, 4), -dow(new Date(YEAR, 0, 4)));
const weekStart = n => addDays(WEEK1, (n - 1) * 7);
const weekOf = d => Math.floor(Math.round((d - WEEK1) / 864e5) / 7) + 1;
const weekKey = n => key(weekStart(n));
const LAST_WEEK = weekOf(new Date(YEAR, 11, 28));          // 28 December is always in the last ISO week
const FIRST_WEEK = weekOf(new Date(YEAR, 0, 1));
const weekName = n => n < 1 ? `Week 53 of ${YEAR - 1}` : `Week ${n}`;
const daysIn = m => new Date(YEAR, m, 0).getDate();        // m is 1..12
const now = () => new Date();
const todayKey = () => key(now());
const inYear = d => d.getFullYear() === YEAR;
const focusDate = () => inYear(now()) ? now() : new Date(YEAR, 0, 1);
const short = d => `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
const longDate = d => `${DOW_LONG[dow(d)]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;

/* Malaysian public holidays, from the 2027 list by the Prime Minister's Department (FMM circular GI/15/2026).
   * means the date can still change. The last part is the states it is for: none = all of them, ! = all except these. */
const REGIONS = { kul: 'Kuala Lumpur', lbn: 'Labuan', pjy: 'Putrajaya', jhr: 'Johor', kdh: 'Kedah', ktn: 'Kelantan', mlk: 'Melaka', nsn: 'Negeri Sembilan',
  phg: 'Pahang', prk: 'Perak', pls: 'Perlis', png: 'Penang', sbh: 'Sabah', swk: 'Sarawak', sgr: 'Selangor', trg: 'Terengganu' };
const HOLIDAY_LIST = [
  ['01-01', "New Year's Day", '!jhr kdh ktn pls trg'], ['01-06', 'Israk and Mikraj', 'kdh nsn pls trg'], ['01-14', "Yang di-Pertuan Besar's Birthday", 'nsn'],
  ['01-22', 'Thaipusam', 'kul pjy jhr nsn prk png sgr'], ['02-01', 'Federal Territory Day', 'kul lbn pjy'], ['02-06', 'Chinese New Year'], ['02-07', 'Chinese New Year (day 2)'],
  ['02-08', 'Awal Ramadan*', 'jhr kdh'], ['02-20', 'Declaration of Independence Day', 'mlk'], ['02-24', 'Nuzul Al-Quran', 'kul lbn pjy ktn phg prk pls png sgr trg'],
  ['03-04', "Sultan of Terengganu's Installation", 'trg'], ['03-10', 'Hari Raya Aidilfitri*'], ['03-11', 'Hari Raya Aidilfitri (day 2)*'], ['03-12', 'Hari Raya Aidilfitri (day 3)*', 'mlk'],
  ['03-23', "Sultan of Johor's Birthday", 'jhr'], ['03-26', 'Good Friday', 'sbh swk'], ['03-30', "Governor of Sabah's Birthday", 'sbh'], ['04-26', "Sultan of Terengganu's Birthday", 'trg'],
  ['05-01', 'Labour Day'], ['05-16', 'Arafah Day', 'ktn trg'], ['05-17', "Raja of Perlis's Birthday", 'pls'], ['05-17', 'Hari Raya Aidiladha*'], ['05-18', 'Hari Raya Aidiladha (day 2)*', 'kdh ktn pls trg'],
  ['05-20', 'Wesak Day'], ['05-22', 'Pahang Hol Day', 'phg'], ['05-30', 'Harvest Festival', 'lbn sbh'], ['05-31', 'Harvest Festival (day 2)', 'lbn sbh'],
  ['06-01', 'Gawai Dayak', 'swk'], ['06-02', 'Gawai Dayak (day 2)', 'swk'], ['06-06', 'Awal Muharram'], ['06-07', "Agong's Birthday"], ['06-20', "Sultan of Kedah's Birthday", 'kdh'],
  ['07-07', 'Penang World Heritage Day', 'png'], ['07-10', "Governor of Penang's Birthday", 'png'], ['07-11', 'Sultan Iskandar Hol Day', 'jhr'], ['07-22', 'Sarawak Independence Day', 'swk'],
  ['07-30', "Sultan of Pahang's Birthday", 'phg'], ['08-15', 'Maulidur Rasul'], ['08-24', "Governor of Melaka's Birthday", 'mlk'], ['08-31', 'Merdeka Day'], ['09-16', 'Malaysia Day'],
  ['09-29', "Sultan of Kelantan's Birthday", 'ktn'], ['09-30', "Sultan of Kelantan's Birthday (day 2)", 'ktn'], ['10-09', "Governor of Sarawak's Birthday", 'swk'], ['10-28', 'Deepavali*', '!swk'],
  ['11-05', "Sultan of Perak's Birthday", 'prk'], ['12-11', "Sultan of Selangor's Birthday", 'sgr'], ['12-24', 'Christmas Eve', 'sbh'], ['12-25', 'Christmas Day'], ['12-26', 'Israk and Mikraj', 'kdh nsn pls trg']
];
/* With no state chosen: the national ones only. A holiday on the weekly rest day, or on top of another holiday,
   gives the next day that isn't a holiday already. */
function holidaysFor(region) {
  const days = {}, owed = [], rest = ['kdh', 'ktn', 'trg'].includes(region) ? 4 : 6;      // Friday or Sunday
  for (const [md, name, who = ''] of HOLIDAY_LIST) {
    const not = who[0] === '!', listed = who.includes(region || '-');
    if (region ? who && listed === not : who && !not) continue;
    const k = `${YEAR}-${md}`, full = !region && not ? `${name.replace('*', '')} (${md === '01-01' ? 'most states' : 'not Sarawak'})${name.endsWith('*') ? '*' : ''}` : name;
    if (days[k] || dow(parse(k)) === rest) owed.push([k, name]);
    days[k] = days[k] ? `${days[k]}, ${full}` : full;
  }
  for (const [k, name] of owed) {
    let d = addDays(parse(k), 1); while (days[key(d)]) d = addDays(d, 1);
    days[key(d)] = `Replacement for ${name}`;
  }
  return days;
}
let HOLIDAYS = {};                                         // filled by applySettings

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const PASTELS = ['#e4e0ff', '#f6ddd4', '#d9f36a', '#ffe07a', '#ada3ec', '#ffb38a'];
const AREAS = { Work: '#ada3ec', Learning: '#e4e0ff', Health: '#d9f36a', Personal: '#f6ddd4', 'Side projects': '#ffb38a', Money: '#ffe07a' };
const STATUS = { Idea: '#ffe07a', Planning: '#ada3ec', Building: '#e4e0ff', Paused: '#f6ddd4', Done: '#d9f36a' };
const PALETTES = {
  lavender: ['Solace violet', ['#e4e0ff', '#a99dff', '#f6ddd4', '#d9f36a']],
  peach: ['Peach', ['#ffd5c4', '#ffb79c', '#fcecb2', '#dcd0fb']],
  mint: ['Mint', ['#c6ecdb', '#93d8b9', '#c6e0f7', '#fcecb2']],
  sky: ['Sky', ['#c6e0f7', '#9cc9f0', '#dcd0fb', '#f8d1e3']],
  pink: ['Rose', ['#f8d1e3', '#f2a9c9', '#ffd5c4', '#dcd0fb']]
};

/* ---------- state ---------- */
function blank() {
  return {
    version: 1, year: YEAR, updatedAt: 0,
    word: '', goals: [], todos: {}, notes: {}, months: {}, weeks: {},
    habits: [], ticks: {}, projects: [], journal: [], settings: { palette: 'lavender' },
    repeats: [],          // { id, text, freq: 'daily' | 'weekdays' | 'weekly', start, end }
    rep: {}               // what happened to a repeating to-do on a day: rep['2027-01-04'][id] = 'done' or 'skip'
  };
}
const oldWeeks = s => Object.keys(s?.weeks || {}).some(k => /^\d\d?$/.test(k));
function migrate(s) {     // fill in anything missing, so older saves and backups still load
  s = Object.assign(blank(), s || {});
  s.settings = Object.assign(blank().settings, s.settings || {});
  for (const k of ['todos', 'notes', 'months', 'weeks', 'ticks', 'rep']) if (!s[k] || typeof s[k] !== 'object') s[k] = {};
  for (const k of ['goals', 'habits', 'projects', 'journal', 'repeats']) if (!Array.isArray(s[k])) s[k] = [];
  if (oldWeeks(s)) {      // weeks used to be numbered from the Monday on or before 1 January
    const jan1 = new Date(YEAR, 0, 1), first = addDays(jan1, -dow(jan1)), weeks = {};
    for (const [k, v] of Object.entries(s.weeks)) {
      const d = /^\d\d?$/.test(k) ? key(addDays(first, (k - 1) * 7)) : k;
      weeks[d] = weeks[d] ? focusNotes(weeks[d], v) : v;
    }
    s.weeks = weeks;
  }
  return s;
}
function readLocal() {
  try {
    const raw = localStorage.getItem(LS_KEY); if (!raw) return null;
    const d = JSON.parse(raw);
    if (oldWeeks(d) && !localStorage.getItem(LS_BEFORE)) localStorage.setItem(LS_BEFORE, raw);
    return migrate(d);
  } catch { return null; }
}
let state = migrate(readLocal() || window.claude?.hot?.data?.state);

/* sync.base is the updatedAt this device and Firestore last had in common.
   Anything newer here still has to be sent. */
let sync = { base: null };
try { sync = { base: null, ...JSON.parse(localStorage.getItem(LS_META)) }; } catch {}
let pushTimer = null;
function store() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); localStorage.setItem(LS_META, JSON.stringify(sync)); return true; }
  catch (e) { console.warn(e); setSync('Not saved on this device: browser storage is full or blocked', 'warn'); return false; }
}
function save() {
  state.updatedAt = Math.max(Date.now(), (state.updatedAt || 0) + 1);
  const ok = store();
  if (cloud.user) { setSync('Saving…'); clearTimeout(pushTimer); pushTimer = setTimeout(syncUp, 800); }
  else if (ok) setSync(cloud.on ? 'Saved on this device, sign in to sync' : 'Saved on this device');
}
window.claude?.hot?.snapshot?.(() => ({ state }));

/* ---------- joining two copies ----------
   Used only when this device and the cloud both changed since they last matched, for example
   after planning offline. Lists are joined and clashing notes keep both texts, so nothing is lost. */
const joinLists = (n, o, same = a => a) => [...n.map(a => { const b = o.find(x => x.id === a.id); return b ? same(a, b) : a; }), ...o.filter(b => !n.some(a => a.id === b.id))];
const joinMaps = (n, o, both) => Object.fromEntries([...new Set([...Object.keys(o), ...Object.keys(n)])].map(k => [k, k in n && k in o ? both(n[k], o[k]) : k in n ? n[k] : o[k]]));
const bothTexts = (n, o) => { n ||= ''; o ||= ''; return !o || n.includes(o) ? n : !n || o.includes(n) ? o : n + '\n\n(from another device)\n' + o; };
const userName = () => String(state.settings.name ?? 'Saifuldean');   // shown in the welcome banner, changed in Settings
function focusNotes(n, o) { return { ...o, ...n, focus: n.focus || o.focus || '', notes: bothTexts(n.notes, o.notes) }; }
function merge(a, b) {
  const [n, o] = (a.updatedAt || 0) >= (b.updatedAt || 0) ? [a, b] : [b, a];
  if ((n.clearedAt || 0) >= (o.updatedAt || 0)) return n;                  // cleared after the other copy was last changed
  return { ...n, word: n.word || o.word, goals: joinLists(n.goals, o.goals), habits: joinLists(n.habits, o.habits), repeats: joinLists(n.repeats, o.repeats),
    projects: joinLists(n.projects, o.projects, (p, q) => ({ ...p, notes: bothTexts(p.notes, q.notes), tasks: joinLists(p.tasks || [], q.tasks || []) })),
    journal: joinLists(n.journal, o.journal, (p, q) => ({ ...p, text: bothTexts(p.text, q.text) })),
    todos: joinMaps(n.todos, o.todos, (p, q) => joinLists(p, q)), notes: joinMaps(n.notes, o.notes, bothTexts),
    months: joinMaps(n.months, o.months, focusNotes), weeks: joinMaps(n.weeks, o.weeks, focusNotes),
    ticks: joinMaps(n.ticks, o.ticks, (p, q) => ({ ...q, ...p })), rep: joinMaps(n.rep, o.rep, (p, q) => ({ ...q, ...p })) };
}

/* ---------- Firebase (optional) ---------- */
const CFG = window.PLANNER_CONFIG || {};
const FCFG = CFG.firebase || {};
const cloud = { on: false, auth: null, db: null, user: null };
function setSync(t, cls = '') { const el = $('#sync'); if (el) { if (el.textContent !== t) el.textContent = t; el.className = 'sync ' + cls; } }
function loadScript(src) {
  return new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
}
const yearDoc = () => cloud.db.collection('users').doc(cloud.user.uid).collection('years').doc(String(YEAR));
async function initCloud() {
  if (!FCFG.apiKey || !FCFG.projectId) return setSync('Saved on this device');
  try {
    if (!window.firebase?.firestore) for (const src of FB_JS) await loadScript(src);
    const app = firebase.apps.length ? firebase.app() : firebase.initializeApp(FCFG);
    cloud.auth = app.auth(); cloud.db = app.firestore(); cloud.on = true;
    if (view.name === 'settings') render();
    setSync('Sign in to sync', 'warn');
    cloud.auth.onAuthStateChanged(user => {
      const had = cloud.user;
      cloud.user = user || null;
      if (cloud.user && !had) {
        if (sync.uid !== user.uid) sync = { base: null, uid: user.uid };
        syncUp();
      }
      if (!cloud.user) setSync(had ? 'Signed out, saved on this device' : 'Sign in to sync', 'warn');
      if (view.name === 'settings') render();
    });
  } catch (e) {
    console.warn(e); setSync('Cloud not reachable, saved on this device', 'warn');
  }
}
/* Reads the cloud copy and writes ours in one step, so a change made on another device is never overwritten unseen. */
let syncing = null, again = false, lastSync = 0;
function syncUp() {
  clearTimeout(pushTimer);
  if (!cloud.user) return Promise.resolve();
  if (syncing) { again = true; return syncing; }
  syncing = (async () => {
    try {
      do { again = false; await syncOnce(); } while (again);
      lastSync = Date.now(); setSync('Synced', 'ok');
    } catch (e) {
      console.warn(e);
      if (cloud.user) setSync(navigator.onLine ? 'Sync error, saved on this device' : 'Offline, saved on this device', 'warn');
    } finally { syncing = null; }
  })();
  return syncing;
}
async function syncOnce() {
  if (!navigator.onLine) throw new Error('offline');
  const ref = yearDoc(), sent = JSON.parse(JSON.stringify(state)), base = sync.base;
  const result = await cloud.db.runTransaction(async tx => {
    const snap = await tx.get(ref), raw = snap.exists ? snap.data().data : null, at = raw?.updatedAt || 0, mineAt = sent.updatedAt || 0;
    let next = sent;
    if (raw && at !== base && at !== mineAt) {                             // the cloud has something this device hasn't seen
      const changedHere = mineAt && mineAt !== base;
      if (!changedHere) return migrate(raw);
      next = merge(sent, migrate(raw));
      if (next !== sent) next.updatedAt = Math.max(Date.now(), at + 1, mineAt + 1);
    } else if (raw && at === mineAt) return sent;                          // already the same
    tx.set(ref, { data: JSON.parse(JSON.stringify(next)), updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    return next;
  });
  sync.base = result.updatedAt || 0;
  if (result !== sent) {
    if ((state.updatedAt || 0) === (sent.updatedAt || 0)) state = result;
    else { state = merge(state, result); state.updatedAt = Math.max(Date.now(), state.updatedAt + 1); again = true; }   // typed while we waited
    applySettings(); refresh();
  } else if ((state.updatedAt || 0) !== (sent.updatedAt || 0)) again = true;
  store();
}
addEventListener('online', () => { if (cloud.on) syncUp(); else initCloud(); });
document.addEventListener('visibilitychange', () => { if (document.hidden ? (state.updatedAt || 0) !== sync.base : Date.now() - lastSync > 60000) syncUp(); });
addEventListener('storage', e => {                                         // changed in another tab or in the installed app
  if (e.key !== LS_KEY || !e.newValue) return;
  state = readLocal() || state;
  try { sync = { base: null, ...JSON.parse(localStorage.getItem(LS_META)) }; } catch {}
  applySettings(); refresh();
});

/* ---------- to-dos: one-off and repeating ---------- */
const FREQ = { daily: 'Every day', weekdays: 'Every weekday', weekly: 'Every week' };
const repeatsOn = k => state.repeats.filter(r => k >= r.start && (!r.end || k <= r.end) && state.rep[k]?.[r.id] !== 'skip'
  && (r.freq === 'daily' || (r.freq === 'weekdays' ? dow(parse(k)) < 5 : dow(parse(k)) === dow(parse(r.start)))));
const todosFor = k => [...(state.todos[k] || []), ...repeatsOn(k).map(r => ({ id: r.id, text: r.text, freq: r.freq, done: state.rep[k]?.[r.id] === 'done' }))];
const planned = k => todosFor(k).filter(t => !t.freq || t.freq === 'weekly');   // daily ones would mark every single day
function setRep(k, id, v) { const day = state.rep[k] ||= {}; if (v) day[id] = v; else delete day[id]; if (!Object.keys(day).length) delete state.rep[k]; }
function dropTodo(k, id) { state.todos[k] = todosOf(k).filter(x => x.id !== id); if (!state.todos[k].length) delete state.todos[k]; }
/* Unfinished to-dos move to the next day. From a day that has passed they move to today. */
const moveTo = k => { const t = todayKey(), to = k < t ? t : key(addDays(parse(k), 1)); return inYear(parse(to)) ? to : null; };
const movable = k => { const to = moveTo(k); if (!to) return []; const there = repeatsOn(to); return todosFor(k).filter(t => !t.done && !(t.freq && there.some(r => r.id === t.id))); };

/* ---------- goals you can measure, and project progress ----------
   A goal may have target, now and unit, like 10000, 3500 and RM. One without a target is only done or not done. */
const num = v => Math.max(0, parseFloat(String(v).replace(/[^\d.]/g, '')) || 0);
const nice = n => (+n || 0).toLocaleString('en-MY', { maximumFractionDigits: 2 });
const goalPct = g => g.done ? 100 : g.target ? Math.min(100, Math.floor((g.now || 0) / g.target * 100)) : 0;
const allGoalsPct = gs => gs.length ? Math.round(gs.reduce((n, g) => n + goalPct(g), 0) / gs.length) : 0;
function goalText(g) {
  const u = (g.unit || '').trim(), money = /^(rm|myr|usd|sgd|[$€£¥])$/i.test(u);
  return money ? `${u}${nice(g.now)} of ${u}${nice(g.target)}` : `${nice(g.now)} of ${nice(g.target)}${u ? ` ${u}` : ''}`;
}
const goalLine = (g, invite) => g.target
  ? `<button class="gp" data-act="openGoal" data-id="${esc(g.id)}" aria-label="Update progress: ${esc(g.text)}, ${esc(goalText(g))}"><span class="bar"><i style="width:${goalPct(g)}%"></i></span><span class="small">${esc(goalText(g))}</span></button>`
  : invite && !g.done ? `<button class="gp invite small" data-act="openGoal" data-id="${esc(g.id)}" aria-label="Set a target: ${esc(g.text)}">Set a target</button>` : '';
/* Reaching the target ticks the goal. Going back under it unticks it, unless you ticked it yourself. */
function settleGoal(g) {
  const there = g.target > 0 && g.now >= g.target;
  if (there && !g.done) { g.done = g.auto = true; toast('Goal reached. Well done.'); }
  else if (!there && g.done && g.auto) { g.done = false; delete g.auto; toast(''); }
}
const projPct = p => p.tasks?.length ? Math.round(p.tasks.filter(t => t.done).length / p.tasks.length * 100) : p.progress | 0;
const nextStep = p => p.next || p.tasks?.find(t => !t.done)?.text || '';

/* ---------- changing the text of a to-do, goal, habit or project task ---------- */
let editing = null;                                        // { kind, id, d } while its text box is open
const tasksOf = pid => state.projects.find(p => p.id === pid)?.tasks || [];
const editTarget = e => e.kind === 'task' ? tasksOf(e.d).find(x => x.id === e.id) : e.kind === 'goal' ? state.goals.find(x => x.id === e.id) : e.kind === 'habit' ? state.habits.find(x => x.id === e.id)
  : (state.todos[e.d] || []).find(x => x.id === e.id) || state.repeats.find(x => x.id === e.id);
const label = (kind, id, text, d = '', after = '') => editing && editing.kind === kind && editing.id === id && editing.d === d
  ? `<input class="edit" data-edit value="${esc(text)}" enterkeyhint="done" aria-label="New text for: ${esc(text)}">`
  : `<button class="txt" data-act="edit" data-kind="${kind}" data-id="${esc(id)}" data-d="${d}" aria-label="Edit: ${esc(text)}">${esc(text)}${after}</button>`;
function endEdit(el, keep) {                               // an empty box keeps the old text
  const e = editing, t = e && editTarget(e), k = e?.kind === 'habit' ? 'name' : 'text', v = el.value.trim();
  editing = null;
  if (!keep || !t || !v || t[k] === v) return;
  t[k] = v; save();
  if (t.freq) toast('Changed on every day it repeats');
}

/* ---------- short messages, with Undo after a delete ---------- */
let undoFn = null, toastTimer;
function toast(text, undo = null) {
  const el = $('#toast'); if (!el) return;
  undoFn = undo; clearTimeout(toastTimer);
  el.innerHTML = text ? `<span>${esc(text)}</span>${undo ? '<button data-act="undo">Undo</button>' : ''}` : '';
  if (text) toastTimer = setTimeout(() => toast(''), undo ? 8000 : 4000);
}
/* Takes one thing out of a list and offers to put it back in the same place. list() is looked up again, as a sync may have replaced it. */
function removeWithUndo(list, id, drop) {
  const i = list().findIndex(x => x.id === id), t = list()[i]; if (!t) return;
  drop();
  toast(`Deleted “${t.text}”`, () => { if (!list().some(x => x.id === id)) list().splice(i, 0, t); });
}

/* ---------- small builders ---------- */
const todosOf = k => state.todos[k] || (state.todos[k] = []);
function todoList(k, opts = {}) {
  const lis = todosFor(k).map(t => `
    <li class="item ${t.done ? 'done' : ''}">
      <button class="check" data-act="toggleTodo" data-d="${k}" data-id="${esc(t.id)}" aria-pressed="${!!t.done}" aria-label="Done: ${esc(t.text)}"></button>
      ${label('todo', t.id, t.text, k, t.freq ? `<span class="rept">${FREQ[t.freq]}</span>` : '')}
      <button class="icon" data-act="delTodo" data-d="${k}" data-id="${esc(t.id)}" aria-label="Delete: ${esc(t.text)}">×</button>
    </li>`).join('');
  const n = movable(k).length, to = moveTo(k), where = to === todayKey() ? 'today' : k === todayKey() ? 'tomorrow' : 'the next day';
  return `<ul class="list">${lis || (opts.quiet ? '' : '<li class="empty">Nothing planned yet.</li>')}</ul>
    <div class="addrow todoadd"><input data-add="todo" data-d="${k}" enterkeyhint="done" placeholder="${opts.short ? 'Add a to-do' : 'Add a to-do and press Enter'}" aria-label="New to-do for ${longDate(parse(k))}">
      <select data-freq aria-label="Repeat this to-do"><option value="">Once</option><option value="daily">Daily</option><option value="weekdays">Weekdays</option><option value="weekly">Weekly</option></select></div>
    ${n ? `<button class="btn ghost jsmall mover" data-act="moveTodos" data-d="${k}">Move ${n} unfinished to ${where}</button>` : ''}`;
}
function pager(prev, title, next, sub = '') {
  return `<div class="pager">
    <button class="icon" data-act="go" data-to="${prev || ''}" ${prev ? '' : 'disabled'} aria-label="Previous">‹</button>
    <div><h2>${title}</h2>${sub ? `<div class="muted small">${sub}</div>` : ''}</div>
    <button class="icon" data-act="go" data-to="${next || ''}" ${next ? '' : 'disabled'} aria-label="Next">›</button>
  </div>`;
}
function miniMonth(m) {
  const first = new Date(YEAR, m - 1, 1), tk = todayKey();
  let cells = DOW.map(d => `<b>${d[0]}</b>`).join('') + '<span></span>'.repeat(dow(first));
  for (let d = 1; d <= daysIn(m); d++) {
    const dt = new Date(YEAR, m - 1, d), k = key(dt);
    const cls = [planned(k).length || state.notes[k] ? 'has' : '', k === tk ? 'today' : '', dow(dt) > 4 ? 'we' : '', HOLIDAYS[k] ? 'hol' : ''].join(' ');
    cells += `<span class="${cls}"${HOLIDAYS[k] ? ` title="${esc(HOLIDAYS[k])}"` : ''}>${d}</span>`;
  }
  return `<a class="mini" href="#month-${m}"><h3>${MONTHS[m - 1]}</h3><div class="g">${cells}</div></a>`;
}

/* ---------- the moving scenes behind the welcome message ----------
   Drawn here, coloured and moved in style.css. Moving layers repeat every 600 units, so they can slide for ever. */
const SCENES = (() => {
  let seed = 11;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;   // same "random" picture every time
  const f1 = n => n.toFixed(1);
  const copies = inner => [-600, 0, 600].map(o => `<g transform="translate(${o} 0)">${inner}</g>`).join('');
  const hill = (cls, y, h) => `<path class="${cls}" d="M-600 ${y}${[0, 1, 2, 3].map(() => `q150 ${-h} 300 0t300 0`).join('')}V240H-600Z"/>`;
  const puff = (cls, y, s) => `<g class="cloud ${cls}"><path transform="translate(0 ${y}) scale(${s})" d="M20 40a18 18 0 0 1 4-35.5a26 26 0 0 1 48-4a20 20 0 0 1 32 12a14 14 0 0 1 0 27.5z"/></g>`;
  const palm = (x, s, d) => `<g transform="translate(${x} 196) scale(${s})"><path class="trunk" d="M0 0C4-30 2-60 14-92"/><g transform="translate(14 -92)"><g class="fronds" style="--d:${d}s"><path d="M0 0C-20-14-40-6-50 8C-34-4-18-4 0 0z"/><path d="M0 0C-10-22-30-26-42-20C-26-18-12-12 0 0z"/><path d="M0 0C16-20 38-20 48-8C32-14 16-10 0 0z"/><path d="M0 0C20-8 40 2 46 18C32 4 16 2 0 0z"/><path d="M0 0C4-22 16-34 28-36C18-26 8-14 0 0z"/></g></g><circle class="coco" cx="12" cy="-88" r="3.5"/><circle class="coco" cx="18" cy="-87" r="3"/></g>`;

  const sky = `<g class="stars">${[[560, 34, 2], [650, 78, 1.5], [720, 26, 2.5], [800, 62, 1.5], [870, 24, 2], [930, 88, 2], [985, 40, 1.5], [1130, 30, 2], [1165, 96, 2.5], [1010, 108, 1.5]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="--n:${i}"/>`).join('')}
    <path class="shoot" d="M0 0L-70 -26"/></g>
  <g class="sky"><g class="sun"><circle class="rays" cx="1070" cy="66" r="46"/><circle cx="1070" cy="66" r="32"/></g>
  <path class="moon" d="M1078 32a36 36 0 1 0 30 54a30 30 0 0 1-30-54z"/></g>
  ${puff('c1', 22, 1)}${puff('c2', 66, .7)}${puff('c3', 12, .55)}`;

  // meadow: grass and flowers stand on the front hill. They sway in a few mixed groups, which is much lighter than moving each one
  const ground = x => { const t = x % 300 / 300; return 196 + (x < 300 ? -60 : 60) * t * (1 - t); };
  const grass = ['', '', '', ''], flowers = ['', '', ''];
  for (let i = 0; i < 86; i++) {
    const x = Math.min(599, i * 7 + rnd() * 4), h = 9 + rnd() * 10, lean = (rnd() - .5) * 8;
    grass[i % 4] += `<path stroke="${rnd() < .5 ? '#9ccf3d' : '#b5dc4e'}" d="M${f1(x)} ${f1(ground(x) + 3)}q${f1(lean / 2)} ${f1(-h / 2)} ${f1(lean)} ${f1(-h)}"/>`;
  }
  const petals = [['#e4e0ff', '#ffd257'], ['#f6c9bb', '#fff3bf'], ['#ffb38a', '#fffefa'], ['#fffefa', '#ffd257'], ['#c9bdff', '#fffefa']];
  [[40, 1], [95, .8], [160, 1.15], [230, .9], [300, 1], [350, .75], [420, 1.1], [490, .85], [555, 1]].forEach(([x, s], i) => {
    const [petal, eye] = petals[i % 5], y = ground(x) + 2, top = f1(y - 16 * s);
    flowers[i % 3] += `<path class="stem" d="M${x} ${f1(y)}q-2 ${f1(-8 * s)} 0 ${f1(-16 * s)}"/><g class="petals" fill="${petal}">${[0, 72, 144, 216, 288].map(a =>
      `<ellipse cx="${x}" cy="${f1(top - 4 * s)}" rx="${f1(2.6 * s)}" ry="${f1(4.2 * s)}" transform="rotate(${a} ${x} ${top})"/>`).join('')}</g><circle cx="${x}" cy="${top}" r="${f1(2.4 * s)}" fill="${eye}"/>`;
  });
  const sway = (cls, groups) => groups.map((g, i) => `<g class="${cls}" style="--d:${i * .7}s">${copies(g)}</g>`).join('');
  const meadow = `${hill('h1', 168, 52)}${hill('h2', 182, 40)}
  <g class="plane"><g class="bob"><path class="trail" d="M-14 6C-50 22-80-8-120 8S-180 14-200 4"/><path class="wing" d="M34 0L-12-14-3 2z"/><path class="fold" d="M34 0L-3 2-6 15z"/></g></g>
  <g class="front">${hill('h3', 196, 30)}${sway('blade', grass)}${sway('flower', flowers)}</g>`;

  const wave = (cls, y, h) => `<path class="wave ${cls}" d="M-600 ${y}${`q37.5 ${-h} 75 0`.repeat(24)}"/>`;
  const beach = `<rect class="sea" y="132" width="1200" height="80"/>${wave('w1', 140, 5)}${wave('w2', 156, 6)}
  <g class="nearer"><g class="boat"><g class="bob"><path class="hull" d="M-30 0H30L20 12H-20z"/><path class="mast" d="M0 0V-46"/><path class="sail" d="M2-44L26-4H2z"/><path class="sail2" d="M-2-38L-20-4H-2z"/></g></g></g>
  ${wave('w3', 172, 5)}<path class="sand" d="M0 186Q300 172 600 184T1200 180V212H0Z"/>
  <path class="gull g1" d="M0 0q6-6 12 0q6-6 12 0"/><path class="gull g2" d="M0 0q5-5 10 0q5-5 10 0"/>
  ${palm(905, 1, 0)}${palm(965, .78, 1.3)}
  <g class="shells"><circle cx="760" cy="196" r="2.5"/><circle cx="1040" cy="200" r="2"/><circle cx="1150" cy="194" r="2.5"/></g>`;

  // city: each row of buildings ends exactly at 600, so the repeat has no seam
  const buildings = (base, minW, minH, addW, addH, gap) => {
    const list = [];
    for (let x = 0; x < 600;) { let w = minW + rnd() * addW; if (600 - x - w < minW) w = 600 - x; list.push([x, w - gap, minH + rnd() * addH]); x += w; }
    return list.map(([x, w, h]) => [x, base - h, w, h]);
  };
  const block = ([x, y, w, h]) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" rx="3"/>`;
  seed = 5;
  const back = buildings(192, 34, 56, 36, 60, 4), front = buildings(192, 46, 40, 40, 55, 12);
  let windows = '';
  for (const [x, y, w] of front) for (let wy = y + 8; wy < 184; wy += 12) for (let wx = x + 6; wx < x + w - 8; wx += 11) windows += `<rect x="${f1(wx)}" y="${f1(wy)}" width="5" height="6" rx="1"${rnd() < .35 ? ' class="lit"' : ''}/>`;
  const wheels = x => `<circle cx="${-x}" cy="-1" r="4.5" class="tyre"/><circle cx="${x}" cy="-1" r="4.5" class="tyre"/>`;
  const city = `<g class="skyb">${copies(back.map(block).join(''))}</g>
  <g class="skyf">${copies(`<g class="bld">${front.map(block).join('')}</g><g class="wins">${windows}</g>`)}</g>
  <g class="tower"><path d="M1000 192V96h10v96z"/><path d="M996 96h18l-9-34z"/><circle cx="1005" cy="62" r="3" class="beacon"/></g>
  <rect class="road" y="192" width="1200" height="20"/><path class="lane" d="M0 202H1200"/>
  <g class="car car1"><rect x="-22" y="-14" width="44" height="12" rx="5"/><rect x="-12" y="-22" width="24" height="10" rx="4"/>${wheels(12)}</g>
  <g class="car car2"><rect x="-34" y="-20" width="68" height="18" rx="5"/>${wheels(20)}</g>`;

  const house = (x, s, wall) => `<g class="house" transform="translate(${x} 182) scale(${s})"><path class="stilt" d="M-24 0v14M-8 0v14M8 0v14M24 0v14"/><rect x="-30" y="-24" width="60" height="26" rx="2" fill="${wall}"/><path class="roof" d="M-38-22L0-48L38-22z"/><rect class="door" x="-6" y="-16" width="12" height="18"/><rect class="pane" x="12" y="-16" width="10" height="9"/><rect class="pane" x="-22" y="-16" width="10" height="9"/><path class="stairs" d="M-6 2l-10 12"/></g>`;
  const village = `${hill('v1', 160, 40)}${hill('v2', 178, 18)}
  <g class="nearer">${palm(620, .8, .4)}${house(720, 1, '#e8c39e')}${house(840, .85, '#f0d4b0')}${palm(930, .95, 1.1)}${palm(1150, .7, 2)}</g>
  ${hill('v3', 192, 12)}<path class="paddy" d="${[0, 1, 2, 3, 4].map(i => `M0 ${194 + i * 4}Q600 ${190 + i * 4} 1200 ${194 + i * 4}`).join('')}"/>
  <g class="kitespot"><g class="wau"><path class="string" d="M0 18Q-40 80-120 150"/><path class="wtail" d="M-22-10Q0-2 22-10L14-6H-14z"/><path class="wbody" d="M0-26L14-6L0 4L-14-6z"/><path class="wtail2" d="M0 4L-6 18H6z"/></g></g>
  <g class="fflies">${[[640, 150], [700, 170], [780, 160], [880, 175], [990, 150], [1080, 168], [1170, 155]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2" style="--n:${i}"/>`).join('')}</g>`;

  const svg = inner => `<svg class="scene" viewBox="0 0 1200 210" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">${sky}${inner}</svg>`;
  return {   // name, colours for the button in Settings, picture
    meadow: ['Meadow', ['#b9aef6', '#f7bfa3', '#cfe86a'], svg(meadow)],
    beach: ['Beach', ['#9fd3e8', '#fffefa', '#f6dcae'], svg(beach)],
    city: ['City', ['#cfc6f6', '#ada3ec', '#8c86b3'], svg(city)],
    village: ['Village', ['#b5644a', '#e8c39e', '#b5dc4e'], svg(village)],
  };
})();
const sceneName = () => Object.hasOwn(SCENES, state.settings.scene) ? state.settings.scene : 'meadow';
const dayPart = h => h >= 5 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : h >= 18 && h < 20 ? 'evening' : 'night';

/* ---------- the journal page you are writing on ----------
   Opens on today's entry. Nothing is added to the journal until something is typed. */
let page = { date: '', id: null, fresh: false };           // fresh: start a new entry even if the day has one
const turnTo = (date, fresh = false) => { dropBlank(); page = { date, id: null, fresh }; };
function pageEntry() {
  let e = state.journal.find(x => x.id === page.id);
  if (!e && !page.fresh) { e = state.journal.filter(x => x.date === page.date).sort((a, b) => b.at - a.at)[0]; page.id = e?.id || null; }
  return e;
}
function dropBlank() {
  const e = state.journal.find(x => x.id === page.id);
  if (e && !e.text.trim()) { state.journal = state.journal.filter(x => x !== e); save(); }
}

/* ---------- views ---------- */
const views = {
  dashboard() {
    const fd = focusDate(), fk = key(fd), wn = weekOf(fd);
    const tk = dashDay && inYear(parse(dashDay)) ? dashDay : fk;
    const gDone = state.goals.filter(g => g.done).length, gTotal = state.goals.length;
    const pct = allGoalsPct(state.goals);
    const ts = todosFor(fk), left = ts.filter(t => !t.done).length;
    const hDone = state.habits.filter(h => state.ticks[h.id]?.[fk]).length;
    const hDue = state.habits.filter(h => state.ticks[h.id]?.[fk] || !weekly(h) || weekCount(h, wn) < h.per).length;   // a met weekly target is a rest day
    const active = state.projects.filter(p => p.status !== 'Done');
    const mn = fd.getMonth() + 1, mo = state.months[mn] || {}, wk = state.weeks[weekKey(wn)] || {};
    const tile = (href, c, label, big, sub) => `<a class="hcard" href="${href}" style="--c:${c}"><b>${label}</b><div class="big">${big}</div><div class="small">${sub}</div></a>`;
    const start = (href, c, label, text) => `<a class="hcard start" href="${href}" style="--c:${c}"><b>${label}</b><div>${text}</div></a>`;
    const day = inYear(now()) ? 'today' : '1 Jan';
    const tiles = (gTotal ? tile('#year', PASTELS[0], 'Yearly goals', `${gDone}/${gTotal}`, `${pct}% of the way`) : start('#year', PASTELS[0], 'Yearly goals', 'Add your first goal'))
      + (ts.length ? tile(`#week-${wn}`, PASTELS[3], 'To-dos left', left, `of ${ts.length} for ${day}`) : start(`#week-${wn}`, PASTELS[3], 'To-dos', `Plan something for ${day}`))
      + (state.habits.length ? tile('#habits', PASTELS[2], 'Habits ticked', hDue ? `${hDone}/${hDue}` : 'Rest', hDue ? `${inYear(now()) ? '' : 'on '}${day}` : 'weekly targets met') : start('#habits', PASTELS[2], 'Habits', 'Start your first habit'))
      + (state.projects.length ? tile('#projects', PASTELS[1], 'Active projects', active.length, `${state.projects.length - active.length} done`) : start('#projects', PASTELS[1], 'Projects', 'Add your first project'));
    const focus = `
      <label><span class="muted small"><b>Focus for ${MONTHS[mn - 1]}</b></span><input data-f="monthFocus" data-m="${mn}" value="${esc(mo.focus)}" placeholder="What matters most this month?"></label>
      <label><span class="muted small"><b>${weekName(wn)} focus</b></span><input data-f="weekFocus" data-w="${wn}" value="${esc(wk.focus)}" placeholder="One thing for this week"></label>`;
    const ticks = state.habits.map(h => {
      const on = state.ticks[h.id]?.[fk];
      return `<button class="ht ${on ? 'on' : ''}" style="--c:${h.color}" data-act="tick" data-h="${h.id}" data-d="${fk}" aria-pressed="${!!on}">${esc(h.name)}${weekly(h) ? ` <span class="wk">${weekCount(h, wn)}/${h.per}</span>` : ''}</button>`;
    }).join('');
    const goals = state.goals.slice(0, 4).map(g => `
      <li class="item goal ${g.done ? 'done' : ''}">
        <button class="check" data-act="toggleGoal" data-id="${g.id}" aria-pressed="${!!g.done}" aria-label="Done: ${esc(g.text)}"></button>
        ${label('goal', g.id, g.text)}
        <span class="chip" style="background:${AREAS[g.area] || PASTELS[0]}">${esc(g.area)}</span>${goalLine(g)}
      </li>`).join('');
    const next = [...Array(7)].map((_, i) => addDays(fd, i + 1)).filter(inYear);
    const ups = next.map(dt => {
      const k = key(dt), n = planned(k).length, hol = HOLIDAYS[k];
      if (!n && !hol && !state.notes[k]) return '';
      const what = [hol && esc(hol), n && `${n} to-do${n > 1 ? 's' : ''}`, state.notes[k] && 'Note'].filter(Boolean).join(' · ');
      return `<button class="dup" data-act="openDay" data-d="${k}"><b>${DOW[dow(dt)]} ${short(dt)}</b><span class="muted small">${what}</span></button>`;
    }).join('') || (next.length ? `<p class="empty">Nothing planned. <a href="#week-${weekOf(next[0])}">Plan the week</a></p>` : '<p class="empty">That is the end of 2027.</p>');
    const projs = active.slice(0, 4).map(p => `<a class="dproj" href="#projects">
        <div class="prow"><b>${esc(p.name)}</b><span class="chip" style="background:${STATUS[p.status] || PASTELS[0]}">${esc(p.status)}</span></div>
        <div class="bar"><i style="width:${projPct(p)}%"></i></div>
        <span class="muted small">${nextStep(p) ? `Next: ${esc(nextStep(p))}` : `${projPct(p)}% done`}</span></a>`).join('') || `<p class="empty">${state.projects.length ? 'No active projects.' : 'No projects yet. <a href="#projects">Add your first project</a>'}</p>`;
    const hr = now().getHours(), nm = userName().trim();
    const hello = hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    const when = inYear(now()) ? 'today' : 'on 1 January';
    const cheer = !ts.length ? (inYear(now()) ? 'A fresh page today. What would make it a good day?' : 'A fresh year is waiting. What would make it a good one?')
      : left ? `You have ${left} to-do${left > 1 ? 's' : ''} left ${when}. One step at a time.` : `Every to-do ${inYear(now()) ? 'for today' : when} is done. Well done.`;
    return `<div class="grid dash">
      <section class="welcome ${dayPart(hr)} sc-${sceneName()}" style="--at:-${Math.round(performance.now())}ms">
        ${SCENES[sceneName()][2]}
        <p class="wkick">${hello}${nm ? ',' : ''}</p>
        <h2 class="wname">${nm ? `Welcome, ${esc(nm)}` : 'Welcome back'}</h2>
        <p class="wsub">${cheer}</p>
      </section>
      <section class="card">
        <div class="head" style="margin-bottom:0"><div><h2>${inYear(now()) ? 'Today' : 'First day of 2027'}</h2>
          <div class="muted small">${longDate(fd)}${HOLIDAYS[fk] ? ` · ${esc(HOLIDAYS[fk])}` : ''}${state.word ? ` · Word of the year: <b>${esc(state.word)}</b>` : ''}</div></div>
          <a class="btn ghost" href="#week-${wn}">Open the week</a></div>
        <div class="focuses">${focus}</div>
      </section>
      <div class="hsum">${tiles}</div>
      <div class="cols">
        <div class="stack-col">
          <section class="card"><div class="head"><h2>To-dos</h2>
            <span class="tdpick">${tk !== fk ? `<button class="btn ghost jsmall" data-act="dashToday">Back to ${inYear(now()) ? 'today' : '1 Jan'}</button>` : ''}
            <input type="date" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${tk}" data-act-change="dashDate" aria-label="Pick a day for to-dos" style="width:auto"></span></div>
            ${tk !== fk ? `<div class="muted small" style="margin:-4px 0 8px">${longDate(parse(tk))}</div>` : ''}${todoList(tk)}</section>
          <section class="card"><div class="head"><h2>Habits</h2><a href="#habits" class="small">See the tracker</a></div>
            ${ticks ? `<div class="hticks">${ticks}</div>` : '<p class="empty">No habits yet. <a href="#habits">Start your first habit</a></p>'}</section>
        </div>
        <div class="stack-col">
          <section class="card"><div class="head"><h2>Goals</h2><a href="#year" class="small">All goals</a></div>
            ${gTotal ? `<div class="bar" role="img" aria-label="${pct}% of the way through your goals"><i style="width:${pct}%"></i></div>
            <ul class="list" style="margin-top:12px">${goals}</ul>` : '<p class="empty">No goals yet. <a href="#year">Add your first goal</a></p>'}</section>
          <section class="card"><div class="head"><h2>Coming up</h2><span class="muted small">Next 7 days</span></div><div class="dups">${ups}</div></section>
          <section class="card"><div class="head"><h2>Projects</h2><a href="#projects" class="small">All projects</a></div><div class="dprojs">${projs}</div></section>
        </div>
      </div>
    </div>`;
  },

  year() {
    const done = state.goals.filter(g => g.done).length, total = state.goals.length;
    const pct = allGoalsPct(state.goals);
    const fd = focusDate(), fk = key(fd);
    const goals = state.goals.map(g => `
      <li class="item goal ${g.done ? 'done' : ''}">
        <button class="check" data-act="toggleGoal" data-id="${g.id}" aria-pressed="${!!g.done}" aria-label="Done: ${esc(g.text)}"></button>
        ${label('goal', g.id, g.text)}
        <span class="chip" style="background:${AREAS[g.area] || PASTELS[0]}">${esc(g.area)}</span>
        <button class="icon" data-act="delGoal" data-id="${g.id}" aria-label="Delete goal">×</button>${goalLine(g, true)}
      </li>`).join('') || '<li class="empty">Add your first goal for 2027.</li>';
    return `<div class="cols">
      <div class="stack-col">
        <section class="card">
          <label class="word"><span class="muted small"><b>My word for 2027</b></span>
            <input data-f="word" value="${esc(state.word)}" placeholder="e.g. Steady"></label>
          <div class="head"><h2>Yearly goals</h2><span class="muted small"><b>${done}</b> of ${total} done</span></div>
          <div class="bar" aria-label="${pct}% of the way through your goals"><i style="width:${pct}%"></i></div>
          <ul class="list" style="margin-top:12px">${goals}</ul>
          <div class="addrow">
            <input data-add="goal" id="goalText" placeholder="New goal, then press Enter" aria-label="New goal">
            <select id="goalArea" aria-label="Area">${Object.keys(AREAS).map(a => `<option>${a}</option>`).join('')}</select>
            <button class="btn" data-act="addGoal">Add</button>
          </div>
        </section>
        <section class="card">
          <div class="head"><h2>${inYear(now()) ? 'Today' : 'First day of 2027'}</h2><a href="#week-${weekOf(fd)}" class="small">Open the week</a></div>
          <p class="muted small" style="margin:-8px 0 8px">${longDate(fd)}</p>
          ${todoList(fk)}
        </section>
      </div>
      <section class="card">
        <div class="head"><h2>Year at a glance</h2><span class="muted small">Tap a month to plan it</span></div>
        <div class="months">${MONTHS.map((_, i) => miniMonth(i + 1)).join('')}</div>
      </section>
    </div>`;
  },

  month(m) {
    m = Math.min(12, Math.max(1, m || focusDate().getMonth() + 1));
    const first = new Date(YEAR, m - 1, 1), start = addDays(first, -dow(first)), tk = todayKey();
    const weeks = Math.ceil((dow(first) + daysIn(m)) / 7);
    let agenda = '', cells = DOW.map(d => `<div class="dow">${d}</div>`).join('');
    for (let i = 0; i < weeks * 7; i++) {
      const dt = addDays(start, i), k = key(dt), out = dt.getMonth() !== m - 1;
      const all = todosFor(k), ts = planned(k), note = state.notes[k] || '', hol = HOLIDAYS[k] || '';
      const shown = ts.slice(0, 3).map(t => `<span class="t ${t.done ? 'd' : ''}">${esc(t.text)}</span>`).join('');
      const has = ts.length || note, more = ts.length - 3;
      const label = [longDate(dt), hol, all.length && `${all.length} to-do${all.length > 1 ? 's' : ''}`, note && 'has a note'].filter(Boolean).join(', ');
      if (!out && (has || hol)) agenda += `<button class="dup" data-act="openDay" data-d="${k}"><b>${DOW[dow(dt)]} ${dt.getDate()}</b><span class="small">${hol ? `<span class="holname">${esc(hol)}</span>` : ''}${ts.map(t => `<span class="${t.done ? 'struck' : ''}">${esc(t.text)}</span>`).join('')}${note ? `<span class="muted">${esc(note)}</span>` : ''}</span></button>`;
      cells += inYear(dt)
        ? `<button class="day ${out ? 'out' : ''} ${k === tk ? 'today' : ''} ${has ? 'has' : ''} ${hol ? 'hol' : ''}" data-act="openDay" data-d="${k}" aria-label="${esc(label)}">
            <span class="n">${dt.getDate()}</span>${hol ? `<span class="hn">${esc(hol)}</span>` : ''}${shown}${more > 0 ? `<span class="more">+${more} more</span>` : ''}
            ${note ? `<span class="nt">${esc(note)}</span>` : ''}</button>`
        : `<div class="day out"><span class="n">${dt.getDate()}</span></div>`;
    }
    const mo = state.months[m] || {};
    return `<section class="card monthcard">
      <div class="head">${pager(m > 1 ? `month-${m - 1}` : '', `${MONTHS[m - 1]} ${YEAR}`, m < 12 ? `month-${m + 1}` : '')}
        <a class="btn ghost" href="#week-${weekOf(first)}">Week view</a></div>
      <label class="word"><span class="muted small"><b>Focus for ${MONTHS[m - 1]}</b></span>
        <input data-f="monthFocus" data-m="${m}" value="${esc(mo.focus)}" placeholder="What matters most this month?"></label>
      <div class="mgrid">${cells}</div>
      <p class="note">Tap a day to add to-dos and notes. ${Object.hasOwn(REGIONS, state.settings.region) ? `Holidays are for ${REGIONS[state.settings.region]}.` : 'National holidays only. <a href="#settings">Choose your state</a> to add its own.'}${Object.keys(HOLIDAYS).some(k => k.startsWith(`${YEAR}-${pad(m)}`) && HOLIDAYS[k].includes('*')) ? ' * This date can still change.' : ''}</p>
      ${agenda ? `<div class="agenda"><h3>In ${MONTHS[m - 1]}</h3><div class="dups">${agenda}</div></div>` : ''}
    </section>`;
  },

  week(n) {
    n = Math.min(LAST_WEEK, Math.max(FIRST_WEEK, n ?? weekOf(focusDate())));
    const ws = weekStart(n), we = addDays(ws, 6), tk = todayKey(), wk = state.weeks[weekKey(n)] || {};
    const days = [...Array(7)].map((_, i) => {
      const dt = addDays(ws, i), k = key(dt);
      if (!inYear(dt)) return `<section class="card wday outside" style="--c:var(--line)"><div class="dh"><h3>${DOW_LONG[i]}</h3><span class="muted small">${short(dt)} ${dt.getFullYear()}</span></div><p class="empty">Outside 2027</p></section>`;
      const ticks = state.habits.map(h => {
        const on = state.ticks[h.id]?.[k];
        return `<button class="ht ${on ? 'on' : ''}" style="--c:${h.color}" data-act="tick" data-h="${h.id}" data-d="${k}" aria-pressed="${!!on}">${esc(h.name)}</button>`;
      }).join('');
      return `<section class="card wday ${k === tk ? 'today' : ''}" style="--c:${PASTELS[i % 6]}">
        <div class="dh"><h3>${DOW_LONG[i]}</h3><span class="muted small">${short(dt)}</span></div>
        ${HOLIDAYS[k] ? `<div class="holname small">${esc(HOLIDAYS[k])}</div>` : ''}${todoList(k, { short: true })}
        ${ticks ? `<div class="hticks">${ticks}</div>` : ''}
      </section>`;
    }).join('');
    const opts = [...Array(LAST_WEEK - FIRST_WEEK + 1)].map((_, i) => i + FIRST_WEEK).map(i => `<option value="${i}" ${i === n ? 'selected' : ''}>${weekName(i)} · ${short(weekStart(i))}</option>`).join('');
    return `<div class="grid">
      <section class="card">
        <div class="head">${pager(n > FIRST_WEEK ? `week-${n - 1}` : '', weekName(n), n < LAST_WEEK ? `week-${n + 1}` : '', `${short(ws)} to ${short(we)}`)}
          <select data-act-change="jumpWeek" aria-label="Jump to week" style="width:auto">${opts}</select></div>
        <label class="word"><span class="muted small"><b>This week's focus</b></span>
          <input data-f="weekFocus" data-w="${n}" value="${esc(wk.focus)}" placeholder="One thing that would make this week a win"></label>
      </section>
      <div class="wdays">${days}</div>
      <section class="card"><h2 style="margin-bottom:10px">Notes for the week</h2>
        <textarea data-f="weekNotes" data-w="${n}" placeholder="Ideas, wins, things to remember">${esc(wk.notes)}</textarea></section>
    </div>`;
  },

  habits(m) {
    m = Math.min(12, Math.max(1, m || focusDate().getMonth() + 1));
    const tk = todayKey(), n = daysIn(m);
    const heads = [...Array(n)].map((_, i) => `<th>${i + 1}<br>${DOW[dow(new Date(YEAR, m - 1, i + 1))][0]}</th>`).join('');
    const rows = state.habits.map(h => {
      const t = state.ticks[h.id] || {};
      let count = 0;
      const cells = [...Array(n)].map((_, i) => {
        const k = key(new Date(YEAR, m - 1, i + 1)), on = !!t[k]; if (on) count++;
        return `<td><button class="tick ${on ? 'on' : ''} ${k === tk ? 'today' : ''}" style="--c:${h.color}" data-act="tick" data-h="${h.id}" data-d="${k}" aria-pressed="${on}" aria-label="${esc(h.name)} on ${k}"></button></td>`;
      }).join('');
      return `<tr><td class="name"><div class="hname"><span class="dot" style="background:${h.color}"></span>${label('habit', h.id, h.name)}</div></td>${cells}<td class="stat">${weekly(h) ? `${count} days` : `${count}/${n}`}</td>
        <td><button class="icon" data-act="delHabit" data-id="${h.id}" aria-label="Delete habit">×</button></td></tr>`;
    }).join('');
    const sums = state.habits.map(h => {
      const s = streaks(h), w = weekly(h);
      return `<div class="hcard" style="--c:${h.color}"><b>${esc(h.name)}</b><div class="big">${s.cur}</div>
        <div class="small">${w ? 'week' : 'day'} streak now · best ${s.best} · ${s.total} days this year</div>
        <div class="hper"><select data-f="habit" data-id="${esc(h.id)}" data-k="per" data-rerender="1" aria-label="How often: ${esc(h.name)}">${perOptions(h.per)}</select>${w ? `<span class="small"><b>${s.week} of ${h.per}</b> this week</span>` : ''}</div></div>`;
    }).join('');
    return `<div class="grid hgrid">
      ${sums ? `<div class="hsum">${sums}</div>` : ''}
      <section class="card">
        <div class="head">${pager(m > 1 ? `habits-${m - 1}` : '', `${MONTHS[m - 1]} habits`, m < 12 ? `habits-${m + 1}` : '')}</div>
        ${state.habits.length ? `<div class="scroll"><table><thead><tr><th></th>${heads}<th></th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="empty">Add a habit you want to keep, like reading or the gym.</p>'}
        <div class="addrow"><input data-add="habit" id="habitName" placeholder="New habit, then press Enter" aria-label="New habit"><select id="habitPer" aria-label="How often">${perOptions(7)}</select><button class="btn" data-act="addHabit">Add habit</button></div>
      </section>
    </div>`;
  },

  stats() {
    // Repeating to-dos count up to today, plus any later ones already ticked, so a daily one doesn't add the whole year at once.
    const tk = todayKey();
    const perMonth = MONTHS.map((_, i) => {
      const all = [...Array(daysIn(i + 1))].flatMap((_, d) => { const k = key(new Date(YEAR, i, d + 1)); return todosFor(k).filter(t => !t.freq || k <= tk || t.done); });
      return { done: all.filter(t => t.done).length, total: all.length };
    });
    const habitMonth = MONTHS.map((_, i) => state.habits.reduce((n, h) =>
      n + Object.entries(state.ticks[h.id] || {}).filter(([k, v]) => v && k.startsWith(`${YEAR}-${pad(i + 1)}`)).length, 0));
    const areas = Object.keys(AREAS).map(a => { const g = state.goals.filter(x => x.area === a); return { a, done: g.filter(x => x.done).length, total: g.length, pct: allGoalsPct(g) }; }).filter(x => x.total);
    const tDone = perMonth.reduce((n, m) => n + m.done, 0), tAll = perMonth.reduce((n, m) => n + m.total, 0);
    const gDone = state.goals.filter(g => g.done).length;
    const ticksAll = habitMonth.reduce((a, b) => a + b, 0);
    const W = 600, H = 200, P = 28, bw = (W - P * 2) / 12;
    const bars = (name, vals, fill, back) => {
      const max = Math.max(1, ...vals.map(v => back ? v.total : v));
      const said = vals.map((v, i) => (back ? v.total : v) ? `${MONTHS[i]} ${back ? `${v.done} of ${v.total} done` : v}` : '').filter(Boolean).join(', ') || 'nothing yet';
      return `<svg viewBox="0 ${back ? -44 : -24} ${W} ${H + (back ? 68 : 48)}" class="chart" role="img" aria-label="${name}: ${said}">${vals.map((v, i) => {
        const x = P + i * bw + bw * 0.18, w = bw * 0.64;
        const val = back ? v.done : v, tot = back ? v.total : 0;
        const hb = tot / max * H, hv = val / max * H;
        return `${back ? `<rect x="${x}" y="${H - hb}" width="${w}" height="${hb}" rx="5" fill="var(--acc-soft)"/>` : ''}
          <rect x="${x}" y="${H - hv}" width="${w}" height="${hv}" rx="5" fill="${fill}"><title>${MONTHS[i]}: ${back ? `${val} of ${tot} done` : val}</title></rect>
          ${(back ? tot : val) ? `<text x="${x + w / 2}" y="${H - Math.max(hb, hv) - 5}" text-anchor="middle" class="cv">${back ? `<tspan x="${x + w / 2}" dy="-1.1em">${val}</tspan><tspan x="${x + w / 2}" dy="1.1em">of ${tot}</tspan>` : val}</text>` : ''}
          <text x="${x + w / 2}" y="${H + 18}" text-anchor="middle" class="cl">${MONTHS[i].slice(0, 3)}</text>`;
      }).join('')}<line x1="${P}" x2="${W - P}" y1="${H}" y2="${H}" stroke="var(--line)"/></svg>`;
    };
    const hbar = (label, done, total, c, text) => `<div class="hrow"><span class="hl" title="${esc(label)}">${esc(label)}</span>
      <div class="bar"><i style="width:${total ? Math.round(done / total * 100) : 0}%;background:${c}"></i></div><span class="muted small">${text || `${done}/${total}`}</span></div>`;
    const tiles = [['To-dos done', `${tDone}/${tAll}`, PASTELS[3]], ['Goals done', `${gDone}/${state.goals.length}`, PASTELS[0]], ['Habit ticks', ticksAll, PASTELS[2]], ['Journal entries', state.journal.length, PASTELS[1]]]
      .map(([l, v, c]) => `<div class="hcard" style="--c:${c}"><b>${l}</b><div class="big">${v}</div></div>`).join('');
    return `<div class="grid">
      <section class="card"><div class="head" style="margin-bottom:4px"><h2>Your 2027 at a glance</h2></div>
        <p class="muted small" style="margin:0">Charts update as you tick to-dos, habits, goals and projects.</p></section>
      <div class="hsum stiles">${tiles}</div>
      <section class="card"><div class="head"><h2>To-dos by month</h2><span class="muted small">Dark = done, light = planned</span></div>${bars('To-dos by month', perMonth, 'var(--acc)', true)}</section>
      <section class="card"><div class="head"><h2>Habit ticks by month</h2><span class="muted small">All habits added up</span></div>${bars('Habit ticks by month', habitMonth, '#9ccf3d', false)}</section>
      <div class="cols">
        <section class="card"><div class="head"><h2>Goals by area</h2></div>${areas.length ? areas.map(x => hbar(x.a, x.pct, 100, AREAS[x.a], `${x.done}/${x.total}`)).join('') : '<p class="empty">Add goals on the Year page to see them here.</p>'}</section>
        <section class="card"><div class="head"><h2>Projects</h2></div>${state.projects.length ? state.projects.map(p => hbar(p.name, projPct(p), 100, STATUS[p.status] || PASTELS[0], `${projPct(p)}%`)).join('') : '<p class="empty">No projects yet.</p>'}</section>
      </div>
    </div>`;
  },

  projects() {
    const counts = Object.keys(STATUS).map(s => `<span class="chip" style="background:${STATUS[s]}">${s} · ${state.projects.filter(p => p.status === s).length}</span>`).join('');
    const cards = state.projects.map(p => `
      <section class="card proj" style="--c:${STATUS[p.status] || PASTELS[0]}">
        <div class="prow"><input class="pname" data-f="proj" data-id="${p.id}" data-k="name" value="${esc(p.name)}" aria-label="Project name">
          <button class="icon" data-act="delProj" data-id="${p.id}" aria-label="Delete project">×</button></div>
        <div class="prow"><select data-f="proj" data-id="${p.id}" data-k="status" data-rerender="1" aria-label="Status" style="width:auto">
          ${Object.keys(STATUS).map(s => `<option ${s === p.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <span class="chip" style="background:${STATUS[p.status]}">${esc(p.status)}</span></div>
        ${p.tasks?.length ? `<div><div class="prow"><label style="flex:1">Progress</label><span class="muted small">${p.tasks.filter(t => t.done).length} of ${p.tasks.length} tasks</span><span class="pct">${projPct(p)}%</span></div>
          <div class="bar" role="img" aria-label="${projPct(p)}% done"><i style="width:${projPct(p)}%"></i></div></div>`
        : `<div><label for="pr-${p.id}">Progress</label>
          <div class="prow"><input type="range" id="pr-${p.id}" min="0" max="100" step="5" value="${p.progress | 0}" data-f="proj" data-id="${p.id}" data-k="progress"><span class="pct" id="pct-${p.id}">${p.progress | 0}%</span></div></div>`}
        <div><label>Tasks</label>
          <ul class="list">${(p.tasks || []).map(t => `<li class="item ${t.done ? 'done' : ''}"><button class="check" data-act="toggleTask" data-d="${esc(p.id)}" data-id="${esc(t.id)}" aria-pressed="${!!t.done}" aria-label="Done: ${esc(t.text)}"></button>
            ${label('task', t.id, t.text, p.id)}<button class="icon" data-act="delTask" data-d="${esc(p.id)}" data-id="${esc(t.id)}" aria-label="Delete: ${esc(t.text)}">×</button></li>`).join('')}</ul>
          <input data-add="task" data-d="${esc(p.id)}" enterkeyhint="done" placeholder="Add a task and press Enter" aria-label="New task for ${esc(p.name)}" style="margin-top:6px"></div>
        <div><label for="nx-${p.id}">Next step</label><input id="nx-${p.id}" data-f="proj" data-id="${p.id}" data-k="next" value="${esc(p.next)}" placeholder="The very next small action"></div>
        <div><label for="no-${p.id}">Notes</label><textarea id="no-${p.id}" data-f="proj" data-id="${p.id}" data-k="notes" placeholder="Links, ideas, blockers">${esc(p.notes)}</textarea></div>
      </section>`).join('');
    return `<div class="grid">
      <section class="card"><div class="head"><h2>Side projects</h2></div>
        <div class="kanban">${counts}</div>
        <div class="addrow" style="margin-top:0"><input data-add="proj" id="projName" placeholder="New project name, then press Enter" aria-label="New project"><button class="btn" data-act="addProj">Add project</button></div>
      </section>
      ${cards ? `<div class="pgrid">${cards}</div>` : '<p class="empty">No projects yet.</p>'}
    </div>`;
  },

  journal() {
    const editingEntry = e => e.done === false || (e.done === undefined && !e.text);
    const today = key(focusDate()), open = pageEntry();
    const entries = state.journal.filter(e => e !== open).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.at - a.at).map(e => `
      <article class="jentry">
        <div class="jhead"><span class="jdate">${e.date ? esc(longDate(parse(e.date))) : 'No date'}</span>
          <span class="jacts">${editingEntry(e)
            ? `<button class="btn jsmall" data-act="doneEntry" data-id="${e.id}">Done</button>`
            : `<button class="btn ghost jsmall" data-act="editEntry" data-id="${e.id}">Edit</button>`}
          <button class="icon" data-act="delEntry" data-id="${e.id}" aria-label="Delete entry">×</button></span></div>
        ${editingEntry(e)
          ? `<textarea data-f="entry" data-id="${e.id}" aria-label="Journal entry" placeholder="Write how today went…">${esc(e.text)}</textarea>`
          : `<div class="jtext">${e.text ? esc(e.text) : '<span class="muted">Nothing written yet. Tap Edit to write.</span>'}</div>`}
      </article>`).join('');
    return `<div class="journal">
      <section class="jcover">
        <p class="jkicker">A letter to 2027</p>
        <h2 class="jtitle">The Art of Becoming</h2>
        <p class="jquote">“I want to collect moments, not just milestones.”</p>
        ${JOURNAL_URL ? `<a class="btn jbtn" href="${esc(JOURNAL_URL)}" target="_blank" rel="noopener">Read the journal</a>` : ''}
      </section>
      <section class="card jwrite">
        <div class="head"><h2 class="jh">${page.date === today ? (inYear(now()) ? 'Write today' : 'First page of 2027') : 'Write about this day'}</h2>
          <input type="date" value="${page.date}" data-act-change="turnPage" aria-label="Entry date" style="width:auto"></div>
        <p class="muted small" style="margin:-6px 0 10px">${longDate(parse(page.date))}</p>
        <textarea class="jpage" data-f="page" data-id="${open?.id || ''}" aria-label="Journal entry for ${longDate(parse(page.date))}" placeholder="Write how the day went. A sentence is enough.">${esc(open?.text)}</textarea>
        <div class="row" style="justify-content:space-between;margin-top:10px"><span class="muted small">Saved as you type</span><button class="btn" data-act="donePage">Done</button></div>
      </section>
      ${entries ? `<div class="jlist">${entries}</div>` : open ? '' : '<p class="empty jempty">Your entries will be listed here.</p>'}
    </div>`;
  },

  settings() {
    const pal = Object.entries(PALETTES).map(([k, [name, cols]]) => `
      <button class="palopt ${state.settings.palette === k ? 'on' : ''}" data-act="palette" data-p="${k}">
        <span class="strip">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${name}</b></button>`).join('');
    const scenes = Object.entries(SCENES).map(([k, [name, cols]]) => `
      <button class="palopt ${sceneName() === k ? 'on' : ''}" data-act="scene" data-s="${k}" aria-pressed="${sceneName() === k}">
        <span class="strip">${cols.map(c => `<i style="background:${c}"></i>`).join('')}</span><b>${name}</b></button>`).join('');
    let sync;
    if (!cloud.on) sync = `<p>Your planner is saved in this browser only. To keep it safe for years and use it on your phone and computer, add your Firebase keys to <code>config.js</code>. The README has the steps.</p>`;
    else if (!cloud.user) sync = `<form class="form" id="signInForm"><p>Sign in with the account you added in Firebase.</p>
        <input type="email" id="email" autocomplete="email" placeholder="you@example.com" aria-label="Email">
        <input type="password" id="password" autocomplete="current-password" placeholder="Password" aria-label="Password">
        <div class="row"><button class="btn" data-act="signIn">Sign in</button><button class="btn ghost" data-act="resetPw">Forgot password</button></div>
        <p class="small muted" id="authMsg"></p></form>`;
    else sync = `<div class="row"><span>Signed in as <b>${esc(cloud.user.email)}</b></span><button class="btn ghost" data-act="syncNow">Sync now</button><button class="btn ghost" data-act="signOut">Sign out</button></div>`;
    return `<div class="grid">
      <section class="card"><div class="head"><h2>Your name</h2></div>
        <input data-f="uname" value="${esc(userName())}" placeholder="Your name" aria-label="Your name for the welcome message" autocomplete="given-name" style="max-width:520px"></section>
      <section class="card"><div class="head"><h2>Public holidays</h2></div>
        <select data-act-change="region" aria-label="Your state, for public holidays" style="max-width:520px"><option value="">National holidays only</option>${Object.entries(REGIONS).map(([k, n]) => `<option value="${k}" ${state.settings.region === k ? 'selected' : ''}>${n}</option>`).join('')}</select></section>
      <section class="card"><div class="head"><h2>Welcome scene</h2><span class="muted small">Changes with the time of day</span></div><div class="pal">${scenes}</div></section>
      <section class="card"><div class="head"><h2>Colours</h2></div><div class="pal">${pal}</div></section>
      <section class="card"><div class="head"><h2>Cloud saving</h2></div>${sync}</section>
      <section class="card"><div class="head"><h2>Backup</h2></div>
        <div class="form">
          <p class="muted">Keep a copy of everything as a JSON file, or bring one back.</p>
          <div class="row"><button class="btn" data-act="download">Download backup</button><button class="btn ghost" data-act="copy">Copy as text</button></div>
          <label class="small filepick"><b>Restore from a backup file</b><input type="file" id="importFile" accept=".json,application/json"></label>
          <textarea id="importText" placeholder="…or paste backup text here"></textarea>
          <div class="row"><button class="btn ghost" data-act="import">Restore backup</button></div>
          <p class="small muted" id="dataMsg" role="status"></p>
        </div></section>
      <section class="card dangerzone"><div class="head"><h2>Danger zone</h2></div>
        <p>Clear everything empties the whole planner: goals, to-dos, notes, habits, projects and journal entries. It also clears the copy in Firebase. A backup downloads first.</p>
        <button class="btn danger" data-act="reset">Clear everything…</button>
        <p class="small muted" id="dangerMsg" role="status"></p></section>
    </div>`;
  }
};

/* A habit is for every day, or for a number of days a week (per, 1 to 6). Those count streaks in weeks, so rest days are fine. */
const weekly = h => h.per > 0 && h.per < 7;
const weekCount = (h, n) => [...Array(7)].filter((_, i) => state.ticks[h.id]?.[key(addDays(weekStart(n), i))]).length;
const perOptions = per => [7, 1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${n === (per || 7) ? 'selected' : ''}>${n === 7 ? 'Every day' : n === 1 ? 'Once a week' : `${n} times a week`}</option>`).join('');
function streaks(h) {
  const t = state.ticks[h.id] || {}, total = Object.values(t).filter(Boolean).length;
  const last = new Date(YEAR, 11, 31);
  let best = 0, run = 0, cur = 0, d = inYear(now()) ? now() : now() > last ? last : null;
  if (weekly(h)) {
    const met = n => n >= FIRST_WEEK && weekCount(h, n) >= h.per;
    for (let n = FIRST_WEEK; n <= LAST_WEEK; n++) { run = met(n) ? run + 1 : 0; best = Math.max(best, run); }
    if (d) { let n = weekOf(d); if (!met(n)) n--; while (met(n)) { cur++; n--; } }                 // this week may still be on its way
    return { cur, best, total, week: d ? weekCount(h, weekOf(d)) : 0 };
  }
  for (let x = new Date(YEAR, 0, 1); inYear(x); x = addDays(x, 1)) { if (t[key(x)]) { run++; best = Math.max(best, run); } else run = 0; }
  if (d) { if (!t[key(d)]) d = addDays(d, -1); while (inYear(d) && t[key(d)]) { cur++; d = addDays(d, -1); } }
  return { cur, best, total };
}

/* ---------- day sheet (month view) ---------- */
function openDay(k) {
  const dt = parse(k);
  $('#sheet').innerHTML = `<div class="head"><h2>${longDate(dt)}</h2><button class="icon" data-act="closeModal" aria-label="Close">×</button></div>
    ${HOLIDAYS[k] ? `<div class="holname">${esc(HOLIDAYS[k])}</div>` : ''}<div id="dayTodos">${todoList(k)}</div>
    <h3 style="margin:16px 0 6px">Notes</h3>
    <textarea data-f="dayNote" data-d="${k}" placeholder="Anything to remember about this day">${esc(state.notes[k])}</textarea>
    <div class="row" style="margin-top:12px;justify-content:space-between"><a href="#week-${weekOf(dt)}" data-act="closeModal">Open this week</a><button class="btn" data-act="closeModal">Done</button></div>`;
  modal.open = k;
  $('#modal').hidden = false;
  $('#sheet input')?.focus();
}
/* ---------- goal sheet: target and progress ---------- */
function openGoal(id) {
  const g = state.goals.find(x => x.id === id); if (!g) return;
  const field = (k, name, val, more) => `<label><span class="small"><b>${name}</b></span><input data-f="goal" data-id="${esc(id)}" data-k="${k}" value="${esc(val)}" ${more}></label>`;
  $('#sheet').innerHTML = `<div class="head"><h2>${esc(g.text)}</h2><button class="icon" data-act="closeModal" aria-label="Close">×</button></div>
    ${g.target ? `<div class="bar"><i style="width:${goalPct(g)}%"></i></div><p style="margin:8px 0 16px"><b>${esc(goalText(g))}</b> <span class="muted">· ${goalPct(g)}%</span></p>
    <label for="goalPlus" class="small"><b>Add progress</b></label>
    <div class="addrow" style="margin-top:4px"><input id="goalPlus" data-id="${esc(id)}" inputmode="decimal" autocomplete="off" placeholder="How much more?"><button class="btn" data-act="addProgress" data-id="${esc(id)}">Add</button></div>`
      : '<p class="muted" style="margin:0 0 4px">Give this goal a number and you can watch it fill up.</p>'}
    <div class="gfields">${field('target', 'Target', g.target ? nice(g.target) : '', 'inputmode="decimal" autocomplete="off" placeholder="e.g. 24"')}
      ${field('now', 'So far', g.target || g.now ? nice(g.now) : '', 'inputmode="decimal" autocomplete="off" placeholder="0"')}
      ${field('unit', 'Unit', g.unit || '', 'autocomplete="off" placeholder="books, km, RM"')}
      <label><span class="small"><b>Area</b></span><select data-f="goal" data-id="${esc(id)}" data-k="area">${Object.keys(AREAS).map(a => `<option ${a === g.area ? 'selected' : ''}>${a}</option>`).join('')}</select></label></div>
    <div class="row" style="margin-top:16px;justify-content:space-between"><span class="muted small">${g.target ? 'Empty the target to stop tracking.' : ''}</span><button class="btn" data-act="closeModal">Done</button></div>`;
  modal.open = null; modal.goal = id; modal.was = `${g.now || 0}/${g.target || 0}`;
  $('#modal').hidden = false;
  ($('#goalPlus') || $('#sheet input')).focus();
}
/* Numbers are settled when the sheet closes, not while a target is half typed. */
function leaveGoal() {
  const g = state.goals.find(x => x.id === modal.goal), was = modal.was;
  modal.goal = modal.was = null;
  if (g && `${g.now || 0}/${g.target || 0}` !== was) { settleGoal(g); save(); }
}
const modal = { open: null, confirm: null, back: null, goal: null, was: null };
function closeModal() {
  const back = modal.confirm ? modal.back : null, goal = modal.goal;
  leaveGoal();
  $('#modal').hidden = true; modal.open = modal.confirm = modal.back = null;
  render();
  if (goal) document.querySelector(`[data-act=openGoal][data-id="${CSS.escape(goal)}"]`)?.focus({ preventScroll: true });
  if (back) openDay(back);                                  // a question asked from a day goes back to that day
}
/* choices: [[button label, what it does], …]. With word set, that word must be typed before the button works. */
function ask(text, choices, note = "This can't be undone, unless you have a backup.", word = '') {
  modal.back = modal.open; modal.open = null; modal.confirm = choices.map(c => c[1]);
  $('#sheet').innerHTML = `<h2 style="margin-bottom:10px">${esc(text)}</h2><p class="muted">${esc(note)}</p>
    ${word ? `<label class="word"><span class="small"><b>Type ${word} to confirm</b></span><input id="confirmWord" data-word="${word}" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>` : ''}
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-act="closeModal">Cancel</button>${choices.map(([label], i) => `<button class="btn danger" data-act="confirmYes" data-i="${i}" ${word ? 'disabled' : ''}>${esc(label)}</button>`).join('')}</div>`;
  $('#modal').hidden = false;
  ($('#confirmWord') || $('#sheet .btn')).focus();
}

/* ---------- routing ---------- */
const view = { name: 'dashboard', arg: 0 };
let dashDay = null;
function route() {
  const [name, arg] = (location.hash.slice(1) || 'dashboard').split('-');
  view.name = views[name] ? name : 'dashboard';
  view.arg = /^\d+$/.test(arg) ? +arg : undefined;
  if (!$('#modal').hidden) { leaveGoal(); $('#modal').hidden = true; modal.open = modal.confirm = modal.back = null; }
  editing = null;
  turnTo(key(focusDate()));
  render();
  const mainEl = $('#main');
  mainEl.classList.remove('enter'); void mainEl.offsetWidth; mainEl.classList.add('enter');
  window.scrollTo(0, 0);
  if (view.name === 'week' && matchMedia('(max-width:760px)').matches) $('.wday.today:not(:first-child)')?.scrollIntoView();   // a week is long on a phone
}
let drawn = null;
function render() {
  if (modal.open) { $('#dayTodos').innerHTML = todoList(modal.open); }
  const spot = location.hash, left = spot === drawn ? $('#main .scroll')?.scrollLeft : undefined;
  $('#main').innerHTML = views[view.name](view.arg);
  drawn = spot;
  const box = $('#main .scroll');                          // the habit table opens at today and stays put after a tick
  if (box) { const td = box.querySelector('.tick.today')?.closest('td'); box.scrollLeft = left ?? (td ? td.offsetLeft - box.querySelector('td.name').offsetWidth - 70 : 0); }
  document.querySelectorAll('#nav a, #tabs a').forEach(a => { const on = a.dataset.v === view.name; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  const cur = document.querySelector(`#nav a[data-v="${view.name}"]`), lab = $('#menuLabel');
  if (lab && cur) lab.textContent = cur.textContent;
  document.title = `${cur?.textContent || 'Dashboard'} · My 2027 planner`;
  setMenu(false);
}
/* Redraw after a sync, but never while something is being typed: wait until the field is left. */
let waiting = false;
const typing = () => document.activeElement?.matches?.('input:not([type=date]):not([type=file]):not([type=range]),textarea');
function refresh() { if (typing()) waiting = true; else { waiting = false; render(); } }
addEventListener('focusout', e => {                                       // leaving the text box keeps what was typed
  const el = e.target;
  if (!editing || !el.matches?.('[data-edit]')) return;
  const old = editTarget(editing); endEdit(el, true);
  const done = document.createElement('span'); done.className = 'txt'; done.textContent = old?.text ?? old?.name ?? el.value;
  if (el.isConnected) el.replaceWith(done);                               // only this spot, so a tap on another button still lands
  setTimeout(refresh, 400);
});
addEventListener('focusout', () => { if (waiting) setTimeout(() => { if (waiting) refresh(); }, 400); });
let menuY = 0;                                              // where the page was when the menu opened
function setMenu(open, up = false) {                         // up: opened from the bar at the bottom of the phone
  const top = document.querySelector('.top'), btn = $('#menuBtn');
  if (!top || !btn) return;
  top.classList.toggle('open', open); top.classList.toggle('up', open && up);
  $('#moreBtn')?.setAttribute('aria-expanded', String(open && up));
  menuY = scrollY;
  btn.setAttribute('aria-expanded', String(open));
  btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}
$('#menuBtn')?.addEventListener('click', () => setMenu(!document.querySelector('.top').classList.contains('open')));
$('#moreBtn')?.addEventListener('click', () => setMenu(!document.querySelector('.top').classList.contains('open'), true));
$('#menuShade')?.addEventListener('click', () => setMenu(false));
$('#menuShade')?.addEventListener('touchmove', () => setMenu(false), { passive: true });   // a swipe on a page too short to scroll
addEventListener('scroll', () => { if (document.querySelector('.top.open') && Math.abs(scrollY - menuY) > 8) setMenu(false); }, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
function applySettings() {
  document.documentElement.dataset.pal = state.settings.palette || 'lavender';
  HOLIDAYS = holidaysFor(Object.hasOwn(REGIONS, state.settings.region) ? state.settings.region : '');
}

/* ---------- actions ---------- */
function saveFile() {
  const a = document.createElement('a'), name = `planner-2027-backup-${todayKey()}.json`, url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return name;
}
const actions = {
  go: d => { if (d.to) location.hash = d.to; },
  toggleTodo: d => {
    const t = (state.todos[d.d] || []).find(x => x.id === d.id);
    if (t) t.done = !t.done; else setRep(d.d, d.id, state.rep[d.d]?.[d.id] === 'done' ? '' : 'done');
  },
  delTodo: d => {
    const r = (state.todos[d.d] || []).some(x => x.id === d.id) ? null : state.repeats.find(x => x.id === d.id);
    if (!r) return removeWithUndo(() => todosOf(d.d), d.id, () => dropTodo(d.d, d.id));
    ask(`Delete “${r.text}”?`, [['Only this day', () => setRep(d.d, r.id, 'skip')], ['This and later days', () => {
      if (d.d <= r.start) state.repeats = state.repeats.filter(x => x !== r); else r.end = key(addDays(parse(d.d), -1));
    }]], `This to-do repeats ${FREQ[r.freq].toLowerCase()}. Earlier days stay as they are.`);
    return 'wait';
  },
  moveTodos: d => {
    const to = moveTo(d.d), ts = movable(d.d); if (!to) return;
    for (const t of ts) {
      if (t.freq) { setRep(d.d, t.id, 'skip'); todosOf(to).push({ id: uid(), text: t.text, done: false }); }
      else { dropTodo(d.d, t.id); todosOf(to).push({ id: t.id, text: t.text, done: false }); }
    }
  },
  toggleGoal: d => { const g = state.goals.find(x => x.id === d.id); if (g) { g.done = !g.done; delete g.auto; } },
  openGoal: d => { openGoal(d.id); return 'wait'; },
  addProgress: d => {
    const g = state.goals.find(x => x.id === d.id), n = num($('#goalPlus').value);
    if (g && n) { g.now = Math.round(((g.now || 0) + n) * 100) / 100; settleGoal(g); save(); render(); openGoal(g.id); } else $('#goalPlus').focus();
    return 'wait';
  },
  delGoal: d => removeWithUndo(() => state.goals, d.id, () => { state.goals = state.goals.filter(x => x.id !== d.id); }),
  undo: () => { const fn = undoFn; toast(''); if (!fn) return 'wait'; fn(); },
  edit: d => {
    editing = { kind: d.kind, id: d.id, d: d.d || '' }; render();
    const el = (modal.open ? $('#sheet') : document).querySelector('[data-edit]'); el?.focus(); el?.setSelectionRange(el.value.length, el.value.length);
    return 'wait';
  },
  addGoal: () => add('goal', $('#goalText')),
  tick: d => { const t = state.ticks[d.h] || (state.ticks[d.h] = {}); if (t[d.d]) delete t[d.d]; else t[d.d] = true; },
  addHabit: () => add('habit', $('#habitName')),
  delHabit: d => { const h = state.habits.find(x => x.id === d.id); ask(`Delete the habit "${h?.name}" and its ticks?`, [['Delete habit', () => { state.habits = state.habits.filter(x => x.id !== d.id); delete state.ticks[d.id]; }]]); return 'wait'; },
  toggleTask: d => { const t = tasksOf(d.d).find(x => x.id === d.id); if (t) t.done = !t.done; },
  delTask: d => removeWithUndo(() => tasksOf(d.d), d.id, () => { const p = state.projects.find(x => x.id === d.d); p.tasks = p.tasks.filter(x => x.id !== d.id); }),
  addProj: () => add('proj', $('#projName')),
  delProj: d => { const p = state.projects.find(x => x.id === d.id); ask(`Delete the project "${p?.name}"?`, [['Delete project', () => { state.projects = state.projects.filter(x => x.id !== d.id); }]]); return 'wait'; },
  openDay: d => { openDay(d.d); return 'wait'; },
  closeModal: () => { closeModal(); return 'wait'; },
  confirmYes: d => {
    const fn = modal.confirm?.[d.i], back = modal.back;
    $('#modal').hidden = true; modal.confirm = modal.back = null;
    if (fn) { fn(); save(); }
    render(); if (back) openDay(back);
    return 'wait';
  },
turnPage: (d, el) => { if (!el.value) return; turnTo(el.value); render(); },
  donePage: () => {
    if (!pageEntry()?.text.trim()) { $('.jpage')?.focus(); return 'wait'; }
    pageEntry().done = true; turnTo(page.date, true); toast('Added to your journal');
  },
  dashDate: (d, el) => { dashDay = el.value || null; render(); return 'wait'; },
  dashToday: () => { dashDay = null; render(); return 'wait'; },
  editEntry: d => {
    const e = state.journal.find(x => x.id === d.id); if (!e) return 'wait';
    e.done = false; save(); render(); document.querySelector(`textarea[data-id="${CSS.escape(e.id)}"]`)?.focus();
    return 'wait';
  },
  doneEntry: d => { const e = state.journal.find(x => x.id === d.id); if (e) e.done = true; },
  delEntry: d => { ask('Delete this journal entry?', [['Delete entry', () => { state.journal = state.journal.filter(x => x.id !== d.id); }]]); return 'wait'; },
  scene: d => { state.settings.scene = d.s; },
  region: (d, el) => { state.settings.region = el.value; applySettings(); save(); },
  palette: d => { state.settings.palette = d.p; applySettings(); },
  signIn: async () => {
    const email = $('#email').value.trim(), password = $('#password').value, msg = $('#authMsg');
    if (!email || !password) { msg.textContent = 'Type your email and password.'; return 'wait'; }
    msg.textContent = 'Signing in…';
    try { await cloud.auth.signInWithEmailAndPassword(email, password); msg.textContent = ''; }
    catch (e) { msg.textContent = `Couldn't sign in: ${e.message}`; }
    return 'wait';
  },
  resetPw: async () => {
    const email = $('#email').value.trim(), msg = $('#authMsg');
    if (!email) { msg.textContent = 'Type your email first.'; return 'wait'; }
    msg.textContent = 'Sending…';
    try { await cloud.auth.sendPasswordResetEmail(email); msg.textContent = 'Check your email for a link to set a new password.'; }
    catch (e) { msg.textContent = `Couldn't send the email: ${e.message}`; }
    return 'wait';
  },
  signOut: async () => { await cloud.auth.signOut(); return 'wait'; },
  syncNow: async () => { await syncUp(); return 'wait'; },
  download: () => {
    const msg = $('#dataMsg');
    try {
      saveFile();
      msg.textContent = 'Backup downloaded. If nothing happened, use Copy as text.';
    } catch { msg.textContent = 'This browser blocked the download. Use Copy as text instead.'; }
    return 'wait';
  },
  copy: async () => {
    const msg = $('#dataMsg');
    try { await navigator.clipboard.writeText(JSON.stringify(state)); msg.textContent = 'Copied. Paste it into a note or file to keep it safe.'; }
    catch { $('#importText').value = JSON.stringify(state); msg.textContent = 'Copy was blocked, so the backup is in the box above. Select it and copy.'; }
    return 'wait';
  },
  import: async () => {
    const msg = $('#dataMsg'), f = $('#importFile').files[0];
    let text = $('#importText').value.trim();
    if (f) text = await f.text();
    let data;
    try { data = JSON.parse(text); if (!data || data.year !== YEAR) throw 0; } catch { msg.textContent = "That doesn't look like a 2027 planner backup."; return 'wait'; }
    ask('Replace everything with this backup?', [['Restore backup', () => { const { updatedAt, clearedAt } = state; state = migrate(data); state.updatedAt = Math.max(updatedAt || 0, clearedAt || 0); delete state.clearedAt; applySettings(); }]]);
    return 'wait';
  },
  reset: () => {
    let name;
    try { name = saveFile(); }
    catch { $('#dangerMsg').textContent = "The backup couldn't be downloaded, so nothing was cleared. Use Copy as text above, then try again."; return 'wait'; }
    ask('Clear everything?', [['Clear everything', () => {
      const settings = { ...state.settings }, at = Math.max(Date.now(), (state.updatedAt || 0) + 1);
      state = Object.assign(blank(), { settings, updatedAt: at, clearedAt: at });
      try { localStorage.removeItem(LS_BEFORE); } catch {}
    }]], `This empties your whole planner, journal entries included, and also clears the Firebase copy${cloud.user ? '' : ' the next time you sign in on this device'}. A backup was just sent to your downloads as ${name}. Check it is there before you go on.`, 'CLEAR');
    return 'wait';
  },
  jumpWeek: (d, el) => { location.hash = `week-${el.value}`; return 'wait'; }
};
function add(kind, el, d = el?.dataset || {}) {
  const text = el?.value.trim();
  if (!text) return 'wait';
  if (kind === 'todo') {
    const freq = el.closest('.addrow')?.querySelector('[data-freq]')?.value;
    if (FREQ[freq]) state.repeats.push({ id: uid(), text, freq, start: d.d }); else todosOf(d.d).push({ id: uid(), text, done: false });
  }
  if (kind === 'task') { const p = state.projects.find(x => x.id === d.d); if (p) (p.tasks ||= []).push({ id: uid(), text, done: false }); }
  if (kind === 'goal') state.goals.push({ id: uid(), text, area: $('#goalArea')?.value || 'Personal', done: false });
  if (kind === 'habit') state.habits.push({ id: uid(), name: text, color: PASTELS[state.habits.length % PASTELS.length], per: +$('#habitPer')?.value || 7 });
  if (kind === 'proj') state.projects.push({ id: uid(), name: text, status: 'Idea', next: '', progress: 0, notes: '' });
  el.value = '';
}
const fields = {
  word: (d, v) => { state.word = v; },
  uname: (d, v) => { state.settings.name = v; },
  monthFocus: (d, v) => { (state.months[d.m] ||= {}).focus = v; },
  weekFocus: (d, v) => { (state.weeks[weekKey(+d.w)] ||= {}).focus = v; },
  weekNotes: (d, v) => { (state.weeks[weekKey(+d.w)] ||= {}).notes = v; },
  entry: (d, v) => { const e = state.journal.find(x => x.id === d.id); if (e) e.text = v; },
  page: (d, v) => {        // d.id is the entry this box was drawn with, so a sync can't make it write over another one
    let e = state.journal.find(x => x.id === d.id);
    if (!e) { if (!v.trim()) return; e = { id: uid(), date: page.date, text: '', at: Date.now(), done: true }; state.journal.push(e); d.id = page.id = e.id; }
    e.text = v;
  },
  dayNote: (d, v) => { if (v) state.notes[d.d] = v; else delete state.notes[d.d]; },
  goal: (d, v) => {
    const g = state.goals.find(x => x.id === d.id); if (!g) return;
    g[d.k] = d.k === 'target' || d.k === 'now' ? num(v) : v;
  },
  habit: (d, v) => { const h = state.habits.find(x => x.id === d.id); if (h) h[d.k] = +v; },
  proj: (d, v) => {
    const p = state.projects.find(x => x.id === d.id); if (!p) return;
    p[d.k] = d.k === 'progress' ? +v : v;
    if (d.k === 'progress') { const el = document.getElementById(`pct-${p.id}`); if (el) el.textContent = `${v}%`; }
  }
};

async function run(act, d, el) {
  const r = await actions[act]?.(d, el);
  if (r === 'wait') return;
  save(); render();
  // the page was redrawn, so put keyboard focus back on the same control
  const { act: a, d: day, id, h, p } = d, sel = Object.entries({ act: a, d: day, id, h, p }).filter(([, v]) => v).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('');
  if (sel) (modal.open ? $('#sheet') : document).querySelector(sel)?.focus({ preventScroll: true });
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled) { if (el.tagName === 'BUTTON') e.preventDefault(); run(el.dataset.act, el.dataset, el); }
  else if (e.target.id === 'modal') closeModal();
});
document.addEventListener('keydown', e => {
  const el = e.target;
  if (editing && el.matches?.('[data-edit]')) {
    if ((e.key !== 'Enter' && e.key !== 'Escape') || e.isComposing) return;
    e.preventDefault();
    const id = editing.id; endEdit(el, e.key === 'Enter'); render();
    (modal.open ? $('#sheet') : document).querySelector(`[data-act=edit][data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    return;
  }
  if (e.key === 'Enter' && el.id === 'goalPlus') { e.preventDefault(); return run('addProgress', el.dataset, el); }
  if (e.key === 'Enter' && el.dataset?.add) {
    e.preventDefault();
    const had = el.value.trim(); if (!had) return;
    add(el.dataset.add, el); save(); render();
    const again = (modal.open ? $('#sheet') : document).querySelector(`[data-add="${el.dataset.add}"]${el.dataset.d ? `[data-d="${el.dataset.d}"]` : ''}`);
    again?.focus();
  }
  if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
});
document.addEventListener('input', e => {
  const el = e.target, f = el.dataset?.f;
  if (el.id === 'confirmWord') document.querySelectorAll('#sheet [data-act=confirmYes]').forEach(b => { b.disabled = el.value.trim() !== el.dataset.word; });
  if (f && fields[f]) { fields[f](el.dataset, el.value); save(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset?.actChange) actions[el.dataset.actChange]?.(el.dataset, el);
  else if (el.dataset?.rerender) render();
});
document.addEventListener('submit', e => e.preventDefault());
addEventListener('hashchange', route);

applySettings();
route();
initCloud();

/* ---------- installable app ---------- */
if ('serviceWorker' in navigator && window.isSecureContext && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(reg => {
    // hand over the fonts and Firebase scripts this page already loaded, so the next visit works offline
    const send = () => reg.active?.postMessage({ keep: performance.getEntriesByType('resource').map(r => r.name) });
    document.fonts?.ready.then(send); setTimeout(send, 5000);
  }).catch(e => console.warn(e));
}
}
