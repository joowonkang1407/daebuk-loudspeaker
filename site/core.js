// 강오리 PC방 공통: 서버, 시간 계산, 요금, 메뉴
import * as F from './lib/firebase.js';
export { F };
const CONFIG = { apiKey: 'AIzaSyDSq3HtUX3osSsdP6T5iCmuTwdj15WhHNo', authDomain: 'cafe-gangori.firebaseapp.com', projectId: 'cafe-gangori', storageBucket: 'cafe-gangori.firebasestorage.app', messagingSenderId: '410389876044', appId: '1:410389876044:web:e40815ce531b87c6fad3e9' };

/* ---------- 도우미 ---------- */
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const won = n => Number(n || 0).toLocaleString('ko-KR') + '원';
export const wait = ms => new Promise(r => setTimeout(r, ms));
export const day = (d = 0) => new Date(Date.now() + 324e5 + d * 864e5).toISOString().slice(0, 10).replaceAll('-', '');
export const pad = n => String(n).padStart(2, '0');
export const clock = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600); return `${h}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
export const spoken = s => { const m = Math.max(0, Math.ceil(s / 60)), h = Math.floor(m / 60); return [h && h + '시간', (m % 60 || !h) && (m % 60) + '분'].filter(Boolean).join(' '); };
export const ms = t => t?.toMillis ? t.toMillis() : 0;
export const hm = t => t ? new Date(ms(t)).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }) : '';
if (!document.getElementById('wob')) document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter><filter id="wob2" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></svg>`);
let tt;
export function toast(msg, t = 3600) {
  let e = $('#toast'); if (!e) { e = document.createElement('div'); e.id = 'toast'; e.setAttribute('role', 'status'); e.popover = 'manual'; document.body.append(e); }
  e.textContent = msg; try { e.hidePopover(); } catch {} try { e.showPopover(); } catch {}
  clearTimeout(tt); tt = setTimeout(() => { try { e.hidePopover(); } catch {} }, t);
}

/* ---------- 소리 ---------- */
let ac; export const sound = { on: true, voice: true };
export const wakeSound = () => { try { ac ??= new AudioContext(); ac.resume(); } catch {} return ac?.state; };
export function ding(notes = [784, 1047], gap = .16) {
  if (!sound.on || !ac || ac.state !== 'running') return;
  notes.forEach((f, i) => { const t = ac.currentTime + i * gap, g = ac.createGain(), o = ac.createOscillator(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.25, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + .6); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .65); });
}
const synth = window.speechSynthesis; synth?.getVoices(); let utter;
export const say = text => new Promise(ok => {
  if (!synth || !sound.voice) return ok(false);
  const k = synth.getVoices().filter(v => /^ko/i.test(v.lang)), u = utter = new SpeechSynthesisUtterance(text), stop = setTimeout(() => { synth.cancel(); ok(false); }, 15000);
  u.lang = 'ko-KR'; const v = k.find(v => /natural|online/i.test(v.name)) || k.find(v => /google|yuna|유나/i.test(v.name)) || k[0]; if (v) u.voice = v;
  u.onend = () => { clearTimeout(stop); ok(true); }; u.onerror = () => { clearTimeout(stop); ok(false); }; synth.resume(); synth.speak(u);
});
// 3 → 삼 (자리 번호는 한자말로 읽음)
export const sino = n => [...String(n)].map((d, i, a) => d === '0' ? '' : (d === '1' && i < a.length - 1 ? '' : '영일이삼사오육칠팔구'[d]) + ['', '십', '백', '천'][a.length - 1 - i]).join('');

/* ---------- 서버 ---------- */
export function open(name, keep = false) {
  const app = F.initializeApp(CONFIG, name);
  return { db: F.getFirestore(app), auth: keep ? F.getAuth(app) : F.initializeAuth(app, { persistence: F.inMemoryPersistence }) };
}
export const mail = id => `${id.trim().toLowerCase()}@cafe-gangori.firebaseapp.com`;
export const ITEMS = { h1: { n: '1시간', m: 60, w: 1500 }, h3: { n: '3시간', m: 180, w: 4000 }, h5: { n: '5시간', m: 300, w: 6000 }, h10: { n: '10시간', m: 600, w: 11000 }, d: { n: '종일 (24시간)', m: 1440, w: 20000 } };
export const shop = { open: true, seats: 30, demo: true, items: ITEMS, menu: {}, progs: [], hide: {} };
export const products = () => Object.entries(shop.items).map(([id, p]) => ({ id, ...p })).sort((a, b) => a.m - b.m);
export const watchShop = (db, fn) => F.onSnapshot(F.doc(db, 'pc_config/shop'), s => { Object.assign(shop, { items: ITEMS, menu: {}, progs: [], hide: {} }, s.data()); fn(); }, e => console.warn(e.code));
export const why = e => ({ 'auth/invalid-credential': '아이디나 비밀번호가 달라요.', 'auth/wrong-password': '비밀번호가 달라요.', 'auth/user-not-found': '없는 아이디예요.', 'auth/invalid-email': '아이디는 영어와 숫자로 적어 주세요.', 'auth/email-already-in-use': '이미 있는 아이디예요.', 'auth/weak-password': '비밀번호는 6자리 이상이어야 해요.', 'auth/too-many-requests': '너무 여러 번 틀렸어요. 잠시 뒤에 다시 해 주세요.', 'auth/network-request-failed': '인터넷 연결을 확인해 주세요.', unavailable: '인터넷 연결을 확인해 주세요.', 'permission-denied': '서버가 받아 주지 않았어요. 직원에게 말해 주세요.' })[e?.code] || e?.msg || '잘 안 됐어요. 다시 해 주세요.';

/* ---------- 시간 ----------
   left: 시작할 때 남은 초, start: 쓰기 시작한 때(안 쓰면 null), seen: 마지막으로 살아 있던 때, dev: 지금 쓰는 기기들 */
let skew = 0;
export const now = () => Date.now() + skew;
export const remain = (m, t = now()) => !m ? 0 : Math.max(0, Math.floor(m.start ? m.left - (t - ms(m.start)) / 1000 : m.left));
const OLD = 600000, settle = m => { const s = ms(m.start), t = now(), end = t - ms(m.seen) > OLD ? ms(m.seen) : t; return Math.max(0, Math.floor(s ? m.left - (end - s) / 1000 : m.left)); };
export async function sync(db, uid) { const r = F.doc(db, 'pc_clock', uid), a = Date.now(); await F.setDoc(r, { t: F.serverTimestamp() }); const b = Date.now(), s = await F.getDoc(r); if (s.exists()) skew = ms(s.data().t) - (a + b) / 2; }
const mref = (db, uid) => F.doc(db, 'pc_members', uid);
export async function begin(db, uid, dev) {
  await sync(db, uid);
  const r = await F.runTransaction(db, async tx => {
    const ref = mref(db, uid), s = await tx.get(ref); if (!s.exists()) throw { msg: '회원 정보가 없어요. 키오스크에서 다시 가입해 주세요.' };
    const m = s.data(), left = settle(m), run = m.start && now() - ms(m.seen) <= OLD, T = F.serverTimestamp();
    if (left <= 0) { if (m.start || m.left) tx.update(ref, { left: 0, start: null, dev: {} }); return 0; }
    if (run) tx.update(ref, { seen: T, dev: { ...m.dev, [dev]: T } }); else tx.update(ref, { left, start: T, seen: T, dev: { [dev]: T } });
    return left;
  });
  if (!r) throw { msg: '남은 시간이 없어요.', empty: true }; return r;
}
export const end = (db, uid, dev) => F.runTransaction(db, async tx => {
  const ref = mref(db, uid), s = await tx.get(ref); if (!s.exists()) return; const m = s.data(), dv = { ...m.dev }; delete dv[dev];
  const other = Object.values(dv).some(t => now() - ms(t) < 300000);
  if (!m.start) return; const left = settle(m);
  tx.update(ref, other && left > 0 ? { dev: dv } : { left, start: null, dev: {} });
});
export const beat = (db, uid, dev) => F.updateDoc(mref(db, uid), { seen: F.serverTimestamp(), ['dev.' + dev]: F.serverTimestamp() });
// 시간 사기. how: demo(연습 결제) 또는 counter(카운터에서 내기)
export async function buy(db, uid, pid, how, by) {
  const p = shop.items[pid]; if (!p) throw { msg: '없는 요금이에요.' };
  const pay = F.doc(F.collection(db, 'pc_pay')), ref = mref(db, uid);
  await sync(db, uid);
  await F.runTransaction(db, async tx => { const s = await tx.get(ref), m = s.data(); if (m.start && (settle(m) <= 0 || now() - ms(m.seen) > OLD)) tx.update(ref, { left: settle(m), start: null, dev: {} }); });
  await F.runTransaction(db, async tx => {
    const m = (await tx.get(ref)).data();
    tx.set(pay, { uid, name: m.name, id: m.id, pid, min: p.m, won: p.w, by, how, ok: how === 'demo', at: F.serverTimestamp(), day: day() });
    if (how === 'demo') tx.update(ref, { left: m.left + p.m * 60, won: m.won + p.w, pay: pay.id });
  });
  return p;
}
export const newMember = (id, name, kind) => ({ id, name, kind, left: 0, start: null, seen: null, dev: {}, won: 0, pay: '', rc: null, at: F.serverTimestamp() });
export async function join(c, id, pw, name, kind = 'member') {
  if (kind === 'member' && !/^[a-z0-9]{4,16}$/i.test(id)) throw { msg: '아이디는 영어와 숫자 4~16자로 적어 주세요.' };
  const { user } = await F.createUserWithEmailAndPassword(c.auth, mail(id), pw);
  await F.setDoc(mref(c.db, user.uid), newMember(id.toLowerCase(), name, kind)); return user;
}
export async function login(c, id, pw) {
  const { user } = await F.signInWithEmailAndPassword(c.auth, mail(id), pw);
  const s = await F.getDoc(mref(c.db, user.uid)); if (!s.exists()) await F.setDoc(mref(c.db, user.uid), newMember(id.toLowerCase(), id, 'member')); return user;
}
// 비회원 번호 8자리가 아이디이자 비밀번호
export const ticket = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 9e7 + 1e7);

/* ---------- 먹을거리 (주문은 PC에서만) ---------- */
export const CATS = [{ id: 'meal', ko: '식사', c: '#c8103c' }, { id: 'snack', ko: '간식', c: '#ff6a13' }, { id: 'coffee', ko: '커피', c: '#96743c' }, { id: 'tea', ko: '티 & 논커피', c: '#5fa52b' }, { id: 'ade', ko: '에이드 & 음료', c: '#f2c500' }, { id: 'juice', ko: '과일주스', c: '#1577d6' }, { id: 'dessert', ko: '디저트', c: '#7a3fd0' }];
// o: h 따뜻하게, i 차갑게, s 사이즈, x 샷 추가, w 데우기, e 계란, c 치즈, v 덜 맵게
export const MENU = [
  ['ramen', 'meal', '라면', 4000, 'ecv'], ['cheeseramen', 'meal', '치즈라면', 4500, 'ev'], ['jjagechi', 'meal', '짜장 계란 치즈면', 5500, ''], ['friedrice', 'meal', '김치볶음밥', 6000, 'ev'], ['cutlet', 'meal', '돈까스 덮밥', 6800, 'e'],
  ['tteokbokki', 'snack', '떡볶이', 4500, 'cev'], ['fries', 'snack', '감자튀김', 3500, 'c'], ['hotdog', 'snack', '핫도그', 3000, 'c'], ['sotteok', 'snack', '소떡소떡', 3000, ''], ['nuggets', 'snack', '치킨너겟', 4000, ''],
  ['americano', 'coffee', '아메리카노', 3000, 'ihsx'], ['latte', 'coffee', '카페라떼', 3800, 'hisx'], ['vanilla', 'coffee', '바닐라라떼', 4300, 'hisx'], ['cappuccino', 'coffee', '카푸치노', 3800, 'hisx'], ['caramel', 'coffee', '카라멜 마키아또', 4500, 'hisx'], ['coldbrew', 'coffee', '콜드브루', 4000, 'isx'],
  ['greentea', 'tea', '녹차라떼', 4300, 'his'], ['choco', 'tea', '초코라떼', 4300, 'his'], ['earlgrey', 'tea', '얼그레이 티', 3500, 'hi'], ['chamomile', 'tea', '캐모마일 티', 3500, 'hi'],
  ['cola', 'ade', '콜라', 2000, ''], ['cider', 'ade', '사이다', 2000, ''], ['lemon', 'ade', '레몬 에이드', 4500, 'is'], ['grapefruit', 'ade', '자몽 에이드', 4800, 'is'], ['greengrape', 'ade', '청포도 에이드', 4800, 'is'],
  ['strawberry', 'juice', '딸기 주스', 5000, 'is'], ['orange', 'juice', '오렌지 주스', 5000, 'is'], ['watermelon', 'juice', '수박 주스', 5000, 'is'], ['mango', 'juice', '망고 주스', 5300, 'is'], ['kiwi', 'juice', '키위 주스', 5000, 'is'], ['tomato', 'juice', '토마토 주스', 4800, 'is'],
  ['cheesecake', 'dessert', '치즈케이크', 5500, ''], ['tiramisu', 'dessert', '티라미수', 5800, ''], ['macaron', 'dessert', '마카롱', 2500, ''], ['croissant', 'dessert', '크로아상', 3300, 'w'], ['waffle', 'dessert', '와플', 4500, 'w'], ['brownie', 'dessert', '브라우니', 3800, 'w'], ['scone', 'dessert', '스콘', 3500, 'w'], ['cookie', 'dessert', '쿠키', 2500, ''],
].map(([id, cat, name, base, o]) => ({ id, cat, name, base, o, get price() { return shop.menu[id]?.p ?? base; }, get so() { return !!shop.menu[id]?.so; } }));
const DRAWN = new Set(['ramen', 'cheeseramen', 'jjagechi', 'friedrice', 'cutlet', 'tteokbokki', 'fries', 'hotdog', 'sotteok', 'nuggets', 'cola', 'cider']);
export const food = (id, cls = '') => `<img class="ic ${cls}" src="assets/${id}.${DRAWN.has(id) ? 'svg' : 'webp'}" alt="" width="200" height="200" loading="lazy">`;
export const item = id => MENU.find(m => m.id === id);
const ADD = { s: ['큰 컵', 500], x: ['샷 추가', 500], e: ['계란 추가', 500], c: ['치즈 추가', 700], v: ['덜 맵게', 0], w: ['데워 주세요', 0] };
export const choices = m => [...(m.o.includes('h') && m.o.includes('i') ? [['t', '차갑게', 0]] : []), ...Object.entries(ADD).filter(([k]) => m.o.includes(k)).map(([k, v]) => [k, ...v])];
export const describe = l => { const m = item(l.id); return [m && /[hi]/.test(m.o) && (l.a.includes('t') || !m.o.includes('h') ? '차갑게' : '따뜻하게'), ...l.a.filter(k => ADD[k]).map(k => ADD[k][0])].filter(Boolean).join(', '); };
export const unit = l => (item(l.id)?.price ?? 0) + l.a.reduce((a, k) => a + (ADD[k]?.[1] || 0), 0);
export const STATUS = { new: '접수 대기', making: '만드는 중', done: '가져다드렸어요', cancel: '취소됨' };
