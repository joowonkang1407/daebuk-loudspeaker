// 강오리 PC방 키오스크: 회원가입과 시간 결제만 (먹을거리 주문은 없음)
import { F, $, esc, won, wait, ms, now, toast, wakeSound, ding, open, watchShop, shop, products, why, remain, spoken, buy, join, login, ticket } from '../core.js';
import { Scratch } from '../os/scratch.js';
const c = open('pckiosk'), board = open('pcboard', true), app = $('#app'), box = $('#box');
const bg = new Scratch($('#bg'), { at: [.5, .2], size: .1 }); document.fonts?.ready.then(() => bg.draw());
let view = 'home', M = null, uid = null, seats = [], guest = false, pid = '', fd = {}, cur = '', idle, busy = false;
const FD = { id: ['아이디', '영어와 숫자 4~16자'], pw: ['비밀번호', '6자리 이상'], name: ['이름', '부를 이름'] };
const live = s => now() - ms(s.seen) < 300000, free = () => seats.filter(s => live(s) && !s.on).length;
const card = h => { app.innerHTML = `<div class="card">${h}</div>`; }, back = '<button class="link" data-a="home">처음으로</button>';
function home() {
  view = 'home'; M = uid = null; guest = false; fd = {}; if (c.auth.currentUser) F.signOut(c.auth).catch(() => {});
  app.innerHTML = `<div class="home"><p>${seats.length ? `지금 빈 자리 ${free()}개` : '시간을 사고 아무 빈 자리에 앉으세요'}</p><div class="g"><button class="cr" data-a="login"><span>회원 시간 충전<small>아이디로 들어가기</small></span></button><button class="cr" data-a="guest"><span>비회원으로 쓰기<small>번호만 받아서 바로</small></span></button><button class="cr w" data-a="join"><span>처음이에요<small>회원가입</small></span></button><button class="cr w" data-a="seats"><span>자리 보기<small>빈 자리 찾기</small></span></button></div><p style="font-size:clamp(15px,2.2vmin,22px);font-weight:700">먹을거리는 자리에 앉아서 PC로 주문해 주세요</p></div>`;
}
const KB = { en: ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'] };
function form(v, err = '') {
  view = v; const keys = v === 'join' ? ['name', 'id', 'pw'] : ['id', 'pw']; if (!keys.includes(cur)) cur = keys[0];
  card(`<h1>${v === 'join' ? '회원가입' : '회원 시간 충전'}</h1><div class="fd">${keys.map(k => k === 'name' ? `<button class="${cur === k ? 'on' : ''}" data-f="name"><span>이름</span>${esc(fd.name || '') || '<i style="opacity:.4;font-style:normal">눌러서 적기</i>'}</button>` : `<button class="${cur === k ? 'on' : ''}" data-f="${k}"><span>${FD[k][0]}</span>${k === 'pw' ? '●'.repeat((fd.pw || '').length) : esc(fd[k] || '')}${fd[k] ? '' : `<i style="opacity:.4;font-style:normal">${v === 'join' ? FD[k][1] : ''}</i>`}</button>`).join('')}</div>
  <div class="kb">${KB.en.map((r, i) => `<div>${[...r].map(x => `<button data-k="${x}">${x}</button>`).join('')}${i === 3 ? '<button class="wide" data-k="del">지우기</button>' : ''}</div>`).join('')}</div><p class="err" role="alert">${esc(err)}</p><div class="two" style="margin:4px 0"><button class="cr off" data-a="home" style="min-height:76px">처음으로</button><button class="cr" data-a="go" style="min-height:76px">${v === 'join' ? '가입하기' : '들어가기'}</button></div>`);
}
function askName() { box.innerHTML = `<form method="dialog" class="card" style="width:min(92vw,520px)"><h1>이름</h1><input name="n" maxlength="20" value="${esc(fd.name || '')}" placeholder="부를 이름" style="width:100%;height:66px;font-size:26px;font-weight:900;border:0;background:#f6f0e4;border-radius:7px;padding:0 18px" autocomplete="off"><div class="two" style="margin-bottom:0"><button type="button" class="cr off" data-a="x" style="min-height:70px">닫기</button><button class="cr" style="min-height:70px">확인</button></div></form>`; box.showModal(); const f = $('form', box); f.n.focus(); f.onsubmit = e => { e.preventDefault(); fd.name = f.n.value.trim(); box.close(); cur = 'id'; form('join'); }; }
function plans() { view = 'plans'; card(`<h1>${guest ? '얼마나 쓰실 건가요?' : `${esc(M.name)} 님`}</h1><p>${guest ? '요금을 고르세요' : `남은 시간 ${spoken(remain(M))}${M.start ? ' (지금 쓰는 중)' : ''}`}</p><div class="plans">${products().map(p => `<button class="cr" data-p="${esc(p.id)}">${esc(p.n)}<small>${won(p.w)}</small></button>`).join('')}</div>${back}`); }
function pay() { view = 'pay'; const p = shop.items[pid]; card(`<h1>${esc(p.n)}, ${won(p.w)}</h1><p>어떻게 내실 건가요?</p><div class="two">${shop.demo ? '<button class="cr" data-a="tap">카드, 휴대폰<small style="font-size:.6em">(연습 결제)</small></button>' : ''}<button class="cr w" data-a="counter">카운터에서 내기</button></div><button class="link" data-a="plans">요금 다시 고르기</button>${back}`); }
function tap() { view = 'tap'; card('<div class="tap"><h1>카드나 휴대폰을 대 주세요</h1><button data-a="paid" aria-label="연습 결제하기"><img src="assets/duck.webp" alt=""></button><p>그림을 눌러 주세요. 연습 결제라서 돈은 나가지 않아요.</p><button class="link" data-a="pay">뒤로</button></div>'); }
async function done(how) {
  if (busy) return; busy = true; card('<div class="tap"><img src="assets/duck.webp" alt=""><h1>잠시만요</h1></div>'); let t = '';
  try {
    if (guest && !uid) { t = ticket(); uid = (await join(c, t, t, '비회원 ' + t.slice(0, 4), 'guest')).uid; fd.ticket = t; }
    const p = await buy(c.db, uid, pid, how, 'kiosk'); const s = await F.getDoc(F.doc(c.db, 'pc_members', uid)); M = s.data(); ding([784, 988, 1319]); view = 'end';
    const num = fd.ticket ? `<p>PC에 이 번호만 적으면 돼요. 꼭 적어 두거나 사진을 찍으세요.</p><div class="num" style="font-size:clamp(46px,12vmin,130px)">${fd.ticket.slice(0, 4)} ${fd.ticket.slice(4)}</div>` : `<div class="num">${spoken(remain(M))}</div><p>남은 시간이에요</p>`;
    card(`<h1>${how === 'demo' ? `${esc(p.n)}을 샀어요` : '카운터에서 돈을 내 주세요'}</h1>${how === 'counter' ? `<p>${won(p.w)}을 내면 바로 시간이 들어와요.</p>` : ''}${num}<p>${fd.ticket ? '' : '빈 자리에 앉아 아이디로 로그인하세요.'}</p><button class="cr" data-a="home" style="min-height:80px;padding:0 50px;font-size:26px;margin-top:12px">다 했어요</button>`); rest(fd.ticket ? 90 : 25);
  } catch (e) { console.warn(e); toast(why(e), 5000); guest && !uid ? plans() : pay(); } finally { busy = false; }
}
function seatView() { view = 'seats'; const by = Object.fromEntries(seats.map(s => [s.n, s])); card(`<h1>자리 보기</h1><p>노란 자리가 비어 있어요</p><div class="seats">${[...Array(shop.seats).keys()].map(i => `<b class="${by[i + 1] && live(by[i + 1]) && !by[i + 1].on ? 'ok' : ''}">${i + 1}</b>`).join('')}</div>${back}`); }
const rest = (s = 60) => { clearTimeout(idle); idle = setTimeout(() => { if (view !== 'home' && !busy) { box.close(); home(); } }, s * 1000); };
async function go() { if (busy) return; busy = true; try { if (view === 'join') { if (!fd.name) { cur = 'name'; busy = false; return form('join', '이름을 적어 주세요.'); } uid = (await join(c, fd.id || '', fd.pw || '', fd.name)).uid; toast('가입했어요. 이제 시간을 사세요.'); } else uid = (await login(c, fd.id || '', fd.pw || '')).uid; M = (await F.getDoc(F.doc(c.db, 'pc_members', uid))).data(); fd = {}; plans(); } catch (e) { console.warn(e); form(view, why(e)); } finally { busy = false; } }
document.addEventListener('pointerdown', () => { wakeSound(); if (view !== 'end') rest(); });
document.addEventListener('keydown', e => { if (!['join', 'login'].includes(view) || box.open) return; if (e.key === 'Enter') return go(); if (e.key === 'Tab') { e.preventDefault(); cur = cur === 'id' ? 'pw' : 'id'; return form(view); } key(e.key === 'Backspace' ? 'del' : e.key); });
const key = k => { if (cur === 'name') return; if (k === 'del') fd[cur] = (fd[cur] || '').slice(0, -1); else if (/^[a-z0-9]$/i.test(k) && (fd[cur] || '').length < 16) fd[cur] = (fd[cur] || '') + k; else return; form(view); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.k) return key(d.k); if (d.f) { cur = d.f; if (cur === 'name') askName(); else form(view); return; } if (d.p) { pid = d.p; return pay(); }
  switch (d.a) { case 'home': home(); break; case 'login': cur = 'id'; form('login'); break; case 'join': fd = {}; cur = 'name'; form('join'); askName(); break; case 'guest': guest = true; plans(); break; case 'seats': seatView(); break; case 'go': go(); break; case 'plans': plans(); break; case 'pay': pay(); break; case 'tap': tap(); break; case 'paid': done('demo'); break; case 'counter': done('counter'); break; case 'x': box.close(); break; }
});
watchShop(c.db, () => { if (view === 'plans') plans(); });
F.onAuthStateChanged(board.auth, u => { if (!u) return F.signInAnonymously(board.auth).catch(e => console.warn(e.code)); F.onSnapshot(F.collection(board.db, 'pc_seats'), s => { seats = s.docs.map(x => ({ n: +x.id, ...x.data() })); if (view === 'home') home(); else if (view === 'seats') seatView(); }, e => console.warn(e.code)); });
home(); setInterval(() => { if (view === 'home') home(); }, 60000);
