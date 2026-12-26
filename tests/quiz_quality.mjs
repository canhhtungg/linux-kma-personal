// Automated audit of quiz bank: counts per day, unique IDs, answer distribution, and anti-longest-option bias

import { QUIZ_QUESTIONS } from '../js/data/quiz.js';

let errors = 0;
function check(name, cond, detail = '') {
  if (cond) console.log(`  PASS  ${name}`);
  else { errors++; console.error(`  FAIL  ${name}${detail ? ' — ' + detail : ''}`); }
}

const ids = new Set();
const byDay = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
const ansDist = [0, 0, 0, 0];
let longestIsCorrect = 0;

for (const q of QUIZ_QUESTIONS) {
  check(`unique id ${q.id}`, !ids.has(q.id));
  ids.add(q.id);
  byDay[q.day] = (byDay[q.day] || 0) + 1;
  if (q.opts.length !== 4 || q.ans < 0 || q.ans > 3) {
    errors++;
    console.error(`  FAIL  invalid options/ans for ${q.id}`);
  }
  ansDist[q.ans]++;
  const maxLen = Math.max(...q.opts.map(o => o.length));
  if (q.opts[q.ans].length === maxLen) longestIsCorrect++;
}

console.log('\n=== Per-day counts (target: 20–25 each) ===');
for (let d = 1; d <= 6; d++) {
  check(`Day ${d} count = ${byDay[d]}`, byDay[d] >= 20 && byDay[d] <= 25);
}

const longestPct = Math.round((longestIsCorrect / QUIZ_QUESTIONS.length) * 100);
console.log(`\nTotal: ${QUIZ_QUESTIONS.length} questions`);
console.log(`Answer distribution A/B/C/D: ${ansDist.join(' / ')}`);
console.log(`Correct option is strictly longest: ${longestIsCorrect}/${QUIZ_QUESTIONS.length} (${longestPct}%)`);

check(`Anti-longest-option bias (${longestPct}% <= 45%)`, longestPct <= 45);
check('Balanced answer distribution (each A/B/C/D >= 20)', ansDist.every(n => n >= 20));

if (errors > 0) process.exit(1);
