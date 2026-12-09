(() => {
'use strict';
const { EX, PROGRAM, ORDER, TIPS } = window.CM;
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
const restTxt = s => s >= 120 ? '2 min' : '1 min 15';
const tonnes = kg => kg >= 1000 ? fk(Math.round(kg / 100) / 10) + ' t' : Math.round(kg) + ' kg';
const unitTxt = id => ({ h: 'kg / haltère', lest: 'kg de lest' }[ITEM[id].u] || 'kg');
const ld = (id, kg) => ITEM[id].u === 'lest' ? (kg > 0 ? '+' + fk(kg) + ' kg' : 'PDC') : fk(kg) + ' kg';
const big = (id, kg) => ITEM[id].u === 'lest' && !(kg > 0) ? 'PDC' : fk(kg);
const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const IC = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  checkBig: '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
};
const anim = (id, still) => `<div class="anim${still ? ' still' : ''}"><img src="img/ex/${id}-0.webp" alt="${esc(EX[id].n)}, démonstration" loading="lazy" decoding="async"><img src="img/ex/${id}-1.webp" alt="" loading="lazy" decoding="async"></div>`;

/* ---------- données ---------- */
const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* rien */ } }
};
const blank = () => ({ v: 2, start: null, weight: '', ex: {}, hist: [], plan: {}, prefs: { sound: true, awake: true }, inst: false });
let S = Object.assign(blank(), ls.get('cm.state') || {});
S.prefs = Object.assign(blank().prefs, S.prefs);
let LIVE = ls.get('cm.live');
const save = () => { if (!ls.set('cm.state', S)) toast('Impossible d\'enregistrer sur ce téléphone'); };
const saveLive = () => { LIVE ? ls.set('cm.live', LIVE) : ls.del('cm.live'); };
const ui = { tab: 'home', calM: today().slice(0, 7), calSel: today(), planDays: null };

/* ---------- logique d'entraînement ---------- */
function sug(id) {
  const it = ITEM[id], st = S.ex[id];
  if (!st) return { load: it.load, tag: 'Charge de départ', cls: '', st: null };
  const r = (st.reps || []).filter(x => x > 0);
  if (r.length >= it.sets && r.every(x => x >= it.hi)) return { load: rnd(st.load + it.inc), tag: '+' + fk(it.inc) + ' kg', cls: 'up', st };
  if (r.length && r.filter(x => x < it.lo).length > r.length / 2) return { load: Math.max(0, rnd(st.load - it.inc)), tag: '−' + fk(it.inc) + ' kg', cls: 'down', st };
  return { load: st.load, tag: 'Même charge, +1 rép', cls: '', st };
}
const week = () => S.start ? Math.max(1, Math.floor((parse(today()) - parse(S.start)) / 864e5 / 7) + 1) : 1;
const after = l => ORDER[(ORDER.indexOf(l) + 1) % 3];
const nextLetter = () => S.hist.length ? after(S.hist[0].s) : 'A';
const doneOn = d => S.hist.filter(h => h.date === d);
const volume = h => h.items.reduce((a, it) => a + (ITEM[it.id] && ITEM[it.id].u !== 'lest' ? it.sets.reduce((b, x) => b + x.kg * x.reps * (ITEM[it.id].u === 'h' ? 2 : 1), 0) : 0), 0);
const nSets = h => h.items.reduce((a, it) => a + it.sets.length, 0);
const maxKg = it => Math.max(...it.sets.map(x => x.kg));
function planLetters() {
  const t = today(), out = {};
  let cur = nextLetter();
  Object.keys(S.plan).filter(d => d >= t).sort().forEach(d => {
    if (d === t && doneOn(t).length) return;
    const p = S.plan[d], l = p === 'auto' ? cur : p;
    out[d] = l; cur = after(l);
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
    return { d: h.date, v: maxKg(it), it };
  });
}
const setsTxt = it => {
  const kgs = it.sets.map(x => x.kg), same = kgs.every(k => k === kgs[0]);
  return same ? ld(it.id, kgs[0]) + ' · ' + it.sets.map(x => x.reps).join('/') : it.sets.map(x => fk(x.kg) + '×' + x.reps).join(' · ');
};
const prevTxt = (st, k, id) => {
  if (!st || !st.reps || st.reps[k] == null) return '—';
  const kg = st.kgs ? st.kgs[k] : st.load;
  return (ITEM[id].u === 'lest' ? (kg > 0 ? '+' + fk(kg) : 'PDC') : fk(kg)) + ' × ' + st.reps[k];
};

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
  const pts = v.map((y, i) => (i * 60 / (v.length - 1) + 2).toFixed(1) + ',' + (22 - (y - lo) / r * 18).toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 64 26" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="#8aa4ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function chart(ser, id) {
  const W = 320, H = 150, L = 40, R = 12, T = 14, B = 26;
  const v = ser.map(p => p.v), lo = Math.min(...v), hi = Math.max(...v);
  const pad2 = (hi - lo) * 0.15 || Math.max(1, hi * 0.1), y0 = Math.max(0, lo - pad2), y1 = hi + pad2;
  const X = i => L + (ser.length === 1 ? (W - L - R) / 2 : i * (W - L - R) / (ser.length - 1));
  const Y = y => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const pts = ser.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ');
  const lab = y => `<text x="${L - 8}" y="${Y(y) + 4}" text-anchor="end" font-size="11" fill="#9aa1ad">${fk(y)}</text><line x1="${L}" x2="${W - R}" y1="${Y(y)}" y2="${Y(y)}" stroke="#2a2e36" stroke-dasharray="3 4"/>`;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Charge maximale par séance pour ${esc(EX[id].n)}">
    ${lab(lo)}${hi !== lo ? lab(hi) : ''}
    <polyline points="${pts}" fill="none" stroke="#8aa4ff" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${ser.map((p, i) => `<circle cx="${X(i)}" cy="${Y(p.v)}" r="4" fill="#0b0c0f" stroke="#8aa4ff" stroke-width="2"/>`).join('')}
    <text x="${L}" y="${H - 6}" font-size="11" fill="#9aa1ad">${esc(fShort(ser[0].d))}</text>
    ${ser.length > 1 ? `<text x="${W - R}" y="${H - 6}" font-size="11" fill="#9aa1ad" text-anchor="end">${esc(fShort(ser[ser.length - 1].d))}</text>` : ''}
  </svg>`;
}

/* ---------- écran Aujourd'hui ---------- */
function home() {
  const t = today(), pl = planLetters(), planned = pl[t], s = LIVE ? LIVE.s : (planned || nextLetter());
  const P = PROGRAM[s], total = P.items.reduce((a, i) => a + i.sets, 0);
  const est = Math.round(P.items.reduce((a, i) => a + i.sets * (i.rest + 45), 0) / 300) * 5;
  const dt = doneOn(t), w = week(), [ph, tx] = TIPS[Math.min(w, 5)];
  let h = `<div class="screen"><h1 class="lt">Aujourd'hui</h1><p class="date">${esc(cap(fLong(t)))}</p>`;
  if (!standalone && !S.inst) h += `<div class="inst"><p><b>Installe l'appli :</b> dans Safari, touche Partager puis « Sur l'écran d'accueil ».</p><button data-act="inst" aria-label="Masquer">✕</button></div>`;
  if (dt.length && !LIVE) h += `<button class="card li" style="margin-bottom:12px" data-act="goday" data-d="${t}"><span class="dot done">${dt[0].s}</span><span class="grow"><b>Séance ${dt[0].s} faite aujourd'hui</b><small>${durTxt(dt[0].dur)} · ${nSets(dt[0])} séries · ${tonnes(dt[0].vol)}</small></span></button>`;
  const eb = LIVE ? 'Séance en cours' : planned ? 'Prévue aujourd\'hui' : 'Prochaine séance';
  h += `<section class="card hero"><div class="eyebrow">${eb}</div>
    <div class="row" style="margin-top:12px"><div class="letter">${s}</div><div class="grow"><h2>Séance ${s}</h2><div class="muted">${P.sub}</div><div class="muted">${P.items.length} exercices · ${total} séries · ≈ ${est} min</div></div></div>
    <div class="strip">${P.items.map(i => `<button data-act="ex" data-id="${i.id}" aria-label="Fiche ${esc(EX[i.id].n)}" style="flex:none">${anim(i.id)}</button>`).join('')}</div>
    <button class="btn" data-act="start" data-s="${s}">${LIVE ? 'Reprendre la séance' : 'Démarrer la séance ' + s}</button>
    ${LIVE ? '' : `<div class="row" style="justify-content:center;margin-top:6px"><span class="muted">Faire plutôt la</span>${ORDER.filter(x => x !== s).map(x => `<button class="link" style="padding:0 6px" data-act="start" data-s="${x}">séance ${x}</button>`).join('<span class="muted">ou</span>')}</div>`}
  </section>`;
  const mon = monday(t), wk = [...Array(7)].map((_, i) => addDays(mon, i));
  const doneWeek = wk.reduce((a, d) => a + doneOn(d).length, 0);
  h += `<section class="card"><div class="row"><div class="eyebrow grow">Cette semaine</div><div class="muted">${doneWeek} / 3 séances</div></div>
    <div class="week" style="margin-top:10px">${wk.map((d, i) => { const st = dayState(d, pl, t); return `<button data-act="goday" data-d="${d}" aria-label="${esc(fLong(d))}"><span>${'LMMJVSD'[i]}</span><span class="dot ${st ? st.cls : ''}${d === t ? ' today' : ''}">${st ? st.l : parse(d).getDate()}</span></button>`; }).join('')}</div></section>`;
  h += `<section class="card"><div class="row"><span class="phase">${w > 4 ? 'Bloc terminé' : 'Semaine ' + w + ' · ' + ph.toLowerCase()}</span></div>
    <div class="bars">${[1, 2, 3, 4].map(i => `<i class="${i <= Math.min(w, 4) ? 'on' : ''}"></i>`).join('')}</div><div class="muted" style="font-size:15px;color:var(--ink)">${tx}</div></section>`;
  const ym = t.slice(0, 7), vol7 = S.hist.filter(x => x.date > addDays(t, -7)).reduce((a, x) => a + (x.vol || 0), 0);
  h += `<div class="tiles"><div class="tile"><b>${S.hist.length}</b><span>séances au total</span></div><div class="tile"><b>${S.hist.filter(x => x.date.startsWith(ym)).length}</b><span>ce mois-ci</span></div><div class="tile"><b>${tonnes(vol7)}</b><span>soulevés en 7 jours</span></div></div>`;
  const last = S.hist[0];
  if (last && !(dt.length && last.date === t)) h += `<div class="sec">Dernière séance</div><button class="card li" data-act="goday" data-d="${last.date}"><span class="dot done">${last.s}</span><span class="grow"><b>${esc(cap(fShort(last.date)))} · Séance ${last.s}</b><small>${durTxt(last.dur)} · ${nSets(last)} séries · ${tonnes(last.vol)}</small></span></button>`;
  return h + '</div>';
}
function dayState(d, pl, t) {
  const dn = doneOn(d);
  if (dn.length) return { cls: 'done', l: dn[0].s };
  if (d >= t && pl[d]) return { cls: 'plan', l: pl[d] };
  if (d < t && S.plan[d]) return { cls: 'miss', l: S.plan[d] === 'auto' ? '–' : S.plan[d] };
  return null;
}

/* ---------- écran Calendrier ---------- */
function cal() {
  const [y, m] = ui.calM.split('-').map(Number), first = new Date(y, m - 1, 1), lead = (first.getDay() + 6) % 7, nd = new Date(y, m, 0).getDate();
  const t = today(), pl = planLetters(), upcoming = Object.keys(pl).length;
  let cells = 'LMMJVSD'.split('').map(c => `<span class="wd">${c}</span>`).join('');
  for (let i = 0; i < lead; i++) cells += '<button class="out" tabindex="-1" aria-hidden="true"></button>';
  for (let d = 1; d <= nd; d++) {
    const ds = iso(new Date(y, m - 1, d)), st = dayState(ds, pl, t);
    cells += `<button data-act="day" data-d="${ds}" aria-pressed="${ds === ui.calSel}" aria-label="${esc(fLong(ds))}" class="${ds < t ? 'past' : ''}${ds === t ? ' is-today' : ''}"><span>${d}</span><span class="dot ${st ? st.cls : 'none'}">${st ? st.l : ''}</span></button>`;
  }
  return `<div class="screen"><h1 class="lt">Calendrier</h1><p class="date">${upcoming ? upcoming + ' séance' + (upcoming > 1 ? 's' : '') + ' prévue' + (upcoming > 1 ? 's' : '') + ' à venir' : 'Aucune séance prévue pour l\'instant'}</p>
    <div class="mnav"><button data-act="mon" data-n="-1" aria-label="Mois précédent">‹</button><h2>${esc(first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</h2><button data-act="mon" data-n="1" aria-label="Mois suivant">›</button></div>
    <div class="card" style="padding:10px"><div class="cal">${cells}</div>
    <div class="row muted" style="justify-content:center;gap:16px;margin-top:8px;font-size:12px"><span class="row" style="gap:6px"><span class="dot done" style="width:14px;height:14px"></span>faite</span><span class="row" style="gap:6px"><span class="dot plan" style="width:14px;height:14px"></span>prévue</span><span class="row" style="gap:6px"><span class="dot miss" style="width:14px;height:14px"></span>manquée</span></div></div>
    ${dayPanel(ui.calSel)}
    <button class="btn sec2" data-act="planweeks">Programmer mes semaines</button></div>`;
}
function dayPanel(d) {
  const t = today(), dn = doneOn(d), pl = planLetters(), p = S.plan[d];
  let h = `<div class="card"><div style="font-weight:700;font-size:17px">${esc(cap(fLong(d)))}</div>`;
  dn.forEach(x => {
    h += `<div style="margin-top:12px"><div class="row"><span class="dot done">${x.s}</span><div class="grow"><b>Séance ${x.s}</b><div class="muted">${durTxt(x.dur)} · ${nSets(x)} séries · ${tonnes(x.vol)}</div></div></div>
      <div class="muted" style="margin-top:8px">${x.items.map(it => esc(EX[it.id].n) + ' <span style="color:var(--ink)">' + esc(setsTxt(it)) + '</span>').join('<br>')}</div>
      <div class="row" style="margin-top:10px"><button class="btn danger small" data-act="hdel" data-id="${esc(x.id)}">Supprimer cette séance</button></div></div>`;
  });
  const chips = cur => ['auto', ...ORDER].map(x => `<button class="chip" data-act="pset" data-d="${d}" data-l="${x}" aria-pressed="${cur === x}">${x === 'auto' ? 'Dans l\'ordre' : 'Séance ' + x}</button>`).join('');
  if (d >= t) {
    if (p && pl[d]) {
      const l = pl[d];
      h += `<div style="margin-top:12px"><div class="row"><span class="dot plan">${l}</span><div class="grow"><b>Séance ${l} prévue</b><div class="muted">${p === 'auto' ? 'Suit l\'ordre A, B, C' : 'Séance choisie'}</div></div></div>
        ${d === t ? `<button class="btn" style="margin-top:12px" data-act="start" data-s="${l}">${LIVE ? 'Reprendre la séance' : 'Démarrer la séance ' + l}</button>` : ''}
        <div class="chips" style="margin-top:12px">${chips(p)}<button class="chip" data-act="pdel" data-d="${d}">Retirer</button></div></div>`;
    } else if (!dn.length) {
      h += `<p class="muted" style="margin:10px 0 8px">Ajouter une séance ce jour-là :</p><div class="chips">${chips(null)}</div>`;
    }
  } else if (!dn.length) {
    h += `<p class="muted" style="margin:8px 0 0">${p ? 'Séance prévue mais pas enregistrée.' : 'Pas de séance ce jour-là.'}</p>`;
  }
  return h + '</div>';
}
function planSheet() {
  const sel = ui.planDays || (ui.planDays = [1, 3, 5]);
  const names = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'], wds = [1, 2, 3, 4, 5, 6, 0];
  openSheet(`<div class="grab"></div><button class="x" data-act="close" aria-label="Fermer">✕</button><h2>Programmer mes semaines</h2>
    <p class="muted">Choisis tes jours de salle. Les séances s'enchaînent dans l'ordre A, B, C sur les 4 prochaines semaines, sans toucher à ce qui est déjà prévu.</p>
    <div class="chips" style="margin:14px 0 18px">${wds.map((wd, i) => `<button class="chip" data-act="pday" data-wd="${wd}" aria-pressed="${sel.includes(wd)}">${names[i]}</button>`).join('')}</div>
    <button class="btn" data-act="pfill">Remplir les 4 prochaines semaines</button>
    <button class="btn danger" style="margin-top:10px" data-act="pclear">Effacer tout le planning à venir</button>`);
}

/* ---------- écran Progrès ---------- */
function progress() {
  const tot = S.hist.reduce((a, x) => a + (x.vol || 0), 0), time = S.hist.reduce((a, x) => a + (x.dur || 0), 0);
  let h = `<div class="screen"><h1 class="lt">Progrès</h1><p class="date">${S.hist.length ? 'Depuis le ' + esc(fLong(S.hist[S.hist.length - 1].date)) : 'Tes charges, séance après séance'}</p>
    <div class="tiles"><div class="tile"><b>${S.hist.length}</b><span>séances</span></div><div class="tile"><b>${!time ? '0 min' : time < 36e5 ? durTxt(time) : fk(Math.round(time / 36e5 * 10) / 10) + ' h'}</b><span>d'entraînement</span></div><div class="tile"><b>${tonnes(tot)}</b><span>soulevés</span></div></div>`;
  if (!S.hist.length) h += `<div class="card muted" style="font-size:15px">Termine ta première séance : chaque exercice affichera ici sa courbe, sa charge de départ et sa charge actuelle.</div>`;
  ORDER.forEach(s => {
    h += `<div class="sec">Séance ${s}</div><div class="list">${PROGRAM[s].items.map(i => {
      const g = sug(i.id), gain = g.load - i.load;
      return `<button class="li" data-act="ex" data-id="${i.id}">${anim(i.id, true)}<span class="grow"><b>${esc(EX[i.id].n)}</b><small>${ld(i.id, i.load)} → ${ld(i.id, g.load)}</small></span>${spark(series(i.id))}<span class="gain${gain > 0 ? ' up' : ''}">${gain > 0 ? '+' + fk(gain) : gain < 0 ? '−' + fk(-gain) : '='}</span></button>`;
    }).join('')}</div>`;
  });
  if (S.hist.length) h += `<div class="sec">Historique</div><div class="list">${S.hist.slice(0, 50).map(x => `<button class="li" data-act="goday" data-d="${x.date}"><span class="dot done">${x.s}</span><span class="grow"><b>${esc(cap(fShort(x.date)))}</b><small>Séance ${x.s} · ${durTxt(x.dur)} · ${nSets(x)} séries</small></span><span class="r muted">${tonnes(x.vol)}</span></button>`).join('')}</div>`;
  return h + '</div>';
}

/* ---------- écran Programme ---------- */
function programme() {
  const w = week(), [ph, tx] = TIPS[Math.min(w, 5)];
  let h = `<div class="screen"><h1 class="lt">Programme</h1><p class="date">3 séances complètes par semaine, en blocs de 4 semaines</p>
    <section class="card"><span class="phase">${w > 4 ? 'Bloc terminé' : 'Semaine ' + w + ' sur 4 · ' + ph.toLowerCase()}</span>
    <div class="bars">${[1, 2, 3, 4].map(i => `<i class="${i <= Math.min(w, 4) ? 'on' : ''}"></i>`).join('')}</div>
    <div style="font-size:15px">${tx}</div><button class="btn sec2" style="margin-top:12px" data-act="nb">Démarrer un nouveau bloc</button></section>`;
  ORDER.forEach(s => {
    h += `<div class="sec">Séance ${s} · <span style="color:var(--mut)">${PROGRAM[s].sub}</span></div><div class="list">${PROGRAM[s].items.map(i => {
      const g = sug(i.id);
      return `<button class="li" data-act="ex" data-id="${i.id}">${anim(i.id)}<span class="grow"><b>${esc(EX[i.id].n)}</b><small>${i.sets} × ${i.lo}–${i.hi} · repos ${restTxt(i.rest)}</small></span><span class="r"><b class="cond" style="font-size:24px;line-height:1">${big(i.id, g.load)}</b><small style="display:block">${ITEM[i.id].u === 'h' ? 'kg / halt.' : ITEM[i.id].u === 'lest' && !(g.load > 0) ? 'poids du corps' : 'kg'}</small></span></button>`;
    }).join('')}</div>`;
  });
  h += `<div class="sec">Les règles</div><div class="card"><ul class="rules">
    <li>Une séance complète, puis au moins un jour de repos avant la suivante.</li>
    <li>Échauffement : 5 à 10 min de vélo, puis une série légère sur le premier exercice.</li>
    <li>Chaque série s'arrête 1 à 2 répétitions avant l'échec.</li>
    <li>Toutes les séries au haut de la fourchette : la charge monte la fois suivante. L'appli le calcule pour toi.</li>
    <li>Poignet sensible : prise neutre aux haltères si le développé couché tire.</li>
    <li>Tibia : pas de saut ni de course jusqu'au feu vert du médecin. Mollets seulement s'ils ne réveillent pas la douleur.</li></ul></div>
    <div class="sec">Nutrition</div><div class="card"><label for="wt" class="muted">Ton poids de corps (kg)</label><input id="wt" class="field" style="margin-top:6px" inputmode="decimal" value="${esc(S.weight)}" placeholder="ex. 75"><div id="prot" style="margin-top:12px"></div></div>
    <div class="sec">Réglages</div><div class="card" style="padding:4px 16px">
      <button class="toggle" data-act="pref" data-k="sound" role="switch" aria-checked="${S.prefs.sound}"><span>Bip à la fin du repos<br><small class="muted">Muet si l'iPhone est en mode silencieux</small></span><span class="sw-t"></span></button>
      <button class="toggle" data-act="pref" data-k="awake" role="switch" aria-checked="${S.prefs.awake}"><span>Écran allumé pendant la séance</span><span class="sw-t"></span></button></div>
    <div class="sec">Sauvegarde</div><div class="card"><p class="muted" style="margin:0 0 12px">Tes données restent sur ce téléphone. Exporte une sauvegarde de temps en temps (dans Fichiers ou par mail) : elle sert aussi à tout récupérer sur un nouveau téléphone.</p>
      <div class="row"><button class="btn sec2 small grow" data-act="exp">Exporter</button><label class="btn sec2 small grow" style="position:relative">Importer<input type="file" id="imp" accept=".json,application/json,text/plain" style="position:absolute;inset:0;opacity:0"></label></div><div id="impres"></div></div>
    <p class="muted" style="text-align:center;margin-top:20px;font-size:12px">Photos d'exercices : Free Exercise DB, domaine public.</p></div>`;
  return h;
}
function prot() {
  const w = num(S.weight), el = $('#prot');
  if (!el) return;
  el.innerHTML = w > 30 ? `<div style="font:700 34px/1 var(--cond)">${Math.round(w * 2)} g <span style="font-size:18px;color:var(--mut)">de protéines par jour</span></div><p class="muted" style="margin:6px 0 0">2 g par kilo, sur 3 à 4 repas. Pour te dessiner sans courir : environ 300 kcal de moins que d'habitude et 8 h de sommeil. Créatine : 4 gélules par jour.</p>` : '<p class="muted" style="margin:0">Indique ton poids pour voir tes repères.</p>';
}

/* ---------- fiche exercice ---------- */
function exSheet(id) {
  const e = EX[id], i = ITEM[id], g = sug(id), ser = series(id);
  const lastPerf = ser.slice(-3).reverse();
  openSheet(`<div class="grab"></div><button class="x" data-act="close" aria-label="Fermer">✕</button><h2>${esc(e.n)}</h2>${anim(id)}
    <div class="mus">${e.mus.map(m => `<span>${esc(m)}</span>`).join('')}</div>
    <div class="card" style="background:var(--card2)"><div class="eyebrow">Ton objectif · séance ${i.s}</div>
      <div class="target"><span class="cond">${big(id, g.load)}</span><span class="u">${i.u === 'lest' && !(g.load > 0) ? 'poids du corps' : unitTxt(id)}</span><span class="tag ${g.cls}">${g.tag}</span></div>
      <div class="muted" style="margin-top:4px">${i.sets} séries de ${i.lo} à ${i.hi} répétitions · repos ${restTxt(i.rest)}</div></div>
    <div class="sec" style="margin-top:18px">Comment faire</div><ol class="steps">${e.how.map(x => `<li>${esc(x)}</li>`).join('')}</ol>
    <div class="callout"><b>À éviter</b>${esc(e.avoid)}</div>
    ${e.tip ? `<div class="callout blue"><b>Conseil</b>${esc(e.tip)}</div>` : ''}
    ${ser.length ? `<div class="sec">Ta progression</div><div class="card">${chart(ser, id)}${lastPerf.map(p => `<div class="row" style="justify-content:space-between;margin-top:8px;font-size:14px"><span class="muted">${esc(cap(fShort(p.d)))}</span><span>${esc(setsTxt(p.it))}</span></div>`).join('')}</div>` : ''}
    <a class="btn sec2" style="margin-top:6px;text-decoration:none" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.yt + ' technique')}" target="_blank" rel="noopener">Voir une vidéo sur YouTube</a>`);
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
  setTimeout(() => { if (!sh.classList.contains('on')) { sh.hidden = true; sc.hidden = true; sh.innerHTML = ''; } }, 300);
}
(() => { // glisser vers le bas pour fermer
  const sh = $('#sheet'); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = e.touches[0].clientY - y0; if (dy > 0) { sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`; } }, { passive: true });
  sh.addEventListener('touchend', () => { if (y0 == null) return; sh.style.transition = ''; if (dy > 110) closeSheet(); else sh.style.transform = ''; y0 = null; });
})();

/* ---------- séance en cours ---------- */
function countSets() {
  let done = 0, total = 0;
  PROGRAM[LIVE.s].items.forEach(it => { total += it.sets; done += (LIVE.sets[it.id] || []).filter(r => r.ok).length; });
  return { done, total };
}
function startLive(s) {
  if (LIVE) {
    if (LIVE.s === s) return openLive();
    return openSheet(`<div class="grab"></div><h2>Séance ${LIVE.s} en cours</h2><p class="muted">Tu as une séance ${LIVE.s} commencée depuis ${clock(Date.now() - LIVE.t0)}.</p>
      <button class="btn" data-act="resume">Reprendre la séance ${LIVE.s}</button>
      <button class="btn danger" style="margin-top:10px" data-act="swap" data-s="${s}">L'abandonner et démarrer la séance ${s}</button>`);
  }
  LIVE = { s, date: today(), t0: Date.now(), sets: {}, rest: null };
  PROGRAM[s].items.forEach(it => { const g = sug(it.id); LIVE.sets[it.id] = Array.from({ length: it.sets }, () => ({ kg: fk(g.load), reps: '', ok: false })); });
  saveLive(); openLive();
}
function openLive() {
  closeSheet();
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
  const P = PROGRAM[LIVE.s], c = countSets();
  $('#live').innerHTML = `<header class="lhead"><div class="row"><button class="back" data-act="lback">‹ Accueil</button><div class="title"><b>Séance ${LIVE.s}</b></div><button class="fin" data-act="lfinish">Terminer</button></div>
    <div class="row" style="justify-content:space-between;margin-top:6px;padding:0 4px"><span class="sw" id="sw" aria-label="Durée de la séance">${clock(Date.now() - LIVE.t0)}</span><span class="muted" id="cnt">${c.done} / ${c.total} séries</span></div>
    <div class="prog"><i id="pbar" style="width:${c.done / c.total * 100}%"></i></div></header>
    <div class="lbody">${P.items.map((it, ix) => exCard(it, ix)).join('')}<button class="btn" data-act="lfinish" style="margin-top:8px">Terminer la séance</button></div>`;
}
function exCard(it, ix) {
  const e = EX[it.id], g = sug(it.id), rows = LIVE.sets[it.id], st = S.ex[it.id], all = rows.every(r => r.ok);
  return `<article class="exc${all ? ' done' : ''}" id="c-${it.id}"><div class="exh"><button class="ab" data-act="ex" data-id="${it.id}" aria-label="Fiche ${esc(e.n)}">${anim(it.id)}</button>
    <div class="grow"><h3>${ix + 1}. ${esc(e.n)}</h3><div class="meta">${it.sets} × ${it.lo}–${it.hi} rép. · repos ${restTxt(it.rest)}</div>
    <div class="target"><span class="cond">${big(it.id, g.load)}</span><span class="u">${it.u === 'lest' && !(g.load > 0) ? 'poids du corps' : unitTxt(it.id)}</span></div>
    <span class="tag ${g.cls}">${g.tag}</span><br><button class="info" data-act="ex" data-id="${it.id}">Comment faire ›</button></div></div>
    <div class="sets"><div class="sh"><span>Série</span><span>Avant</span><span style="text-align:center">kg</span><span style="text-align:center">Rép.</span><span></span></div>
    ${rows.map((r, k) => `<div class="set${r.ok ? ' ok' : ''}" id="r-${it.id}-${k}"><span class="n">${k + 1}</span><span class="prev">${prevTxt(st, k, it.id)}</span><input inputmode="decimal" data-e="${it.id}" data-k="${k}" data-f="kg" value="${esc(r.kg)}" aria-label="Charge série ${k + 1}"><input inputmode="numeric" pattern="[0-9]*" data-e="${it.id}" data-k="${k}" data-f="reps" value="${esc(r.reps)}" placeholder="${it.lo}–${it.hi}" aria-label="Répétitions série ${k + 1}"><button class="ck" data-act="ck" data-e="${it.id}" data-k="${k}" aria-pressed="${r.ok}" aria-label="Valider la série ${k + 1}">${IC.check}</button></div>`).join('')}
    </div></article>`;
}
function updCount() {
  const c = countSets();
  $('#cnt').textContent = c.done + ' / ' + c.total + ' séries';
  $('#pbar').style.width = (c.done / c.total * 100) + '%';
}
function nextLabel() {
  for (const it of PROGRAM[LIVE.s].items) {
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
  PROGRAM[LIVE.s].items.forEach(it => {
    const sets = (LIVE.sets[it.id] || []).filter(x => parseInt(x.reps, 10) > 0).map(x => ({ kg: num(x.kg), reps: parseInt(x.reps, 10) }));
    if (sets.length) items.push({ id: it.id, sets });
  });
  return items;
}
function finishSheet() {
  const items = collect(), filled = items.reduce((a, i) => a + i.sets.length, 0), c = countSets();
  openSheet(`<div class="grab"></div><h2>Terminer la séance ${LIVE.s} ?</h2>
    <p class="muted">${filled} série${filled > 1 ? 's' : ''} notée${filled > 1 ? 's' : ''} sur ${c.total} · ${clock(Date.now() - LIVE.t0)} d'entraînement</p>
    ${filled ? '<button class="btn" data-act="lsave">Enregistrer la séance</button>' : '<div class="callout blue">Note au moins une série (kg et répétitions) pour pouvoir l\'enregistrer.</div>'}
    <button class="btn sec2" style="margin-top:10px" data-act="close">Continuer la séance</button>
    <button class="btn danger" style="margin-top:10px" data-act="ldiscard">Abandonner sans enregistrer</button>`);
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
  const records = items.filter(it => prevMax[it.id] != null && maxKg(it) > prevMax[it.id]).map(it => it.id);
  LIVE = null; saveLive(); $('#rest').hidden = true; unbeep();
  return { h, records };
}
function renderSummary(r) {
  const h = r.h;
  $('#live').innerHTML = `<div class="lbody" style="padding-top:calc(var(--top) + 16px)"><div class="done-hero"><div class="big">${IC.checkBig}</div><h2>Séance ${h.s} terminée</h2><p class="muted">${esc(cap(fLong(h.date)))}</p></div>
    <div class="tiles"><div class="tile"><b>${durTxt(h.dur)}</b><span>durée</span></div><div class="tile"><b>${nSets(h)}</b><span>séries</span></div><div class="tile"><b>${tonnes(h.vol)}</b><span>soulevés</span></div></div>
    ${r.records.length ? `<div class="card"><div class="eyebrow" style="color:#ffcc4d">Records battus</div>${r.records.map(id => `<div style="margin-top:6px"><span class="rec">RECORD</span> ${esc(EX[id].n)} · ${ld(id, maxKg(h.items.find(i => i.id === id)))}</div>`).join('')}</div>` : ''}
    <div class="sec">La prochaine fois</div><div class="list">${h.items.map(it => { const g = sug(it.id); return `<div class="li">${anim(it.id, true)}<span class="grow"><b>${esc(EX[it.id].n)}</b><small>Fait : ${esc(setsTxt(it))}</small></span><span class="r"><b class="cond" style="font-size:22px;display:block">${ld(it.id, g.load)}</b><span class="tag ${g.cls}">${g.tag}</span></span></div>`; }).join('')}</div>
    <button class="btn" data-act="lclose">Retour à l'accueil</button></div>`;
  $('#live').scrollTop = 0;
}

/* ---------- minuteur de repos, bip, écran allumé ---------- */
let actx = null, beeps = [], wl = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) { actx = null; } }
function unbeep() { beeps.forEach(o => { try { o.stop(); } catch (e) { /* déjà arrêté */ } }); beeps = []; }
function armBeep() {
  unbeep();
  if (!actx || !S.prefs.sound || !LIVE || !LIVE.rest) return;
  const r = (LIVE.rest.end - Date.now()) / 1000; if (r <= 0) return;
  const t0 = actx.currentTime + r;
  [0, 0.22, 0.44].forEach((dt, i) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.value = i === 2 ? 1320 : 880;
    g.gain.setValueAtTime(0, t0 + dt); g.gain.linearRampToValueAtTime(0.3, t0 + dt + 0.01); g.gain.linearRampToValueAtTime(0, t0 + dt + 0.17);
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
function showRest() {
  const el = $('#rest');
  if (!LIVE || !LIVE.rest || $('#live').hidden) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="ring"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="6"/><circle id="rg" cx="32" cy="32" r="28" fill="none" stroke="#8aa4ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="175.9"/></svg><span id="rt"></span></div>
    <p id="rl"></p><div class="rbs"><button class="rb" data-act="rminus" aria-label="Moins 15 secondes">−15 s</button><button class="rb" data-act="rplus" aria-label="Plus 15 secondes">+15 s</button><button class="rb" data-act="rskip" id="rx">Passer</button></div>`;
  tickRest();
}
function tickRest() {
  const el = $('#rest');
  if (!LIVE || !LIVE.rest || el.hidden) return;
  const rem = LIVE.rest.end - Date.now(), rl = $('#rl');
  if (rem <= 0) {
    if (!el.classList.contains('go')) { el.classList.add('go'); $('#rt').textContent = '0:00'; $('#rg').style.strokeDashoffset = 175.9; rl.innerHTML = '<b>C\'est reparti !</b><span class="nx">' + esc(LIVE.rest.label) + '</span>'; $('#rx').textContent = 'OK'; }
    if (rem < -10000) { LIVE.rest = null; saveLive(); el.hidden = true; el.classList.remove('go'); }
    return;
  }
  if (el.classList.contains('go')) { el.classList.remove('go'); $('#rx').textContent = 'Passer'; }
  const s = Math.ceil(rem / 1000);
  $('#rt').textContent = Math.floor(s / 60) + ':' + pad(s % 60);
  $('#rg').style.strokeDashoffset = (175.9 * (1 - rem / (LIVE.rest.total * 1000))).toFixed(1);
  const lt = '<b>Repos</b><span class="nx">Ensuite : ' + esc(LIVE.rest.label) + '</span>';
  if (rl.innerHTML !== lt) rl.innerHTML = lt;
}
function tick() {
  if (LIVE && !$('#live').hidden) {
    const sw = $('#sw'); if (sw) sw.textContent = clock(Date.now() - LIVE.t0);
    tickRest();
  }
  const pill = $('#livepill');
  if (LIVE && $('#live').hidden) {
    pill.hidden = false;
    pill.innerHTML = `<span class="cond">${clock(Date.now() - LIVE.t0)}</span><span class="grow" style="text-align:left">Séance ${LIVE.s} en cours</span><span>Reprendre ›</span>`;
  } else pill.hidden = true;
}
setInterval(tick, 250);

/* ---------- sauvegarde ---------- */
async function exportData() {
  const data = JSON.stringify({ app: 'carnet-muscu', v: 2, exported: today(), state: S }), name = 'carnet-muscu-' + today() + '.json';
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
      if (j.app !== 'carnet-muscu' || !j.state || !Array.isArray(j.state.hist)) throw new Error('format');
      pending = j.state;
      out.innerHTML = `<div class="callout blue" style="margin-top:12px">Sauvegarde du ${esc(fLong(j.exported || today()))} : ${j.state.hist.length} séance${j.state.hist.length > 1 ? 's' : ''}. Elle remplacera ce qui est sur ce téléphone.</div><button class="btn" data-act="impgo">Remplacer mes données</button>`;
    } catch (e) { pending = null; out.innerHTML = '<div class="callout" style="margin-top:12px">Ce fichier n\'est pas une sauvegarde du carnet.</div>'; }
  };
  rd.readAsText(f);
}

/* ---------- rendu et événements ---------- */
function render() {
  const v = $('#view');
  v.innerHTML = ui.tab === 'home' ? home() : ui.tab === 'cal' ? cal() : ui.tab === 'prog' ? progress() : programme();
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
    case 'start': return startLive(b.dataset.s);
    case 'resume': return openLive();
    case 'swap': if (!armed(b, 'Confirmer l\'abandon')) return; LIVE = null; saveLive(); return startLive(b.dataset.s);
    case 'inst': S.inst = true; save(); return render();
    case 'goday': ui.calSel = d; ui.calM = d.slice(0, 7); return go('cal');
    case 'day': ui.calSel = d; return render();
    case 'mon': { const [y, m] = ui.calM.split('-').map(Number); ui.calM = iso(new Date(y, m - 1 + Number(b.dataset.n), 1)).slice(0, 7); return render(); }
    case 'pset': S.plan[d] = b.dataset.l; save(); render(); return toast(b.dataset.l === 'auto' ? 'Séance ajoutée' : 'Séance ' + b.dataset.l + ' prévue');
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
    case 'nb': if (!armed(b, 'Confirmer : repartir en semaine 1')) return; S.start = today(); save(); render(); return toast('Nouveau bloc : semaine 1');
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
  if (document.visibilityState === 'visible') { if (LIVE && !$('#live').hidden) { wake(true); audio(); armBeep(); } render(); }
});

/* ---------- démarrage ---------- */
render();
if (LIVE && Date.now() - LIVE.t0 < 5 * 36e5) openLive();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
