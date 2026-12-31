// 1년 365일의 편성을 훑어 넘침·빈틈·규칙 위반을 찾는다
const { execFileSync } = require('child_process'), E = require('../site/engine.js'); let n = 0;
for (let i = 0; i < 365; i += +(process.argv[2] || 7)) { const d = E.addDay('2027-01-01', i); try { const o = execFileSync('node', ['test/schedule.js', d]).toString(); if (/빈틈 2/.test(o)) console.log(o.split('\n').filter(x => /빈틈 2/.test(x)).join('\n')); n++; } catch (e) { console.log(e.stdout.toString().split('\n').filter(x => /✗|빈틈 2/.test(x)).join('\n')); } } console.log('통과한 날', n);
