(() => {
'use strict';
const { EX, PROGRAM, ORDER, TIPS } = window.CM;
const BODY = window.BODY;
const ITEM = {};
ORDER.forEach(s => PROGRAM[s].items.forEach(i => { ITEM[i.id] = Object.assign({ s }, i); }));

/* ---------- outils ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fk = x => String(Math.round(x * 100) / 100).replace('.', ',');
const num = x => { const n = parseFloat(String(x ?? '').replace(',', '.')); return isFinite(n) ? n : 0; };
const rnd = x => Math.round(x * 4) / 4;
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const monday = s => addDays(s, -((parse(s).getDay() + 6) % 7));
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const fLong = s => parse(s).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const fShort = s => parse(s).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
const clock = ms => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); return (h ? h + ':' + pad(m) : m) + ':' + pad(t % 60); };
const durTxt = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + pad(m % 60); };
const restTxt = s => s >= 120 ? (s % 60 ? Math.floor(s / 60) + ' min ' + (s % 60) : s / 60 + ' min') : s >= 60 ? '1 min' + (s % 60 ? ' ' + (s % 60) : '') : s + ' s';
const tonnes = kg => kg >= 1000 ? fk(Math.round(kg / 100) / 10) + ' t' : Math.round(kg) + ' kg';
const U = id => ITEM[id].u;
const ld = (id, kg) => U(id) === 'pdc' ? 'PDC' : U(id) === 'lest' ? (kg > 0 ? '+' + fk(kg) + ' kg' : 'PDC') : fk(kg) + (U(id) === 'h' ? ' kg/haltère' : ' kg');
const ldShort = (id, kg) => U(id) === 'pdc' ? 'PDC' : U(id) === 'lest' ? (kg > 0 ? '+' + fk(kg) : 'PDC') : fk(kg);
const ldU = (id, kg) => U(id) === 'pdc' ? 'PDC' : U(id) === 'lest' ? (kg > 0 ? '+' + fk(kg) + ' kg' : 'PDC') : fk(kg) + (U(id) === 'h' ? ' kg/halt.' : ' kg');
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const P = s => PROGRAM[s];
const col = s => P(s).color;

const svgI = (d, w = 1.8) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  check: svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.6),
  down: svgI('<path d="M6 9l6 6 6-6"/>', 2.2),
  info: svgI('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  right: svgI('<path d="M9.5 6l6 6-6 6"/>', 2),
  left: svgI('<path d="M14.5 6l-6 6 6 6"/>', 2),
  x: svgI('<path d="M7 7l10 10M17 7 7 17"/>', 2.2),
  play: svgI('<path d="M8 5.5v13l11-6.5z" fill="currentColor"/>', 1.5)
};
const ill = (id, cls = '') => `<div class="ill ${cls}"><img src="img/${id}-0.webp" alt="${esc(EX[id].n)}, mouvement" loading="lazy" decoding="async"><img src="img/${id}-1.webp" alt="" loading="lazy" decoding="async"></div>`;
function bodySide(side, m, p, c) {
  let s = '';
  BODY[side].forEach(([mu, pts]) => {
    const f = mu === 'head' ? '#2E3138' : m.includes(mu) ? c : p.includes(mu) ? c + '66' : '#262930';
    pts.forEach(pt => { s += `<polygon points="${pt}" fill="${f}"/>`; });
  });
  return `<svg viewBox="0 0 100 200" aria-hidden="true">${s}</svg>`;
}
const body = (m, p, h, c = '#5B8CFF') => `<div class="body" style="height:${h}px">${bodySide('front', m, p, c)}${bodySide('back', m, p, c)}</div>`;
function sessionMuscles(s) {
  const m = new Set(), p = new Set();
  P(s).items.forEach(i => { EX[i.id].m.forEach(x => m.add(x)); EX[i.id].p.forEach(x => p.add(x)); });
  return { m: [...m], p: [...p].filter(x => !m.has(x)) };
}
const MUS = { chest: 'Pectoraux', triceps: 'Triceps', 'front-deltoids': 'Épaules (avant)', 'back-deltoids': 'Épaules (arrière)', 'upper-back': 'Dos', 'lower-back': 'Bas du dos', trapezius: 'Trapèzes', biceps: 'Biceps', forearm: 'Avant-bras', quadriceps: 'Quadriceps', gluteal: 'Fessiers', hamstring: 'Ischio-jambiers', calves: 'Mollets', 'left-soleus': '', 'right-soleus': '', abs: 'Abdos', obliques: 'Obliques' };

/* ---------- données ---------- */
const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* rien */ } }
};
const blank = () => ({ v: 3, start: null, weight: '', ex: {}, hist: [], plan: {}, prefs: { sound: true, awake: true }, inst: false });
let S = Object.assign(blank(), ls.get('cm2.state') || {});
S.prefs = Object.assign(blank().prefs, S.prefs);
let LIVE = ls.get('cm2.live');
if (LIVE && !PROGRAM[LIVE.s]) LIVE = null;
const save = () => { if (!ls.set('cm2.state', S)) toast('Impossible d\'enregistrer sur ce téléphone'); };
const saveLive = () => { LIVE ? ls.set('cm2.live', LIVE) : ls.del('cm2.live'); };
const ui = { tab: 'home', calM: today().slice(0, 7), calSel: today(), planDays: null };

/* ---------- logique d'entraînement ---------- */
function sug(id) {
  const it = ITEM[id], st = S.ex[id];
  if (it.u === 'pdc') {
    if (!st) return { load: 0, tag: 'Objectif ' + it.lo + '–' + it.hi + ' rép.', cls: '', st: null };
    const r = (st.reps || []).filter(x => x > 0);
    if (r.length >= it.sets && r.every(x => x >= it.hi)) return { load: 0, tag: '↑ Vise ' + (it.hi + 2) + ' rép.', cls: 'up', st };
    return { load: 0, tag: 'Vise +1 rép.', cls: '', st };
  }
  if (!st) return { load: it.load, tag: 'Départ · ' + ld(id, it.load), cls: '', st: null };
  const r = (st.reps || []).filter(x => x > 0);
  if (r.length >= it.sets && r.every(x => x >= it.hi)) { const l = rnd(st.load + it.inc); return { load: l, tag: '↑ ' + ld(id, l), cls: 'up', st }; }
  if (r.length && r.filter(x => x < it.lo).length > r.length / 2) { const l = Math.max(0, rnd(st.load - it.inc)); return { load: l, tag: '↓ ' + ld(id, l), cls: 'down', st }; }
  return { load: st.load, tag: ld(id, st.load) + ' · vise +1 rép.', cls: '', st };
}
const week = () => S.start ? Math.max(1, Math.floor((parse(today()) - parse(S.start)) / 864e5 / 7) + 1) : 1;
const after = s => ORDER[(ORDER.indexOf(s) + 1) % ORDER.length];
const nextS = () => S.hist.length ? after(S.hist[0].s) : ORDER[0];
const doneOn = d => S.hist.filter(h => h.date === d);
const volume = h => h.items.reduce((a, it) => { const u = ITEM[it.id] ? ITEM[it.id].u : 'kg'; return a + (u === 'lest' || u === 'pdc' ? 0 : it.sets.reduce((b, x) => b + x.kg * x.reps * (u === 'h' ? 2 : 1), 0)); }, 0);
const nSets = h => h.items.reduce((a, it) => a + it.sets.length, 0);
const maxKg = it => Math.max(...it.sets.map(x => x.kg));
const estMin = s => Math.round((P(s).items.reduce((a, i) => a + i.sets * (i.rest + 50), 0) + 480) / 300) * 5;
function planMap() {
  const t = today(), out = {};
  let cur = nextS();
  Object.keys(S.plan).filter(d => d >= t).sort().forEach(d => {
    if (d === t && doneOn(t).length) return;
    const p = S.plan[d], s = p === 'auto' ? cur : p;
    if (!PROGRAM[s]) return;
    out[d] = s; cur = after(s);
  });
  return out;
}
function rebuild() {
  const ex = {};
  S.hist.forEach(h => h.items.forEach(it => {
    if (!ex[it.id]) ex[it.id] = { load: it.sets[it.sets.length - 1].kg, reps: it.sets.map(x => x.reps), kgs: it.sets.map(x => x.kg), date: h.date };
  }));
  S.ex = ex;
  if (!S.hist.length) S.start = null;
}
function series(id) {
  return S.hist.slice().reverse().filter(h => h.items.some(i => i.id === id)).map(h => {
    const it = h.items.find(i => i.id === id);
    return { d: h.date, v: U(id) === 'pdc' ? Math.max(...it.sets.map(x => x.reps)) : maxKg(it), it };
  });
}
const setsTxt = it => {
  if (U(it.id) === 'pdc') return it.sets.map(x => x.reps).join(' · ') + ' rép.';
  const kgs = it.sets.map(x => x.kg), same = kgs.every(k => k === kgs[0]);
  return same ? ld(it.id, kgs[0]) + ' · ' + it.sets.map(x => x.reps).join('/') : it.sets.map(x => ldShort(it.id, x.kg) + '×' + x.reps).join(' · ');
};
const prevTxt = (st, k, id) => {
  if (!st || !st.reps || st.reps[k] == null) return '–';
  if (U(id) === 'pdc') return st.reps[k] + ' rép.';
  return ldShort(id, st.kgs ? st.kgs[k] : st.load) + ' × ' + st.reps[k];
};
function dayState(d, pm, t) {
  const dn = doneOn(d);
  if (dn.length) return { k: 'done', s: dn[0].s };
  if (d >= t && pm[d]) return { k: 'plan', s: pm[d] };
  if (d < t && S.plan[d]) return { k: 'miss', s: PROGRAM[S.plan[d]] ? S.plan[d] : null };
  return null;
}

/* ---------- petits composants ---------- */
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
}
function armed(btn, label) {
  if (btn.dataset.armed) return true;
  $$('[data-armed]').forEach(b => { b.textContent = b.dataset.orig; delete b.dataset.armed; b.classList.remove('arm'); });
  btn.dataset.orig = btn.textContent; btn.dataset.armed = '1'; btn.textContent = label || 'Confirmer'; btn.classList.add('arm');
  return false;
}
function spark(ser) {
  if (ser.length < 2) return '';
  const v = ser.map(p => p.v), lo = Math.min(...v), hi = Math.max(...v), r = hi - lo || 1;
  const pts = v.map((y, i) => (i * 52 / (v.length - 1) + 2).toFixed(1) + ',' + (20 - (y - lo) / r * 16).toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 56 24" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#7AA2FF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function chart(ser, id) {
  const W = 320, H = 150, L = 36, R = 12, T = 14, B = 26;
  const v = ser.map(p => p.v), lo = Math.min(...v), hi = Math.max(...v);
  const pd = (hi - lo) * 0.15 || Math.max(1, hi * 0.1), y0 = Math.max(0, lo - pd), y1 = hi + pd;
  const X = i => L + (ser.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (ser.length - 1));
  const Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const pts = ser.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ');
  const area = `${X(0).toFixed(1)},${H - B} ${pts} ${X(ser.length - 1).toFixed(1)},${H - B}`;
  const lab = y => `<text x="${L - 8}" y="${Y(y) + 4}" text-anchor="end" font-size="11" fill="#6A6F7A">${fk(y)}</text><line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="rgba(255,255,255,.06)"/>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution pour ${esc(EX[id].n)}">
    <defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#5B8CFF" stop-opacity=".28"/><stop offset="1" stop-color="#5B8CFF" stop-opacity="0"/></linearGradient></defs>
    ${lab(lo)}${hi !== lo ? lab(hi) : ''}
    ${ser.length > 1 ? `<polygon points="${area}" fill="url(#g)"/>` : ''}
    <polyline points="${pts}" fill="none" stroke="#7AA2FF" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>
    ${ser.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="3.5" fill="#16181C" stroke="#7AA2FF" stroke-width="2"/>`).join('')}
    <text x="${L}" y="${H - 6}" font-size="11" fill="#6A6F7A">${esc(fShort(ser[0].d))}</text>
    ${ser.length > 1 ? `<text x="${W - R}" y="${H - 6}" font-size="11" fill="#6A6F7A" text-anchor="end">${esc(fShort(ser[ser.length - 1].d))}</text>` : ''}
  </svg>`;
}
const head = (kicker, title) => `<p class="kicker">${esc(kicker)}</p><h1 class="lt">${esc(title)}</h1>`;

/* ---------- Aujourd'hui ---------- */
function home() {
  const t = today(), pm = planMap(), planned = pm[t], s = LIVE ? LIVE.s : (planned || nextS());
  const dt = doneOn(t), mu = sessionMuscles(s);
  let h = `<div class="screen">${head(fLong(t), 'Aujourd\'hui')}`;
  if (!standalone && !S.inst) h += `<div class="inst"><p>Pour l'installer : dans Safari, Partager puis « Sur l'écran d'accueil ».</p><button data-act="inst" aria-label="Masquer">${IC.x}</button></div>`;
  if (dt.length && !LIVE) h += `<button class="card li" style="padding:14px 16px" data-act="goday" data-d="${t}"><span class="sdot" style="background:var(--ok);width:10px;height:10px"></span><span class="grow"><b>${esc(P(dt[0].s).n)} faite</b><small>${durTxt(dt[0].dur)} · ${nSets(dt[0])} séries · ${tonnes(dt[0].vol)}</small></span><span class="chev">${IC.right}</span></button>`;
  const eb = LIVE ? 'En cours' : planned ? 'Prévue aujourd\'hui' : dt.length ? 'Prochaine séance' : 'Séance du jour';
  h += `<section class="card hero"><div class="top"><div class="grow">
      <div class="row" style="gap:8px"><span class="sdot" style="background:${col(s)}"></span><span class="t2 sm" style="font-weight:600">${eb}</span></div>
      <h2>${esc(P(s).n)}</h2>
      <div class="t2 sm">${P(s).items.length} exercices · ≈ ${estMin(s)} min</div>
    </div>${body(mu.m, mu.p, 104, col(s))}</div>
    <button class="btn" style="margin-top:18px" data-act="start" data-s="${s}">${LIVE ? 'Reprendre la séance' : IC.play + 'Commencer'}</button>
    ${LIVE ? '' : '<div style="text-align:center;margin-top:4px"><button class="link" data-act="pick">Choisir une autre séance</button></div>'}
  </section>`;
  const mon = monday(t), wk = [...Array(7)].map((_, i) => addDays(mon, i)), doneWeek = wk.reduce((a, d) => a + doneOn(d).length, 0);
  h += `<section class="card"><div class="row"><b class="grow" style="font-size:16px">Cette semaine</b><span class="t2 sm num">${doneWeek} / 4</span></div>
    <div class="week" style="margin-top:12px">${wk.map((d, i) => { const st = dayState(d, pm, t); const c = st && st.s ? col(st.s) : ''; return `<button data-act="goday" data-d="${d}" aria-label="${esc(fLong(d))}">${'LMMJVSD'[i]}<span class="dd ${st ? st.k : ''}${d === t && !st ? ' today' : ''}" style="${st && st.k === 'done' ? 'background:' + c : st && st.k === 'plan' ? 'color:' + c : ''}">${st && st.s ? P(st.s).short : parse(d).getDate()}</span></button>`; }).join('')}</div></section>`;
  const vol7 = S.hist.filter(x => x.date > addDays(t, -7)).reduce((a, x) => a + (x.vol || 0), 0), w = week();
  h += `<section class="card stats"><div><b>${S.hist.length}</b><span>${S.hist.length > 1 ? 'séances' : 'séance'}</span></div><div><b>${w > 4 ? '–' : 'S' + w}</b><span>${w > 4 ? 'bloc terminé' : TIPS[w][0].toLowerCase()}</span></div><div><b>${tonnes(vol7)}</b><span>sur 7 jours</span></div></section>`;
  const last = S.hist[0];
  if (last && last.date !== t) h += `<h2 class="h2">Dernière séance</h2><div class="list"><button class="li" data-act="goday" data-d="${last.date}"><span class="sdot" style="background:${col(last.s)};width:10px;height:10px"></span><span class="grow"><b>${esc(P(last.s).n)}</b><small>${esc(cap(fShort(last.date)))} · ${durTxt(last.dur)} · ${tonnes(last.vol)}</small></span><span class="chev">${IC.right}</span></button></div>`;
  return h + '</div>';
}
function pickSheet() {
  openSheet(`<div class="grab"></div><button class="x" data-act="close" aria-label="Fermer">${IC.x}</button><h2>Choisir une séance</h2>
    <div class="list" style="background:var(--s1)">${ORDER.map(s => `<button class="li" data-act="start" data-s="${s}"><span class="sdot" style="background:${col(s)};width:10px;height:10px"></span><span class="grow"><b>${esc(P(s).n)}</b><small>${P(s).items.length} exercices · ≈ ${estMin(s)} min</small></span><span class="chev">${IC.right}</span></button>`).join('')}</div>`);
}

/* ---------- Calendrier ---------- */
function cal() {
  const [y, m] = ui.calM.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, nd = new Date(y, m, 0).getDate();
  const t = today(), pm = planMap(), up = Object.keys(pm).length;
  let cells = 'LMMJVSD'.split('').map(c => `<span class="wd">${c}</span>`).join('');
  for (let i = 0; i < lead; i++) cells += '<button class="out" tabindex="-1" aria-hidden="true"></button>';
  for (let d = 1; d <= nd; d++) {
    const ds = iso(new Date(y, m - 1, d)), st = dayState(ds, pm, t), c = st && st.s ? col(st.s) : 'var(--t3)';
    cells += `<button data-act="day" data-d="${ds}" aria-pressed="${ds === ui.calSel}" aria-label="${esc(fLong(ds))}" class="${ds < t ? 'past' : ''}${ds === t ? ' is-today' : ''}"><span class="n">${d}</span><span class="mk ${st ? st.k : ''}" style="${st ? (st.k === 'done' ? 'background:' + c : 'color:' + c) : ''}"></span></button>`;
  }
  return `<div class="screen">${head(up ? up + ' séance' + (up > 1 ? 's' : '') + ' à venir' : 'Rien de prévu', 'Calendrier')}
    <div class="card" style="padding:12px 10px 8px"><div class="mnav"><button data-act="mon" data-n="-1" aria-label="Mois précédent">${IC.left}</button><h3>${esc(cap(first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })))}</h3><button data-act="mon" data-n="1" aria-label="Mois suivant">${IC.right}</button></div>
    <div class="cal">${cells}</div></div>
    ${dayPanel(ui.calSel)}
    <button class="btn ghost" data-act="planweeks">Programmer mes semaines</button>
    <div class="row xs t2" style="justify-content:center;gap:16px;margin-top:16px;flex-wrap:wrap">${ORDER.map(s => `<span class="row" style="gap:6px"><span class="sdot" style="background:${col(s)}"></span>${esc(P(s).n)}</span>`).join('')}</div></div>`;
}
function dayPanel(d) {
  const t = today(), dn = doneOn(d), pm = planMap(), p = S.plan[d];
  let h = `<div class="card"><b style="font-size:17px">${esc(cap(fLong(d)))}</b>`;
  dn.forEach(x => {
    h += `<div style="margin-top:14px"><div class="row" style="gap:10px"><span class="sdot" style="background:${col(x.s)};width:10px;height:10px"></span><b class="grow">${esc(P(x.s).n)}</b><span class="t2 sm num">${durTxt(x.dur)} · ${tonnes(x.vol)}</span></div>
      <div class="t2 sm" style="margin-top:8px;line-height:1.6">${x.items.map(it => esc(EX[it.id].n) + ' <span style="color:var(--t1)" class="num">' + esc(setsTxt(it)) + '</span>').join('<br>')}</div>
      <button class="btn danger small" style="padding:0;margin-top:4px" data-act="hdel" data-id="${esc(x.id)}">Supprimer cette séance</button></div>`;
  });
  const chips = cur => ['auto', ...ORDER].map(x => `<button class="chip" data-act="pset" data-d="${d}" data-l="${x}" aria-pressed="${cur === x}">${x === 'auto' ? 'Dans l\'ordre' : `<span class="sdot" style="background:${col(x)}"></span>${esc(P(x).n)}`}</button>`).join('');
  if (d >= t) {
    if (p && pm[d]) {
      const s = pm[d];
      h += `<div style="margin-top:14px"><div class="row" style="gap:10px"><span class="sdot" style="box-shadow:inset 0 0 0 2px ${col(s)};width:10px;height:10px"></span><b class="grow">${esc(P(s).n)} prévue</b></div>
        ${d === t ? `<button class="btn" style="margin-top:14px" data-act="start" data-s="${s}">${LIVE ? 'Reprendre la séance' : 'Commencer'}</button>` : ''}
        <p class="t2 sm" style="margin:14px 0 8px">Changer de séance</p><div class="chips">${chips(p)}<button class="chip" data-act="pdel" data-d="${d}" style="color:var(--bad)">Retirer</button></div></div>`;
    } else if (!dn.length) {
      h += `<p class="t2 sm" style="margin:12px 0 8px">Ajouter une séance</p><div class="chips">${chips(null)}</div>`;
    }
  } else if (!dn.length) h += `<p class="t2 sm" style="margin:8px 0 0">${p ? 'Séance prévue, pas enregistrée.' : 'Repos.'}</p>`;
  return h + '</div>';
}
function planSheet() {
  const sel = ui.planDays || (ui.planDays = [1, 2, 4, 5]);
  const names = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], wds = [1, 2, 3, 4, 5, 6, 0];
  openSheet(`<div class="grab"></div><button class="x" data-act="close" aria-label="Fermer">${IC.x}</button><h2>Programmer mes semaines</h2>
    <p class="t2 sm" style="margin-top:-6px">Choisis tes 4 jours de salle. Les séances s'enchaînent dans l'ordre sur les 4 prochaines semaines, sans toucher à ce qui est déjà prévu.</p>
    <div class="chips" style="margin:16px 0 20px;flex-wrap:nowrap;justify-content:space-between">${wds.map((wd, i) => `<button class="chip" style="min-width:40px;padding:0" data-act="pday" data-wd="${wd}" aria-pressed="${sel.includes(wd)}" aria-label="${['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'][i]}">${names[i]}</button>`).join('')}</div>
    <button class="btn" data-act="pfill">Remplir les 4 prochaines semaines</button>
    <button class="btn danger" style="margin-top:6px" data-act="pclear">Effacer le planning à venir</button>`);
}

/* ---------- Progrès ---------- */
function progress() {
  const tot = S.hist.reduce((a, x) => a + (x.vol || 0), 0), time = S.hist.reduce((a, x) => a + (x.dur || 0), 0);
  let h = `<div class="screen">${head(S.hist.length ? 'Depuis le ' + fShort(S.hist[S.hist.length - 1].date) : 'Tes charges séance après séance', 'Progrès')}
    <section class="card stats"><div><b>${S.hist.length}</b><span>${S.hist.length > 1 ? 'séances' : 'séance'}</span></div><div><b>${!time ? '0' : time < 36e5 ? durTxt(time) : fk(Math.round(time / 36e5 * 10) / 10) + ' h'}</b><span>d'entraînement</span></div><div><b>${tonnes(tot)}</b><span>soulevés</span></div></section>`;
  if (!S.hist.length) h += `<p class="t2 sm" style="margin:16px 4px">Termine ta première séance : chaque exercice affichera ici sa courbe et ses progrès.</p>`;
  ORDER.forEach(s => {
    h += `<h2 class="h2 row" style="gap:8px"><span class="sdot" style="background:${col(s)}"></span>${esc(P(s).n)}</h2><div class="list">${P(s).items.map(i => {
      const g = sug(i.id), gain = g.load - i.load, ser = series(i.id);
      const right = i.u === 'pdc' ? (ser.length ? ser[ser.length - 1].v + ' rép.' : '–') : ldU(i.id, g.load);
      return `<button class="li" data-act="ex" data-id="${i.id}">${ill(i.id, 'still')}<span class="grow"><b>${esc(EX[i.id].n)}</b><small class="num">${i.u === 'pdc' ? 'Poids du corps' : 'Départ ' + ldU(i.id, i.load)}</small></span>${spark(ser)}<span class="r"><b class="num" style="font-size:15px">${right}</b><span class="gain${gain > 0 ? ' up' : ''}">${gain > 0 ? '+' + fk(gain) + ' kg' : ''}</span></span></button>`;
    }).join('')}</div>`;
  });
  if (S.hist.length) h += `<h2 class="h2">Historique</h2><div class="list">${S.hist.slice(0, 60).map(x => `<button class="li" data-act="goday" data-d="${x.date}"><span class="sdot" style="background:${col(x.s)};width:10px;height:10px"></span><span class="grow"><b>${esc(P(x.s).n)}</b><small>${esc(cap(fShort(x.date)))} · ${durTxt(x.dur)} · ${nSets(x)} séries</small></span><span class="t2 sm num">${tonnes(x.vol)}</span></button>`).join('')}</div>`;
  return h + '</div>';
}

/* ---------- Programme ---------- */
function programme() {
  const w = week(), [ph, tx] = TIPS[Math.min(w, 5)];
  return `<div class="screen">${head('4 séances par semaine', 'Programme')}
    <section class="card"><span class="pill">${w > 4 ? 'Bloc terminé' : 'Semaine ' + w + ' sur 4 · ' + ph.toLowerCase()}</span>
      <div class="seg">${[1, 2, 3, 4].map(i => `<i class="${i <= Math.min(w, 4) ? 'on' : ''}"></i>`).join('')}</div>
      <p class="t2 sm" style="margin:0">${tx}</p>
      <button class="btn ghost small" style="margin-top:14px" data-act="nb">Démarrer un nouveau bloc</button></section>
    <h2 class="h2">Tes séances</h2>
    <div class="list">${ORDER.map(s => { const mu = sessionMuscles(s); return `<button class="li" data-act="sess" data-s="${s}" style="padding:14px 16px">${body(mu.m, mu.p, 64, col(s))}<span class="grow"><b>${esc(P(s).n)}</b><small>${P(s).items.length} exercices · ≈ ${estMin(s)} min</small></span><span class="chev">${IC.right}</span></button>`; }).join('')}</div>
    <h2 class="h2">Les règles</h2><div class="card"><ul class="rules">
      <li><b>Ordre :</b> pecs-triceps, dos-biceps, jambes-abdos, épaules-bras. Une journée de repos dans la semaine au minimum.</li>
      <li><b>Échauffement :</b> 5 min de vélo, puis une série légère sur le premier exercice.</li>
      <li><b>Intensité :</b> chaque série s'arrête 1 à 2 répétitions avant l'échec.</li>
      <li><b>Progression :</b> toutes les séries au haut de la fourchette, la charge monte la fois suivante. L'appli le calcule.</li>
      <li><b>Poignet :</b> barre EZ ou haltères si le développé couché ou la barre au front tirent.</li>
      <li><b>Tibia :</b> pas de saut ni de course avant le feu vert du médecin. Mollets seulement s'ils ne réveillent pas la douleur.</li></ul></div>
    <h2 class="h2">Nutrition</h2><div class="card"><label for="wt" class="t2 sm">Ton poids de corps (kg)</label><input id="wt" class="field" style="margin-top:8px" inputmode="decimal" value="${esc(S.weight)}" placeholder="75"><div id="prot" style="margin-top:12px"></div></div>
    <h2 class="h2">Réglages</h2><div class="card" style="padding:2px 18px">
      <button class="toggle" data-act="pref" data-k="sound" role="switch" aria-checked="${S.prefs.sound}"><span>Bip à la fin du repos<small class="t3" style="display:block;font-size:12px">Muet si l'iPhone est en silencieux</small></span><span class="sw-t"></span></button>
      <button class="toggle" data-act="pref" data-k="awake" role="switch" aria-checked="${S.prefs.awake}"><span>Écran allumé pendant la séance</span><span class="sw-t"></span></button></div>
    <h2 class="h2">Sauvegarde</h2><div class="card"><p class="t2 sm" style="margin:0 0 14px">Tes données restent sur ce téléphone. Exporte une sauvegarde de temps en temps : elle sert aussi à tout retrouver sur un nouveau téléphone.</p>
      <div class="row" style="gap:10px"><button class="btn ghost small grow" data-act="exp">Exporter</button><label class="btn ghost small grow" style="position:relative">Importer<input type="file" id="imp" accept=".json,application/json,text/plain" style="position:absolute;inset:0;opacity:0"></label></div><div id="impres"></div></div>
    <p class="t3 xs" style="text-align:center;margin-top:24px;line-height:1.6">Illustrations : Everkinetic (CC BY-SA 4.0), recolorées.<br>Carte des muscles : react-body-highlighter (MIT).</p></div>`;
}
function sessSheet(s) {
  const mu = sessionMuscles(s);
  openSheet(`<div class="grab"></div><button class="x" data-act="close" aria-label="Fermer">${IC.x}</button><h2>${esc(P(s).n)}</h2>
    <div class="card" style="padding:16px">${body(mu.m, mu.p, 170, col(s))}<div class="legend"><span><i style="background:${col(s)}"></i>Principaux</span><span><i style="background:${col(s)}66"></i>Secondaires</span></div></div>
    <div class="list">${P(s).items.map(i => { const g = sug(i.id); return `<button class="li" data-act="ex" data-id="${i.id}">${ill(i.id)}<span class="grow"><b>${esc(EX[i.id].n)}</b><small class="num">${i.sets} × ${i.lo}–${i.hi} · ${i.u === 'pdc' ? 'poids du corps' : ld(i.id, g.load)}</small></span><span class="chev">${IC.right}</span></button>`; }).join('')}</div>
    <button class="btn" data-act="start" data-s="${s}">${LIVE && LIVE.s === s ? 'Reprendre la séance' : IC.play + 'Commencer cette séance'}</button>`);
}
function prot() {
  const w = num(S.weight), el = $('#prot');
  if (!el) return;
  el.innerHTML = w > 30 ? `<div><b class="num" style="font-size:22px">${Math.round(w * 2)} g</b> <span class="t2 sm">de protéines par jour</span></div><p class="t2 sm" style="margin:6px 0 0">2 g par kilo, sur 3 à 4 repas. Pour te dessiner : environ 300 kcal de moins que d'habitude et 8 h de sommeil. Créatine : 4 gélules par jour.</p>` : '<p class="t3 sm" style="margin:0">Indique ton poids pour voir tes repères.</p>';
}

/* ---------- fiche exercice ---------- */
function exSheet(id) {
  const e = EX[id], i = ITEM[id], g = sug(id), ser = series(id), c = col(i.s);
  const names = arr => arr.map(x => MUS[x]).filter(Boolean);
  openSheet(`<div class="grab"></div><button class="x" data-act="close" aria-label="Fermer">${IC.x}</button><h2>${esc(e.n)}</h2>${ill(id, 'big')}
    <div class="mus">${names(e.m).map(m => `<span><i style="background:${c}"></i>${esc(m)}</span>`).join('')}${names(e.p).map(m => `<span class="t2"><i style="background:${c}66"></i>${esc(m)}</span>`).join('')}</div>
    <div class="card row" style="gap:16px;align-items:center">${body(e.m, e.p, 110, c)}<div class="grow"><div class="t2 xs" style="font-weight:600;text-transform:uppercase;letter-spacing:.03em">Ton objectif</div>
      <div class="num" style="font-size:20px;font-weight:600;margin:4px 0 2px">${i.u === 'pdc' ? i.lo + '–' + i.hi + ' rép.' : ld(id, g.load)}</div>
      <div class="t2 sm">${i.sets} séries de ${i.lo} à ${i.hi}<br>repos ${restTxt(i.rest)}</div>${g.st ? `<span class="tgt ${g.cls}" style="margin-top:8px">${esc(g.tag)}</span>` : ''}</div></div>
    <h2 class="h2" style="margin-top:22px">Comment faire</h2><ol class="steps">${e.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="note"><span>⚠️</span><span><b>À éviter.</b> ${esc(e.avoid)}</span></div>
    ${e.tip ? `<div class="note"><span>💡</span><span><b>Conseil.</b> ${esc(e.tip)}</span></div>` : ''}
    ${ser.length ? `<h2 class="h2">Ta progression</h2><div class="card">${chart(ser, id)}${ser.slice(-3).reverse().map(p => `<div class="row sm" style="justify-content:space-between;margin-top:8px"><span class="t2">${esc(cap(fShort(p.d)))}</span><span class="num">${esc(setsTxt(p.it))}</span></div>`).join('')}</div>` : ''}
    <a class="btn ghost" style="margin-top:8px" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.yt + ' technique')}" target="_blank" rel="noopener">Voir une vidéo sur YouTube</a>`);
}

/* ---------- feuilles ---------- */
function openSheet(html) {
  const sh = $('#sheet'), sc = $('#scrim');
  sh.innerHTML = html; sh.hidden = false; sc.hidden = false; sh.scrollTop = 0; sh.style.transform = '';
  void sh.offsetHeight;
  sh.classList.add('on'); sc.classList.add('on');
}
function closeSheet() {
  const sh = $('#sheet'), sc = $('#scrim');
  sh.classList.remove('on'); sc.classList.remove('on'); sh.style.transform = '';
  setTimeout(() => { if (!sh.classList.contains('on')) { sh.hidden = true; sc.hidden = true; sh.innerHTML = ''; } }, 320);
}
(() => {
  const sh = $('#sheet'); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 == null) return; sh.style.transition = ''; if (dy > 110) closeSheet(); else sh.style.transform = ''; y0 = null; });
})();

/* ---------- séance en cours ---------- */
function countSets() {
  let done = 0, total = 0;
  P(LIVE.s).items.forEach(it => { total += it.sets; done += (LIVE.sets[it.id] || []).filter(r => r.ok).length; });
  return { done, total };
}
function startLive(s) {
  if (LIVE) {
    if (LIVE.s === s) return openLive();
    return openSheet(`<div class="grab"></div><h2>Séance en cours</h2><p class="t2 sm" style="margin-top:-6px">${esc(P(LIVE.s).n)}, commencée il y a ${clock(Date.now() - LIVE.t0)}.</p>
      <button class="btn" data-act="resume">Reprendre ${esc(P(LIVE.s).n)}</button>
      <button class="btn danger" style="margin-top:6px" data-act="swap" data-s="${s}">L'abandonner et commencer ${esc(P(s).n)}</button>`);
  }
  LIVE = { s, date: today(), t0: Date.now(), sets: {}, rest: null };
  P(s).items.forEach(it => { const g = sug(it.id); LIVE.sets[it.id] = Array.from({ length: it.sets }, () => ({ kg: it.u === 'pdc' ? '0' : fk(g.load), reps: '', ok: false })); });
  saveLive(); openLive();
}
function normLive() { // séance commencée avant une mise à jour du programme
  P(LIVE.s).items.forEach(it => {
    const g = sug(it.id), rows = LIVE.sets[it.id] = LIVE.sets[it.id] || [];
    while (rows.length < it.sets) rows.push({ kg: it.u === 'pdc' ? '0' : (rows.length ? rows[rows.length - 1].kg : fk(g.load)), reps: '', ok: false });
  });
  saveLive();
}
function openLive() {
  closeSheet(); normLive();
  $('#live').hidden = false; document.body.style.overflow = 'hidden';
  $('#tabbar').hidden = true; $('#livepill').hidden = true;
  renderLive(); $('#live').scrollTop = 0; showRest(); armBeep(); wake(true);
}
function closeLive() {
  $('#live').hidden = true; document.body.style.overflow = '';
  $('#tabbar').hidden = false; $('#rest').hidden = true; unbeep(); wake(false);
  render();
}
function renderLive() {
  const c = countSets();
  $('#live').innerHTML = `<header class="lhead"><div class="bar"><button class="ib" data-act="lback" aria-label="Réduire la séance">${IC.down}</button>
    <div class="mid"><b>${esc(P(LIVE.s).n)}</b><span class="num" id="sw">${clock(Date.now() - LIVE.t0)}</span></div>
    <button class="fin" data-act="lfinish">Terminer</button></div><div class="prog"><i id="pbar" style="width:${c.done / c.total * 100}%"></i></div></header>
    <div class="lbody">${P(LIVE.s).items.map(exCard).join('')}<button class="btn ghost" data-act="lfinish" style="margin-top:4px">Terminer la séance</button></div>`;
}
function exCard(it) {
  const e = EX[it.id], g = sug(it.id), rows = LIVE.sets[it.id], st = S.ex[it.id], all = rows.every(r => r.ok), pdc = it.u === 'pdc';
  return `<article class="exc${all ? ' done' : ''}" id="c-${it.id}"><div class="exh"><button data-act="ex" data-id="${it.id}" aria-label="Fiche ${esc(e.n)}" style="flex:none">${ill(it.id)}</button>
    <div class="grow"><b>${esc(e.n)}</b><small class="num">${it.sets} × ${it.lo}–${it.hi} · repos ${restTxt(it.rest)}</small><span class="tgt ${g.cls}">${esc(g.tag)}</span></div>
    <button class="ib" data-act="ex" data-id="${it.id}" aria-label="Comment faire">${IC.info}</button></div>
    <div class="sets"><div class="sh"><span>Série</span><span>Avant</span><span>${pdc ? '' : it.u === 'h' ? 'kg/halt.' : it.u === 'lest' ? 'Lest' : 'kg'}</span><span>Rép.</span><span></span></div>
    ${rows.map((r, k) => `<div class="set${r.ok ? ' ok' : ''}" id="r-${it.id}-${k}"><span class="sn">${k + 1}</span><span class="prev">${prevTxt(st, k, it.id)}</span>${pdc ? '<span class="na">PDC</span>' : `<input inputmode="decimal" data-e="${it.id}" data-k="${k}" data-f="kg" value="${esc(r.kg)}" aria-label="Charge série ${k + 1}">`}<input inputmode="numeric" pattern="[0-9]*" data-e="${it.id}" data-k="${k}" data-f="reps" value="${esc(r.reps)}" placeholder="${it.lo}–${it.hi}" aria-label="Répétitions série ${k + 1}"><button class="ck" data-act="ck" data-e="${it.id}" data-k="${k}" aria-pressed="${r.ok}" aria-label="Valider la série ${k + 1}">${IC.check}</button></div>`).join('')}
    </div></article>`;
}
function updCount() {
  const c = countSets();
  $('#pbar').style.width = (c.done / c.total * 100) + '%';
}
function nextLabel() {
  for (const it of P(LIVE.s).items) {
    const k = LIVE.sets[it.id].findIndex(r => !r.ok);
    if (k >= 0) return EX[it.id].n + ' · série ' + (k + 1);
  }
  return 'tout est fait, termine la séance';
}
function toggleSet(id, k, btn) {
  const r = LIVE.sets[id][k], row = $('#r-' + id + '-' + k);
  if (!r.ok && !(parseInt(r.reps, 10) > 0)) {
    row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
    row.querySelector('[data-f=reps]').focus();
    return;
  }
  r.ok = !r.ok; saveLive();
  row.classList.toggle('ok', r.ok); btn.setAttribute('aria-pressed', r.ok);
  const card = $('#c-' + id), all = LIVE.sets[id].every(x => x.ok);
  card.classList.toggle('done', all); updCount();
  if (r.ok) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    startRest(ITEM[id].rest, nextLabel());
    if (all) { const nx = card.nextElementSibling; if (nx && nx.classList.contains('exc')) setTimeout(() => nx.scrollIntoView({ behavior: 'smooth', block: 'start' }), 250); }
  }
}
function collect() {
  const items = [];
  P(LIVE.s).items.forEach(it => {
    const sets = (LIVE.sets[it.id] || []).filter(x => parseInt(x.reps, 10) > 0).map(x => ({ kg: it.u === 'pdc' ? 0 : num(x.kg), reps: parseInt(x.reps, 10) }));
    if (sets.length) items.push({ id: it.id, sets });
  });
  return items;
}
function finishSheet() {
  const items = collect(), filled = items.reduce((a, i) => a + i.sets.length, 0), c = countSets();
  openSheet(`<div class="grab"></div><h2>Terminer la séance ?</h2>
    <p class="t2 sm" style="margin-top:-6px"><span class="num">${filled}</span> série${filled > 1 ? 's notées' : ' notée'} sur <span class="num">${c.total}</span> · <span class="num">${clock(Date.now() - LIVE.t0)}</span></p>
    ${filled ? '<button class="btn" data-act="lsave">Enregistrer</button>' : '<div class="note">Note au moins une série (charge et répétitions) pour pouvoir l\'enregistrer.</div>'}
    <button class="btn ghost" style="margin-top:10px" data-act="close">Continuer</button>
    <button class="btn danger" style="margin-top:6px" data-act="ldiscard">Abandonner sans enregistrer</button>`);
}
function saveSession() {
  const items = collect(); if (!items.length) return null;
  const end = Date.now(), prevMax = {};
  items.forEach(it => { const ser = series(it.id); prevMax[it.id] = ser.length ? Math.max(...ser.map(p => p.v)) : null; });
  const h = { id: 's' + end, date: LIVE.date, s: LIVE.s, t0: LIVE.t0, dur: end - LIVE.t0, items };
  h.vol = volume(h);
  S.hist.unshift(h); S.hist.sort((a, b) => b.t0 - a.t0);
  if (!S.start) S.start = h.date;
  rebuild(); save();
  const records = items.filter(it => { const v = U(it.id) === 'pdc' ? Math.max(...it.sets.map(x => x.reps)) : maxKg(it); return prevMax[it.id] != null && v > prevMax[it.id]; }).map(it => it.id);
  LIVE = null; saveLive(); $('#rest').hidden = true; unbeep();
  return { h, records };
}
function renderSummary(r) {
  const h = r.h;
  $('#live').innerHTML = `<div class="lbody" style="padding-top:calc(var(--top) + 12px)"><div class="done-hero"><div class="big">${svgI('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 2.6).replace('class="i"', 'width="36" height="36"')}</div><h2>${esc(P(h.s).n)} terminée</h2><p class="t2 sm">${esc(cap(fLong(h.date)))}</p></div>
    <section class="card stats"><div><b>${durTxt(h.dur)}</b><span>durée</span></div><div><b>${nSets(h)}</b><span>${nSets(h) > 1 ? 'séries' : 'série'}</span></div><div><b>${tonnes(h.vol)}</b><span>soulevés</span></div></section>
    ${r.records.length ? `<div class="card">${r.records.map(id => `<div class="row" style="gap:10px;margin:4px 0"><span class="rec">Record</span><span class="grow">${esc(EX[id].n)}</span><span class="num">${U(id) === 'pdc' ? Math.max(...h.items.find(i => i.id === id).sets.map(x => x.reps)) + ' rép.' : ld(id, maxKg(h.items.find(i => i.id === id)))}</span></div>`).join('')}</div>` : ''}
    <h2 class="h2">La prochaine fois</h2><div class="list">${h.items.map(it => { const g = sug(it.id); return `<div class="li">${ill(it.id, 'still')}<span class="grow"><b>${esc(EX[it.id].n)}</b><small class="num">${esc(setsTxt(it))}</small></span><span class="tgt ${g.cls}" style="margin:0">${esc(g.cls === 'up' || g.cls === 'down' ? g.tag : U(it.id) === 'pdc' ? g.tag : ldU(it.id, g.load))}</span></div>`; }).join('')}</div>
    <button class="btn" style="margin-top:8px" data-act="lclose">Terminé</button></div>`;
  $('#live').scrollTop = 0;
}

/* ---------- repos, bip, écran ---------- */
let actx = null, beeps = [], wl = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function unbeep() { beeps.forEach(o => { try { o.stop(); } catch (e) { /* déjà arrêté */ } }); beeps = []; }
function armBeep() {
  unbeep();
  if (!actx || !S.prefs.sound || !LIVE || !LIVE.rest) return;
  const r = (LIVE.rest.end - Date.now()) / 1000; if (r <= 0) return;
  const t0 = actx.currentTime + r;
  [0, 0.2, 0.4].forEach((dt, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = i === 2 ? 1175 : 880;
    g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(0.28, t0 + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.18);
    o.connect(g).connect(actx.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2); beeps.push(o);
  });
}
async function wake(on) {
  try {
    if (on && S.prefs.awake && 'wakeLock' in navigator && !wl && document.visibilityState === 'visible') {
      wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; });
    } else if (!on && wl) { await wl.release(); wl = null; }
  } catch (e) { wl = null; }
}
function startRest(sec, label) {
  audio();
  LIVE.rest = { end: Date.now() + sec * 1000, total: sec, label }; saveLive();
  showRest(); armBeep();
}
const RC = 138.2;
function showRest() {
  const el = $('#rest');
  if (!LIVE || !LIVE.rest || $('#live').hidden) { el.hidden = true; return; }
  el.hidden = false; el.classList.remove('go');
  el.innerHTML = `<div class="ring"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="4"/><circle id="rg" cx="26" cy="26" r="22" fill="none" stroke="#7AA2FF" stroke-width="4" stroke-linecap="round" stroke-dasharray="${RC}"/></svg><span id="rt"></span></div>
    <p id="rl"></p><div class="rbs"><button class="rb" data-act="rminus" aria-label="Moins 15 secondes">−15</button><button class="rb" data-act="rplus" aria-label="Plus 15 secondes">+15</button><button class="rb" data-act="rskip" id="rx">Passer</button></div>`;
  tickRest();
}
function tickRest() {
  const el = $('#rest');
  if (!LIVE || !LIVE.rest || el.hidden) return;
  const rem = LIVE.rest.end - Date.now(), rl = $('#rl');
  if (rem <= 0) {
    if (!el.classList.contains('go')) { el.classList.add('go'); $('#rt').textContent = '0:00'; $('#rg').style.strokeDashoffset = RC; rl.innerHTML = '<b>C\'est reparti</b><span class="nx">' + esc(LIVE.rest.label) + '</span>'; $('#rx').textContent = 'OK'; }
    if (rem < -10000) { LIVE.rest = null; saveLive(); el.hidden = true; el.classList.remove('go'); }
    return;
  }
  if (el.classList.contains('go')) { el.classList.remove('go'); $('#rx').textContent = 'Passer'; }
  const s = Math.ceil(rem / 1000);
  $('#rt').textContent = Math.floor(s / 60) + ':' + pad(s % 60);
  $('#rg').style.strokeDashoffset = (RC * (1 - rem / (LIVE.rest.total * 1000))).toFixed(1);
  const lt = '<b>Repos</b><span class="nx">Ensuite : ' + esc(LIVE.rest.label) + '</span>';
  if (rl.innerHTML !== lt) rl.innerHTML = lt;
}
function tick() {
  if (LIVE && !$('#live').hidden) { const sw = $('#sw'); if (sw) sw.textContent = clock(Date.now() - LIVE.t0); tickRest(); }
  const pill = $('#livepill');
  if (LIVE && $('#live').hidden) {
    pill.hidden = false;
    pill.innerHTML = `<span class="sdot" style="background:${col(LIVE.s)};width:10px;height:10px"></span><span class="grow" style="text-align:left">${esc(P(LIVE.s).n)}</span><span class="num">${clock(Date.now() - LIVE.t0)}</span><span class="t2">${IC.right}</span>`;
  } else pill.hidden = true;
}
setInterval(tick, 250);

/* ---------- sauvegarde ---------- */
async function exportData() {
  const data = JSON.stringify({ app: 'carnet-muscu', v: 3, exported: today(), state: S }), name = 'carnet-muscu-' + today() + '.json';
  try {
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Sauvegarde muscu' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
let pending = null;
function readImport(f) {
  const out = $('#impres'); if (!f) return;
  const rd = new FileReader();
  rd.onload = () => {
    try {
      const j = JSON.parse(rd.result);
      if (j.app !== 'carnet-muscu' || j.v !== 3 || !j.state || !Array.isArray(j.state.hist)) throw new Error('format');
      pending = j.state;
      out.innerHTML = `<div class="note" style="margin-top:14px">Sauvegarde du ${esc(fLong(j.exported || today()))} : ${j.state.hist.length} séance${j.state.hist.length > 1 ? 's' : ''}. Elle remplacera ce qui est sur ce téléphone.</div><button class="btn" data-act="impgo">Remplacer mes données</button>`;
    } catch (e) { pending = null; out.innerHTML = '<div class="note" style="margin-top:14px">Ce fichier n\'est pas une sauvegarde de cette version du carnet.</div>'; }
  };
  rd.readAsText(f);
}

/* ---------- rendu et événements ---------- */
function render() {
  $('#view').innerHTML = ui.tab === 'home' ? home() : ui.tab === 'cal' ? cal() : ui.tab === 'prog' ? progress() : programme();
  $$('#tabbar button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === ui.tab ? 'page' : 'false'));
  if (ui.tab === 'plan') prot();
  tick();
}
function go(tab) { ui.tab = tab; render(); window.scrollTo(0, 0); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act, d = b.dataset.d;
  switch (a) {
    case 'tab': return go(b.dataset.tab);
    case 'close': return closeSheet();
    case 'ex': return exSheet(b.dataset.id);
    case 'sess': return sessSheet(b.dataset.s);
    case 'pick': return pickSheet();
    case 'start': return startLive(b.dataset.s);
    case 'resume': return openLive();
    case 'swap': if (!armed(b, 'Confirmer l\'abandon')) return; LIVE = null; saveLive(); return startLive(b.dataset.s);
    case 'inst': S.inst = true; save(); return render();
    case 'goday': closeSheet(); ui.calSel = d; ui.calM = d.slice(0, 7); return go('cal');
    case 'day': ui.calSel = d; return render();
    case 'mon': { const [y, m] = ui.calM.split('-').map(Number); ui.calM = iso(new Date(y, m - 1 + Number(b.dataset.n), 1)).slice(0, 7); return render(); }
    case 'pset': S.plan[d] = b.dataset.l; save(); render(); return toast(b.dataset.l === 'auto' ? 'Séance ajoutée' : P(b.dataset.l).n + ' prévue');
    case 'pdel': delete S.plan[d]; save(); render(); return toast('Séance retirée');
    case 'planweeks': return planSheet();
    case 'pday': { const wd = Number(b.dataset.wd), i = ui.planDays.indexOf(wd); if (i >= 0) ui.planDays.splice(i, 1); else ui.planDays.push(wd); return b.setAttribute('aria-pressed', i < 0); }
    case 'pfill': {
      if (!ui.planDays.length) return toast('Choisis au moins un jour');
      let n = 0; const t = today();
      for (let i = 0; i < 28; i++) { const ds = addDays(t, i); if (ui.planDays.includes(parse(ds).getDay()) && !S.plan[ds] && !doneOn(ds).length) { S.plan[ds] = 'auto'; n++; } }
      save(); closeSheet(); render(); return toast(n ? n + ' séances ajoutées' : 'Ces jours sont déjà prévus');
    }
    case 'pclear': { if (!armed(b, 'Confirmer : tout effacer')) return; const t = today(); Object.keys(S.plan).forEach(k => { if (k >= t) delete S.plan[k]; }); save(); closeSheet(); render(); return toast('Planning effacé'); }
    case 'hdel': if (!armed(b, 'Confirmer la suppression')) return; S.hist = S.hist.filter(x => x.id !== b.dataset.id); rebuild(); save(); render(); return toast('Séance supprimée');
    case 'nb': if (!armed(b, 'Confirmer : retour en semaine 1')) return; S.start = today(); save(); render(); return toast('Nouveau bloc : semaine 1');
    case 'pref': S.prefs[b.dataset.k] = !S.prefs[b.dataset.k]; save(); return b.setAttribute('aria-checked', S.prefs[b.dataset.k]);
    case 'exp': return exportData();
    case 'impgo': if (!pending) return; S = Object.assign(blank(), pending); S.prefs = Object.assign(blank().prefs, S.prefs); pending = null; save(); render(); return toast('Sauvegarde restaurée');
    case 'ck': return toggleSet(b.dataset.e, Number(b.dataset.k), b);
    case 'lback': return closeLive();
    case 'lfinish': return finishSheet();
    case 'lsave': { const r = saveSession(); closeSheet(); if (r) { renderSummary(r); wake(false); } return; }
    case 'ldiscard': if (!armed(b, 'Confirmer l\'abandon')) return; LIVE = null; saveLive(); closeSheet(); closeLive(); return toast('Séance abandonnée');
    case 'lclose': ui.tab = 'home'; closeLive(); return window.scrollTo(0, 0);
    case 'rminus': if (LIVE && LIVE.rest) { LIVE.rest.end = Math.max(Date.now(), LIVE.rest.end - 15000); saveLive(); armBeep(); tickRest(); } return;
    case 'rplus': if (LIVE && LIVE.rest) { audio(); LIVE.rest.end = Math.max(LIVE.rest.end, Date.now()) + 15000; LIVE.rest.total = Math.max(LIVE.rest.total, (LIVE.rest.end - Date.now()) / 1000); saveLive(); armBeep(); tickRest(); } return;
    case 'rskip': if (LIVE) { LIVE.rest = null; saveLive(); } unbeep(); $('#rest').hidden = true; $('#rest').classList.remove('go'); return;
  }
});
document.addEventListener('input', e => {
  const i = e.target;
  if (i.id === 'wt') { S.weight = i.value; save(); return prot(); }
  if (!i.dataset.f || !LIVE) return;
  const id = i.dataset.e, k = Number(i.dataset.k), rows = LIVE.sets[id];
  rows[k][i.dataset.f] = i.value;
  if (i.dataset.f === 'kg') for (let j = k + 1; j < rows.length; j++) {
    if (rows[j].ok) continue;
    rows[j].kg = i.value; const f = $(`#r-${id}-${j} [data-f=kg]`); if (f) f.value = i.value;
  }
  saveLive();
});
document.addEventListener('change', e => { if (e.target.id === 'imp') readImport(e.target.files[0]); });
document.addEventListener('focusin', e => { const i = e.target; if (i.dataset && i.dataset.f) setTimeout(() => { try { i.setSelectionRange(0, i.value.length); } catch (x) { /* rien */ } }, 0); });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { if (LIVE && !$('#live').hidden) { wake(true); audio(); armBeep(); } else render(); }
});

/* ---------- démarrage ---------- */
render();
if (LIVE && Date.now() - LIVE.t0 < 5 * 36e5) openLive();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
