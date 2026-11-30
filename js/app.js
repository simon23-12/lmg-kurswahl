/* UI des Kurswahl-Planers */
(function () {
  const K = window.KW;
  const { S, G, PROJEKTKURSE, HJ, WP9, REL_SI } = K;
  const STORE = 'lmg-kurswahl-v1';
  const ROMAN = ['', 'I', 'II', 'III'];
  const AFNAME = ['', 'sprachlich-literarisch-künstlerisch', 'gesellschaftswissenschaftlich', 'mathematisch-naturwiss.-technisch'];

  /* ---------- State ---------- */
  function load() {
    try {
      const m = location.hash.match(/s=([^&]+)/);
      if (m) return merge(JSON.parse(decodeURIComponent(escape(atob(m[1])))));
    } catch (e) { /* ungültiger Link */ }
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) return merge(JSON.parse(raw));
    } catch (e) { /* ignore */ }
    return K.defaultState();
  }
  function merge(x) {
    const d = K.defaultState();
    const st = Object.assign(d, x);
    st.si = Object.assign(K.defaultState().si, x.si);
    st.ef = Object.assign(K.defaultState().ef, x.ef);
    st.opts = Object.assign(K.defaultState().opts, x.opts);
    st.zkPos = Object.assign(K.defaultState().zkPos, x.zkPos);
    st.efGKL = Object.assign(K.defaultState().efGKL, x.efGKL);
    st.qGKL = Object.assign(K.defaultState().qGKL, x.qGKL);
    return st;
  }
  let st = K.normalize(load());
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  const shareURL = () => location.origin + location.pathname + '#s=' + btoa(unescape(encodeURIComponent(JSON.stringify(st))));

  /* ---------- Helpers ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nm = k => (S[k] ? S[k].name : k);
  const afClass = k => 'af' + K.gklAF(k);

  function chip(k, o) {
    o = o || {};
    const cls = ['chip', afClass(k)];
    if (o.sel) cls.push('sel');
    if (o.disabled) cls.push('off');
    if (o.small) cls.push('small');
    const sub = o.sub ? `<small>${esc(o.sub)}</small>` : '';
    const koop = S[k] && S[k].koop ? `<small class="koop">Koop. ${esc(S[k].koop)}</small>` : '';
    return `<button type="button" class="${cls.join(' ')}" data-act="${o.act}" data-k="${esc(k)}" ${o.val != null ? `data-v="${esc(o.val)}"` : ''}
      ${o.disabled ? `aria-disabled="true" data-reason="${esc(o.reason || '')}"` : ''} aria-pressed="${!!o.sel}"
      title="${esc(o.disabled ? o.reason || '' : o.title || nm(k))}"><span>${esc(o.label || nm(k))}</span>${sub}${koop}</button>`;
  }
  const textChip = (label, o) => `<button type="button" class="chip neutral ${o.sel ? 'sel' : ''}" data-act="${o.act}" data-k="${esc(o.k)}" aria-pressed="${!!o.sel}">${esc(label)}</button>`;

  function section(id, num, title, done, intro, body) {
    return `<section id="${id}" class="card">
      <header class="card-h"><span class="num ${done ? 'done' : ''}">${done ? '✓' : num}</span><h2>${title}</h2></header>
      ${intro ? `<p class="intro">${intro}</p>` : ''}${body}</section>`;
  }

  /* ---------- Sections ---------- */
  function secSI() {
    const fs2 = G.FS2_AB7.map(k => textChip(nm(k), { act: 'si-fs2', k, sel: st.si.fs2 === k }));
    fs2.push(textChip('keine (Quereinstieg)', { act: 'si-fs2', k: '', sel: !st.si.fs2 }));
    const wp9 = K.WP9.map(w => textChip(w.name, { act: 'si-wp9', k: w.id, sel: st.si.wp9 === w.id }));
    const rel = K.REL_SI.map(r => textChip(r.name, { act: 'si-rel', k: r.id, sel: st.si.rel === r.id }));
    let note = '';
    if (K.needsNewFS(st)) {
      note = `<div class="note warn">Ohne mindestens vier Jahre zweite Fremdsprache in der Sek I musst du eine <b>neu einsetzende Fremdsprache</b> (4 Std.) von der EF bis zum Ende der Q2 belegen (§ 8 Abs. 3, § 11 Abs. 3 Nr. 3).${K.keepFS9(st) ? ` ${esc(nm(K.keepFS9(st)).replace(' (ab Kl. 9)', ''))} aus Klasse 9 führst du zusätzlich bis Ende der EF fort.` : ''}</div>`;
    }
    if (st.si.fs2 === 'F7') note += '<div class="note">Französisch kannst du in der EF und in Q1/Q2 als <b>Grundkurs</b> weiterführen (kein Leistungskurs).</div>';
    if (st.si.fs2 === 'L7') note += '<div class="note">Latein gibt es am LMG <b>nur noch in der EF</b> (z.&nbsp;B. als Wahlfach), danach nicht mehr. Deine Pflicht zur 2. Fremdsprache ist mit vier Jahren Latein erfüllt.</div>';
    const relNote = st.si.rel === 'PP'
      ? '<div class="note">Mit Praktischer Philosophie in der Sek I belegst du in der Oberstufe <b>Philosophie</b> statt Religionslehre (§ 8 Abs. 4).</div>' : '';
    return section('s-si', 1, 'Ausgangslage aus der Sek I', !!st.si.wp9,
      'Englisch ab Klasse 5 ist gesetzt. Wähle, was du in der Mittelstufe belegt hast.',
      `<div class="row"><label>2. Fremdsprache ab Kl. 7</label><div class="chips">${fs2.join('')}</div></div>
       <div class="row ${st.si.wp9 ? '' : 'todo'}"><label>Wahlpflichtfach ab Kl. 9</label><div class="chips">${wp9.join('')}</div></div>
       <div class="row"><label>Religion / PP</label><div class="chips">${rel.join('')}</div></div>${note}${relNote}`);
  }

  function secEF() {
    const rows = K.efPflicht(st).map(p => {
      if (['D', 'M', 'SP'].includes(p.slot)) {
        return `<div class="row"><label>${esc(p.label)}</label><div class="chips">${chip(p.k, { act: 'noop', sel: true, sub: 'gesetzt' })}</div></div>`;
      }
      const opts = K.slotOptions(st, p.slot).map(o => chip(o.k, {
        act: 'ef-slot', val: p.slot, sel: st.ef[p.slot] === o.k, disabled: !o.ok, reason: o.reason,
        sub: S[o.k].efKurse ? `${S[o.k].efKurse} EF-Kurs${S[o.k].efKurse > 1 ? 'e' : ''}` : ''
      }));
      return `<div class="row ${p.k ? '' : 'todo'}"><label>${esc(p.label)}</label><div class="chips">${opts.join('')}</div></div>`;
    });
    if (K.needsNewFS(st)) {
      const opts = K.slotOptions(st, 'neuFS').map(o => chip(o.k, { act: 'ef-slot', val: 'neuFS', sel: st.ef.neuFS === o.k, sub: '4 Std.' }));
      rows.push(`<div class="row ${st.ef.neuFS ? '' : 'todo'}"><label>Neu einsetzende 2. Fremdsprache</label><div class="chips">${opts.join('')}</div></div>`);
    }
    if (K.keepFS9(st)) rows.push(`<div class="row"><label>bis Ende EF</label><div class="chips">${chip(K.keepFS9(st), { act: 'noop', sel: true, sub: 'Pflicht (§ 8 Abs. 3)' })}</div></div>`);
    const wahl = K.wahlOptions(st).map(o => chip(o.k, { act: 'ef-wahl', sel: st.ef.wahl.includes(o.k), disabled: !o.ok, reason: o.reason, small: true }));
    rows.push(`<div class="row ${st.ef.wahl.length || K.efSubjects(st).length >= 10 ? '' : 'todo'}"><label>Wahlbereich <small>mind. 1 weiteres Fach</small></label><div class="chips">${wahl.join('')}</div></div>`);
    rows.push(`<div class="row"><label>Vertiefungskurs</label><div class="chips">${chip('VM', { act: 'ef-vm', sel: st.ef.vm, sub: '2 Std., unbenotet' })}</div></div>`);
    const efk = K.efSubjects(st);
    const hrs = efk.reduce((a, k) => a + (K.isNeuFS(k) ? 4 : 3), 0) + (st.ef.vm ? 2 : 0);
    const done = K.validate(st).filter(x => x.sec === 'ef').every(x => x.ok);
    return section('s-ef', 2, 'Einführungsphase: Fächer', done,
      'Neun Pflichtfächer plus mindestens ein Wahlfach, jeweils durchgehend im ganzen Schuljahr (§ 8). Gesperrte Felder zeigen beim Antippen, warum.',
      rows.join('') + `<p class="meta">${efk.length} Grundkurse · ca. ${hrs} Wochenstunden</p>`);
  }

  function secEFS() {
    const efk = K.efSubjects(st);
    const items = efk.map(k => {
      const s = K.efSchrift(st, k);
      return `<button type="button" class="tog ${s.on ? 'on' : ''} ${s.locked ? 'locked' : ''} ${afClass(k)}" data-act="efs" data-k="${k}" ${s.locked ? `aria-disabled="true" data-reason="${esc(s.why)}"` : ''} aria-pressed="${s.on}">
        <span class="box">${s.on ? '✎' : ''}</span><span>${esc(nm(k))}</span>${s.locked ? `<small>${esc(s.why)}</small>` : ''}</button>`;
    });
    const gkl = [1, 2, 3].map(af => {
      const opts = K.efGKLOptions(st, af);
      const cs = opts.length ? opts.map(k => chip(k, { act: 'efgkl', val: af, sel: st.efGKL[af] === k, small: true })).join('')
        : '<em class="muted">erst ein Fach dieses Feldes schriftlich wählen</em>';
      return `<div class="row ${st.efGKL[af] ? '' : 'todo'}"><label>AF ${ROMAN[af]} <small>${AFNAME[af]}</small></label><div class="chips">${cs}</div></div>`;
    });
    const done = K.validate(st).filter(x => x.sec === 'efs').every(x => x.ok);
    return section('s-efs', 3, 'Einführungsphase: schriftliche Fächer &amp; GKL', done,
      'Deutsch, Mathematik und Fremdsprachen sind immer schriftlich. Jedes andere Fach kannst du zusätzlich schriftlich belegen – mindestens ein gesellschafts- und ein naturwissenschaftliches Fach müssen es sein (§ 14 Abs. 2).',
      `<div class="togs">${items.join('')}</div>
       <h3>Gleichwertiger komplexer Leistungsnachweis (GKL)</h3>
       <p class="intro small">In jedem Aufgabenfeld ersetzt in <b>einem</b> schriftlichen Grundkursfach ein GKL (z.&nbsp;B. Facharbeit, Portfolio, Präsentation mit Dokumentation) eine Klausur. Religionslehre zählt dafür zum Feld II.</p>
       ${gkl.join('')}`);
  }

  /* Fach in der EF ergänzen: freien Pflicht-Slot füllen, sonst Wahlbereich */
  function canAddToEF(k) {
    if (K.inEF(st, k)) return false;
    if (K.isGW(k) && !st.ef.gw) return true;
    if (K.isNW(k) && !st.ef.nw) return true;
    return K.wahlOptions(st).some(o => o.k === k && o.ok);
  }
  function addToEF(k) {
    if (K.isGW(k) && !st.ef.gw) { st.ef.gw = k; st.efS[k] = true; return 'als Gesellschaftswissenschaft'; }
    if (K.isNW(k) && !st.ef.nw) { st.ef.nw = k; st.efS[k] = true; return 'als Naturwissenschaft'; }
    st.ef.wahl = st.ef.wahl.concat(k); return 'im Wahlbereich';
  }

  function secLK() {
    const cands = K.lkCandidates(st);
    const chips = cands.map(k => {
      const e = K.abiEligible(st, k, 'lk');
      const sel = st.lk.includes(k);
      let dis = !e.ok, reason = e.reason;
      const other = st.lk.find(x => x && x !== k);
      const addable = !K.inEF(st, k) && canAddToEF(k);
      if (addable) {
        const v = other ? K.abiViolations({ lk1: other, lk2: k }) : [];
        if (v.length) return chip(k, { act: 'lk', disabled: true, reason: 'mit ' + nm(other) + ': ' + v[0].t + ' (' + v[0].ref + ')' });
        return chip(k, { act: 'lkadd', sub: '+ in EF ergänzen', title: nm(k) + ' als LK wählen und in der EF ergänzen' });
      }
      if (!dis && !sel && other) {
        const p = K.lkPairStatus(st, other, k);
        if (!p.ok) { dis = true; reason = 'mit ' + nm(other) + ': ' + p.reason; }
      }
      return chip(k, { act: 'lk', sel, disabled: dis, reason, sub: sel ? (st.lk[0] === k ? '1. Abiturfach' : '2. Abiturfach') : '' });
    });
    // Matrix
    const ok = cands.filter(k => K.abiEligible(st, k, 'lk').ok);
    let matrix = '';
    if (ok.length >= 2) {
      const head = ok.map(k => `<th title="${esc(nm(k))}">${esc(S[k].short)}</th>`).join('');
      const body = ok.map((a, i) => `<tr><th title="${esc(nm(a))}">${esc(nm(a))}</th>${ok.map((b, j) => {
        if (j <= i) return '<td class="x"></td>';
        const p = K.lkPairStatus(st, a, b);
        const sel = st.lk.includes(a) && st.lk.includes(b);
        return p.ok ? `<td><button type="button" class="cell ok ${sel ? 'sel' : ''}" data-act="lkpair" data-k="${a}" data-v="${b}" title="${esc(nm(a) + ' + ' + nm(b) + ': ' + p.reason)}">${p.n}</button></td>`
          : `<td><button type="button" class="cell no" aria-disabled="true" data-reason="${esc(nm(a) + ' + ' + nm(b) + ': ' + p.reason)}" title="${esc(p.reason)}">×</button></td>`;
      }).join('')}</tr>`).join('');
      matrix = `<details class="matrix" ${st.lk.filter(Boolean).length < 2 ? 'open' : ''}><summary>LK-Kombinationen auf einen Blick</summary>
        <p class="intro small">Zahl = mögliche vollständige Abiturkombinationen mit dieser LK-Paarung (bei deiner EF-Wahl). × = nicht zulässig. Antippen wählt das Paar.</p>
        <div class="scroll"><table><thead><tr><th></th>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
    } else {
      matrix = '<div class="note">Noch zu wenige LK-fähige Fächer – wähle zuerst deine EF-Fächer.</div>';
    }
    const done = st.lk.filter(Boolean).length === 2;
    return section('s-lk', 4, 'Leistungskurse (1. + 2. Abiturfach)', done,
      'Zwei Leistungskurse à 5 Wochenstunden in Q1 und Q2. Mindestens einer muss Deutsch, Mathematik, eine aus der Sek I fortgeführte Fremdsprache oder eine Naturwissenschaft sein (§ 12 Abs. 5). Am LMG: Mathematik, Deutsch, Englisch, Sozialwissenschaften, Physik, Geschichte, Biologie. Ein LK-Fach muss in der EF belegt sein – fehlt es dort noch, wird es beim Antippen ergänzt.',
      `<div class="chips big">${chips.join('')}</div>${matrix}`);
  }

  function secPK() {
    const cards = PROJEKTKURSE.map(pk => {
      const ps = K.pkStatus(st, pk);
      const sel = st.pk === pk.id;
      const refs = ps.refs.map(r => chip(r.k, { act: 'pkref', sel: sel && st.pkRef === r.k, disabled: !r.ok || !sel, reason: !r.ok ? r.reason : 'erst den Projektkurs wählen', small: true }));
      const lkHint = sel && st.pkRef && st.lk.includes(st.pkRef) ? '<p class="mini warn">Referenzfach ist dein LK – dann kann es nicht zusätzlich 5. Abiturfach sein.</p>' : '';
      return `<div class="pk ${sel ? 'sel' : ''} ${ps.ok ? '' : 'off'}">
        <button type="button" class="pk-h" data-act="pk" data-k="${pk.id}" ${ps.ok ? '' : `aria-disabled="true" data-reason="${esc(ps.reason)}"`} aria-pressed="${sel}">
          <span class="pk-t">Projektkurs ${esc(pk.name)}</span><span class="pk-s">${esc(pk.thema)} · Platzhalter</span></button>
        <div class="pk-r"><small>Referenzfach</small>${refs.join('')}</div>${lkHint}
        ${ps.ok ? '' : `<p class="mini">${esc(ps.reason)}</p>`}</div>`;
    });
    const done = !!(st.pk && st.pkRef);
    return section('s-pk', 5, 'Projektkurs (Q2.1 + Q2.2)', done,
      'Pflicht für alle: ein Projektkurs über zwei Halbjahre im zweiten Q-Jahr, je 3 Wochenstunden, angebunden an ein Referenzfach. Das Referenzfach musst du in der EF belegt haben; in der Q1 wird es automatisch schriftlich (§ 11 Abs. 9). Es kann dein 5. Abiturfach werden – Prüfung als Präsentationsprüfung.',
      `<div class="pks">${cards.join('')}</div>`);
  }

  function secAbi() {
    const pool = K.efSubjects(st).filter(k => !st.lk.includes(k));
    const mk = pos => pool.map(k => {
      const e = K.abiEligible(st, k, pos);
      let dis = !e.ok, reason = e.reason;
      const others = ['ab3', 'ab4', 'ab5'].filter(p => p !== pos).map(p => st[p]);
      if (!dis && others.includes(k)) { dis = true; reason = 'schon anderes Abiturfach'; }
      return chip(k, { act: 'ab', val: pos, sel: st[pos] === k, disabled: dis, reason, small: true });
    }).join('');
    const lkSet = st.lk.filter(Boolean).length === 2;
    const ab5ref = st.ab5mode === 'ref';
    let ab5 = '';
    if (ab5ref) {
      ab5 = st.pkRef
        ? (st.lk.includes(st.pkRef) ? `<div class="note warn">Referenzfach ${esc(nm(st.pkRef))} ist LK – wähle „anderes Grundkursfach“.</div>`
          : `<div class="chips">${chip(st.pkRef, { act: 'noop', sel: st.ab5 === st.pkRef, disabled: st.ab5 !== st.pkRef, reason: st.ab5 !== st.pkRef ? (K.abiEligible(st, st.pkRef, 'ab5').reason || 'kollidiert mit 3./4. Abiturfach') : '', sub: 'Präsentationsprüfung' })}</div>`)
        : '<em class="muted">erst Projektkurs + Referenzfach wählen</em>';
    } else ab5 = `<div class="chips">${mk('ab5')}</div>`;

    // Vorschläge
    let combos = '';
    if (lkSet) {
      const c = K.completions(st, st.lk[0], st.lk[1], 400);
      const pkRef = st.pkRef;
      const sorted = c.list.slice().sort((x, y) => ((y[2] === pkRef) - (x[2] === pkRef)));
      const show = sorted.slice(0, 24).map(([a, b, cc]) => {
        const sel = st.ab3 === a && st.ab4 === b && st.ab5 === cc;
        return `<button type="button" class="combo ${sel ? 'sel' : ''}" data-act="combo" data-k="${a}|${b}|${cc}">
          <span>${esc(S[a].short)}</span><span>${esc(S[b].short)}</span><span>${esc(S[cc].short)}${cc === pkRef ? ' <i>PK</i>' : ''}</span></button>`;
      }).join('');
      combos = `<details class="combos"><summary>${c.n} mögliche Kombinationen für 3./4./5. Abiturfach</summary>
        <p class="intro small">Reihenfolge: 3. (schriftlich) · 4. (mündlich) · 5. (Präsentation). „PK“ = Referenzfach deines Projektkurses. Antippen übernimmt die Kombination.</p>
        <div class="combo-list">${show}</div>${c.n > 24 ? `<p class="meta">… und ${c.n - 24} weitere</p>` : ''}</details>`;
    }
    const done = K.validate(st).filter(x => x.sec === 'abi').every(x => x.ok);
    return section('s-abi', 6, 'Abiturfächer 3 bis 5', done,
      'Fünf Abiturfächer, die alle drei Aufgabenfelder abdecken; zwei davon aus Deutsch, Mathematik, Fremdsprache (§ 12). Feld I zählt nur über Deutsch oder eine Fremdsprache, Religionslehre kann Feld II vertreten.',
      lkSet ? `<div class="row ${st.ab3 ? '' : 'todo'}"><label>3. Abiturfach <small>schriftlich</small></label><div class="chips">${mk('ab3')}</div></div>
        <div class="row ${st.ab4 ? '' : 'todo'}"><label>4. Abiturfach <small>mündlich</small></label><div class="chips">${mk('ab4')}</div></div>
        <div class="row ${st.ab5 ? '' : 'todo'}"><label>5. Abiturfach <small>Präsentationsprüfung</small></label><div>
          <div class="chips seg">${textChip('Referenzfach des Projektkurses', { act: 'ab5mode', k: 'ref', sel: ab5ref })}${textChip('anderes Grundkursfach', { act: 'ab5mode', k: 'gk', sel: !ab5ref })}</div>${ab5}</div></div>
        ${abiViolationsNote()}${combos}`
        : '<div class="note">Wähle zuerst zwei Leistungskurse.</div>');
  }
  function abiViolationsNote() {
    const v = K.abiViolations({ lk1: st.lk[0], lk2: st.lk[1], ab3: st.ab3, ab4: st.ab4, ab5: st.ab5 });
    return v.length ? `<div class="note err">${v.map(x => `${esc(x.t)} <small>(${esc(x.ref)})</small>`).join('<br>')}</div>` : '';
  }

  function secQ() {
    const q = K.qRows(st);
    const req = K.qSchriftPflicht(st, q);
    const abiLab = n => n ? `<span class="abi">${n}. AF</span>` : '';
    const rows = q.rows.map(r => {
      const cells = HJ.map((h, i) => {
        const on = i < r.len;
        const locked = r.type === 'LK' || i < r.min;
        const t = r.type === 'LK' ? 'LK' : (on ? 'GK' : '');
        return `<td><button type="button" class="qc ${on ? 'on' : ''} ${locked ? 'lock' : ''} ${r.type === 'LK' ? 'lk' : ''}" data-act="qcell" data-k="${r.k}" data-v="${i}"
          ${locked ? `aria-disabled="true" data-reason="${esc(r.why.join(' · ') || 'Leistungskurs')}"` : ''} title="${esc(locked ? r.why.join(' · ') : 'Antippen: bis ' + h + ' belegen')}">${t}</button></td>`;
      }).join('');
      const s = K.qSchrift(st, q, r.k);
      const sBtn = r.len === 0 ? '' : `<button type="button" class="tog mini ${s.on ? 'on' : ''} ${s.locked ? 'locked' : ''}" data-act="qs" data-k="${r.k}" ${s.locked ? `aria-disabled="true" data-reason="schriftlich Pflicht: ${esc(s.why)}"` : ''} title="${esc(s.locked ? 'Pflicht: ' + s.why : 'schriftlich belegen')}"><span class="box">${s.on ? '✎' : ''}</span></button>`;
      return `<tr class="${r.len === 0 ? 'dim' : ''} ${afClass(r.k)}"><th><span class="dot"></span>${esc(nm(r.k))} ${abiLab(r.abi)}<small>${esc(r.why.filter(w => !/Abiturfach/.test(w)).join(' · '))}</small></th>${cells}<td class="sc">${sBtn}</td></tr>`;
    });
    q.zk.forEach(z => {
      const cells = HJ.map((h, i) => {
        const on = i >= z.start && i < z.start + 2;
        return `<td><button type="button" class="qc zk ${on ? 'on' : ''}" data-act="zk" data-k="${z.k}" data-v="${Math.min(2, i)}" title="Zusatzkurse ab ${HJ[Math.min(2, i)]}">${on ? 'ZK' : ''}</button></td>`;
      }).join('');
      rows.push(`<tr class="af2"><th><span class="dot"></span>Zusatzkurs ${esc(nm(z.k))}<small>${esc(z.why)} · Lage antippen</small></th>${cells}<td></td></tr>`);
    });
    if (st.pk) {
      const pk = PROJEKTKURSE.find(p => p.id === st.pk);
      rows.push(`<tr class="pkrow"><th><span class="dot"></span>Projektkurs ${esc(pk.name)}<small>Referenzfach ${esc(nm(st.pkRef || '–'))} · 2 Produkte</small></th><td></td><td></td>
        <td><span class="qc on pk">PK</span></td><td><span class="qc on pk">PK</span></td><td></td></tr>`);
    } else {
      rows.push(`<tr class="pkrow dim"><th>Projektkurs <small>noch nicht gewählt</small></th><td></td><td></td><td><span class="qc">PK</span></td><td><span class="qc">PK</span></td><td></td></tr>`);
    }
    const sum = `<tr class="sum"><th>Kurse je Halbjahr</th>${q.perHJ.map(n => `<td>${n}</td>`).join('')}<td></td></tr>
      <tr class="sum"><th>Wochenstunden</th>${q.hours.map(n => `<td>${n}</td>`).join('')}<td></td></tr>`;
    const totalCls = q.total === 40 ? 'ok' : q.total < 40 ? 'err' : 'warn';
    const fsRoute = q.neuFSinEF ? `<div class="row"><label>Fremdsprachen-Pflicht in der Q</label><div class="chips seg">
        ${textChip(nm(st.ef.fs) + ' fortführen', { act: 'fsroute', k: 'si', sel: q.route === 'si' })}${textChip(nm(q.neuFSinEF) + ' (neu einsetzend) fortführen', { act: 'fsroute', k: 'neu', sel: q.route === 'neu' })}</div></div>` : '';
    const gkl = [1, 2, 3].map(af => {
      const opts = K.qGKLOptions(st, q, af);
      if (!opts.length) return `<div class="row"><label>AF ${ROMAN[af]}</label><em class="muted">kein schriftliches Grundkursfach neben den LK – GKL entfällt (VV 14.3.3)</em></div>`;
      const cs = opts.map(k => {
        const r = q.rows.find(x => x.k === k);
        return [0, 1, 2].filter(i => i < Math.min(3, r.len)).map(i =>
          chip(k, { act: 'qgkl', val: af + '|' + i, sel: st.qGKL[af] && st.qGKL[af].k === k && st.qGKL[af].hj === i, small: true, label: `${S[k].short} · ${HJ[i]}`, title: nm(k) + ' in ' + HJ[i] })).join('');
      }).join('');
      return `<div class="row ${st.qGKL[af] ? '' : 'todo'}"><label>AF ${ROMAN[af]}</label><div class="chips">${cs}</div></div>`;
    }).join('');
    const done = K.validate(st).filter(x => x.sec === 'q' || x.sec === 'qs').every(x => x.ok);
    return section('s-q', 7, 'Qualifikationsphase: Belegung Q1 + Q2', done,
      'Insgesamt <b>40 Kurse</b>: 8 LK-Kurse und 32 weitere inkl. 2 Projektkurs-Halbjahre (§ 11 Abs. 2). Pflichtkurse sind gesperrt. Antippen eines Halbjahres verlängert oder verkürzt ein Fach – Kurse laufen ohne Unterbrechung ab der EF. ✎ = Fach mit schriftlichen Arbeiten (mind. 3 Grundkursfächer).',
      `${fsRoute}<div class="scroll"><table class="qt"><thead><tr><th>Fach</th>${HJ.map(h => `<th>${h}</th>`).join('')}<th title="schriftlich">✎</th></tr></thead>
        <tbody>${rows.join('')}</tbody><tfoot>${sum}</tfoot></table></div>
        <div class="qbar"><span class="total ${totalCls}">${q.total} / 40 Kurse</span>
          ${q.total < 40 ? '<button type="button" class="btn" data-act="fill">Automatisch auf 40 auffüllen</button>' : ''}</div>
        <h3>GKL in der Qualifikationsphase</h3>
        <p class="intro small">Je Aufgabenfeld ein GKL in einem schriftlichen <b>Grundkurs</b> (nicht im LK), irgendwann in Q1.1–Q2.1 (§ 14 Abs. 3, VV 14.3.3).</p>${gkl}`);
  }

  function secSummary() {
    const v = K.validate(st);
    const errs = v.filter(x => !x.ok);
    const abi = [
      [1, st.lk[0], 'LK · schriftlich'], [2, st.lk[1], 'LK · schriftlich' + (st.lk[1] === 'SP' ? ' (Fachprüfung)' : '')],
      [3, st.ab3, 'GK · schriftlich'], [4, st.ab4, 'GK · mündlich' + (st.ab4 === 'SP' ? ' (Fachprüfung)' : '')],
      [5, st.ab5, 'GK · Präsentationsprüfung' + (st.ab5 && st.ab5 === st.pkRef ? ' (über Projektkurs)' : '')]
    ].map(([n, k, t]) => `<div class="abibox ${k ? afClass(k) : 'empty'}"><span class="n">${n}</span><b>${k ? esc(nm(k)) : '—'}</b><small>${t}</small></div>`).join('');
    const pk = st.pk ? PROJEKTKURSE.find(p => p.id === st.pk) : null;
    return section('s-sum', 8, 'Überblick', errs.length === 0,
      errs.length ? `Noch <b>${errs.length}</b> offene Punkte – siehe Regelcheck.` : '<b>Alles zulässig.</b> Diese Laufbahn erfüllt alle geprüften Belegverpflichtungen.',
      `<div class="abigrid">${abi}</div>
       <p class="meta">Projektkurs: ${pk ? esc(pk.name) + ' (Referenzfach ' + esc(nm(st.pkRef || '–')) + ')' : '—'} · EF: ${K.efSubjects(st).map(k => esc(S[k].short)).join(', ')}</p>
       <details class="info"><summary>Was ist neu ab 2027? (APO-GOSt 2027)</summary>
        <ul>
          <li><b>Fünf Abiturfächer</b>: 2 LK (schriftlich), 3. Fach schriftlich, 4. mündlich, 5. als Präsentationsprüfung – meist über den Projektkurs (§ 12, §§ 33–35).</li>
          <li><b>Projektkurs verpflichtend</b> im zweiten Q-Jahr, angebunden an ein Referenzfach (§ 11 Abs. 9).</li>
          <li><b>GKL</b> – gleichwertige komplexe Leistungsnachweise ersetzen je Aufgabenfeld eine Klausur in einem schriftlichen Grundkurs, in der EF und in der Q (§ 14).</li>
          <li><b>EF</b>: neun Pflicht-Grundkurse inkl. eines 9. Pflichtfachs (weitere Fremdsprache oder MINT) plus mind. ein Wahlfach (§ 8).</li>
          <li><b>Q-Phase</b>: 40 Kurse; das 9. Pflichtfach läuft bis Q2.2 (§ 11 Abs. 6); Religion mind. 2 Kurse (§ 11 Abs. 7).</li>
          <li><b>Zulassung</b>: 36 Kurse in Block I, höchstens 7 unter 5 Punkten (davon max. 3 LK), mind. 200 Punkte (§§ 26, 27).</li>
        </ul>
        <p class="small">Quellen: <a href="https://bass.schule.nrw/20319.htm" target="_blank" rel="noopener">APO-GOSt (2027), BASS 13-32 Nr. 3.1</a> ·
          <a href="https://www.schulministerium.nrw/weiterentwicklung-der-gymnasialen-oberstufe" target="_blank" rel="noopener">Schulministerium NRW: Weiterentwicklung der gymnasialen Oberstufe</a></p>
        <p class="small">Annahmen dieses Planers: „zwei der Fächer Deutsch, Mathematik, Fremdsprache“ wird als zwei verschiedene dieser drei Bereiche gelesen; Sport nur als 4./5. Abiturfach. Abiturfächer müssen in der EF belegt und ab Q1 schriftlich sein (§ 12 Abs. 4) – die Q-Schriftlichkeit setzt der Planer automatisch.</p>
       </details>
       <div class="opts">
         <label><input type="checkbox" data-act="opt" data-k="sportAbi" ${st.opts.sportAbi ? 'checked' : ''}> Sport als 4./5. Abiturfach anbieten</label>
       </div>`);
  }

  function renderChecks() {
    const v = K.validate(st);
    const total = v.filter(x => x.level !== 'info').length;
    const ok = v.filter(x => x.ok && x.level !== 'info').length;
    const secs = { ef: ['s-ef', 'EF-Fächer'], efs: ['s-efs', 'EF schriftlich & GKL'], lk: ['s-lk', 'Leistungskurse'], abi: ['s-abi', 'Abiturfächer'], pk: ['s-pk', 'Projektkurs'], q: ['s-q', 'Q-Belegung'], qs: ['s-q', 'Q schriftlich & GKL'] };
    const groups = Object.keys(secs).map(sec => {
      const items = v.filter(x => x.sec === sec);
      if (!items.length) return '';
      const bad = items.filter(x => !x.ok).length;
      return `<details class="cg" ${bad ? 'open' : ''}><summary class="cg-h ${bad ? 'bad' : 'good'}">${secs[sec][1]}<span>${bad ? bad + ' offen' : '✓'}</span></summary>
        <ul>${items.map(x => `<li class="${x.level}">${esc(x.t)}${x.ref ? ` <small>${esc(x.ref)}</small>` : ''}</li>`).join('')}</ul>
        <a class="cg-go" href="#${secs[sec][0]}">zum Abschnitt ↓</a></details>`;
    }).join('');
    const pct = total ? Math.round(ok / total * 100) : 0;
    document.getElementById('checks').innerHTML = `<div class="ck"><h2>Regelcheck</h2>
      <div class="prog"><div style="width:${pct}%"></div></div><p class="meta">${ok} von ${total} Bedingungen erfüllt</p>${groups}</div>`;
    const open = total - ok;
    const pill = document.getElementById('status');
    pill.textContent = open ? `${open} offen` : 'alles zulässig ✓';
    pill.className = 'status ' + (open ? 'bad' : 'good');
  }

  function render() {
    const y = window.scrollY;
    document.getElementById('app').innerHTML =
      secSI() + secEF() + secEFS() + secLK() + secPK() + secAbi() + secQ() + secSummary();
    renderChecks();
    window.scrollTo(0, y);
    save();
  }

  /* ---------- Toast ---------- */
  let tt;
  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(tt); tt = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- Actions ---------- */
  const toggleIn = (arr, k) => (arr.includes(k) ? arr.filter(x => x !== k) : arr.concat(k));
  const actions = {
    noop() {},
    'si-fs2'(k) { st.si.fs2 = k || null; },
    'si-wp9'(k) { st.si.wp9 = st.si.wp9 === k ? null : k; },
    'si-rel'(k) { st.si.rel = k; if (k !== 'PP') st.ef.rel = k; },
    'ef-slot'(k, slot) {
      const prev = st.ef[slot];
      st.ef[slot] = prev === k && ['neun', 'neuFS'].includes(slot) ? null : k;
      if ((slot === 'gw' || slot === 'nw') && st.ef[slot]) {
        if (prev && prev !== k && !(K.isGW(prev) && prev === st.ef.gw)) delete st.efS[prev];
        st.efS[k] = true;
      }
    },
    'ef-wahl'(k) { st.ef.wahl = toggleIn(st.ef.wahl, k); },
    'ef-vm'() { st.ef.vm = !st.ef.vm; },
    efs(k) { st.efS[k] = !st.efS[k]; if (!st.efS[k]) delete st.efS[k]; },
    efgkl(k, af) { st.efGKL[af] = st.efGKL[af] === k ? null : k; },
    lk(k) {
      if (st.lk.includes(k)) { st.lk = st.lk.map(x => (x === k ? null : x)); if (!st.lk[0] && st.lk[1]) st.lk = [st.lk[1], null]; return; }
      if (!st.lk[0]) st.lk[0] = k; else if (!st.lk[1]) st.lk[1] = k; else { st.lk[1] = k; toast('2. LK ersetzt'); }
    },
    lkadd(k) {
      const where = addToEF(k);
      K.normalize(st);
      actions.lk(k);
      toast(`${nm(k)} ${where} der EF ergänzt und als LK gewählt.`);
    },
    lkpair(a, b) { st.lk = [a, b]; toast(`LK: ${nm(a)} + ${nm(b)}`); },
    ab(k, pos) { st[pos] = st[pos] === k ? null : k; },
    ab5mode(k) { st.ab5mode = k; if (k === 'gk' && st.ab5 === st.pkRef) st.ab5 = null; },
    pk(k) { if (st.pk === k) { st.pk = null; st.pkRef = null; } else { st.pk = k; st.pkRef = null; } },
    pkref(k) { st.pkRef = k; },
    combo(k) {
      const [a, b, c] = k.split('|');
      st.ab3 = a; st.ab4 = b;
      if (c === st.pkRef) { st.ab5mode = 'ref'; } else { st.ab5mode = 'gk'; }
      st.ab5 = c;
    },
    qcell(k, i) {
      i = +i;
      const q = K.qRows(st); const r = q.rows.find(x => x.k === k);
      const len = r ? r.len : 0;
      st.qLen[k] = (i + 1 === len) ? i : i + 1;
    },
    zk(k, i) { st.zkPos[k] = +i; },
    qs(k) { st.qS[k] = !st.qS[k]; if (!st.qS[k]) delete st.qS[k]; },
    qgkl(k, v) {
      const [af, hj] = v.split('|').map(Number);
      const cur = st.qGKL[af];
      st.qGKL[af] = cur && cur.k === k && cur.hj === hj ? null : { k, hj };
    },
    fsroute(k) { st.qFSRoute = k; },
    fill() { K.fillTo40(st); toast('Auf 40 Kurse aufgefüllt – du kannst einzelne Fächer noch tauschen.'); },
    opt(k) { st.opts[k] = !st.opts[k]; },
    reset() { if (confirm('Alle Eingaben löschen und neu starten?')) { st = K.defaultState(); history.replaceState(null, '', location.pathname); } },
    share() {
      const url = shareURL();
      (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(
        () => toast('Link kopiert – er enthält deine komplette Wahl.'),
        () => prompt('Link kopieren:', url));
    },
    print() { window.print(); }
  };

  document.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act]');
    if (!el || el.tagName === 'INPUT') return;
    if (el.getAttribute('aria-disabled') === 'true') {
      const r = el.getAttribute('data-reason');
      if (r) toast(r);
      return;
    }
    const fn = actions[el.dataset.act];
    if (!fn) return;
    fn(el.dataset.k, el.dataset.v);
    if (['share', 'print', 'noop'].includes(el.dataset.act)) return;
    K.normalize(st);
    render();
  });
  document.addEventListener('change', ev => {
    const el = ev.target;
    if (el.matches('input[data-act="opt"]')) { actions.opt(el.dataset.k); K.normalize(st); render(); }
  });

  render();
  if (location.hash.includes('s=')) { toast('Geteilte Kurswahl geladen'); }
})();
