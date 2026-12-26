// Main SPA Router & Apple-Minimalist Knowledge-First Views

import { DAYS, EXAM_FREQUENCIES } from './data/days.js';
import { LABS } from './data/labs.js';
import { EXAMS } from './data/exams.js';
import { FHS_DIRS } from './data/fhs.js';
import { COMMAND_GROUPS } from './data/commands_ref.js';
import { QUIZ_QUESTIONS } from './data/quiz.js';
import { loadState, saveState, resetState } from './store.js';
import { TerminalWidget } from './terminal/widget.js';

let state = loadState();
let activeTerminal = null;
let examTimerHandle = null;
let quizTimerHandle = null;
let pendingTerminalCmd = null;

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function toast(msg) {
  const box = $('#toastContainer');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'light');
  const btn = $('#themeToggle');
  if (btn) btn.textContent = state.theme === 'dark' ? '☀' : '☾';
}

function applySidebarState() {
  const shell = $('#appShell');
  shell.classList.toggle('sidebar-collapsed', Boolean(state.sidebarCollapsed));
}

function closeMobileSidebar() {
  $('#appShell').classList.remove('mobile-open');
  $('#sidebarScrim').classList.add('hidden');
}

function toggleSidebar() {
  if (window.innerWidth <= 860) {
    const open = $('#appShell').classList.toggle('mobile-open');
    $('#sidebarScrim').classList.toggle('hidden', !open);
  } else {
    state.sidebarCollapsed = !state.sidebarCollapsed;
    saveState(state);
    applySidebarState();
  }
}

function getAllQa() {
  return DAYS.flatMap(d => d.qa.map(q => ({ ...q, day: d.id, dayTitle: d.shortTitle })));
}

function updateProgressUI() {
  const labsDone = LABS.filter(l => state.labPassed[l.id]).length;
  const examsDone = EXAMS.filter(e => state.examDone[e.id]).length;
  const allChecks = DAYS.reduce((s, d) => s + d.checklist.length, 0);
  const doneChecks = Object.values(state.checklist).filter(Boolean).length;

  const pct = Math.round(((labsDone + examsDone + doneChecks) / (LABS.length + EXAMS.length + allChecks)) * 100);
  $('#globalProgressPct').textContent = `${pct}%`;
  $('#globalProgressFill').style.width = `${pct}%`;
  $('#globalProgressMeta').textContent = `${labsDone}/${LABS.length} lab · ${examsDone}/8 đề`;
}

function renderSidebar(route) {
  const nav = $('#mainNav');
  const reviewCount = Object.values(state.qaStatus).filter(v => v === 'review').length;

  const dayLinks = DAYS.map(d => {
    const active = route.view === 'day' && route.dayId === d.id;
    const passed = d.labIds.filter(id => state.labPassed[id]).length;
    const dotCls = d.loadColor === 'red' ? 'dot-red' : d.loadColor === 'green' ? 'dot-green' : 'dot-amber';
    return `
      <a class="nav-item ${active ? 'active' : ''}" href="#/day/${d.id}/theory">
        <span style="display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden;text-overflow:ellipsis">
          <span class="dot ${dotCls}"></span>${d.shortTitle}
        </span>
        <span class="nav-count">${passed}/${d.labIds.length}</span>
      </a>
    `;
  }).join('');

  nav.innerHTML = `
    <a class="nav-item ${route.view === 'home' ? 'active' : ''}" href="#/"><span>Tổng quan</span></a>
    <div class="nav-group-label">Lộ trình 6 ngày</div>
    ${dayLinks}
    <div class="nav-group-label">Thực hành &amp; Đề thi</div>
    <a class="nav-item ${route.view === 'terminal' ? 'active' : ''}" href="#/terminal"><span>Terminal Ubuntu</span><span class="nav-count">${LABS.length}</span></a>
    <a class="nav-item ${route.view === 'exams' ? 'active' : ''}" href="#/exams"><span>Kho 8 đề K16</span><span class="nav-count">8</span></a>
    <a class="nav-item ${route.view === 'fhs' ? 'active' : ''}" href="#/fhs"><span>Cây thư mục FHS</span><span class="nav-count">${FHS_DIRS.length}</span></a>
    <a class="nav-item ${route.view === 'commands' ? 'active' : ''}" href="#/commands"><span>Lệnh &amp; chmod</span></a>
    <a class="nav-item ${route.view === 'quiz' ? 'active' : ''}" href="#/quiz"><span>Trắc nghiệm</span><span class="nav-count">${reviewCount ? `${reviewCount} ôn` : QUIZ_QUESTIONS.length}</span></a>
  `;

  $$('.nav-item', nav).forEach(a => a.addEventListener('click', closeMobileSidebar));
}

function parseRoute() {
  const hash = (location.hash || '#/').replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);
  if (!parts.length) return { view: 'home' };
  if (parts[0] === 'day') {
    const dayId = Math.max(1, Math.min(6, parseInt(parts[1], 10) || 1));
    const tab = ['theory', 'practice', 'qa', 'lab', 'checklist'].includes(parts[2]) ? parts[2] : 'theory';
    return { view: 'day', dayId, tab };
  }
  if (parts[0] === 'exam' && parts[1]) return { view: 'exams', examId: parseInt(parts[1], 10) || 1 };
  if (['terminal', 'exams', 'fhs', 'commands', 'quiz'].includes(parts[0])) return { view: parts[0] };
  return { view: 'home' };
}

function stopTimers() {
  if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
  if (quizTimerHandle) { clearInterval(quizTimerHandle); quizTimerHandle = null; }
}

function initSplitResizer(splitEl) {
  if (!splitEl) return;
  const handle = splitEl.querySelector('.split-resizer');
  if (!handle) return;
  try {
    const saved = parseFloat(localStorage.getItem('linux_kma_split_pct'));
    if (Number.isFinite(saved) && saved >= 22 && saved <= 65) {
      splitEl.style.setProperty('--split-left', `${saved}%`);
    }
  } catch {}

  let dragging = false;
  handle.addEventListener('pointerdown', (e) => {
    dragging = true;
    handle.classList.add('dragging');
    handle.setPointerCapture(e.pointerId);
    document.body.style.cursor = 'col-resize';
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = splitEl.getBoundingClientRect();
    const pct = Math.max(22, Math.min(65, ((e.clientX - rect.left) / rect.width) * 100));
    splitEl.style.setProperty('--split-left', `${pct.toFixed(1)}%`);
    try { localStorage.setItem('linux_kma_split_pct', pct.toFixed(1)); } catch {}
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    handle.classList.remove('dragging');
    document.body.style.cursor = '';
  };
  handle.addEventListener('pointerup', endDrag);
  handle.addEventListener('pointercancel', endDrag);
  handle.addEventListener('dblclick', () => {
    splitEl.style.setProperty('--split-left', '42%');
    try { localStorage.removeItem('linux_kma_split_pct'); } catch {}
  });
}

// === VIEW 1: HOME ===
function renderHome(main) {
  main.classList.remove('wide');
  const labsDone = LABS.filter(l => state.labPassed[l.id]).length;
  const examsDone = EXAMS.filter(e => state.examDone[e.id]).length;
  const weakQa = getAllQa().filter(q => state.qaStatus[q.id] === 'review');
  const quizCorrect = QUIZ_QUESTIONS.filter(q => state.quizAnswers[q.id] === q.ans).length;

  main.innerHTML = `
    <div class="page-head">
      <h1>Ôn thi Linux &amp; PMMNM</h1>
      <div class="page-meta">
        <a href="#/exams" class="btn btn-sm btn-primary">Thi thử 8 đề</a>
        <button class="btn btn-sm btn-ghost" id="btnResetAll">Đặt lại</button>
      </div>
    </div>

    <div class="metric-strip">
      <div class="metric-cell"><div class="metric-val">${labsDone}/${LABS.length}</div><div class="metric-label">Lab Terminal</div></div>
      <div class="metric-cell"><div class="metric-val">${examsDone}/8</div><div class="metric-label">Đề K16</div></div>
      <div class="metric-cell"><div class="metric-val">${quizCorrect}/${QUIZ_QUESTIONS.length}</div><div class="metric-label">Trắc nghiệm</div></div>
      <div class="metric-cell"><div class="metric-val">${weakQa.length}</div><div class="metric-label">Câu cần ôn</div></div>
    </div>

    <div class="grid-3" style="margin-bottom:22px">
      ${DAYS.map(d => {
        const pLab = d.labIds.filter(id => state.labPassed[id]).length;
        const badgeCls = d.loadColor === 'red' ? 'badge-red' : d.loadColor === 'green' ? 'badge-green' : 'badge-amber';
        return `
          <div class="day-card">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:12.5px;color:var(--text-secondary);font-weight:500">${d.shortTitle} · ${d.duration}</span>
                <span class="badge ${badgeCls}">${d.load}</span>
              </div>
              <div class="day-card-title">${d.title}</div>
            </div>
            <div class="day-card-links">
              <a href="#/day/${d.id}/theory">Lý thuyết</a>
              <a href="#/day/${d.id}/practice">Trắc nghiệm</a>
              <a href="#/day/${d.id}/qa">Vấn đáp</a>
              <a class="primary-link" href="#/day/${d.id}/lab">Lab ${pLab}/${d.labIds.length}</a>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    ${weakQa.length ? `
      <div class="card" style="margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <h2 style="margin:0">Cần ôn lại (${weakQa.length})</h2>
          <a href="#/quiz" class="btn btn-sm btn-subtle">Mở danh sách</a>
        </div>
        <ul class="clean-list">
          ${weakQa.slice(0, 5).map(q => `<li><a href="#/day/${q.day}/qa" style="color:var(--accent);font-weight:500">${q.dayTitle}:</a> ${esc(q.q)}</li>`).join('')}
        </ul>
      </div>
    ` : ''}

    <div class="card">
      <h2>Tần suất xuất hiện trong 8 đề cuối kỳ</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Dạng bài</th><th>Đề số</th><th>Tần suất</th><th>Ngày</th></tr></thead>
          <tbody>
            ${EXAM_FREQUENCIES.map(f => `
              <tr>
                <td>${esc(f.topic)}</td>
                <td style="color:var(--text-secondary)">${esc(f.exams)}</td>
                <td><strong>${esc(f.freq)}</strong></td>
                <td><a href="#/day/${f.day}/theory" style="color:var(--accent)">Ngày ${f.day}</a></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  $('#btnResetAll')?.addEventListener('click', () => {
    if (confirm('Xóa toàn bộ tiến độ ôn tập đã lưu?')) {
      state = resetState();
      applyTheme();
      applySidebarState();
      updateProgressUI();
      render();
      toast('Đã đặt lại tiến độ');
    }
  });
}

// === VIEW 2: DAY LEARNING FLOW ===
function renderDay(main, dayId, tab) {
  const day = DAYS.find(d => d.id === dayId);
  if (!day) return;
  main.classList.toggle('wide', tab === 'lab');

  const badgeCls = day.loadColor === 'red' ? 'badge-red' : day.loadColor === 'green' ? 'badge-green' : 'badge-amber';
  const dayLabs = day.labIds.map(id => LABS.find(l => l.id === id)).filter(Boolean);
  const dayQuiz = QUIZ_QUESTIONS.filter(q => q.day === dayId);
  const dayQuizRight = dayQuiz.filter(q => state.quizAnswers[q.id] === q.ans).length;

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>${day.shortTitle} — ${day.title}</h1>
        <div class="page-sub" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
          <span class="badge ${badgeCls}">${day.load}</span>
          <span>${day.duration}</span>
        </div>
      </div>
      <div class="page-meta">
        ${dayId > 1 ? `<a class="btn btn-sm btn-subtle" href="#/day/${dayId - 1}/theory">Ngày ${dayId - 1}</a>` : ''}
        ${dayId < 6 ? `<a class="btn btn-sm btn-subtle" href="#/day/${dayId + 1}/theory">Ngày ${dayId + 1}</a>` : ''}
      </div>
    </div>

    <div class="segmented" role="tablist">
      <button class="seg-btn ${tab === 'theory' ? 'active' : ''}" data-tab="theory">Lý thuyết</button>
      <button class="seg-btn ${tab === 'practice' ? 'active' : ''}" data-tab="practice">Flashcards &amp; Trắc nghiệm (${dayQuizRight}/${dayQuiz.length})</button>
      <button class="seg-btn ${tab === 'qa' ? 'active' : ''}" data-tab="qa">Vấn đáp (${day.qa.length})</button>
      <button class="seg-btn ${tab === 'lab' ? 'active' : ''}" data-tab="lab">Thực hành (${dayLabs.filter(l => state.labPassed[l.id]).length}/${dayLabs.length})</button>
      <button class="seg-btn ${tab === 'checklist' ? 'active' : ''}" data-tab="checklist">Checklist</button>
    </div>

    <div id="dayTabBody"></div>
  `;

  $$('.seg-btn', main).forEach(b => b.addEventListener('click', () => {
    location.hash = `#/day/${dayId}/${b.dataset.tab}`;
  }));

  const body = $('#dayTabBody', main);

  if (tab === 'theory') {
    body.innerHTML = `
      ${day.theoryHtml}
      <div style="margin-top:20px;display:flex;justify-content:flex-end">
        <a class="btn btn-primary" href="#/day/${dayId}/practice">Flashcards &amp; Trắc nghiệm (${dayQuiz.length} câu)</a>
      </div>
    `;
  }

  else if (tab === 'practice') {
    let qFilter = 'all';
    let shuffledOrder = null;

    const renderPractice = () => {
      const baseList = shuffledOrder
        ? shuffledOrder.map(id => dayQuiz.find(q => q.id === id)).filter(Boolean)
        : dayQuiz;
      const list = baseList.filter(q => {
        if (qFilter === 'unanswered') return state.quizAnswers[q.id] === undefined;
        if (qFilter === 'wrong') return state.quizAnswers[q.id] !== undefined && state.quizAnswers[q.id] !== q.ans;
        return true;
      });
      const right = dayQuiz.filter(q => state.quizAnswers[q.id] === q.ans).length;
      const wrong = dayQuiz.filter(q => state.quizAnswers[q.id] !== undefined && state.quizAnswers[q.id] !== q.ans).length;

      body.innerHTML = `
        <div class="card" style="margin-bottom:16px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <h2 style="margin:0">Flashcards (${day.flashcards.length})</h2>
            <button class="btn btn-sm btn-subtle" id="flipAllCards">Lật tất cả</button>
          </div>
          <div class="flash-grid">
            ${day.flashcards.map((fc, i) => `
              <div class="flashcard" data-fc="${i}">
                <div class="flashcard-inner">
                  <div class="flash-face flash-front">
                    <div>
                      <div class="flash-side">Câu hỏi</div>
                      <div class="flash-txt">${esc(fc.front)}</div>
                    </div>
                    <small>Chạm để lật</small>
                  </div>
                  <div class="flash-face flash-back">
                    <div>
                      <div class="flash-side">Đáp án</div>
                      <div class="flash-txt">${esc(fc.back)}</div>
                    </div>
                    <small>Chạm để quay lại</small>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin:20px 0 12px">
          <h2 style="margin:0;font-size:17px;font-weight:600">Trắc nghiệm ${day.shortTitle} (${dayQuiz.length} câu)</h2>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="btn btn-sm btn-subtle" id="btnShuffleDayQuiz">Xáo trộn</button>
            <button class="btn btn-sm btn-subtle" id="btnResetDayQuiz">Làm lại</button>
          </div>
        </div>

        <div class="pills" style="justify-content:space-between">
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button class="pill ${qFilter === 'all' ? 'active' : ''}" data-qf="all">Tất cả (${dayQuiz.length})</button>
            <button class="pill ${qFilter === 'unanswered' ? 'active' : ''}" data-qf="unanswered">Chưa làm (${dayQuiz.length - right - wrong})</button>
            <button class="pill ${qFilter === 'wrong' ? 'active' : ''}" data-qf="wrong">Làm sai (${wrong})</button>
          </div>
          <div id="dayQuizScore" style="display:flex;gap:12px;font-size:13px;color:var(--text-secondary)">
            <span style="color:var(--green)"><strong>${right}</strong> Đúng</span>
            <span style="color:var(--red)"><strong>${wrong}</strong> Sai</span>
            <span><strong>${dayQuiz.length - right - wrong}</strong> Chưa làm</span>
          </div>
        </div>

        <div id="dayQuizList">
          ${list.length ? list.map((q, idx) => {
            const picked = state.quizAnswers[q.id];
            const answered = picked !== undefined;
            return `
              <div class="card" data-qid="${q.id}">
                <div style="margin-bottom:8px;font-weight:600">Câu ${idx + 1}. ${esc(q.q)}</div>
                ${q.opts.map((opt, oi) => {
                  let cls = '';
                  if (answered) {
                    if (oi === q.ans) cls = 'correct';
                    else if (oi === picked) cls = 'wrong';
                  }
                  return `<button class="quiz-opt ${cls}" data-opt="${oi}" ${answered ? 'disabled' : ''}>${String.fromCharCode(65 + oi)}. ${esc(opt)}</button>`;
                }).join('')}
                ${answered ? `<div class="note" style="margin-top:10px">${esc(q.exp)}</div>` : ''}
              </div>
            `;
          }).join('') : '<div class="card" style="color:var(--text-secondary)">Không có câu nào trong bộ lọc này.</div>'}
        </div>

        <div style="margin-top:20px;display:flex;justify-content:space-between">
          <a class="btn btn-subtle" href="#/day/${dayId}/theory">Lý thuyết</a>
          <a class="btn btn-primary" href="#/day/${dayId}/qa">Chuyển sang Vấn đáp</a>
        </div>
      `;

      let allFlipped = false;
      $$('.flashcard', body).forEach(el => el.addEventListener('click', () => el.classList.toggle('flipped')));
      $('#flipAllCards', body)?.addEventListener('click', () => {
        allFlipped = !allFlipped;
        $$('.flashcard', body).forEach(el => el.classList.toggle('flipped', allFlipped));
      });

      $$('[data-qf]', body).forEach(p => p.addEventListener('click', () => { qFilter = p.dataset.qf; renderPractice(); }));
      $('#btnShuffleDayQuiz', body).addEventListener('click', () => {
        shuffledOrder = [...dayQuiz].sort(() => Math.random() - 0.5).map(q => q.id);
        renderPractice();
      });
      $('#btnResetDayQuiz', body).addEventListener('click', () => {
        for (const q of dayQuiz) delete state.quizAnswers[q.id];
        saveState(state);
        updateProgressUI();
        const tabBtn = main.querySelector('.seg-btn[data-tab="practice"]');
        if (tabBtn) tabBtn.textContent = `Flashcards & Trắc nghiệm (0/${dayQuiz.length})`;
        renderPractice();
      });

      // Grade in-place without scroll jump
      $$('[data-opt]', body).forEach(btn => btn.addEventListener('click', () => {
        const card = btn.closest('[data-qid]');
        const qid = card.dataset.qid;
        const q = dayQuiz.find(x => x.id === qid);
        const picked = Number(btn.dataset.opt);
        state.quizAnswers[qid] = picked;
        saveState(state);
        updateProgressUI();

        $$('[data-opt]', card).forEach((b, oi) => {
          b.disabled = true;
          if (oi === q.ans) b.classList.add('correct');
          else if (oi === picked) b.classList.add('wrong');
        });
        if (!card.querySelector('.note')) {
          const note = document.createElement('div');
          note.className = 'note';
          note.style.marginTop = '10px';
          note.textContent = q.exp;
          card.appendChild(note);
        }

        const rNow = dayQuiz.filter(x => state.quizAnswers[x.id] === x.ans).length;
        const wNow = dayQuiz.filter(x => state.quizAnswers[x.id] !== undefined && state.quizAnswers[x.id] !== x.ans).length;
        const leftNow = dayQuiz.length - rNow - wNow;
        const tabBtn = main.querySelector('.seg-btn[data-tab="practice"]');
        if (tabBtn) tabBtn.textContent = `Flashcards & Trắc nghiệm (${rNow}/${dayQuiz.length})`;
        const scoreEl = $('#dayQuizScore', body);
        if (scoreEl) {
          scoreEl.innerHTML = `<span style="color:var(--green)"><strong>${rNow}</strong> Đúng</span><span style="color:var(--red)"><strong>${wNow}</strong> Sai</span><span><strong>${leftNow}</strong> Chưa làm</span>`;
        }
        const unBtn = body.querySelector('[data-qf="unanswered"]');
        const wrBtn = body.querySelector('[data-qf="wrong"]');
        if (unBtn) unBtn.textContent = `Chưa làm (${leftNow})`;
        if (wrBtn) wrBtn.textContent = `Làm sai (${wNow})`;
      }));
    };

    renderPractice();
  }

  else if (tab === 'qa') {
    body.innerHTML = `
      <div style="display:flex;justify-content:flex-end;margin-bottom:10px">
        <button class="btn btn-sm btn-subtle" id="toggleAllQa">Mở / Đóng tất cả</button>
      </div>
      ${day.qa.map((item, idx) => {
        const st = state.qaStatus[item.id];
        const stBadge = st === 'ok'
          ? '<span class="badge badge-green">Vững</span>'
          : st === 'review'
            ? '<span class="badge badge-red">Cần ôn</span>'
            : '';
        return `
          <div class="qa-card" data-qa="${item.id}">
            <div class="qa-q">
              <span>${idx + 1}. ${esc(item.q)}</span>
              ${stBadge}
            </div>
            <div class="qa-a hidden">
              <div>${esc(item.a)}</div>
              <div class="qa-actions">
                <button class="btn btn-sm ${st === 'ok' ? 'btn-success' : 'btn-subtle'}" data-rate="ok">Đã vững</button>
                <button class="btn btn-sm ${st === 'review' ? 'btn-danger' : 'btn-subtle'}" data-rate="review">Cần ôn lại</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
      <div style="margin-top:20px;display:flex;justify-content:space-between">
        <a class="btn btn-subtle" href="#/day/${dayId}/practice">Flashcards &amp; Trắc nghiệm</a>
        <a class="btn btn-primary" href="#/day/${dayId}/lab">Thực hành Terminal</a>
      </div>
    `;

    $$('.qa-q', body).forEach(q => q.addEventListener('click', () => {
      q.nextElementSibling.classList.toggle('hidden');
    }));
    let openAll = false;
    $('#toggleAllQa', body)?.addEventListener('click', () => {
      openAll = !openAll;
      $$('.qa-a', body).forEach(a => a.classList.toggle('hidden', !openAll));
    });
    $$('[data-rate]', body).forEach(btn => btn.addEventListener('click', () => {
      const id = btn.closest('.qa-card').dataset.qa;
      state.qaStatus[id] = btn.dataset.rate;
      saveState(state);
      updateProgressUI();
      renderDay(main, dayId, 'qa');
    }));
  }

  else if (tab === 'lab') {
    let selectedLabId = dayLabs[0]?.id;
    body.innerHTML = `
      <div class="split-lab" id="daySplit">
        <div class="lab-panel" id="labListPane"></div>
        <div class="split-resizer" title="Kéo để chỉnh độ rộng (nhấp đúp để đặt lại)"></div>
        <div class="terminal-sticky" id="dayTerminalMount"></div>
      </div>
    `;

    const daySplit = $('#daySplit', body);
    initSplitResizer(daySplit);
    activeTerminal = new TerminalWidget($('#dayTerminalMount', body), {
      onToggleExpand: (exp) => daySplit.classList.toggle('term-expanded', exp),
    });

    const renderLabs = (verifyMap = {}) => {
      const pane = $('#labListPane', body);
      pane.innerHTML = dayLabs.map(lab => {
        const isSel = lab.id === selectedLabId;
        const passed = Boolean(state.labPassed[lab.id]);
        const checks = verifyMap[lab.id];
        return `
          <div class="lab-card ${isSel ? 'active' : ''} ${passed ? 'passed' : ''}" data-lab="${lab.id}">
            <div class="lab-head">
              <div>
                <strong style="font-size:14px">${esc(lab.title)}</strong>
                <div style="margin-top:4px;display:flex;gap:6px;align-items:center">
                  <span class="badge badge-muted">${esc(lab.examTag)}</span>
                  ${passed ? '<span class="badge badge-green">PASS</span>' : ''}
                </div>
              </div>
              <span style="color:var(--text-secondary);font-size:11px">${isSel ? '▼' : '▶'}</span>
            </div>
            ${isSel ? `
              <ol class="lab-steps">${lab.steps.map(s => `<li>${s}</li>`).join('')}</ol>
              <div class="note hidden" data-hint="${lab.id}">${esc(lab.hint)}</div>
              <pre class="hidden" data-sol="${lab.id}"><code>${esc(lab.sampleScript)}</code></pre>
              <div class="lab-footer">
                <button class="btn btn-sm btn-primary" data-act="verify">Chấm bài</button>
                <button class="btn btn-sm btn-subtle" data-act="hint">Gợi ý</button>
                <button class="btn btn-sm btn-subtle" data-act="solution">Lời giải</button>
                <button class="btn btn-sm btn-subtle" data-act="to-editor">Script</button>
                <button class="btn btn-sm btn-subtle" data-act="run-demo">Chạy mẫu</button>
              </div>
              ${checks ? `
                <div class="verify-list">
                  ${checks.map(c => `<div class="verify-row ${c.ok ? 'verify-ok' : 'verify-fail'}"><span>${c.ok ? '✓' : '✕'}</span><span>${esc(c.label)}</span></div>`).join('')}
                </div>
              ` : ''}
            ` : ''}
          </div>
        `;
      }).join('');

      $$('.lab-head', pane).forEach(h => h.addEventListener('click', () => {
        const id = h.closest('.lab-card').dataset.lab;
        if (id !== selectedLabId) {
          selectedLabId = id;
          activeTerminal.resetVM();
          renderLabs();
        }
      }));

      const card = pane.querySelector(`.lab-card[data-lab="${selectedLabId}"]`);
      const lab = dayLabs.find(l => l.id === selectedLabId);
      if (card && lab) {
        const syncLabProgress = () => {
          state.labPassed[lab.id] = true;
          saveState(state);
          updateProgressUI();
          renderSidebar(parseRoute());
          const labTabBtn = main.querySelector('.seg-btn[data-tab="lab"]');
          if (labTabBtn) labTabBtn.textContent = `Thực hành (${dayLabs.filter(l => state.labPassed[l.id]).length}/${dayLabs.length})`;
        };
        card.querySelector('[data-act="hint"]')?.addEventListener('click', () => {
          card.querySelector(`[data-hint="${lab.id}"]`).classList.toggle('hidden');
        });
        card.querySelector('[data-act="solution"]')?.addEventListener('click', () => {
          card.querySelector(`[data-sol="${lab.id}"]`).classList.toggle('hidden');
        });
        card.querySelector('[data-act="to-editor"]')?.addEventListener('click', () => {
          activeTerminal.loadScriptIntoEditor(lab.scriptName, lab.sampleScript);
          toast(`Đã nạp ${lab.scriptName}`);
        });
        card.querySelector('[data-act="run-demo"]')?.addEventListener('click', () => {
          activeTerminal.resetVM();
          activeTerminal.runCommands(lab.sampleScript);
          const checks = lab.verify(activeTerminal.vm);
          if (checks.every(c => c.ok)) syncLabProgress();
          renderLabs({ [lab.id]: checks });
        });
        card.querySelector('[data-act="verify"]')?.addEventListener('click', () => {
          const checks = lab.verify(activeTerminal.vm);
          if (checks.every(c => c.ok)) {
            syncLabProgress();
            toast(`PASS ${lab.title}`);
          } else {
            toast('Chưa đạt đủ tiêu chí');
          }
          renderLabs({ [lab.id]: checks });
        });
      }
    };

    renderLabs();
  }

  else if (tab === 'checklist') {
    body.innerHTML = `
      <div class="card" style="padding:8px 14px">
        ${day.checklist.map((txt, i) => {
          const key = `day${dayId}-${i}`;
          const done = Boolean(state.checklist[key]);
          return `
            <label class="check-item ${done ? 'done' : ''}">
              <input type="checkbox" data-ck="${key}" ${done ? 'checked' : ''} />
              <span>${esc(txt)}</span>
            </label>
          `;
        }).join('')}
      </div>
      <div style="margin-top:20px;display:flex;justify-content:space-between">
        <a class="btn btn-subtle" href="#/day/${dayId}/lab">Terminal Lab</a>
        ${dayId < 6 ? `<a class="btn btn-primary" href="#/day/${dayId + 1}/theory">Sang Ngày ${dayId + 1}</a>` : `<a class="btn btn-primary" href="#/exams">Thi thử 8 đề</a>`}
      </div>
    `;

    $$('[data-ck]', body).forEach(cb => cb.addEventListener('change', () => {
      state.checklist[cb.dataset.ck] = cb.checked;
      saveState(state);
      cb.closest('.check-item').classList.toggle('done', cb.checked);
      updateProgressUI();
    }));
  }
}

// === VIEW 3: STANDALONE TERMINAL ===
function renderTerminalPage(main) {
  main.classList.add('wide');
  main.innerHTML = `
    <div class="page-head">
      <h1>Terminal Ubuntu Live</h1>
      <div class="page-meta">
        <select id="demoSelect" class="btn btn-sm btn-subtle" style="max-width:340px">
          <option value="">Chọn kịch bản mẫu (${LABS.length} Lab)</option>
          ${LABS.map(l => `<option value="${l.id}">${esc(l.title)}</option>`).join('')}
        </select>
        <button class="btn btn-sm btn-primary" id="btnRunDemo">Chạy mẫu</button>
      </div>
    </div>
    <div id="fullTermMount"></div>
  `;

  activeTerminal = new TerminalWidget($('#fullTermMount', main), { tall: true });
  if (pendingTerminalCmd) {
    const cmd = pendingTerminalCmd;
    pendingTerminalCmd = null;
    activeTerminal.execUserLine(cmd);
  }

  $('#btnRunDemo', main).addEventListener('click', () => {
    const lab = LABS.find(l => l.id === $('#demoSelect', main).value);
    if (!lab) return;
    activeTerminal.resetVM();
    activeTerminal.runCommands(lab.sampleScript);
    toast(`Đã chạy ${lab.examTag}`);
  });
}

// === VIEW 4: 8 EXAMS ===
function renderExams(main, selectedId = 1) {
  main.classList.add('wide');
  const exam = EXAMS.find(e => e.id === selectedId) || EXAMS[0];
  const linkedLabs = exam.labIds.map(id => LABS.find(l => l.id === id)).filter(Boolean);
  let seconds = exam.durationMin * 60;
  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>Kho 8 đề cuối kỳ K16</h1>
        <div class="page-sub">${exam.title} · ${exam.durationMin} phút · ${exam.tags.join(' · ')}</div>
      </div>
      <div class="page-meta">
        <span class="badge badge-muted" id="examClock" style="font-size:13px;font-family:var(--font-mono)">${fmtTime(seconds)}</span>
        <button class="btn btn-sm btn-primary" id="btnStartTimer">Bấm giờ 40p</button>
        <button class="btn btn-sm btn-subtle" id="btnResetTimer">Đặt lại</button>
        <button class="btn btn-sm btn-subtle" id="btnViewImg">Ảnh gốc</button>
        <button class="btn btn-sm ${state.examDone[exam.id] ? 'btn-success' : 'btn-subtle'}" id="btnMarkExam">${state.examDone[exam.id] ? '✓ Đã ôn' : 'Đánh dấu ôn'}</button>
      </div>
    </div>

    <div class="pills">
      ${EXAMS.map(e => `
        <button class="pill ${e.id === exam.id ? 'active' : ''}" data-ex="${e.id}">
          ${e.title}${state.examDone[e.id] ? ' ✓' : ''}
        </button>
      `).join('')}
    </div>

    <div class="split-lab" id="examSplit">
      <div class="lab-panel">
        <div class="card">
          <h3>Câu 1</h3>
          <p style="margin:4px 0">${esc(exam.q1)}</p>
          <details><summary style="cursor:pointer;color:var(--accent);font-size:13px">Đáp án</summary><div class="note">${esc(exam.a1)}</div></details>

          <h3>Câu 2</h3>
          <p style="margin:4px 0">${esc(exam.q2)}</p>
          <details><summary style="cursor:pointer;color:var(--accent);font-size:13px">Đáp án</summary><div class="note">${esc(exam.a2)}</div></details>

          <h3>Câu 3 (Script)</h3>
          <p style="margin:4px 0">${esc(exam.q3)}</p>
          ${linkedLabs[0] ? `
            <div style="display:flex;gap:6px;margin:8px 0">
              <button class="btn btn-sm btn-primary" data-verify-ex="0">Chấm Câu 3</button>
              <button class="btn btn-sm btn-subtle" data-sol-ex="0">Nạp lời giải</button>
            </div>
            <div id="exVerify0"></div>
          ` : ''}

          <h3>Câu 4 (Script)</h3>
          <p style="margin:4px 0">${esc(exam.q4)}</p>
          ${linkedLabs[1] ? `
            <div style="display:flex;gap:6px;margin:8px 0">
              <button class="btn btn-sm btn-primary" data-verify-ex="1">Chấm Câu 4</button>
              <button class="btn btn-sm btn-subtle" data-sol-ex="1">Nạp lời giải</button>
            </div>
            <div id="exVerify1"></div>
          ` : ''}

          <div class="note note-warn" style="margin-top:14px">
            <strong>Lưu ý ${exam.title}</strong>
            <ul class="clean-list" style="margin-bottom:0">${exam.pitfalls.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>

      <div class="split-resizer" title="Kéo để chỉnh độ rộng (nhấp đúp để đặt lại)"></div>
      <div class="terminal-sticky" id="examTermMount"></div>
    </div>
  `;

  const examSplit = $('#examSplit', main);
  initSplitResizer(examSplit);
  activeTerminal = new TerminalWidget($('#examTermMount', main), {
    onToggleExpand: (exp) => examSplit.classList.toggle('term-expanded', exp),
  });

  $$('[data-ex]', main).forEach(p => p.addEventListener('click', () => {
    location.hash = `#/exam/${p.dataset.ex}`;
  }));

  $('#btnStartTimer', main).addEventListener('click', () => {
    if (examTimerHandle) {
      clearInterval(examTimerHandle);
      examTimerHandle = null;
      $('#btnStartTimer', main).textContent = 'Tiếp tục';
      return;
    }
    $('#btnStartTimer', main).textContent = 'Tạm dừng';
    examTimerHandle = setInterval(() => {
      seconds = Math.max(0, seconds - 1);
      const cl = $('#examClock', main);
      if (cl) cl.textContent = fmtTime(seconds);
      if (seconds === 0) { clearInterval(examTimerHandle); examTimerHandle = null; toast('Hết 40 phút'); }
    }, 1000);
  });

  $('#btnResetTimer', main).addEventListener('click', () => {
    if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
    seconds = exam.durationMin * 60;
    $('#examClock', main).textContent = fmtTime(seconds);
    $('#btnStartTimer', main).textContent = 'Bấm giờ 40p';
  });

  $('#btnViewImg', main).addEventListener('click', () => {
    $('#modalTitle').textContent = `${exam.title} — Ảnh đề gốc`;
    $('#modalImg').src = exam.image;
    $('#imageModal').classList.remove('hidden');
  });

  $('#btnMarkExam', main).addEventListener('click', () => {
    state.examDone[exam.id] = !state.examDone[exam.id];
    saveState(state);
    updateProgressUI();
    renderExams(main, exam.id);
  });

  $$('[data-verify-ex]', main).forEach(btn => btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.verifyEx);
    const lab = linkedLabs[idx];
    const checks = lab.verify(activeTerminal.vm);
    if (checks.every(c => c.ok)) { state.labPassed[lab.id] = true; saveState(state); updateProgressUI(); toast(`PASS ${lab.examTag}`); }
    $(`#exVerify${idx}`, main).innerHTML = `<div class="verify-list">${checks.map(c => `<div class="verify-row ${c.ok ? 'verify-ok' : 'verify-fail'}"><span>${c.ok ? '✓' : '✕'}</span><span>${esc(c.label)}</span></div>`).join('')}</div>`;
  }));

  $$('[data-sol-ex]', main).forEach(btn => btn.addEventListener('click', () => {
    const lab = linkedLabs[Number(btn.dataset.solEx)];
    activeTerminal.loadScriptIntoEditor(lab.scriptName, lab.sampleScript);
    toast(`Đã nạp ${lab.scriptName}`);
  }));
}

// === VIEW 5: FHS ===
function renderFhs(main) {
  main.classList.remove('wide');
  let filter = 'all';
  const draw = () => {
    const list = FHS_DIRS.filter(d => filter === 'all' ? true : filter === 'hot' ? d.hot : !d.hot);
    main.innerHTML = `
      <div class="page-head">
        <h1>Cây thư mục FHS</h1>
        <button class="btn btn-sm btn-primary" id="btnFhsTerm">Chạy ls -l /</button>
      </div>

      <div class="card" style="margin-bottom:14px">
        <h2>Đường dẫn tương đối (./ · ../ · ~/)</h2>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
          <label style="font-size:13px;color:var(--text-secondary)">User <input id="pathUser" value="httt" class="btn btn-sm" style="width:90px;margin-left:4px" /></label>
          <label style="font-size:13px;color:var(--text-secondary)">pwd <input id="pathCwd" value="/home/httt/docs" class="btn btn-sm" style="width:200px;margin-left:4px" /></label>
        </div>
        <div id="pathOut" style="font-family:var(--font-mono);font-size:13px"></div>
      </div>

      <div class="pills">
        <button class="pill ${filter === 'all' ? 'active' : ''}" data-f="all">Tất cả (${FHS_DIRS.length})</button>
        <button class="pill ${filter === 'hot' ? 'active' : ''}" data-f="hot">Thi trực tiếp (${FHS_DIRS.filter(d => d.hot).length})</button>
        <button class="pill ${filter === 'more' ? 'active' : ''}" data-f="more">Đề cương (${FHS_DIRS.filter(d => !d.hot).length})</button>
      </div>

      <div class="card" style="padding:4px 12px">
        <div class="table-wrap">
          <table>
            <thead><tr><th>Thư mục</th><th>Chức năng</th><th>Ví dụ</th><th>Đề</th></tr></thead>
            <tbody>
              ${list.map(d => `
                <tr>
                  <td style="white-space:nowrap"><code>${esc(d.path)}</code> ${d.hot ? '<span class="badge badge-red">Nóng</span>' : ''}</td>
                  <td>${esc(d.desc)}</td>
                  <td><code>${esc(d.files)}</code></td>
                  <td style="color:var(--text-secondary);white-space:nowrap">${esc(d.exam)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    const calcPath = () => {
      const u = $('#pathUser', main).value.trim() || 'httt';
      const cwd = $('#pathCwd', main).value.trim() || `/home/${u}/docs`;
      const parent = cwd === '/' ? '/' : cwd.replace(/\/+$/, '').split('/').slice(0, -1).join('/') || '/';
      $('#pathOut', main).innerHTML = `<code>./</code> ${esc(cwd)} &nbsp;&nbsp; <code>../</code> ${esc(parent)} &nbsp;&nbsp; <code>~/</code> /home/${esc(u)}`;
    };
    calcPath();
    $('#pathUser', main).addEventListener('input', calcPath);
    $('#pathCwd', main).addEventListener('input', calcPath);

    $$('[data-f]', main).forEach(p => p.addEventListener('click', () => { filter = p.dataset.f; draw(); }));
    $('#btnFhsTerm', main).addEventListener('click', () => {
      pendingTerminalCmd = 'ls -l /';
      location.hash = '#/terminal';
    });
  };
  draw();
}

// === VIEW 6: COMMANDS + CHMOD & UMASK ===
function renderCommands(main) {
  main.classList.remove('wide');
  let group = 'all';
  const draw = () => {
    const groups = group === 'all' ? COMMAND_GROUPS : COMMAND_GROUPS.filter(g => g.id === group);
    main.innerHTML = `
      <div class="page-head"><h1>Tra cứu lệnh &amp; chmod</h1></div>

      <div class="card" style="margin-bottom:16px">
        <h2>Máy tính quyền chmod &amp; umask</h2>
        <div class="chmod-grid">
          ${[['u', 'Owner (u)'], ['g', 'Group (g)'], ['o', 'Other (o)']].map(([k, lbl]) => `
            <div class="chmod-col">
              <strong style="font-size:13px">${lbl}</strong>
              <label><input type="checkbox" data-bit="${k}-4" checked /> r (4)</label>
              <label><input type="checkbox" data-bit="${k}-2" ${k === 'u' ? 'checked' : ''} /> w (2)</label>
              <label><input type="checkbox" data-bit="${k}-1" checked /> x (1)</label>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">
          ${['755', '744', '770', '664', '600', '550'].map(p => `<button class="btn btn-sm btn-subtle" data-preset="${p}">${p}</button>`).join('')}
          <label style="margin-left:8px;font-size:12.5px;color:var(--text-secondary)"><input type="checkbox" id="stickyChk" /> Sticky (+t)</label>
          <span style="margin-left:auto;display:flex;gap:6px">
            <button class="btn btn-sm btn-subtle" data-um="022">umask 022</button>
            <button class="btn btn-sm btn-subtle" data-um="077">umask 077</button>
          </span>
        </div>
        <div id="chmodResult" style="font-family:var(--font-mono);font-size:13px;padding:10px 12px;background:var(--surface-muted);border-radius:10px"></div>
      </div>

      <div class="pills">
        <button class="pill ${group === 'all' ? 'active' : ''}" data-g="all">Tất cả</button>
        ${COMMAND_GROUPS.map(g => `<button class="pill ${group === g.id ? 'active' : ''}" data-g="${g.id}">${esc(g.title)}</button>`).join('')}
      </div>

      ${groups.map(g => `
        <div class="card">
          <h2>${esc(g.title)}</h2>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Lệnh</th><th>Tác dụng</th><th style="width:76px"></th></tr></thead>
              <tbody>
                ${g.items.map(it => `
                  <tr>
                    <td><code>${esc(it.cmd)}</code></td>
                    <td style="color:var(--text-secondary)">${esc(it.desc)}</td>
                    <td><button class="btn btn-sm btn-subtle" data-run="${esc(it.run)}">Thử</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `).join('')}
    `;

    const calcChmod = () => {
      const val = (k) => [4, 2, 1].reduce((s, b) => s + ($(`[data-bit="${k}-${b}"]`, main).checked ? b : 0), 0);
      const u = val('u'), g = val('g'), o = val('o');
      const sticky = $('#stickyChk', main).checked;
      const toStr = (v, isO) => (v & 4 ? 'r' : '-') + (v & 2 ? 'w' : '-') + (isO && sticky ? (v & 1 ? 't' : 'T') : (v & 1 ? 'x' : '-'));
      const oct = (sticky ? '1' : '') + `${u}${g}${o}`;
      const sym = `u=${toStr(u).replace(/-/g, '') || '-'},g=${toStr(g).replace(/-/g, '') || '-'},o=${toStr(o).replace(/-/g, '') || '-'}`;
      $('#chmodResult', main).innerHTML = `<strong>-${toStr(u)}${toStr(g)}${toStr(o, true)}</strong> &nbsp;·&nbsp; <code>chmod ${oct} file</code> &nbsp;·&nbsp; <code>chmod ${sym} file</code>`;
    };
    calcChmod();

    $$('[data-bit], #stickyChk', main).forEach(el => el.addEventListener('change', calcChmod));
    $$('[data-preset]', main).forEach(btn => btn.addEventListener('click', () => {
      const [u, g, o] = btn.dataset.preset.split('').map(Number);
      [['u', u], ['g', g], ['o', o]].forEach(([k, v]) => {
        [4, 2, 1].forEach(b => { $(`[data-bit="${k}-${b}"]`, main).checked = Boolean(v & b); });
      });
      calcChmod();
    }));
    $$('[data-um]', main).forEach(btn => btn.addEventListener('click', () => {
      pendingTerminalCmd = `umask ${btn.dataset.um} && umask`;
      location.hash = '#/terminal';
    }));
    $$('[data-g]', main).forEach(p => p.addEventListener('click', () => { group = p.dataset.g; draw(); }));
    $$('[data-run]', main).forEach(btn => btn.addEventListener('click', () => {
      pendingTerminalCmd = btn.dataset.run;
      location.hash = '#/terminal';
    }));
  };
  draw();
}

// === VIEW 7: QUIZ & WEAK Q&A ===
function renderQuiz(main) {
  main.classList.remove('wide');
  let sub = 'mcq';
  let dayFilter = 'all';
  let statusFilter = 'all';
  let mockIds = null;
  let mockSec = 900;

  const draw = () => {
    const weakQa = getAllQa().filter(q => state.qaStatus[q.id] === 'review');
    let pool = mockIds ? QUIZ_QUESTIONS.filter(q => mockIds.includes(q.id)) : QUIZ_QUESTIONS.slice();
    if (!mockIds) {
      if (dayFilter !== 'all') pool = pool.filter(q => q.day === Number(dayFilter));
      if (statusFilter === 'wrong') pool = pool.filter(q => state.quizAnswers[q.id] !== undefined && state.quizAnswers[q.id] !== q.ans);
      if (statusFilter === 'unanswered') pool = pool.filter(q => state.quizAnswers[q.id] === undefined);
    }

    const correct = pool.filter(q => state.quizAnswers[q.id] === q.ans).length;
    const wrong = pool.filter(q => state.quizAnswers[q.id] !== undefined && state.quizAnswers[q.id] !== q.ans).length;

    main.innerHTML = `
      <div class="page-head">
        <h1>Trắc nghiệm &amp; Ôn câu yếu</h1>
        <div class="page-meta">
          ${mockIds ? `<span class="badge badge-amber" id="quizClock" style="font-family:var(--font-mono)">${String(Math.floor(mockSec / 60)).padStart(2, '0')}:${String(mockSec % 60).padStart(2, '0')}</span>` : ''}
          <button class="btn btn-sm btn-primary" id="btnMock20">${mockIds ? 'Thoát thi thử' : 'Thi thử 20 câu (15p)'}</button>
          <button class="btn btn-sm btn-subtle" id="btnClearQuiz">Làm lại</button>
        </div>
      </div>

      <div class="segmented">
        <button class="seg-btn ${sub === 'mcq' ? 'active' : ''}" data-sub="mcq">Trắc nghiệm (${QUIZ_QUESTIONS.length})</button>
        <button class="seg-btn ${sub === 'weak' ? 'active' : ''}" data-sub="weak">Vấn đáp cần ôn (${weakQa.length})</button>
      </div>

      ${sub === 'weak' ? (
        weakQa.length ? weakQa.map(item => `
          <div class="qa-card">
            <div class="qa-q"><span>${item.dayTitle}: ${esc(item.q)}</span><span class="badge badge-red">Cần ôn</span></div>
            <div class="qa-a">
              <div>${esc(item.a)}</div>
              <div class="qa-actions"><button class="btn btn-sm btn-success" data-mark-ok="${item.id}">Đã vững</button></div>
            </div>
          </div>
        `).join('') : '<div class="card" style="color:var(--text-secondary)">Chưa có câu vấn đáp nào cần ôn lại.</div>'
      ) : `
        ${!mockIds ? `
          <div class="pills">
            <button class="pill ${dayFilter === 'all' ? 'active' : ''}" data-df="all">Tất cả</button>
            ${[1, 2, 3, 4, 5, 6].map(d => `<button class="pill ${dayFilter === String(d) ? 'active' : ''}" data-df="${d}">Ngày ${d}</button>`).join('')}
            <select id="quizStatusSel" class="btn btn-sm btn-subtle" style="margin-left:auto">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Tất cả</option>
              <option value="unanswered" ${statusFilter === 'unanswered' ? 'selected' : ''}>Chưa làm</option>
              <option value="wrong" ${statusFilter === 'wrong' ? 'selected' : ''}>Làm sai</option>
            </select>
          </div>
        ` : ''}

        <div style="margin-bottom:12px;display:flex;gap:14px;font-size:13px;color:var(--text-secondary)">
          <span style="color:var(--green)"><strong>${correct}</strong> Đúng</span>
          <span style="color:var(--red)"><strong>${wrong}</strong> Sai</span>
          <span><strong>${pool.length - correct - wrong}</strong> Chưa làm</span>
        </div>

        ${pool.map((q, idx) => {
          const picked = state.quizAnswers[q.id];
          const answered = picked !== undefined;
          return `
            <div class="card" data-qid="${q.id}">
              <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:8px">
                <strong style="font-weight:600">Câu ${idx + 1}. ${esc(q.q)}</strong>
                <span style="font-size:12px;color:var(--text-secondary);white-space:nowrap">Ngày ${q.day}</span>
              </div>
              ${q.opts.map((opt, oi) => {
                let cls = '';
                if (answered) {
                  if (oi === q.ans) cls = 'correct';
                  else if (oi === picked) cls = 'wrong';
                }
                return `<button class="quiz-opt ${cls}" data-opt="${oi}" ${answered ? 'disabled' : ''}>${String.fromCharCode(65 + oi)}. ${esc(opt)}</button>`;
              }).join('')}
              ${answered ? `<div class="note" style="margin-top:10px">${esc(q.exp)}</div>` : ''}
            </div>
          `;
        }).join('')}
      `}
    `;

    $$('[data-sub]', main).forEach(b => b.addEventListener('click', () => { sub = b.dataset.sub; draw(); }));
    $$('[data-df]', main).forEach(b => b.addEventListener('click', () => { dayFilter = b.dataset.df; draw(); }));
    $('#quizStatusSel', main)?.addEventListener('change', (e) => { statusFilter = e.target.value; draw(); });

    $$('[data-opt]', main).forEach(btn => btn.addEventListener('click', () => {
      state.quizAnswers[btn.closest('[data-qid]').dataset.qid] = Number(btn.dataset.opt);
      saveState(state);
      updateProgressUI();
      draw();
    }));

    $$('[data-mark-ok]', main).forEach(btn => btn.addEventListener('click', () => {
      state.qaStatus[btn.dataset.markOk] = 'ok';
      saveState(state);
      updateProgressUI();
      draw();
    }));

    $('#btnClearQuiz', main).addEventListener('click', () => {
      for (const q of pool) delete state.quizAnswers[q.id];
      saveState(state);
      updateProgressUI();
      draw();
    });

    $('#btnMock20', main).addEventListener('click', () => {
      if (mockIds) {
        mockIds = null;
        if (quizTimerHandle) { clearInterval(quizTimerHandle); quizTimerHandle = null; }
        draw();
        return;
      }
      sub = 'mcq';
      mockIds = [...QUIZ_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 20).map(q => q.id);
      for (const id of mockIds) delete state.quizAnswers[id];
      saveState(state);
      mockSec = 900;
      if (quizTimerHandle) clearInterval(quizTimerHandle);
      quizTimerHandle = setInterval(() => {
        mockSec = Math.max(0, mockSec - 1);
        const el = $('#quizClock', main);
        if (el) el.textContent = `${String(Math.floor(mockSec / 60)).padStart(2, '0')}:${String(mockSec % 60).padStart(2, '0')}`;
        if (mockSec === 0) { clearInterval(quizTimerHandle); quizTimerHandle = null; toast('Hết 15 phút'); }
      }, 1000);
      draw();
    });
  };
  draw();
}

// === GLOBAL SEARCH ===
const SEARCH_INDEX = (() => {
  const idx = [];
  DAYS.forEach(d => {
    idx.push({ title: `${d.shortTitle}: ${d.title}`, type: 'Ngày', href: `#/day/${d.id}/theory`, text: d.examRefs.join(' ') });
    d.qa.forEach(q => idx.push({ title: q.q, type: d.shortTitle, href: `#/day/${d.id}/qa`, text: q.a }));
  });
  LABS.forEach(l => idx.push({ title: l.title, type: l.examTag, href: `#/day/${l.day}/lab`, text: l.sampleScript }));
  EXAMS.forEach(e => idx.push({ title: `${e.title}: ${e.tags.join(', ')}`, type: 'Đề K16', href: `#/exam/${e.id}`, text: `${e.q1} ${e.q2} ${e.q3} ${e.q4}` }));
  FHS_DIRS.forEach(f => idx.push({ title: `${f.path} — ${f.desc}`, type: 'FHS', href: '#/fhs', text: f.files }));
  COMMAND_GROUPS.forEach(g => g.items.forEach(it => idx.push({ title: it.cmd, type: 'Lệnh', href: '#/commands', text: it.desc })));
  return idx;
})();

function initGlobalControls() {
  $('#themeToggle').addEventListener('click', () => {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState(state);
    applyTheme();
  });

  $('#toggleSidebar').addEventListener('click', toggleSidebar);
  $('#closeSidebar').addEventListener('click', toggleSidebar);
  $('#sidebarScrim').addEventListener('click', closeMobileSidebar);

  $('#closeModal').addEventListener('click', () => $('#imageModal').classList.add('hidden'));
  $('#imageModal').addEventListener('click', (e) => {
    if (e.target.id === 'imageModal') $('#imageModal').classList.add('hidden');
  });

  const inp = $('#globalSearch');
  const dd = $('#searchDropdown');
  inp.addEventListener('input', () => {
    const q = inp.value.trim().toLowerCase();
    if (!q) { dd.classList.add('hidden'); return; }
    const hits = SEARCH_INDEX.filter(it => it.title.toLowerCase().includes(q) || it.text.toLowerCase().includes(q)).slice(0, 12);
    dd.innerHTML = hits.length
      ? hits.map(h => `<div class="search-hit" data-href="${h.href}"><span>${esc(h.title.slice(0, 72))}</span><small>${esc(h.type)}</small></div>`).join('')
      : '<div class="search-hit"><span>Không tìm thấy</span></div>';
    dd.classList.remove('hidden');
    $$('.search-hit[data-href]', dd).forEach(el => el.addEventListener('click', () => {
      location.hash = el.dataset.href;
      dd.classList.add('hidden');
      inp.value = '';
    }));
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
      e.preventDefault();
      toggleSidebar();
    } else if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      inp.focus();
    } else if (e.key === 'Escape') {
      dd.classList.add('hidden');
      $('#imageModal').classList.add('hidden');
      closeMobileSidebar();
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box')) dd.classList.add('hidden');
  });
}

function render() {
  stopTimers();
  activeTerminal = null;
  const route = parseRoute();
  renderSidebar(route);
  updateProgressUI();
  const main = $('#appMain');

  if (route.view === 'home') renderHome(main);
  else if (route.view === 'day') renderDay(main, route.dayId, route.tab);
  else if (route.view === 'terminal') renderTerminalPage(main);
  else if (route.view === 'exams') renderExams(main, route.examId || 1);
  else if (route.view === 'fhs') renderFhs(main);
  else if (route.view === 'commands') renderCommands(main);
  else if (route.view === 'quiz') renderQuiz(main);
}

applyTheme();
applySidebarState();
initGlobalControls();
window.addEventListener('hashchange', render);
render();
