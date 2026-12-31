/* 편성 엔진 — 날짜와 방송 자료만으로 초 단위 편성표를 만든다.
   같은 자료에서는 언제나 같은 결과가 나오므로, 모든 기기가 같은 순간에 같은 소리를 낸다. */
(function (root, make) { if (typeof module === 'object') module.exports = make(); else root.Engine = make(); })(this, function () {
  const DAY = 86400, KST = 9 * 3600;
  // 음력 명절의 양력 날짜: [설날, 정월대보름, 단오, 추석]
  const LUNAR = {"2026":["02-17","03-03","06-19","09-25"],"2027":["02-07","02-21","06-09","09-15"],"2028":["01-27","02-10","05-28","10-03"],"2029":["02-13","02-27","06-16","09-22"],"2030":["02-03","02-17","06-05","09-12"],"2031":["01-23","02-06","06-24","10-01"],"2032":["02-11","02-25","06-12","09-19"],"2033":["01-31","02-14","06-01","09-08"],"2034":["02-19","03-05","06-20","09-27"],"2035":["02-08","02-22","06-10","09-16"],"2036":["01-28","02-11","05-30","10-04"],"2037":["02-15","03-01","06-18","09-24"],"2038":["02-04","02-18","06-07","09-13"],"2039":["01-24","02-07","05-27","10-02"],"2040":["02-12","02-26","06-14","09-21"],"2041":["02-01","02-15","06-03","09-10"],"2042":["01-22","02-05","06-22","09-28"],"2043":["02-10","02-24","06-11","09-17"],"2044":["01-30","02-13","05-31","10-05"],"2045":["02-17","03-03","06-19","09-25"],"2046":["02-06","02-20","06-09","09-15"],"2047":["01-26","02-09","05-29","10-04"],"2048":["02-14","02-28","06-15","09-22"],"2049":["02-02","02-16","06-04","09-11"],"2050":["01-23","02-06","06-23","09-30"]};
  const HOLI = { newyear: '새해 첫날', yearend: '한 해의 마지막 날', seollal: '설날', daeboreum: '정월대보름', dano: '단오', chuseok: '추석', samil: '삼일절', children: '어린이날', memorial: '현충일', liberation: '광복절', foundation: '개천절', hangeul: '한글날', christmas: '성탄절' };
  const SEASON = { spring: '봄', summer: '여름', autumn: '가을', winter: '겨울' };
  const FIXED = { '01-01': 'newyear', '12-31': 'yearend', '03-01': 'samil', '05-05': 'children', '06-06': 'memorial', '08-15': 'liberation', '10-03': 'foundation', '10-09': 'hangeul', '12-24': 'christmas', '12-25': 'christmas' };
  // 하루 편성: [시작, 이름, 내용, 노래 성향, 첨부 음원 여부]
  const PLAN = [
    ['00:00', '보도광장', 'news'], ['00:15', '날씨 전망대', 'weather'],
    ['01:00', '함께 떠나는 음악여행', 'c_music'], ['02:00', '마음의 쉼표', 'c_rest'],
    ['03:00', '보도광장', 'news'], ['03:15', '날씨 전망대', 'weather'],
    ['04:00', '한라에서 백두까지', 'c_halla', 'halla'], ['05:00', '함께 떠나는 음악여행', 'c_music'], ['05:50', '개시 방송', 'open'],
    ['06:00', '보도광장', 'news'], ['06:15', '날씨 전망대', 'weather'],
    ['07:00', '매일 그대와', 'c_maeil', '', 1], ['08:00', '함께 떠나는 음악여행', 'c_music'],
    ['09:00', '보도광장', 'news'], ['09:15', '날씨 전망대', 'weather'],
    ['10:00', '서울말과 평양말', 'word'], ['11:00', '한라에서 백두까지', 'c_halla', 'halla'],
    ['12:00', '보도광장', 'news'], ['12:15', '날씨 전망대', 'weather'],
    ['13:00', '함께 떠나는 음악여행', 'c_music', '', 1], ['14:00', '우리 소리 한마당', 'c_folk', 'folk'],
    ['15:00', '보도광장', 'news'], ['15:15', '날씨 전망대', 'weather'],
    ['16:00', '매일 그대와', 'c_maeil'], ['16:55', '개시 방송', 'open2'],
    ['17:00', '보도광장', 'news'], ['17:15', '날씨 전망대', 'weather'], ['17:45', '서울말과 평양말', 'word'],
    ['18:00', '함께 떠나는 음악여행', 'c_music'], ['19:00', '매일 그대와', 'c_maeil', '', 1], ['20:00', '한라에서 백두까지', 'c_halla', 'halla'],
    ['21:00', '보도광장', 'news'], ['21:15', '날씨 전망대', 'weather'], ['21:54', '확성기 방송 종료', 'close'],
    ['22:00', '마음의 쉼표', 'c_rest'], ['22:30', '서울말과 평양말', 'word'], ['23:00', '함께 떠나는 음악여행', 'c_music'],
  ].map((p, i) => ({ i, at: +p[0].slice(0, 2) * 3600 + +p[0].slice(3) * 60, hm: p[0], name: p[1], kind: p[2], lean: p[3] || '', clip: !!p[4] }));
  PLAN.forEach((p, i) => p.end = i + 1 < PLAN.length ? PLAN[i + 1].at : DAY);
  const NEWS_LEAD = 600; // 방송 10분 전부터는 그 시각의 뉴스·날씨를 바꾸지 않는다

  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = s => { let a = hash(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length; i > 1;) { const j = r() * i-- | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const dayStr = t => new Date((t + KST) * 1000).toISOString().slice(0, 10);
  const dayStart = d => Date.parse(d + 'T00:00:00Z') / 1000 - KST;
  const addDay = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);

  function season(d) { const m = +d.slice(5, 7); return m < 3 || m === 12 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'autumn'; }
  function holiday(d) {
    const L = LUNAR[d.slice(0, 4)], y = d.slice(0, 4);
    if (L) {
      for (const [k, i, a, b] of [['seollal', 0, -1, 1], ['chuseok', 3, -1, 1], ['daeboreum', 1, 0, 0], ['dano', 2, 0, 0]])
        for (let n = a; n <= b; n++) if (addDay(y + '-' + L[i], n) === d) return k;
    }
    return FIXED[d.slice(5)] || null;
  }
  // 노래 비중: 평소에는 계절 노래가 가장 크고, 명절에는 명절 노래가 먼저다
  function weights(d, songs, lean) {
    const h = holiday(d), s = season(d), w = {};
    if (h) {
      const n = songs.filter(x => x.g.includes(h)).length;
      w[h] = Math.min(.62, .12 + n * .042); if (/seollal|chuseok|daeboreum|dano|newyear/.test(h)) w[h] = Math.max(/daeboreum|dano/.test(h) ? .62 : .54, w[h]); const r = 1 - w[h]; w[s] = r * .55; w.pyongyang = r * .28; w.real = r * .17;
    } else { w[s] = .6; w.pyongyang = .24; w.real = .16; }
    if (lean === 'halla') { const k = h || s; w.pyongyang += w[k] * .4; w[k] *= .6; }
    if (lean === 'folk') { for (const k in w) w[k] *= .5; w.folk = .5; }
    return w;
  }
  const base = k => k.replace(/_.*/, ''); // 실황 버전도 같은 곡으로 본다
  // 구간마다 미리 정해 두는 곡 수. 남은 시간은 길이가 꼭 맞는 곡을 골라 채운다
  { let n = 0; for (const p of PLAN) { p.n0 = n; p.n = /open|close/.test(p.kind) ? 0 : Math.max(0, Math.ceil((p.end - p.at - 760) / 205)); n += p.n; } }

  function nominal(d, songs, clips) { // 하루치 기본 순서
    const usable = songs.filter(s => !s.g.includes('opening') && !s.g.includes('anthem') && clips['s_' + s.k]);
    const pools = {}, cur = {}, out = [], recent = [], acc = {};
    const all = ['spring', 'summer', 'autumn', 'winter', 'pyongyang', 'real', 'folk', ...Object.keys(HOLI)];
    for (const g of all) pools[g] = usable.filter(s => s.g.includes(g));
    const stream = (g, c) => { const p = pools[g], r = rng(d + g + c); return shuffle(p, r); };
    let seed = rng(d + 'cat');
    for (const p of PLAN) {
      const w = weights(d, songs, p.lean), ks = Object.keys(w).filter(k => pools[k].length);
      for (let i = 0; i < p.n; i++) {
        for (const k of ks) acc[k] = (acc[k] || 0) + w[k];
        const g = ks.reduce((a, b) => acc[b] > acc[a] ? b : a); acc[g] -= 1;
        const c = cur[g] || (cur[g] = { q: [], n: 0 }); let pick = null;
        const gap = Math.min(20, Math.max(3, pools[g].length - 3));
        for (let guard = 0; guard < 4 && !pick; guard++) {
          if (c.q.length < pools[g].length) c.q.push(...stream(g, c.n++));
          const j = c.q.findIndex(s => !recent.slice(-gap).includes(base(s.k)));
          if (j >= 0) pick = c.q.splice(j, 1)[0];
        }
        pick = pick || c.q.shift(); recent.push(base(pick.k)); out.push({ s: pick, g });
      }
    }
    return out;
  }
  const cache = new Map();
  function nominalOf(d, D) { const k = d; if (!cache.has(k) || cache.get(k).D !== D.songs) { if (cache.size > 6) cache.clear(); cache.set(k, { D: D.songs, v: nominal(d, D.songs, D.clips) }); } return cache.get(k).v; }

  function bulletin(D, kind, T) { // 그 시각에 쓸 뉴스·날씨. 새로 만든 것이 없으면 7시간 안의 가장 가까운 것을 다시 쓴다
    const l = (D.live && D.live[kind] || []).filter(e => e.at <= T && e.at > T - 7 * 3600 && e.gen <= T - NEWS_LEAD);
    return l.sort((a, b) => b.at - a.at || b.gen - a.gen)[0] || null;
  }

  /* 한 구간의 편성: [{t0,t1,type:'clip'|'song'|'rest',...}] — 시각은 유닉스 초 */
  const memo = new Map();
  function block(d, i, D) {
    const p = PLAN[i], b = p.kind === 'news' || p.kind === 'weather' ? bulletin(D, p.kind, dayStart(d) + p.at) : null, key = d + '|' + i + '|' + (b ? b.src : ''), m = memo.get(key);
    if (m && m.D === D.songs) return m.v;
    if (memo.size > 200) memo.clear();
    const v = build(d, i, D); memo.set(key, { D: D.songs, v }); return v;
  }
  function build(d, i, D) {
    const p = PLAN[i], T0 = dayStart(d) + p.at, T1 = dayStart(d) + p.end, next = PLAN[i + 1] || PLAN[0], C = D.clips, r = rng(d + 'b' + i);
    const pre = next.kind === 'news' ? 4 : 0, GAP = .5, end = T1 - pre; // 정각 뉴스 앞에는 시보
    const items = []; let t = T0;
    const H = holiday(d);
    const put = (it, len) => { it.t0 = t; it.t1 = t + len; items.push(it); t = it.t1 + GAP; };
    const clip = (k, extra) => { if (C[k]) put(Object.assign({ type: 'clip', k, src: 'audio/' + k + '.mp3', title: C[k].t }, extra), C[k].d); };
    const songItem = (s, g, dur) => put({ type: 'song', k: s.k, title: s.t, artist: s.a, tag: g, v: s.v, ch: s.ch }, dur || s.v[0][1]);
    const byKey = k => D.songs.find(s => s.k === k);
    let anthem = false;
    if (p.kind === 'news' || p.kind === 'weather') {
      if (p.kind === 'news') t += 1; else clip('chime');
      const b = bulletin(D, p.kind, T0);
      if (b) put({ type: 'clip', k: p.kind, src: b.src, title: p.name, lines: b.lines, gen: b.gen, again: b.at < T0 }, b.d);
      else if (p.kind === 'news') clip('id1');
    } else if (p.kind === 'open' || p.kind === 'open2') {
      if (p.kind === 'open') songItem(byKey('frontier'), 'opening');
      clip('bell'); songItem(byKey('aegukga'), 'anthem'); clip(p.kind); anthem = true;
    } else if (p.kind === 'close') { clip('close', { title: p.name }); songItem(byKey('beautiful'), 'closing'); anthem = true; }
    else if (p.kind === 'word') { const n = Object.keys(C).filter(k => /^word/.test(k)).length, day = Math.round(dayStart(d) / DAY), slot = PLAN.filter(q => q.kind === 'word' && q.i < i).length; clip('chime'); clip('word' + String((day * 3 + slot) % n + 1).padStart(2, '0')); }
    else { clip('chime'); clip(p.kind, { title: p.name }); }
    if (H && !anthem && p.kind !== 'news') clip('hi_' + H, { title: HOLI[H] + ' 인사' });

    // 노래로 채우기
    const nom = nominalOf(d, D), at = p.n0, to = at + p.n, used = new Set();
    items.forEach(x => x.type === 'song' && used.add(base(x.k)));
    const need = s => C['s_' + s.k].d + GAP + s.v[0][1] + GAP;
    let j = at, n = 0, attached = p.clip && C.attached ? C.attached.d + GAP : 0;
    const play = (s, g) => { used.add(base(s.k)); clip('s_' + s.k); songItem(s, g); n++; if (attached) { clip('attached', { attached: true }); attached = 0; } else if (n % 4 === 0 && end - t > 900) clip('id' + (1 + (r() * 4 | 0))); };
    while (end - t > 780 && j < to) { const x = nom[j++]; if (!used.has(base(x.s.k))) play(x.s, x.g); }
    // 남은 시간에 꼭 맞는 1~4곡 고르기. 앞뒤 구간과 겹치지 않도록 구간 번호로 곡을 셋으로 나눠 쓴다
    const w = weights(d, D.songs, p.lean), pr = holiday(d) || season(d), near = new Set(nom.slice(Math.max(0, at - 16), to + 13).map(x => base(x.s.k)));
    if (p.n) for (const s of shuffle(D.songs, rng(d + 'm' + i))) { if (end - t <= 780) break; const g = Object.keys(w).find(q => s.g.includes(q)); if (g && !used.has(base(s.k)) && !near.has(base(s.k)) && hash(d + base(s.k)) % 3 === i % 3 && C['s_' + s.k]) play(s, g); }
    const left = () => end - t - attached;
    if (left() > 60 && !/open|close/.test(p.kind)) {
      for (const x of nom.slice(j, to)) near.delete(base(x.s.k));
      const none = new Set(), close = new Set(nom.slice(Math.max(0, at - 9), to + 9).map(x => base(x.s.k))); for (const x of nom.slice(j, to)) close.delete(base(x.s.k));
      const L = left(), seen = new Set(), pool = [];
      const addAll = strict => { for (const s of shuffle(D.songs, rng(d + 'f' + i))) { const k = base(s.k), g = s.g.includes(pr) ? pr : Object.keys(w).find(q => s.g.includes(q)); if (!g || seen.has(k) || used.has(k) || !C['s_' + s.k]) continue; if ((strict === 2 ? close : strict ? near : none).has(k) || strict > 1 && hash(d + k) % 3 !== i % 3) continue; seen.add(k); pool.push({ s, g, n: need(s), w: w[g] }); } };
      let best = null;
      const test = a => { let sum = 0, m = 0, q = 0; for (const x of a) { sum += x.n; if (x.g === pr) m++; q += x.w; } const over = L - sum; if (over < 0) return; const c = Math.max(0, over - 5) * 1.6 - m / a.length * 16 - q / a.length * 6; if (!best || c < best.c) best = { c, over, a: a.slice() }; };
      const search = () => { const m = pool.length, P = pool; for (let a = 0; a < m; a++) { test([P[a]]); for (let b = a + 1; b < m; b++) { const x = P[a].n + P[b].n; if (x > L) continue; test([P[a], P[b]]); if (L > 480) for (let c = b + 1; c < m; c++) { const y = x + P[c].n; if (y > L) continue; test([P[a], P[b], P[c]]); if (L > 620) for (let e = c + 1; e < m; e++) if (y + P[e].n <= L) test([P[a], P[b], P[c], P[e]]); } } } };
      for (const lv of [3, 2, 1, 0]) { if (best && best.over <= [0, 14, 34, 90][3 - lv]) break; addAll(lv); if (pool.length > 40) pool.length = 40; search(); }
      if (best) for (const x of best.a) play(x.s, x.g);
    }
    if (attached) clip('attached', { attached: true });
    for (let z = 0, prev = ''; z < 6; z++) { const f = ['bell', 'id' + (1 + (hash(d + i) + z) % 4), 'chime'].find(k => k !== prev && C[k] && end - t > C[k].d + .5); if (!f) break; clip(f); prev = f; }
    if (pre) { if (t < end) t = end; put({ type: 'clip', k: 'sibo', src: 'audio/sibo.mp3', title: '시보' }, C.sibo.d); }
    return { d, i, name: p.name, kind: p.kind, hm: p.hm, t0: T0, t1: T1, items };
  }
  function where(t) { const d = dayStr(t), s = t - dayStart(d); let i = PLAN.length - 1; while (PLAN[i].at > s) i--; return { d, i }; }
  function now(t, D) { // 지금 나와야 할 항목과 다음 항목
    const { d, i } = where(t); let b = block(d, i, D), k = b.items.findIndex(x => t < x.t1);
    // 시보는 정각을 넘겨 끝나므로 다음 구간 첫머리까지 이어진다
    if (t - b.t0 < 1.2) { const q = i ? block(d, i - 1, D) : block(addDay(d, -1), PLAN.length - 1, D), z = q.items[q.items.length - 1]; if (z && z.k === 'sibo' && t < z.t1) return { b, cur: z, next: b.items[0] }; }
    let cur = k >= 0 && t >= b.items[k].t0 ? b.items[k] : null, next = k >= 0 ? b.items[cur ? k + 1 : k] : null;
    if (!next) { const q = i + 1 < PLAN.length ? block(d, i + 1, D) : block(addDay(d, 1), 0, D); next = q.items[0]; }
    return { b, cur, next };
  }
  return { PLAN, HOLI, SEASON, season, holiday, weights, block, now, where, dayStr, dayStart, addDay, bulletin, NEWS_LEAD };
});
