// 하루 편성이 규칙을 지키는지 점검한다: node test/schedule.js
const fs = require('fs'), E = require('../site/engine.js');
const songs = JSON.parse(fs.readFileSync('site/data/songs.json')); let clips = {}; try { clips = JSON.parse(fs.readFileSync('site/data/clips.json')); } catch (e) { }
const miss = []; const need = ['chime', 'sibo', 'bell', 'attached', 'open', 'open2', 'close', 'c_music', 'c_halla', 'c_maeil', 'c_rest', 'c_folk', 'id1', 'id2', 'id3', 'id4', ...Object.keys(E.HOLI).map(k => 'hi_' + k), ...Array.from({ length: 14 }, (_, i) => 'word' + String(i + 1).padStart(2, '0')), ...songs.filter(s => !/aegukga|frontier/.test(s.k)).map(s => 's_' + s.k)];
for (const k of need) if (!clips[k]) { miss.push(k); clips[k] = { d: { sibo: 4.36, bell: 16.74, chime: 5.04 }[k] || (k[0] === 's' ? 5 : 20), t: k }; }
console.log('빠진 안내 음성', miss.length);
const days = process.argv[2] ? [process.argv[2]] : ['2026-12-31', '2027-01-01', '2027-01-15', '2027-02-06', '2027-02-07', '2027-02-21', '2027-04-10', '2027-05-05', '2027-07-20', '2027-08-15', '2027-09-15', '2027-10-09', '2027-10-25', '2027-12-25', '2027-06-09'];
let fail = 0; const bad = m => { fail++; console.log('  ✗', m); };
for (const d of days) {
  const live = { news: [], weather: [] }, d0 = E.dayStart(d);
  for (const p of E.PLAN) if (p.kind === 'news' || p.kind === 'weather') live[p.kind].push({ at: d0 + p.at, gen: d0 + p.at - 2400, d: p.kind === 'news' ? 200 + p.at % 97 : 150 + p.at % 41, src: 'x' + p.at + p.kind, lines: [] });
  const D = { songs, clips, live }, t = Date.now(); let all = [];
  for (const p of E.PLAN) { const b = E.block(d, p.i, D); let q = b.t0; for (const it of b.items) { if (it.t0 < q - .001 && it.k !== 'sibo') bad(d + ' 겹침 ' + p.hm + it.k); q = it.t1; } if (q > b.t1 + .6) bad(`${d} ${p.hm} 넘침 ${(q - b.t1).toFixed(1)}`); all.push(...b.items); }
  const S = all.filter(i => i.type === 'song' && !/opening|anthem|closing/.test(i.tag)), n = {}; S.forEach(s => n[s.tag] = (n[s.tag] || 0) + 1);
  let gapMax = 0, gaps = 0; for (let i = 1; i < all.length; i++) { const g = all[i].t0 - all[i - 1].t1; gapMax = Math.max(gapMax, g); if (g > 8) gaps++; if (g > 30) console.log('   빈틈', d, new Date((all[i-1].t1+32400)*1000).toISOString().slice(11,19), all[i-1].k, '→', all[i].k, g.toFixed(0)); }
  let minRep = 1e9, who = ''; const last = {}; for (const s of S) { const k = s.k.replace(/_.*/, ''); if (last[k] && s.t0 - last[k] < minRep) { minRep = s.t0 - last[k]; who = k; } last[k] = s.t0; }
  const h = E.holiday(d), ss = E.season(d), at = all.map((x, i) => x.attached ? all[i - 1].type : 0).filter(Boolean), news = all.filter(i => i.k === 'news').length, wx = all.filter(i => i.k === 'weather').length;
  console.log(d, h || '-', ss, '노래', S.length, Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + Math.round(v / S.length * 100) + '%').join(', '), '| 뉴스', news, '날씨', wx, '첨부', at.length, '| 빈틈 최대', gapMax.toFixed(1), '초(8초 넘는 곳', gaps + ')', '| 같은 곡 최소 간격', (minRep / 60).toFixed(0) + '분', who, Date.now() - t + 'ms');
  if (news < 6) bad('뉴스 6회 미만'); if (at.length !== 3 || at.some(x => x !== 'song')) bad('첨부 음원 규칙'); 
  const top = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; if (!h && top !== ss) bad('계절 노래가 1위가 아님'); if (/seollal|chuseok|daeboreum|dano|newyear/.test(h) && top !== h) bad('명절 노래가 1위가 아님 ' + top);
}
console.log(fail ? '실패 ' + fail : '모두 통과'); process.exit(fail ? 1 : 0);
