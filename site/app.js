/* 수신기 — 편성 엔진이 알려 주는 '지금 나올 소리'를 틀고, 표준 시각에 맞춘다 */
(async () => {
  const $ = i => document.getElementById(i), KST = 9 * 3600e3;
  const el = (t, txt, c) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (c) e.className = c; return e; };
  let D = null, on = false, off = 0, ver = '', cur = null, yt = null, ytReady = false, vid = null, bad = new Set(), lastSeek = 0, songSince = 0, openBlock = null, lead = .25, seeked = false; // lead: 건너뛸 때 걸리는 시간을 스스로 익혀 미리 당긴다
  const now = () => (Date.now() + off) / 1000;
  const hms = (t, s) => new Date(t * 1000 + KST).toISOString().slice(11, s ? 19 : 16);

  /* ── 자료 받기 ── */
  const json = u => fetch(u, { cache: 'no-store' }).then(r => { if (!r.ok) throw r.status; return r.json(); });
  const script = u => new Promise((ok, no) => { const s = el('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.append(s); });
  async function load(v) {
    const [songs, clips] = await Promise.all([json('data/songs.json?v=' + v), json('data/clips.json?v=' + v), script('engine.js?v=' + v)]);
    D = { songs, clips, live: D ? D.live : null };
  }
  async function poll(first) {
    try {
      const l = await json('data/live.json?t=' + (Date.now() / 20000 | 0));
      if (first || l.ver && l.ver !== ver) { ver = l.ver || ''; await load(ver); cur = null; } // 사이트가 바뀌면 새 편성으로 갈아탄다
      if (!D.live || l.rev >= D.live.rev) { D.live = l; drawAll(); }
    } catch (e) { if (first) { await load(''); D.live = { news: [], weather: [], rev: 0 }; } }
  }
  /* ── 표준 시각 맞추기: 서버 응답의 Date 를 여러 번 겹쳐 범위를 좁힌다 ── */
  async function sync() {
    let lo = -Infinity, hi = Infinity, n = 0;
    for (let i = 0; i < 7; i++) {
      try {
        const a = Date.now(), r = await fetch('clock.txt?' + Math.random(), { cache: 'no-store' }), b = Date.now(), h = r.headers.get('date'), age = +r.headers.get('age') || 0;
        if (h && !age && b - a < 2500) { const s = Date.parse(h); const l = s - b, u = s + 1000 - a; if (l < hi && u > lo) { lo = Math.max(lo, l); hi = Math.min(hi, u); n++; } }
      } catch (e) { }
      await new Promise(r => setTimeout(r, 137));
    }
    if (n >= 3) off = lo <= 0 && hi >= 0 ? 0 : (lo + hi) / 2; // 기기 시계가 서버와 어긋나지 않으면 그대로 쓴다
  }

  /* ── 소리 ── */
  const A = [new Audio(), new Audio()]; let ai = 0;
  A.forEach(a => { a.preload = 'auto'; a.setAttribute('playsinline', ''); });
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  let vol = 80; try { vol = +(localStorage.getItem('dh-vol') ?? 80); } catch (e) { }
  const applyVol = () => { A.forEach(a => a.volume = vol / 100); if (ytReady) yt.setVolume(vol); };
  const url = s => new URL(s, location.href).href;
  function playClip(it) {
    let a = A[ai]; if (a.src !== url(it.src)) { a.pause(); ai ^= 1; a = A[ai]; if (a.src !== url(it.src)) a.src = it.src; }
    A[ai ^ 1].pause();
    const go = () => { if (!on || cur !== it) return; const p = now() - it.t0; if (p > it.t1 - it.t0) return; if (Math.abs(a.currentTime - Math.max(0, p)) > .25) try { a.currentTime = Math.max(0, p); } catch (e) { } a.play().then(() => hint('')).catch(() => hint('소리가 막혀 있습니다. 확성기 단추를 한 번 더 눌러 주세요.')); };
    if (a.readyState >= 1) go(); else { a.addEventListener('loadedmetadata', go, { once: true }); a.load(); }
  }
  function preload(it) { if (!it || it.type !== 'clip') return; const a = A[ai ^ 1]; if (a.src !== url(it.src) && a.paused) { a.src = it.src; a.load(); } }
  const pickVideo = it => (it.v.find(x => !bad.has(x[0])) || [])[0];
  function playSong(it) {
    A.forEach(a => a.pause());
    if (!ytReady) return;
    const id = pickVideo(it); if (!id) { cover(it.title + '\n이 기기에서는 재생할 수 없는 영상입니다'); return; }
    vid = id; songSince = Date.now(); lastSeek = Date.now() - 6000; seeked = false;
    yt.loadVideoById({ videoId: id, startSeconds: Math.max(0, now() - it.t0) }); yt.setVolume(vol); yt.unMute();
  }
  function stopAll() { A.forEach(a => a.pause()); if (ytReady && vid) { yt.stopVideo(); vid = null; } }

  window.onYouTubeIframeAPIReady = () => {
    yt = new YT.Player('yt', {
      width: '100%', height: '100%', videoId: '', playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, fs: 0, iv_load_policy: 3, hl: 'ko', cc_load_policy: 0, origin: location.origin },
      events: {
        onReady() { ytReady = true; yt.setVolume(vol); const f = yt.getIframe(); f.title = '노래 영상'; f.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture'); if (on) { cur = null; tick(); } },
        onStateChange(e) { if (e.data === 1) { hint(''); if (!on || !cur || cur.type !== 'song') yt.pauseVideo(); } },
        onError() { if (vid) bad.add(vid); if (on && cur && cur.type === 'song') playSong(cur); }
      }
    });
  };
  if (window.YT && YT.Player && !yt) window.onYouTubeIframeAPIReady();

  /* ── 화면 ── */
  function cover(t) { $('cover').hidden = t == null; if (t != null) $('coverText').textContent = t; $('coverText').style.whiteSpace = 'pre-line'; }
  function hint(t) { $('hint').hidden = !t; $('hint').textContent = t || ''; }
  const label = it => it.type === 'song' ? it.title : it.k === 'news' ? '보도광장' : it.k === 'weather' ? '날씨 전망대' : it.attached ? '대한민국은 세계 10위권의 경제 대국입니다' : /^s_/.test(it.k) ? it.title.replace('곡 소개: ', '') : it.title;
  function face(it) {
    const s = !it ? ['잠시 뒤 이어집니다', ''] : it.type === 'song' ? [it.title, it.artist] : it.attached ? ['대한민국은 세계 10위권의 경제 대국입니다', '노래 뒤에 나오는 방송'] :
      it.k === 'news' ? ['보도광장', it.again ? hms(it.gen) + '에 만든 뉴스를 다시 전합니다' : hms(it.gen) + ' 기준 주요 소식'] : it.k === 'weather' ? ['날씨 전망대', it.lines.day + ' 예보'] : /^s_/.test(it.k) ? [label(it), '곡 소개'] : [it.title, ''];
    $('title').textContent = s[0]; $('sub').textContent = s[1] + (it && it.type === 'song' && Engine.HOLI[it.tag] ? ' · ' + Engine.HOLI[it.tag] + '에 어울리는 노래' : it && it.type === 'song' && Engine.SEASON[it.tag] ? ' · ' + Engine.SEASON[it.tag] + ' 노래' : it && it.tag === 'pyongyang' ? ' · 2018 평양공연에서 부른 노래' : it && it.tag === 'real' ? ' · 실제 확성기에서 나온 노래' : '');
    if (!on) cover('지금 ' + (it ? label(it) : '방송 준비') + '\n확성기를 켜면 바로 이어서 들립니다');
    else if (it && it.type === 'song') cover(null);
    else cover(it ? it.k === 'news' ? '보도광장' : label(it) : '대북 확성기 방송');
    if ('mediaSession' in navigator && it) try { navigator.mediaSession.metadata = new MediaMetadata({ title: s[0], artist: s[1] || '대북 확성기 시뮬레이터' }); } catch (e) { }
  }
  function board(t) { // 지금 읽는 소식이나 지역을 전광판에 띄운다
    if (!on || !cur || cur.k !== 'news' && cur.k !== 'weather') return;
    const l = cur.k === 'news' ? cur.lines : cur.lines.list, p = t - cur.t0; let b = null, at = 0;
    for (const x of l) for (const a of x.a || []) if (a <= p && a >= at) { at = a; b = x; }
    cover(!b ? label(cur) : cur.k === 'news' ? b.t : b.p + '  ' + deg(b.lo) + ' / ' + deg(b.hi) + '\n' + b.s);
  }
  const deg = n => (n < 0 ? '−' : '') + Math.abs(n) + '°';
  function drawQueue(x) {
    const q = []; let b = x.b, t = now();
    q.push(...b.items.filter(i => i.t0 > t)); const w = Engine.where(b.t1 + 1); if (q.length < 8) q.push(...Engine.block(w.d, w.i, D).items);
    $('queue').replaceChildren(...q.filter(i => !/^(s_|chime|sibo|id\d)/.test(i.k || '') ).slice(0, 6).map(i => { const l = el('li'), v = el('span', label(i)); if (i.artist) v.append(' ', el('span', i.artist, 'sub')); l.append(el('time', hms(i.t0)), v); return l; }));
  }
  function drawPlan() {
    const t = now(), d = Engine.dayStr(t), w = Engine.where(t), h = Engine.holiday(d);
    $('dayTitle').textContent = `${+d.slice(5, 7)}월 ${+d.slice(8)}일 편성표`;
    $('dayNote').textContent = h ? `오늘은 ${Engine.HOLI[h]}${/날$|절$|설날|삼일절/.test(Engine.HOLI[h]) ? '이라' : '라'} 그에 맞는 노래를 먼저 틉니다.` : `${Engine.SEASON[Engine.season(d)]} 노래를 가장 많이 틉니다.`;
    $('plan').replaceChildren(...Engine.PLAN.map(p => {
      const li = el('li', null, p.i === w.i ? 'live' : p.i < w.i ? 'past' : ''), b = el('button'); b.append(el('time', p.hm), el('span', p.name)); b.setAttribute('aria-expanded', openBlock === p.i); li.append(b);
      if (openBlock === p.i) { const u = el('ul'); const its = Engine.block(d, p.i, D).items; if ((p.kind === 'news' || p.kind === 'weather') && !its.some(i => i.k === p.kind)) u.append(el('li', '이 시간의 ' + p.name + ' 음성은 방송 직전에 준비되며, 그에 맞춰 뒤에 나올 노래가 달라질 수 있습니다.')); its.filter(i => !/^(s_|chime|sibo|id\d)/.test(i.k)).forEach(i => u.append(el('li', hms(i.t0) + '  ' + label(i) + (i.artist ? ' (' + i.artist + ')' : '')))); li.append(u); }
      b.onclick = () => { openBlock = openBlock === p.i ? null : p.i; drawPlan(); $('plan').children[p.i].querySelector('button').focus(); };
      return li;
    }));
  }
  function drawInfo() {
    const t = now(), L = D.live || { news: [], weather: [] }, last = k => { const a = L[k].filter(e => e.at <= t); return a[a.length - 1] || L[k][0]; };
    const n = last('news'), w = last('weather');
    $('newsNote').textContent = n ? (n.at <= t ? `${hms(n.at)}에 전한 소식입니다.` : `${hms(n.at)}에 전할 소식입니다.`) + ' 제목을 누르면 기사 원문이 열립니다.' : '첫 뉴스를 준비하고 있습니다. 세 시간 간격으로 하루 여덟 번 방송합니다.';
    $('news').replaceChildren(...(n ? n.lines : []).map(x => { const l = el('li'), a = el('a', x.t); if (/^https?:/.test(x.u)) { a.href = x.u; a.target = '_blank'; a.rel = 'noopener'; } l.append(a, el('small', x.s)); return l; }));
    $('wxNote').textContent = w ? `${w.lines.day} 아침 기온과 낮 기온입니다. 자료: ${w.lines.src.join(', ')}` : '첫 예보를 준비하고 있습니다.';
    $('wx').replaceChildren(...(w ? w.lines.list : []).map(x => { const l = el('li'); l.append(el('b', x.p), el('em', deg(x.lo) + ' / ' + deg(x.hi)), el('span', x.s), el('span', '비·눈 확률 ' + x.pop + '%')); return l; }));
  }
  function drawAll() { if (!D || !D.live) return; drawPlan(); drawInfo(); }
  function drawSky() { // 한국 시각의 하늘
    const t = now(), d = new Date(t * 1000 + KST), h = d.getUTCHours() + d.getUTCMinutes() / 60, doy = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
    const half = 6.05 + 1.28 * Math.sin((doy - 81) / 365 * 2 * Math.PI), noon = 12.55, r = noon - half, s = noon + half;
    const c = document.body.classList; c.toggle('night', h < r - .5 || h > s + .6); c.toggle('dusk', !c.contains('night') && (h < r + .7 || h > s - .9)); c.toggle('snow', Engine.season(Engine.dayStr(t)) === 'winter');
    const nt = c.contains('night'), f = nt ? ((h + 24 - s) % 24) / (24 - 2 * half) : (h - r) / (2 * half), k = Math.min(1, Math.max(0, f));
    $('sun').setAttribute('cx', 180 + 840 * k); $('sun').setAttribute('cy', 210 - 170 * Math.sin(Math.PI * k)); $('sun').setAttribute('r', nt ? 18 : 26);
  }
  { // 붙박이 그림
    let s = ''; for (let i = 0; i < 70; i++) s += `<circle cx="${(i * 197.3) % 1200}" cy="${(i * 71.7) % 190}" r="${.6 + (i % 4) * .35}" opacity="${.35 + (i % 5) * .13}"/>`; $('stars').innerHTML = s;
    let f = ''; for (let x = 0; x <= 1200; x += 48) f += `<path d="M${x} 352V322l7-7"/>`; for (const y of [324, 333, 342]) f += `<path d="M0 ${y}H1200"/>`; for (let x = 0; x < 1200; x += 13) f += `<circle cx="${x}" cy="315" r="6"/>`; $('fence').innerHTML = f;
    const n = matchMedia('(min-width:860px)').matches ? 24 : 18; for (let i = 0; i < n; i++) { const e = el('i'); e.style.setProperty('--n', (i * 7) % 18); $('horns').append(e); }
    for (const [t, u] of [['하루 중 확성기를 켜 두는 시간은 2024년 7월 전면 가동 때와 같은 아침 6시부터 밤 10시까지입니다. 그 밖의 시간은 라디오 심야 방송으로 봅니다.', 'https://hankyung.com/article/202407229661Y'], ['보도광장, 날씨 전망대, 음악여행 같은 이름과 시간대는 2024년 1월 편성표를 따랐습니다. 실제 라디오가 쉬던 낮 1시부터 5시 사이는 노래와 뉴스로 채웠습니다.', 'https://namu.wiki/w/%EC%9E%90%EC%9C%A0%EC%9D%98%20%EC%86%8C%EB%A6%AC'], ['개시 음악, 종소리, 애국가 4절, 인사말로 이어지는 개시 순서와 옛 개시 음악 ‘프론티어’, 옛 종료 음악 ‘아름다운 나라’를 넣었습니다.', 'https://namu.wiki/w/%EC%9E%90%EC%9C%A0%EC%9D%98%20%EC%86%8C%EB%A6%AC'], ['2024년 6월 재개 첫날 나온 봄날, 다이너마이트, 버터와 ‘서울말과 평양말’ 코너를 넣었습니다.', 'https://www.imaeil.com/page/view/2024061006552366966'], ['평양공연 노래는 2018년 4월 1일 동평양대극장 공연 곡목에서 골랐습니다.', 'https://m.seoul.co.kr/news/2018/04/01/20180401500112'], ['실제 대북 확성기 방송은 2025년 6월 11일에 중지되었고 8월에 확성기 철거가 시작되었습니다.', 'https://m.seoul.co.kr/news/2025/08/04/20250804500190']]) { const l = el('li', t + ' '), a = el('a', '근거 보기'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; l.append(a); $('facts').append(l); }
  }

  /* ── 매 순간 ── */
  let lastSec = 0, lastBlock = '';
  function tick() {
    if (!D || !D.live || !window.Engine) return;
    const t = now(), x = Engine.now(t, D), it = x.cur, id = it ? it.t0 + it.k : '';
    if (!cur && it || cur && id !== cur.t0 + cur.k) {
      const was = cur; cur = it; face(it); drawQueue(x);
      if (on) {
        if (!it || it.type !== 'song') { if (was && was.type === 'song' && ytReady && vid) { yt.pauseVideo(); vid = null; } }
        if (it && it.type === 'clip') playClip(it); else if (it && it.type === 'song') playSong(it);
      }
      const bk = x.b.d + x.b.i; if (bk !== lastBlock) { lastBlock = bk; drawPlan(); drawInfo(); }
    }
    if (on && x.next && x.next.t0 - t < 25) { preload(x.next); }
    if (on && cur) keep(t);
    const s = t | 0; if (s !== lastSec) {
      lastSec = s; $('clock').textContent = hms(t, 1); $('date').textContent = `한국 시각 ${+Engine.dayStr(t).slice(5, 7)}월 ${+Engine.dayStr(t).slice(8)}일`;
      $('prog').textContent = x.b.name; const hr = +hms(t).slice(0, 2); $('mode').textContent = hr >= 6 && hr < 22 ? '확성기 가동 시간' : '라디오 심야 방송';
      $('line').style.width = it ? Math.min(100, (t - it.t0) / (it.t1 - it.t0) * 100) + '%' : '0'; if (s % 60 === 0) drawSky(); showDiff(t); board(t);
    }
    document.body.classList.toggle('loud', on && !!it);
  }
  function showDiff(t) { // 방송 시각과 이 기기에서 나는 소리의 차이
    let d = null; if (on && cur) { if (cur.type === 'clip') { if (!A[ai].paused) d = A[ai].currentTime - (t - cur.t0); } else if (ytReady && vid && yt.getPlayerState() === 1) d = yt.getCurrentTime() - (t - cur.t0); }
    $('diff').textContent = d == null ? '' : '방송 시각과의 차이 ' + Math.abs(d).toFixed(1) + '초';
  }
  function keep(t) { // 늦거나 앞서면 방송 시각으로 당긴다
    const p = t - cur.t0;
    if (cur.type === 'clip') { const a = A[ai]; if (!a.paused && a.readyState > 2 && Math.abs(a.currentTime - p) > .35 && Date.now() - lastSeek > 2500 && p < a.duration) { lastSeek = Date.now(); a.currentTime = p; } return; }
    if (!ytReady || !vid) return;
    const st = yt.getPlayerState();
    if (st === 1) { const d = yt.getCurrentTime() - p; if (Math.abs(d) > .35 && Date.now() - lastSeek > (Math.abs(d) > 1.5 ? 3000 : 9000) && p < yt.getDuration() - 2) { if (seeked && Math.abs(d) < 2) lead = Math.min(1.2, Math.max(0, lead - d)); seeked = true; lastSeek = Date.now(); yt.seekTo(p + lead, true); } }
    else if (st === 2 && Date.now() - songSince > 1500) yt.playVideo();
    else if (st !== 3 && st !== 0 && Date.now() - songSince > 6000) hint('노래가 시작되지 않으면 영상 화면을 한 번 눌러 주세요. 누른 뒤에는 방송 시각에 저절로 맞춰집니다.');
  }
  let lock = null; const wake = async () => { try { if (on && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); } catch (e) { } };
  $('power').onclick = () => {
    on = !on; $('power').setAttribute('aria-pressed', on); $('powerText').textContent = on ? '확성기 끄기' : '확성기 켜기'; document.body.classList.toggle('on', on); hint('');
    if (on) { A.forEach(a => { if (!a.src) { a.src = SILENT; a.play().catch(() => { }); } }); applyVol(); cur = null; tick(); wake(); }
    else { stopAll(); if (lock) { lock.release().catch(() => { }); lock = null; } face(cur); }
  };
  $('past').onclick = () => { const a = document.querySelector('.day').classList.toggle('all'); $('past').textContent = a ? '지난 방송 접기' : '지난 방송 보기'; $('past').setAttribute('aria-expanded', a); };
  $('vol').value = vol; $('vol').oninput = e => { vol = +e.target.value; applyVol(); try { localStorage.setItem('dh-vol', vol); } catch (e) { } };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { wake(); poll(); if (on) { cur = null; tick(); } } });

  try { await poll(true); } catch (e) { cover('방송 자료를 받지 못했습니다\n인터넷 연결을 확인하고 새로 고침해 주세요'); return; }
  drawSky(); drawAll(); tick();
  sync().then(() => { if (off) { cur = null; tick(); } });
  setInterval(tick, 200); setInterval(poll, 60000); setInterval(sync, 30 * 60000);
  window.__radio = { now, get D() { return D; }, get cur() { return cur; }, get yt() { return yt; }, get off() { return off; }, bad };
})();
