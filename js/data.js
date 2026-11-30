/* Kursangebot LMG – Stand: EF-Kurse aus WebUntis (Schuljahr 2026/27),
   LK-Angebot laut Schule: M, D, E, SW, PH, GE, BI.
   Projektkurse sind Platzhalter.

   af:   Aufgabenfeld nach § 7 APO-GOSt (1 = sprachl.-lit.-künstl., 2 = gesellschaftswiss., 3 = MINT, 0 = keinem AF)
   kind: D | M | FS | KUMU | GW | NW | MINT | REL | SP | VK
   lk:   wird am LMG als Leistungskurs angeboten
   efOnly: nur in der EF belegbar, keine Fortführung in Q1/Q2
   efKurse: Anzahl paralleler EF-Kurse laut Untis                                              */
(function (root) {
  const SUBJECTS = {
    D:  { name: 'Deutsch', short: 'D', af: 1, kind: 'D', lk: true, efKurse: 5 },
    E5: { name: 'Englisch', short: 'E', af: 1, kind: 'FS', start: 5, lk: true, efKurse: 5 },
    F7: { name: 'Französisch', short: 'F', af: 1, kind: 'FS', start: 7, lk: false, efKurse: 1 },
    L7: { name: 'Latein', short: 'L', af: 1, kind: 'FS', start: 7, lk: false, efOnly: true, efKurse: 2 },
    I9: { name: 'Italienisch (ab Kl. 9)', short: 'I9', af: 1, kind: 'FS', start: 9, lk: false, efKurse: 1 },
    Z9: { name: 'Neugriechisch (ab Kl. 9)', short: 'Ngr', af: 1, kind: 'FS', start: 9, lk: false, efKurse: 1 },
    I0: { name: 'Italienisch (neu ab EF)', short: 'I0', af: 1, kind: 'FS', start: 0, neu: true, lk: false, efKurse: 2 },
    K0: { name: 'Japanisch (neu ab EF)', short: 'Jap', af: 1, kind: 'FS', start: 0, neu: true, lk: false, efKurse: 1 },
    R0: { name: 'Russisch (ab EF)', short: 'R0', af: 1, kind: 'FS', start: 0, neu: true, lk: false, efKurse: 1, koop: 'Zentralkurs' },
    T0: { name: 'Türkisch (ab EF)', short: 'T0', af: 1, kind: 'FS', start: 0, neu: true, lk: false, efKurse: 1, koop: 'Zentralkurs' },
    KU: { name: 'Kunst', short: 'KU', af: 1, kind: 'KUMU', lk: false, efKurse: 3 },
    MU: { name: 'Musik', short: 'MU', af: 1, kind: 'KUMU', lk: false, efKurse: 2 },
    GE: { name: 'Geschichte', short: 'GE', af: 2, kind: 'GW', lk: true, efKurse: 3 },
    EK: { name: 'Erdkunde', short: 'EK', af: 2, kind: 'GW', lk: false, efKurse: 2 },
    SW: { name: 'Sozialwissenschaften', short: 'SW', af: 2, kind: 'GW', lk: true, efKurse: 4 },
    PA: { name: 'Erziehungswissenschaft', short: 'PA', af: 2, kind: 'GW', lk: false, efKurse: 2 },
    PL: { name: 'Philosophie', short: 'PL', af: 2, kind: 'GW', lk: false, efKurse: 3 },
    M:  { name: 'Mathematik', short: 'M', af: 3, kind: 'M', lk: true, efKurse: 5 },
    BI: { name: 'Biologie', short: 'BI', af: 3, kind: 'NW', lk: true, efKurse: 4 },
    CH: { name: 'Chemie', short: 'CH', af: 3, kind: 'NW', lk: false, efKurse: 2 },
    PH: { name: 'Physik', short: 'PH', af: 3, kind: 'NW', lk: true, efKurse: 2 },
    IF: { name: 'Informatik', short: 'IF', af: 3, kind: 'MINT', lk: false, efKurse: 2 },
    ER: { name: 'Ev. Religionslehre', short: 'ER', af: 0, kind: 'REL', lk: false, efKurse: 1 },
    KR: { name: 'Kath. Religionslehre', short: 'KR', af: 0, kind: 'REL', lk: false, efKurse: 1 },
    OR: { name: 'Orth. Religionslehre', short: 'OR', af: 0, kind: 'REL', lk: false, efKurse: 1 },
    SP: { name: 'Sport', short: 'SP', af: 0, kind: 'SP', lk: false, efKurse: 5 },
    VM: { name: 'Vertiefungskurs Mathematik', short: 'VM', af: 0, kind: 'VK', lk: false, efKurse: 6 }
  };

  const GROUPS = {
    FS2_AB7: ['F7', 'L7'],
    FS3_AB9: ['I9', 'Z9'],
    FS_NEU: ['I0', 'K0', 'R0', 'T0'],
    KUMU: ['KU', 'MU'],
    GW: ['GE', 'EK', 'SW', 'PA', 'PL'],
    NW: ['BI', 'CH', 'PH'],
    MINT_EXTRA: ['IF', 'BI', 'CH', 'PH'],
    REL: ['KR', 'ER', 'OR']
  };

  /* Projektkurse – Platzhalter. ref = mögliche Referenzfächer (§ 11 Abs. 9) */
  const PROJEKTKURSE = [
    { id: 'SOWI', name: 'Sozialwissenschaften', ref: ['SW'], thema: 'Rahmenthema folgt' },
    { id: 'PHILO', name: 'Philosophie', ref: ['PL'], thema: 'Rahmenthema folgt' },
    { id: 'ENG',  name: 'Englisch', ref: ['E5'], thema: 'Rahmenthema folgt' },
    { id: 'DEU',  name: 'Deutsch', ref: ['D'], thema: 'Rahmenthema folgt' },
    { id: 'SPO',  name: 'Sport', ref: ['SP'], thema: 'Rahmenthema folgt' },
    { id: 'THE',  name: 'Theater', ref: ['D', 'KU', 'MU'], thema: 'Rahmenthema folgt' },
    { id: 'ITA',  name: 'Italienisch', ref: ['I0', 'I9'], thema: 'Rahmenthema folgt' }
  ];

  /* Wahlpflichtbereich II ab Kl. 9 am LMG – Italienisch und Neugriechisch sind Fremdsprachen */
  const WP9 = [
    { id: 'I9', name: 'Italienisch' },
    { id: 'IF', name: 'Informatik' },
    { id: 'NW', name: 'NaWi' },
    { id: 'TH', name: 'Theater' },
    { id: 'SWK', name: 'SoWi' },
    { id: 'Z9', name: 'Neugriechisch' }
  ];

  /* Religion in der Sek I: PP = Praktische Philosophie (Ersatzfach) */
  const REL_SI = [
    { id: 'KR', name: 'Katholisch' },
    { id: 'ER', name: 'Evangelisch' },
    { id: 'OR', name: 'Orthodox' },
    { id: 'PP', name: 'Praktische Philosophie' }
  ];

  const HJ = ['Q1.1', 'Q1.2', 'Q2.1', 'Q2.2'];

  const data = { SUBJECTS, GROUPS, PROJEKTKURSE, HJ, WP9, REL_SI };
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  else root.KW_DATA = data;
})(typeof window !== 'undefined' ? window : globalThis);
