/* Regelwerk APO-GOSt (2027) – reine Logik, ohne DOM.
   Paragraphen beziehen sich auf die APO-GOSt in der ab 01.08.2027 geltenden Fassung (BASS 13-32 Nr. 3.1). */
(function (root) {
  const DATA = root.KW_DATA || require('./data.js');
  const { SUBJECTS: S, GROUPS: G, PROJEKTKURSE, HJ, WP9, REL_SI } = DATA;

  /* ---------- Fachtypen ---------- */
  const isFS = k => !!k && S[k] && S[k].kind === 'FS';
  const isSIFS = k => isFS(k) && !S[k].neu;
  const isNeuFS = k => isFS(k) && !!S[k].neu;
  const isNW = k => !!k && S[k] && S[k].kind === 'NW';
  const isGW = k => !!k && S[k] && S[k].kind === 'GW';
  const isRel = k => !!k && S[k] && S[k].kind === 'REL';
  const afOf = k => (S[k] ? S[k].af : 0);
  const name = k => (S[k] ? S[k].name : k);
  const uniq = a => [...new Set(a.filter(Boolean))];

  function defaultState() {
    return {
      v: 1,
      si: { fs2: 'F7', wp9: null, fs3: null, rel: 'KR' }, // 2. FS ab Kl. 7, WP II ab Kl. 9, Religion SI
      religion: 'teil',                          // abgeleitet: 'teil' | 'ersatz' (bei Praktischer Philosophie)
      ef: { fs: 'E5', kumu: null, gw: null, nw: null, rel: 'KR', neun: null, neuFS: null, wahl: [], vm: false },
      efS: {},                                   // freiwillig schriftliche EF-Fächer
      efGKL: { 1: null, 2: null, 3: null },
      lk: [null, null],
      ab3: null, ab4: null,
      pk: null, pkRef: null,
      ab5mode: 'ref', ab5: null,
      qLen: {},                                  // gewählte Belegungsdauer je GK-Fach (Halbjahre)
      qFSRoute: 'si',
      zkPos: { GE: 2, SW: 2 },                   // Start-Halbjahr der Zusatzkurse (0 = Q1.1)
      qS: {},                                    // freiwillig schriftliche Q-Fächer
      qGKL: { 1: null, 2: null, 3: null },       // {k, hj}
      opts: { sportAbi: true }
    };
  }

  /* ---------- Sprachenfolge ---------- */
  const siLangs = st => uniq(['E5', st.si.fs2, st.si.fs3]);
  /* in der EF fortführbare Sprachen aus der SI */
  const efLangs = st => siLangs(st).filter(k => S[k].sek2 !== false);
  const efOnly = k => !!(S[k] && S[k].efOnly);
  const EF_ONLY_REASON = 'endet am LMG nach der EF – muss aber bis Q2.2 laufen';
  /* § 8 Abs. 3: ohne mind. 4 Jahre 2. FS in der SI -> neu einsetzende 2. FS (4-stündig, durchgehend) */
  const needsNewFS = st => !st.si.fs2;
  /* § 8 Abs. 3 S. 4: 2. FS erst nach Kl. 7 begonnen -> bis Ende EF fortführen */
  const keepFS9 = st => (!st.si.fs2 && st.si.fs3 ? st.si.fs3 : null);

  /* ---------- EF ---------- */
  function relOptions(st) {
    if (st.religion === 'teil') return G.REL.slice();
    // § 8 Abs. 4: Philosophie; ist PL schon GW-Fach -> weiteres GW-Fach
    if (st.ef.gw === 'PL') return G.GW.filter(k => k !== 'PL');
    return ['PL'];
  }

  function efPflicht(st) {
    const e = st.ef;
    return [
      { slot: 'D', k: 'D', label: 'Deutsch' },
      { slot: 'M', k: 'M', label: 'Mathematik' },
      { slot: 'fs', k: e.fs, label: 'Fortgeführte Fremdsprache aus der SI' },
      { slot: 'kumu', k: e.kumu, label: 'Kunst oder Musik' },
      { slot: 'gw', k: e.gw, label: 'Gesellschaftswissenschaft' },
      { slot: 'nw', k: e.nw, label: 'Naturwissenschaft' },
      { slot: 'rel', k: e.rel, label: st.religion === 'teil' ? 'Religionslehre' : 'Ersatzfach (§ 8 Abs. 4)' },
      { slot: 'SP', k: 'SP', label: 'Sport' },
      { slot: 'neun', k: e.neun, label: '9. Pflichtfach: weitere FS oder MINT' }
    ];
  }

  /* Alle EF-Fächer mit Rollen */
  function efRoles(st) {
    const roles = {};
    const add = (k, r) => { if (!k) return; (roles[k] = roles[k] || []).push(r); };
    efPflicht(st).forEach(p => add(p.k, p.label));
    if (needsNewFS(st)) add(st.ef.neuFS, 'Neu einsetzende 2. FS (§ 8 Abs. 3)');
    const k9 = keepFS9(st);
    if (k9) add(k9, '2. FS ab Kl. 9 – bis Ende EF (§ 8 Abs. 3)');
    st.ef.wahl.forEach(k => add(k, 'Wahlbereich'));
    if (st.ef.vm) add('VM', 'Vertiefungskurs');
    return roles;
  }
  const efSubjects = st => Object.keys(efRoles(st)).filter(k => k !== 'VM');
  const inEF = (st, k) => efSubjects(st).includes(k);

  /* Optionen für EF-Slots mit Sperrgrund */
  function slotOptions(st, slot) {
    const e = st.ef;
    const taken = new Set(efPflicht(st).filter(p => p.slot !== slot).map(p => p.k).filter(Boolean));
    const res = [];
    const push = (k, reason) => res.push({ k, ok: !reason, reason: reason || '' });
    const si = efLangs(st);
    if (slot === 'fs') {
      [...si].forEach(k => push(k, efOnly(k) ? EF_ONLY_REASON : taken.has(k) ? 'bereits als 9. Pflichtfach gewählt' : ''));
    } else if (slot === 'kumu') {
      G.KUMU.forEach(k => push(k, ''));
    } else if (slot === 'gw') {
      G.GW.forEach(k => push(k, taken.has(k) ? 'bereits anders belegt' : ''));
    } else if (slot === 'nw') {
      G.NW.forEach(k => push(k, taken.has(k) ? 'bereits als 9. Pflichtfach gewählt' : ''));
    } else if (slot === 'rel') {
      relOptions(st).forEach(k => push(k, taken.has(k) ? 'bereits als GW-Fach gewählt' : ''));
    } else if (slot === 'neun') {
      si.filter(k => k !== e.fs).forEach(k => push(k, efOnly(k) ? EF_ONLY_REASON : ''));
      G.FS_NEU.forEach(k => push(k, ''));
      G.MINT_EXTRA.forEach(k => push(k, k === e.nw ? 'ist schon die Pflicht-Naturwissenschaft' : ''));
    } else if (slot === 'neuFS') {
      G.FS_NEU.forEach(k => push(k, ''));
    }
    return res;
  }

  function wahlOptions(st) {
    const pfl = new Set(efPflicht(st).map(p => p.k).filter(Boolean));
    if (needsNewFS(st) && st.ef.neuFS) pfl.add(st.ef.neuFS);
    if (keepFS9(st)) pfl.add(keepFS9(st));
    const pool = uniq([...efLangs(st), ...G.FS_NEU, ...G.KUMU, ...G.GW, ...G.NW, 'IF', ...G.REL.filter(k => k === st.ef.rel)]);
    return pool.map(k => {
      let reason = '';
      if (pfl.has(k)) reason = 'bereits im Pflichtbereich';
      else if (isRel(k)) reason = 'nur eine Religionslehre';
      return { k, ok: !reason, reason };
    }).filter(o => !(isRel(o.k)));
  }

  /* Schriftlichkeit EF (§ 14 Abs. 2) */
  function efSchrift(st, k) {
    if (k === 'D' || k === 'M' || isFS(k)) return { on: true, locked: true, why: 'Hauptfach: 2 Leistungsnachweise je Halbjahr' };
    if (k === 'VM') return { on: false, locked: true, why: 'Vertiefungskurse werden nicht benotet' };
    return { on: !!st.efS[k], locked: false, why: '' };
  }
  const efSchriftFaecher = st => efSubjects(st).filter(k => efSchrift(st, k).on);

  function gklAF(k) { // für GKL-Zwecke: Religion zählt im GW-Feld
    if (isRel(k)) return 2;
    return afOf(k);
  }
  function efGKLOptions(st, af) {
    return efSchriftFaecher(st).filter(k => gklAF(k) === af);
  }

  /* ---------- Abiturfächer ---------- */
  function abiEligible(st, k, pos) {
    // pos: 'lk' | 'ab3' | 'ab4' | 'ab5'
    if (!k) return { ok: false, reason: '' };
    if (!inEF(st, k)) return { ok: false, reason: 'in der EF nicht als Grundkurs belegt (§ 12 Abs. 4)' };
    if (k === 'VM') return { ok: false, reason: 'Vertiefungskurs' };
    if (efOnly(k)) return { ok: false, reason: 'wird am LMG nach der EF nicht fortgeführt' };
    if (pos === 'lk') {
      if (isNeuFS(k)) return { ok: false, reason: 'neu einsetzende FS nicht als LK (§ 6 Abs. 8)' };
      if (!S[k].lk) return { ok: false, reason: 'am LMG nicht als LK angeboten' };
    }
    if (k === 'SP') {
      if (pos === 'lk' || pos === 'ab3') return { ok: false, reason: 'Sport nur als 4. oder 5. Abiturfach' };
      if (!st.opts.sportAbi) return { ok: false, reason: 'Sport als Abiturfach derzeit nicht angeboten' };
    }
    return { ok: true, reason: '' };
  }

  /* Prüft die fünf Abiturfächer; gibt Liste von Verstößen zurück */
  function abiViolations(sel) {
    const v = [];
    const all = [sel.lk1, sel.lk2, sel.ab3, sel.ab4, sel.ab5];
    const f = all.filter(Boolean);
    if (new Set(f).size !== f.length) v.push({ t: 'Abiturfächer müssen fünf unterschiedliche Fächer sein', ref: '§ 12 Abs. 1' });
    const lks = [sel.lk1, sel.lk2].filter(Boolean);
    if (lks.length === 2 && !lks.some(k => k === 'D' || k === 'M' || isSIFS(k) || isNW(k)))
      v.push({ t: 'Ein LK muss Deutsch, Mathematik, eine fortgeführte Fremdsprache oder eine Naturwissenschaft sein', ref: '§ 12 Abs. 5' });
    if (f.length === 5) {
      if (!f.some(k => k === 'D' || isFS(k)))
        v.push({ t: 'Aufgabenfeld I fehlt – nur durch Deutsch oder eine Fremdsprache abdeckbar', ref: '§ 12 Abs. 1' });
      if (!f.some(k => isGW(k) || isRel(k)))
        v.push({ t: 'Gesellschaftswiss. Aufgabenfeld fehlt (Religionslehre kann es vertreten)', ref: '§ 12 Abs. 1, 6' });
      if (!f.some(k => afOf(k) === 3))
        v.push({ t: 'Mathematisch-naturwiss.-techn. Aufgabenfeld fehlt', ref: '§ 12 Abs. 1' });
      const cats = (f.includes('D') ? 1 : 0) + (f.includes('M') ? 1 : 0) + (f.some(isFS) ? 1 : 0);
      if (cats < 2) v.push({ t: 'Zwei der Fächer Deutsch, Mathematik, Fremdsprache müssen Abiturfach sein', ref: '§ 12 Abs. 2' });
    }
    return v;
  }

  /* Alle vollständigen Abiturkombinationen zu einem LK-Paar zählen */
  function completions(st, lk1, lk2, limit) {
    const pool = efSubjects(st);
    const e3 = pool.filter(k => abiEligible(st, k, 'ab3').ok && k !== lk1 && k !== lk2);
    const e4 = pool.filter(k => abiEligible(st, k, 'ab4').ok && k !== lk1 && k !== lk2);
    const e5 = pool.filter(k => abiEligible(st, k, 'ab5').ok && k !== lk1 && k !== lk2);
    const out = [];
    let n = 0;
    for (const a of e3) for (const b of e4) {
      if (b === a) continue;
      for (const c of e5) {
        if (c === a || c === b) continue;
        if (abiViolations({ lk1, lk2, ab3: a, ab4: b, ab5: c }).length === 0) {
          n++;
          if (!limit || out.length < limit) out.push([a, b, c]);
        }
      }
    }
    return { n, list: out };
  }

  function lkCandidates(st) {
    return Object.keys(S).filter(k => S[k].lk);
  }

  function lkPairStatus(st, a, b) {
    if (a === b) return { ok: false, reason: '–' };
    const ea = abiEligible(st, a, 'lk'), eb = abiEligible(st, b, 'lk');
    if (!ea.ok) return { ok: false, reason: `${name(a)}: ${ea.reason}` };
    if (!eb.ok) return { ok: false, reason: `${name(b)}: ${eb.reason}` };
    const v = abiViolations({ lk1: a, lk2: b });
    if (v.length) return { ok: false, reason: v[0].t + ' (' + v[0].ref + ')' };
    const c = completions(st, a, b, 0);
    if (!c.n) return { ok: false, reason: 'keine gültige Ergänzung durch 3.–5. Abiturfach möglich' };
    return { ok: true, n: c.n, reason: `${c.n} gültige Abitur-Kombinationen` };
  }

  /* ---------- Projektkurs ---------- */
  function pkStatus(st, pk) {
    const refs = pk.ref.map(k => {
      if (!inEF(st, k)) return { k, ok: false, reason: `${name(k)} nicht in der EF belegt` };
      if (efOnly(k)) return { k, ok: false, reason: `${name(k)} endet nach der EF` };
      return { k, ok: true, reason: '' };
    });
    const ok = refs.some(r => r.ok);
    return { ok, refs, reason: ok ? '' : 'Referenzfach muss in der EF als Grundkurs belegt sein (§ 11 Abs. 9)' };
  }

  /* ---------- Q-Phase ---------- */
  function qRows(st) {
    const efk = efSubjects(st).filter(k => !efOnly(k));
    const rows = {};
    efk.forEach(k => { rows[k] = { k, type: 'GK', min: 0, why: [], abi: null }; });
    const need = (k, n, why) => { if (!k || !rows[k]) return; rows[k].min = Math.max(rows[k].min, n); rows[k].why.push(why); };
    const lks = st.lk.filter(Boolean);
    lks.forEach((k, i) => { if (rows[k]) { rows[k].type = 'LK'; rows[k].min = 4; rows[k].abi = i + 1; } });
    need('D', 4, 'Pflicht bis Q2.2 (§ 11 Abs. 3 Nr. 1)');
    need('M', 4, 'Pflicht bis Q2.2 (§ 11 Abs. 5 Nr. 1)');
    need('SP', 4, 'Pflicht bis Q2.2 (§ 11 Abs. 8)');
    const neuFSinEF = efk.find(isNeuFS);
    if (needsNewFS(st) && st.ef.neuFS) need(st.ef.neuFS, 4, 'neu einsetzende 2. FS bis Q2.2 (§ 11 Abs. 3 Nr. 3)');
    const route = st.qFSRoute === 'neu' && neuFSinEF ? 'neu' : 'si';
    if (route === 'si') need(st.ef.fs, 4, 'Fremdsprache bis Q2.2 (§ 11 Abs. 3 Nr. 2)');
    else need(neuFSinEF, 4, 'Fremdsprachen-Pflicht über neu einsetzende FS (§ 11 Abs. 3 Nr. 2)');
    need(st.ef.gw, 4, 'GW-Fach aus der EF bis Q2.2 (§ 11 Abs. 4 Nr. 1)');
    need(st.ef.nw, 4, 'Naturwissenschaft bis Q2.2 (§ 11 Abs. 5 Nr. 2)');
    need(st.ef.neun, 4, '9. Pflichtfach bis Q2.2 (§ 11 Abs. 6)');
    need(st.ef.rel, 2, 'mind. 2 Kurse (§ 11 Abs. 7)');
    need(st.ef.kumu, 2, 'mind. 2 aufeinanderfolgende Kurse (§ 11 Abs. 3 Nr. 4)');
    if (st.ab3 && rows[st.ab3]) { need(st.ab3, 4, '3. Abiturfach'); rows[st.ab3].abi = 3; }
    if (st.ab4 && rows[st.ab4]) { need(st.ab4, 4, '4. Abiturfach'); rows[st.ab4].abi = 4; }
    if (st.pkRef && rows[st.pkRef]) need(st.pkRef, 2, 'Referenzfach Projektkurs: Q1 schriftlich (§ 11 Abs. 9)');
    if (st.ab5 && rows[st.ab5]) {
      if (st.ab5mode === 'ref' && st.ab5 === st.pkRef) rows[st.ab5].abi = 5;
      else { need(st.ab5, 4, '5. Abiturfach'); rows[st.ab5].abi = 5; }
    }
    Object.values(rows).forEach(r => {
      const want = st.qLen[r.k];
      r.len = r.type === 'LK' ? 4 : Math.min(4, Math.max(r.min, want == null ? r.min : want));
      r.hours = r.type === 'LK' ? 5 : isNeuFS(r.k) ? 4 : 3;
    });

    // Zusatzkurse (§ 11 Abs. 4 Nr. 2–5)
    const zk = [];
    ['GE', 'SW'].forEach(k => {
      if (!st.ef.gw) return;
      if (st.ef.gw === k) return;
      if (rows[k] && rows[k].len >= 2) return; // Nr. 5: bis Ende Q1 fortgeführt
      const start = Math.min(2, Math.max(0, st.zkPos[k] == null ? 2 : st.zkPos[k]));
      zk.push({ k, start, why: k === 'SW' ? 'Zusatzkurse SW (§ 11 Abs. 4)' : 'Zusatzkurse GE (§ 11 Abs. 4)' });
    });

    const order = ['LK', 'GK'];
    const list = Object.values(rows).sort((a, b) =>
      (a.type === 'LK' ? 0 : 1) - (b.type === 'LK' ? 0 : 1) ||
      (a.abi || 9) - (b.abi || 9) ||
      (b.min - a.min) ||
      Object.keys(S).indexOf(a.k) - Object.keys(S).indexOf(b.k));

    // Zählung
    const perHJ = [0, 0, 0, 0], hours = [0, 0, 0, 0];
    list.forEach(r => { for (let i = 0; i < r.len; i++) { perHJ[i]++; hours[i] += r.hours; } });
    zk.forEach(z => { for (let i = z.start; i < z.start + 2; i++) { perHJ[i]++; hours[i] += 3; } });
    if (st.pk) { [2, 3].forEach(i => { perHJ[i]++; hours[i] += 3; }); }
    const total = perHJ.reduce((a, b) => a + b, 0);
    return { rows: list, zk, perHJ, hours, total, route, neuFSinEF };
  }

  /* Schriftlichkeit Q (§ 14 Abs. 3) */
  function qSchriftPflicht(st, q) {
    const req = {};
    const set = (k, why) => { if (!k) return; (req[k] = req[k] || []).push(why); };
    st.lk.forEach(k => set(k, 'Leistungskurs'));
    set(st.ab3, '3. Abiturfach'); set(st.ab4, '4. Abiturfach'); set(st.ab5, '5. Abiturfach');
    set('D', 'Deutsch'); set('M', 'Mathematik');
    set(q.route === 'neu' ? q.neuFSinEF : st.ef.fs, 'Fremdsprache');
    set(st.ef.neun, '9. Pflichtfach');
    q.rows.filter(r => isNeuFS(r.k) && r.len > 0).forEach(r => set(r.k, 'neu einsetzende FS'));
    set(st.pkRef, 'Referenzfach Projektkurs');
    return req;
  }
  function qSchrift(st, q, k) {
    const req = qSchriftPflicht(st, q);
    const row = q.rows.find(r => r.k === k);
    if (!row || row.len === 0) return { on: false, locked: true, why: 'nicht belegt' };
    if (req[k]) return { on: true, locked: true, why: req[k].join(', ') };
    if (k === 'SP' || row.len === 0) return { on: !!st.qS[k], locked: false, why: '' };
    return { on: !!st.qS[k], locked: false, why: '' };
  }
  function qGKLOptions(st, q, af) {
    return q.rows.filter(r => r.type === 'GK' && r.len > 0 && gklAF(r.k) === af && qSchrift(st, q, r.k).on).map(r => r.k);
  }

  /* ---------- Gesamtprüfung ---------- */
  function validate(st) {
    const out = [];
    const add = (sec, ok, t, ref, level) => out.push({ sec, ok, t, ref: ref || '', level: level || (ok ? 'ok' : 'err') });
    const e = st.ef;

    // EF Pflichtbereich
    efPflicht(st).forEach(p => add('ef', !!p.k, p.k ? (name(p.k) === p.label ? `EF: ${p.label}` : `EF: ${p.label} – ${name(p.k)}`) : `EF: ${p.label} wählen`, '§ 8 Abs. 2'));
    if (needsNewFS(st)) add('ef', !!e.neuFS, 'Neu einsetzende 2. Fremdsprache (4 Std.) belegen', '§ 8 Abs. 3');
    const efk = efSubjects(st);
    add('ef', efk.length >= 10, `EF: ${efk.length} Grundkurse (mind. 9 Pflicht + 1 Wahl)`, '§ 8 Abs. 5');

    // EF Schriftlichkeit + GKL
    const es = efSchriftFaecher(st);
    add('efs', es.some(isGW), 'EF: ein gesellschaftswiss. Fach schriftlich', '§ 14 Abs. 2');
    add('efs', es.some(isNW), 'EF: ein naturwiss. Fach schriftlich', '§ 14 Abs. 2');
    [1, 2, 3].forEach(af => {
      const k = st.efGKL[af];
      const ok = !!k && efGKLOptions(st, af).includes(k);
      add('efs', ok, `EF: GKL im Aufgabenfeld ${['', 'I', 'II', 'III'][af]}${ok ? ' – ' + name(k) : ' festlegen'}`, '§ 14 Abs. 2');
    });

    // LK
    const [l1, l2] = st.lk;
    add('lk', !!(l1 && l2), l1 && l2 ? `Leistungskurse: ${name(l1)} + ${name(l2)}` : 'Zwei Leistungskurse wählen', '§ 12 Abs. 3');
    // Abitur
    const sel = { lk1: l1, lk2: l2, ab3: st.ab3, ab4: st.ab4, ab5: st.ab5 };
    [['ab3', '3. Abiturfach'], ['ab4', '4. Abiturfach'], ['ab5', '5. Abiturfach']].forEach(([key, lab]) =>
      add('abi', !!st[key], st[key] ? `${lab}: ${name(st[key])}` : `${lab} wählen`, '§ 12 Abs. 3'));
    abiViolations(sel).forEach(x => add('abi', false, x.t, x.ref));
    [['lk', l1], ['lk', l2], ['ab3', st.ab3], ['ab4', st.ab4], ['ab5', st.ab5]].forEach(([pos, k]) => {
      if (!k) return;
      const el = abiEligible(st, k, pos);
      if (!el.ok) add('abi', false, `${name(k)}: ${el.reason}`, '§ 12');
    });

    // PK
    add('pk', !!st.pk, st.pk ? `Projektkurs ${PROJEKTKURSE.find(p => p.id === st.pk).name} (Q2.1–Q2.2)` : 'Projektkurs wählen', '§ 11 Abs. 2, 9');
    if (st.pk) add('pk', !!st.pkRef && inEF(st, st.pkRef), st.pkRef ? `Referenzfach: ${name(st.pkRef)}` : 'Referenzfach festlegen', '§ 11 Abs. 9');
    if (st.ab5mode === 'ref' && st.ab5 && st.ab5 !== st.pkRef)
      add('pk', false, '5. Abiturfach soll Referenzfach des Projektkurses sein – passt nicht', '§ 12 Abs. 3');

    // Q-Belegung
    const q = qRows(st);
    add('q', q.total >= 40, `Q-Phase: ${q.total} von 40 Kursen belegt`, '§ 11 Abs. 2');
    if (q.total > 40) add('q', true, `Mehr als 40 Kurse (${q.total}) – nur nach Absprache`, '§ 11 Abs. 2', 'warn');
    const lkCount = q.rows.filter(r => r.type === 'LK').length * 4;
    add('q', lkCount === 8, `${lkCount} von 8 LK-Halbjahreskursen`, '§ 11 Abs. 2');

    // Q-Schriftlichkeit
    const gkS = q.rows.filter(r => r.type === 'GK' && r.len > 0 && qSchrift(st, q, r.k).on);
    add('qs', gkS.length >= 3, `${gkS.length} schriftliche Grundkursfächer (mind. 3)`, '§ 14 Abs. 3');
    [1, 2, 3].forEach(af => {
      const opts = qGKLOptions(st, q, af);
      const g = st.qGKL[af];
      const roman = ['', 'I', 'II', 'III'][af];
      if (!opts.length) { add('qs', true, `Q: kein schriftliches GK-Fach in AF ${roman} – GKL entfällt`, 'VV 14.3.3', 'info'); return; }
      const row = g && q.rows.find(r => r.k === g.k);
      const ok = !!(g && opts.includes(g.k) && row && g.hj < Math.min(3, row.len));
      add('qs', ok, `Q: GKL im Aufgabenfeld ${roman}${ok ? ' – ' + name(g.k) + ' (' + HJ[g.hj] + ')' : ' festlegen'}`, '§ 14 Abs. 3');
    });
    return out;
  }

  /* Bereinigt abhängige Wahlen nach jeder Änderung */
  function normalize(st) {
    const e = st.ef;
    if (st.si.fs2 && !G.FS2_AB7.includes(st.si.fs2)) st.si.fs2 = null;
    if (!DATA.WP9.some(w => w.id === st.si.wp9)) st.si.wp9 = null;
    st.si.fs3 = G.FS3_AB9.includes(st.si.wp9) ? st.si.wp9 : null;
    if (!DATA.REL_SI.some(r => r.id === st.si.rel)) st.si.rel = 'KR';
    const relWas = st.religion;
    st.religion = st.si.rel === 'PP' ? 'ersatz' : 'teil';
    if (st.religion === 'teil' && (relWas !== 'teil' || !G.REL.includes(e.rel))) e.rel = st.si.rel;
    const si = efLangs(st);
    if (!si.includes(e.fs)) e.fs = 'E5';
    if (!relOptions(st).includes(e.rel)) e.rel = relOptions(st).length === 1 ? relOptions(st)[0] : null;
    if (e.neun) {
      const o = slotOptions(st, 'neun').find(x => x.k === e.neun);
      if (!o || !o.ok) e.neun = null;
    }
    if (e.nw && e.nw === e.neun) e.neun = null;
    if (e.gw && e.gw === e.rel) e.rel = null;
    if (!needsNewFS(st)) e.neuFS = null;
    const wo = wahlOptions(st);
    e.wahl = uniq(e.wahl).filter(k => wo.some(o => o.k === k && o.ok));
    const efk = efSubjects(st);
    Object.keys(st.efS).forEach(k => { if (!efk.includes(k)) delete st.efS[k]; });
    [1, 2, 3].forEach(af => { if (st.efGKL[af] && !efGKLOptions(st, af).includes(st.efGKL[af])) st.efGKL[af] = null; });
    st.lk = st.lk.map(k => (k && abiEligible(st, k, 'lk').ok ? k : null));
    if (st.lk[0] && st.lk[0] === st.lk[1]) st.lk[1] = null;
    ['ab3', 'ab4', 'ab5'].forEach(key => {
      const k = st[key];
      if (k && (!abiEligible(st, k, key).ok || st.lk.includes(k))) st[key] = null;
    });
    if (st.ab3 && st.ab3 === st.ab4) st.ab4 = null;
    if (st.pk) {
      const pk = PROJEKTKURSE.find(p => p.id === st.pk);
      const ps = pkStatus(st, pk);
      if (!ps.ok) { st.pk = null; st.pkRef = null; }
      else if (!ps.refs.some(r => r.ok && r.k === st.pkRef)) st.pkRef = (ps.refs.filter(r => r.ok).length === 1 ? ps.refs.find(r => r.ok).k : null);
    } else st.pkRef = null;
    if (st.ab5mode === 'ref') {
      if (st.pkRef && !st.lk.includes(st.pkRef) && st.pkRef !== st.ab3 && st.pkRef !== st.ab4 && abiEligible(st, st.pkRef, 'ab5').ok) st.ab5 = st.pkRef;
      else if (st.ab5 !== st.pkRef) st.ab5 = null;
    }
    Object.keys(st.qLen).forEach(k => { if (!efk.includes(k)) delete st.qLen[k]; });
    const q = qRows(st);
    Object.keys(st.qS).forEach(k => { const r = q.rows.find(x => x.k === k); if (!r || r.len === 0) delete st.qS[k]; });
    [1, 2, 3].forEach(af => {
      const g = st.qGKL[af];
      if (!g) return;
      const r = q.rows.find(x => x.k === g.k);
      if (!qGKLOptions(st, q, af).includes(g.k) || !r || g.hj >= Math.min(3, r.len)) st.qGKL[af] = null;
    });
    return st;
  }

  /* Auf 40 Kurse auffüllen: bestehende GK-Fächer verlängern, dann weitere EF-Fächer fortführen */
  function fillTo40(st) {
    let guard = 0;
    while (guard++ < 60) {
      const q = qRows(st);
      if (q.total >= 40) break;
      const cands = q.rows.filter(r => r.type === 'GK' && r.len < 4)
        .sort((a, b) => (b.len > 0) - (a.len > 0) || (isRel(b.k) - isRel(a.k)) || (b.k === st.ef.kumu) - (a.k === st.ef.kumu) || a.len - b.len);
      if (!cands.length) break;
      const r = cands[0];
      st.qLen[r.k] = r.len + 1;
      normalize(st);
    }
    return st;
  }

  const api = {
    S, G, PROJEKTKURSE, HJ, WP9, REL_SI, isFS, isSIFS, isNeuFS, isNW, isGW, isRel, afOf, name, gklAF,
    defaultState, siLangs, efLangs, efOnly, needsNewFS, keepFS9, efPflicht, efRoles, efSubjects, inEF, slotOptions, wahlOptions, relOptions,
    efSchrift, efSchriftFaecher, efGKLOptions, abiEligible, abiViolations, completions, lkCandidates, lkPairStatus,
    pkStatus, qRows, qSchrift, qSchriftPflicht, qGKLOptions, validate, normalize, fillTo40
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KW = api;
})(typeof window !== 'undefined' ? window : globalThis);
