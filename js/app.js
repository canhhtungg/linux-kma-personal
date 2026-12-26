// Main SPA Router & Minimalist Knowledge-First Views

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
  setTimeout(() => el.remove(), 2600);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'dark');
  const btn = $('#themeToggle');
  if (btn) btn.textContent = state.theme === 'light' ? '☾' : '☀';
}

function getAllQa() {
  return DAYS.flatMap(d => d.qa.map(q => ({ ...q, day: d.id, dayTitle: d.shortTitle })));
}

function updateProgressUI() {
  const labsDone = LABS.filter(l => state.labPassed[l.id]).length;
  const examsDone = EXAMS.filter(e => state.examDone[e.id]).length;
  const allChecks = DAYS.reduce((s, d) => s + d.checklist.length, 0);
  const doneChecks = Object.values(state.checklist).filter(Boolean).length;
  const reviewCount = Object.values(state.qaStatus).filter(v => v === 'review').length;

  const pct = Math.round(((labsDone + examsDone + doneChecks) / (LABS.length + EXAMS.length + allChecks)) * 100);
  $('#globalProgressPct').textContent = `${pct}%`;
  $('#globalProgressFill').style.width = `${pct}%`;
  $('#globalProgressMeta').textContent = `${labsDone}/${LABS.length} lab · ${examsDone}/${EXAMS.length} đề · ${reviewCount} cần ôn`;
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
        <span style="display:flex;align-items:center;gap:7px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          <span class="dot ${dotCls}"></span>${d.shortTitle}
        </span>
        <span class="nav-pill">${passed}/${d.labIds.length}</span>
      </a>
    `;
  }).join('');

  nav.innerHTML = `
    <a class="nav-item ${route.view === 'home' ? 'active' : ''}" href="#/"><span>Tổng quan</span></a>
    <div class="nav-group-label">Lộ trình 6 Ngày</div>
    ${dayLinks}
    <div class="nav-group-label">Thực hành &amp; Đề thi</div>
    <a class="nav-item ${route.view === 'terminal' ? 'active' : ''}" href="#/terminal"><span>Terminal Ubuntu</span><span class="nav-pill">${LABS.length}</span></a>
    <a class="nav-item ${route.view === 'exams' ? 'active' : ''}" href="#/exams"><span>Kho 8 Đề K16</span><span class="nav-pill">8</span></a>
    <a class="nav-item ${route.view === 'fhs' ? 'active' : ''}" href="#/fhs"><span>Cây thư mục FHS</span><span class="nav-pill">${FHS_DIRS.length}</span></a>
    <a class="nav-item ${route.view === 'commands' ? 'active' : ''}" href="#/commands"><span>Lệnh &amp; chmod</span></a>
    <a class="nav-item ${route.view === 'quiz' ? 'active' : ''}" href="#/quiz"><span>Trắc nghiệm &amp; Ôn yếu</span><span class="nav-pill">${reviewCount || QUIZ_QUESTIONS.length}</span></a>
  `;

  $$('.nav-item', nav).forEach(a => a.addEventListener('click', () => $('#sidebar').classList.remove('open')));
}

function parseRoute() {
  const hash = (location.hash || '#/').replace(/^#/, '');
  const parts = hash.split('/').filter(Boolean);
  if (!parts.length) return { view: 'home' };
  if (parts[0] === 'day') {
    const dayId = Math.max(1, Math.min(6, parseInt(parts[1], 10) || 1));
    const tab = ['theory', 'qa', 'lab', 'checklist'].includes(parts[2]) ? parts[2] : 'theory';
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

// === VIEW 1: HOME ===
function renderHome(main) {
  const labsDone = LABS.filter(l => state.labPassed[l.id]).length;
  const examsDone = EXAMS.filter(e => state.examDone[e.id]).length;
  const weakQa = getAllQa().filter(q => state.qaStatus[q.id] === 'review');
  const quizCorrect = QUIZ_QUESTIONS.filter(q => state.quizAnswers[q.id] === q.ans).length;

  const examDate = new Date('2026-12-31T00:00:00');
  const today = new Date();
  const daysLeft = Math.max(0, Math.ceil((examDate - today) / 86400000));

  main.innerHTML = `
    <div class="page-head">
      <h1>Ôn thi Linux &amp; PMMNM — Lộ trình 6 Ngày</h1>
      <div class="page-meta">
        <span class="badge badge-blue">Thi: 31/12/2026 (còn ${daysLeft} ngày)</span>
        <button class="btn btn-sm btn-ghost" id="btnResetAll">Đặt lại tiến độ</button>
      </div>
    </div>

    <div class="grid-4" style="margin-bottom:14px">
      <div class="kpi"><div class="kpi-val">${labsDone}/${LABS.length}</div><div class="kpi-label">Lab Terminal đã pass</div></div>
      <div class="kpi"><div class="kpi-val">${examsDone}/8</div><div class="kpi-label">Đề K16 đã ôn</div></div>
      <div class="kpi"><div class="kpi-val">${quizCorrect}/${QUIZ_QUESTIONS.length}</div><div class="kpi-label">Trắc nghiệm đúng</div></div>
      <div class="kpi"><div class="kpi-val">${weakQa.length}</div><div class="kpi-label">Câu vấn đáp cần ôn</div></div>
    </div>

    <div class="grid-3" style="margin-bottom:14px">
      ${DAYS.map(d => {
        const pLab = d.labIds.filter(id => state.labPassed[id]).length;
        const badgeCls = d.loadColor === 'red' ? 'badge-red' : d.loadColor === 'green' ? 'badge-green' : 'badge-amber';
        return `
          <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                <strong>${d.shortTitle}</strong>
                <span class="badge ${badgeCls}">${d.load} · ${d.duration}</span>
              </div>
              <div style="font-weight:600;margin-bottom:6px">${d.title}</div>
              <div style="font-size:12px;color:var(--text-muted)">${d.examRefs.join(' · ')}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;padding-top:4px;border-top:1px solid var(--border)">
              <a class="btn btn-sm" href="#/day/${d.id}/theory">Lý thuyết</a>
              <a class="btn btn-sm" href="#/day/${d.id}/qa">Vấn đáp (${d.qa.length})</a>
              <a class="btn btn-sm btn-primary" href="#/day/${d.id}/lab">Lab (${pLab}/${d.labIds.length})</a>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    ${weakQa.length ? `
      <div class="card" style="margin-bottom:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <h2 style="margin:0">Câu vấn đáp cần ôn lại (${weakQa.length})</h2>
          <a href="#/quiz" class="btn btn-sm">Ôn tập trung →</a>
        </div>
        <ul class="clean-list">
          ${weakQa.slice(0, 5).map(q => `<li><a href="#/day/${q.day}/qa" style="color:var(--accent)">[${q.dayTitle}]</a> ${esc(q.q)}</li>`).join('')}
        </ul>
      </div>
    ` : ''}

    <div class="card">
      <h2>Tần suất xuất hiện trong 8 đề cuối kỳ (đã đối chiếu ảnh gốc)</h2>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Dạng bài</th><th>Đề số</th><th>Tần suất</th><th>Ngày học</th></tr></thead>
          <tbody>
            ${EXAM_FREQUENCIES.map(f => `
              <tr>
                <td>${esc(f.topic)}</td>
                <td>${esc(f.exams)}</td>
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
    if (confirm('Xóa toàn bộ tiến độ ôn tập đã lưu trên trình duyệt?')) {
      state = resetState();
      applyTheme();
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
  const badgeCls = day.loadColor === 'red' ? 'badge-red' : day.loadColor === 'green' ? 'badge-green' : 'badge-amber';
  const dayLabs = day.labIds.map(id => LABS.find(l => l.id === id)).filter(Boolean);

  main.innerHTML = `
    <div class="page-head">
      <div>
        <h1>${day.shortTitle}: ${day.title}</h1>
        <div class="page-meta" style="margin-top:4px">
          <span class="badge ${badgeCls}">${day.load}</span>
          <span class="badge badge-muted">${day.duration}</span>
          ${day.examRefs.map(r => `<span class="badge badge-blue">${esc(r)}</span>`).join('')}
        </div>
      </div>
      <div style="display:flex;gap:6px">
        ${dayId > 1 ? `<a class="btn btn-sm" href="#/day/${dayId - 1}/theory">← Ngày ${dayId - 1}</a>` : ''}
        ${dayId < 6 ? `<a class="btn btn-sm" href="#/day/${dayId + 1}/theory">Ngày ${dayId + 1} →</a>` : ''}
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${tab === 'theory' ? 'active' : ''}" data-tab="theory">1. Lý thuyết &amp; Flashcards</button>
      <button class="tab-btn ${tab === 'qa' ? 'active' : ''}" data-tab="qa">2. Vấn đáp (${day.qa.length})</button>
      <button class="tab-btn ${tab === 'lab' ? 'active' : ''}" data-tab="lab">3. Thực hành Terminal (${dayLabs.filter(l => state.labPassed[l.id]).length}/${dayLabs.length})</button>
      <button class="tab-btn ${tab === 'checklist' ? 'active' : ''}" data-tab="checklist">4. Checklist</button>
    </div>

    <div id="dayTabBody"></div>
  `;

  $$('.tab-btn', main).forEach(b => b.addEventListener('click', () => {
    location.hash = `#/day/${dayId}/${b.dataset.tab}`;
  }));

  const body = $('#dayTabBody', main);

  if (tab === 'theory') {
    body.innerHTML = `
      ${day.theoryHtml}
      <div class="card" style="margin-top:14px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h2 style="margin:0">Flashcards nhớ nhanh (${day.flashcards.length})</h2>
          <button class="btn btn-sm" id="flipAllCards">Lật / Úp tất cả</button>
        </div>
        <div class="flash-grid">
          ${day.flashcards.map((fc, i) => `
            <div class="flashcard" data-fc="${i}">
              <div>
                <div class="flash-side">Câu hỏi</div>
                <div class="flash-txt">${esc(fc.front)}</div>
              </div>
              <small style="color:var(--text-muted);margin-top:8px">Bấm để lật</small>
            </div>
          `).join('')}
        </div>
      </div>
      <div style="margin-top:14px;display:flex;justify-content:flex-end">
        <a class="btn btn-primary" href="#/day/${dayId}/qa">Tiếp theo: Vấn đáp (${day.qa.length} câu) →</a>
      </div>
    `;

    let allFlipped = false;
    const toggleCard = (el, force) => {
      const fc = day.flashcards[Number(el.dataset.fc)];
      const flipped = force !== undefined ? force : !el.classList.contains('flipped');
      el.classList.toggle('flipped', flipped);
      el.querySelector('.flash-side').textContent = flipped ? 'Đáp án' : 'Câu hỏi';
      el.querySelector('.flash-txt').textContent = flipped ? fc.back : fc.front;
    };
    $$('.flashcard', body).forEach(el => el.addEventListener('click', () => toggleCard(el)));
    $('#flipAllCards', body)?.addEventListener('click', () => {
      allFlipped = !allFlipped;
      $$('.flashcard', body).forEach(el => toggleCard(el, allFlipped));
    });
  }

  else if (tab === 'qa') {
    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;flex-wrap:wrap">
        <span style="font-size:13px;color:var(--text-muted)">Tự trả lời trước khi bấm xem gợi ý, rồi đánh dấu độ vững.</span>
        <button class="btn btn-sm" id="toggleAllQa">Mở / Đóng tất cả</button>
      </div>
      ${day.qa.map((item, idx) => {
        const st = state.qaStatus[item.id];
        const stBadge = st === 'ok'
          ? '<span class="badge badge-green">Vững</span>'
          : st === 'review'
            ? '<span class="badge badge-red">Cần ôn</span>'
            : '<span class="badge badge-muted">Chưa chấm</span>';
        return `
          <div class="qa-card" data-qa="${item.id}">
            <div class="qa-q">
              <span>${idx + 1}. ${esc(item.q)}</span>
              ${stBadge}
            </div>
            <div class="qa-a hidden">
              <div>${esc(item.a)}</div>
              <div class="qa-actions">
                <button class="btn btn-sm ${st === 'ok' ? 'btn-success' : ''}" data-rate="ok">✓ Đã vững</button>
                <button class="btn btn-sm ${st === 'review' ? 'btn-danger' : ''}" data-rate="review">↻ Cần ôn lại</button>
              </div>
            </div>
          </div>
        `;
      }).join('')}
      <div style="margin-top:14px;display:flex;justify-content:space-between">
        <a class="btn" href="#/day/${dayId}/theory">← Quay lại Lý thuyết</a>
        <a class="btn btn-primary" href="#/day/${dayId}/lab">Thực hành trực tiếp trên Terminal →</a>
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
      <div class="split-lab">
        <div class="lab-panel" id="labListPane"></div>
        <div class="terminal-sticky" id="dayTerminalMount"></div>
      </div>
    `;

    activeTerminal = new TerminalWidget($('#dayTerminalMount', body), {
      onCommand: () => { /* live state updated */ },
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
                <strong>${esc(lab.title)}</strong>
                <div style="margin-top:2px">
                  <span class="badge badge-blue">${esc(lab.examTag)}</span>
                  ${passed ? '<span class="badge badge-green">PASS</span>' : ''}
                </div>
              </div>
              <span style="color:var(--text-muted);font-size:12px">${isSel ? '▼' : '▶'}</span>
            </div>
            ${isSel ? `
              <ol class="lab-steps">${lab.steps.map(s => `<li>${s}</li>`).join('')}</ol>
              <div class="note hidden" data-hint="${lab.id}">${esc(lab.hint)}</div>
              <pre class="hidden" data-sol="${lab.id}"><code>${esc(lab.sampleScript)}</code></pre>
              <div class="lab-footer">
                <button class="btn btn-sm btn-primary" data-act="verify">✓ Chấm bài</button>
                <button class="btn btn-sm" data-act="hint">Gợi ý</button>
                <button class="btn btn-sm" data-act="solution">Xem lời giải</button>
                <button class="btn btn-sm" data-act="to-editor">Nạp vào Script</button>
                <button class="btn btn-sm" data-act="run-demo">▶ Chạy mẫu</button>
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
        card.querySelector('[data-act="hint"]')?.addEventListener('click', () => {
          card.querySelector(`[data-hint="${lab.id}"]`).classList.toggle('hidden');
        });
        card.querySelector('[data-act="solution"]')?.addEventListener('click', () => {
          card.querySelector(`[data-sol="${lab.id}"]`).classList.toggle('hidden');
        });
        card.querySelector('[data-act="to-editor"]')?.addEventListener('click', () => {
          activeTerminal.loadScriptIntoEditor(lab.scriptName, lab.sampleScript);
          toast(`Đã nạp vào Script Editor: ${lab.scriptName}`);
        });
        const syncLabProgress = () => {
          state.labPassed[lab.id] = true;
          saveState(state);
          updateProgressUI();
          renderSidebar(parseRoute());
          const labTabBtn = main.querySelector('.tab-btn[data-tab="lab"]');
          if (labTabBtn) labTabBtn.textContent = `3. Thực hành Terminal (${dayLabs.filter(l => state.labPassed[l.id]).length}/${dayLabs.length})`;
        };
        card.querySelector('[data-act="run-demo"]')?.addEventListener('click', () => {
          activeTerminal.resetVM();
          activeTerminal.runCommands(lab.sampleScript);
          const checks = lab.verify(activeTerminal.vm);
          if (checks.every(c => c.ok)) syncLabProgress();
          renderLabs({ [lab.id]: checks });
        });
        card.querySelector('[data-act="verify"]')?.addEventListener('click', () => {
          const checks = lab.verify(activeTerminal.vm);
          const ok = checks.every(c => c.ok);
          if (ok) {
            syncLabProgress();
            toast(`PASS ${lab.title}`);
          } else {
            toast('Chưa đạt hết tiêu chí — xem chi tiết bên dưới');
          }
          renderLabs({ [lab.id]: checks });
        });
      }
    };

    renderLabs();
  }

  else if (tab === 'checklist') {
    body.innerHTML = `
      <div class="card">
        <h2>Checklist cuối ${day.shortTitle}</h2>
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
      <div style="margin-top:12px;display:flex;justify-content:space-between">
        <a class="btn" href="#/day/${dayId}/lab">← Quay lại Terminal Lab</a>
        ${dayId < 6 ? `<a class="btn btn-primary" href="#/day/${dayId + 1}/theory">Sang Ngày ${dayId + 1} →</a>` : `<a class="btn btn-primary" href="#/exams">Vào Thi thử 8 Đề →</a>`}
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
  main.innerHTML = `
    <div class="page-head">
      <h1>Terminal Ubuntu 22.04 Giả lập</h1>
      <div class="page-meta">
        <select id="demoSelect" class="btn btn-sm" style="max-width:340px">
          <option value="">-- Chạy nhanh kịch bản mẫu (18 Lab) --</option>
          ${LABS.map(l => `<option value="${l.id}">${esc(l.title)}</option>`).join('')}
        </select>
        <button class="btn btn-sm btn-primary" id="btnRunDemo">▶ Chạy mẫu</button>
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
    const id = $('#demoSelect', main).value;
    const lab = LABS.find(l => l.id === id);
    if (!lab) return;
    activeTerminal.resetVM();
    activeTerminal.runCommands(lab.sampleScript);
    toast(`Đã chạy mẫu: ${lab.title}`);
  });
}

// === VIEW 4: 8 EXAMS ===
function renderExams(main, selectedId = 1) {
  const exam = EXAMS.find(e => e.id === selectedId) || EXAMS[0];
  const linkedLabs = exam.labIds.map(id => LABS.find(l => l.id === id)).filter(Boolean);
  let seconds = exam.durationMin * 60;

  const fmtTime = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  main.innerHTML = `
    <div class="page-head">
      <h1>Kho 8 Đề Cuối kỳ K16</h1>
      <div class="page-meta">
        <span class="badge badge-amber" id="examClock" style="font-size:13px;font-family:var(--font-mono)">${fmtTime(seconds)}</span>
        <button class="btn btn-sm btn-primary" id="btnStartTimer">Bắt đầu 40p</button>
        <button class="btn btn-sm" id="btnResetTimer">Đặt lại</button>
        <button class="btn btn-sm" id="btnViewImg">Ảnh đề gốc</button>
        <button class="btn btn-sm ${state.examDone[exam.id] ? 'btn-success' : ''}" id="btnMarkExam">${state.examDone[exam.id] ? '✓ Đã ôn' : 'Đánh dấu đã ôn'}</button>
      </div>
    </div>

    <div class="pills">
      ${EXAMS.map(e => `
        <button class="pill ${e.id === exam.id ? 'active' : ''}" data-ex="${e.id}">
          ${e.title} ${state.examDone[e.id] ? '✓' : ''}
        </button>
      `).join('')}
    </div>

    <div class="split-lab">
      <div class="lab-panel">
        <div class="card">
          <h2>${exam.title} (${exam.durationMin} phút)</h2>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:10px">
            ${exam.tags.map(t => `<span class="badge badge-blue">${esc(t)}</span>`).join('')}
          </div>

          <h3>Câu 1 (Lý thuyết)</h3>
          <p style="margin:4px 0">${esc(exam.q1)}</p>
          <details><summary style="cursor:pointer;color:var(--accent);font-size:12.5px">Xem đáp án</summary><div class="note">${esc(exam.a1)}</div></details>

          <h3>Câu 2 (Lý thuyết)</h3>
          <p style="margin:4px 0">${esc(exam.q2)}</p>
          <details><summary style="cursor:pointer;color:var(--accent);font-size:12.5px">Xem đáp án</summary><div class="note">${esc(exam.a2)}</div></details>

          <h3>Câu 3 (Thực hành Script)</h3>
          <p style="margin:4px 0">${esc(exam.q3)}</p>
          ${linkedLabs[0] ? `
            <div style="display:flex;gap:6px;margin:6px 0">
              <button class="btn btn-sm btn-primary" data-verify-ex="0">✓ Chấm Câu 3</button>
              <button class="btn btn-sm" data-sol-ex="0">Nạp lời giải C3</button>
            </div>
            <div id="exVerify0"></div>
          ` : ''}

          <h3>Câu 4 (Thực hành Script)</h3>
          <p style="margin:4px 0">${esc(exam.q4)}</p>
          ${linkedLabs[1] ? `
            <div style="display:flex;gap:6px;margin:6px 0">
              <button class="btn btn-sm btn-primary" data-verify-ex="1">✓ Chấm Câu 4</button>
              <button class="btn btn-sm" data-sol-ex="1">Nạp lời giải C4</button>
            </div>
            <div id="exVerify1"></div>
          ` : ''}

          <div class="note note-warn" style="margin-top:12px">
            <strong>Bẫy cần tránh (${exam.title}):</strong>
            <ul class="clean-list" style="margin-bottom:0">${exam.pitfalls.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
          </div>
        </div>
      </div>

      <div class="terminal-sticky" id="examTermMount"></div>
    </div>
  `;

  activeTerminal = new TerminalWidget($('#examTermMount', main));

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
      if (seconds === 0) { clearInterval(examTimerHandle); examTimerHandle = null; toast('Hết giờ 40 phút!'); }
    }, 1000);
  });

  $('#btnResetTimer', main).addEventListener('click', () => {
    if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
    seconds = exam.durationMin * 60;
    $('#examClock', main).textContent = fmtTime(seconds);
    $('#btnStartTimer', main).textContent = 'Bắt đầu 40p';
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
    const ok = checks.every(c => c.ok);
    if (ok) { state.labPassed[lab.id] = true; saveState(state); updateProgressUI(); toast(`PASS ${lab.examTag}`); }
    $(`#exVerify${idx}`, main).innerHTML = `<div class="verify-list">${checks.map(c => `<div class="verify-row ${c.ok ? 'verify-ok' : 'verify-fail'}"><span>${c.ok ? '✓' : '✕'}</span><span>${esc(c.label)}</span></div>`).join('')}</div>`;
  }));

  $$('[data-sol-ex]', main).forEach(btn => btn.addEventListener('click', () => {
    const lab = linkedLabs[Number(btn.dataset.solEx)];
    activeTerminal.loadScriptIntoEditor(lab.scriptName, lab.sampleScript);
    toast(`Đã nạp vào Script Editor: ${lab.scriptName}`);
  }));
}

// === VIEW 5: FHS ===
function renderFhs(main) {
  let filter = 'all';
  const draw = () => {
    const list = FHS_DIRS.filter(d => filter === 'all' ? true : filter === 'hot' ? d.hot : !d.hot);
    main.innerHTML = `
      <div class="page-head">
        <h1>Cây thư mục Linux (19 thư mục FHS)</h1>
        <button class="btn btn-sm btn-primary" id="btnFhsTerm">Chạy ls -l / trên Terminal</button>
      </div>

      <div class="card" style="margin-bottom:12px">
        <h2>Kiểm tra đường dẫn tương đối (./ · ../ · ~/)</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
          <label>User: <input id="pathUser" value="httt" class="btn btn-sm" style="width:90px" /></label>
          <label>pwd hiện tại: <input id="pathCwd" value="/home/httt/docs" class="btn btn-sm" style="width:190px" /></label>
        </div>
        <div id="pathOut" style="font-family:var(--font-mono);font-size:13px"></div>
      </div>

      <div class="pills">
        <button class="pill ${filter === 'all' ? 'active' : ''}" data-f="all">Tất cả (${FHS_DIRS.length})</button>
        <button class="pill ${filter === 'hot' ? 'active' : ''}" data-f="hot">Thi trực tiếp (${FHS_DIRS.filter(d => d.hot).length})</button>
        <button class="pill ${filter === 'more' ? 'active' : ''}" data-f="more">Đề cương (${FHS_DIRS.filter(d => !d.hot).length})</button>
      </div>

      <div class="table-wrap card" style="padding:0">
        <table>
          <thead><tr><th>Thư mục</th><th>Chức năng</th><th>Ví dụ file</th><th>Liên quan đề</th></tr></thead>
          <tbody>
            ${list.map(d => `
              <tr>
                <td><code>${esc(d.path)}</code> ${d.hot ? '<span class="badge badge-red">Nóng</span>' : ''}</td>
                <td>${esc(d.desc)}</td>
                <td><code>${esc(d.files)}</code></td>
                <td>${esc(d.exam)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    const calcPath = () => {
      const u = $('#pathUser', main).value.trim() || 'httt';
      const cwd = $('#pathCwd', main).value.trim() || `/home/${u}/docs`;
      const parent = cwd === '/' ? '/' : cwd.replace(/\/+$/, '').split('/').slice(0, -1).join('/') || '/';
      $('#pathOut', main).innerHTML = `<code>./</code> → ${esc(cwd)} &nbsp;|&nbsp; <code>../</code> → ${esc(parent)} &nbsp;|&nbsp; <code>~/</code> → /home/${esc(u)}`;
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

// === VIEW 6: COMMANDS + CHMOD & UMASK CALCULATOR ===
function renderCommands(main) {
  let group = 'all';
  const draw = () => {
    const groups = group === 'all' ? COMMAND_GROUPS : COMMAND_GROUPS.filter(g => g.id === group);
    main.innerHTML = `
      <div class="page-head"><h1>Tra cứu lệnh &amp; Máy tính chmod / umask</h1></div>

      <div class="card" style="margin-bottom:14px">
        <h2>Máy tính quyền chmod &amp; umask</h2>
        <div class="chmod-grid">
          ${[['u', 'Owner (u)'], ['g', 'Group (g)'], ['o', 'Other (o)']].map(([k, lbl]) => `
            <div class="chmod-col">
              <strong>${lbl}</strong>
              <label><input type="checkbox" data-bit="${k}-4" ${k === 'u' || k === 'g' || k === 'o' ? 'checked' : ''} /> r (4 — Đọc)</label>
              <label><input type="checkbox" data-bit="${k}-2" ${k === 'u' ? 'checked' : ''} /> w (2 — Ghi)</label>
              <label><input type="checkbox" data-bit="${k}-1" ${k === 'u' || k === 'g' || k === 'o' ? 'checked' : ''} /> x (1 — Thực thi)</label>
            </div>
          `).join('')}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px">
          ${['755', '744', '770', '664', '600', '550'].map(p => `<button class="btn btn-sm" data-preset="${p}">${p}</button>`).join('')}
          <label style="margin-left:8px;font-size:12.5px"><input type="checkbox" id="stickyChk" /> Sticky bit (+t)</label>
          <span style="margin-left:auto;font-size:12.5px">umask: <button class="btn btn-sm" data-um="022">022 → 644/755</button> <button class="btn btn-sm" data-um="077">077 → 600/700</button></span>
        </div>
        <div id="chmodResult" style="font-family:var(--font-mono);font-size:13.5px;padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:6px"></div>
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
              <thead><tr><th>Lệnh</th><th>Tác dụng</th><th style="width:90px">Thử</th></tr></thead>
              <tbody>
                ${g.items.map(it => `
                  <tr>
                    <td><code>${esc(it.cmd)}</code></td>
                    <td>${esc(it.desc)}</td>
                    <td><button class="btn btn-sm" data-run="${esc(it.run)}">▶ Chạy</button></td>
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
      $('#chmodResult', main).innerHTML = `ls -l: <strong>-${toStr(u)}${toStr(g)}${toStr(o, true)}</strong> &nbsp;|&nbsp; Số: <code>chmod ${oct} file</code> &nbsp;|&nbsp; Ký hiệu: <code>chmod ${sym} file</code>`;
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

// === VIEW 7: QUIZ & WEAK Q&A REVIEW ===
function renderQuiz(main) {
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
        <h1>Trắc nghiệm &amp; Hàng đợi Ôn câu yếu</h1>
        <div class="page-meta">
          ${mockIds ? `<span class="badge badge-amber" id="quizClock" style="font-family:var(--font-mono)">${String(Math.floor(mockSec / 60)).padStart(2, '0')}:${String(mockSec % 60).padStart(2, '0')}</span>` : ''}
          <button class="btn btn-sm btn-primary" id="btnMock20">${mockIds ? 'Thoát thi thử' : 'Thi thử 20 câu (15p)'}</button>
          <button class="btn btn-sm" id="btnClearQuiz">Làm lại bộ này</button>
        </div>
      </div>

      <div class="tabs">
        <button class="tab-btn ${sub === 'mcq' ? 'active' : ''}" data-sub="mcq">Trắc nghiệm (${QUIZ_QUESTIONS.length})</button>
        <button class="tab-btn ${sub === 'weak' ? 'active' : ''}" data-sub="weak">Câu vấn đáp cần ôn (${weakQa.length})</button>
      </div>

      ${sub === 'weak' ? (
        weakQa.length ? weakQa.map(item => `
          <div class="qa-card">
            <div class="qa-q"><span>[${item.dayTitle}] ${esc(item.q)}</span><span class="badge badge-red">Cần ôn</span></div>
            <div class="qa-a">
              <div>${esc(item.a)}</div>
              <div class="qa-actions"><button class="btn btn-sm btn-success" data-mark-ok="${item.id}">✓ Đã vững</button></div>
            </div>
          </div>
        `).join('') : '<div class="card">Không có câu vấn đáp nào đang đánh dấu "Cần ôn lại".</div>'
      ) : `
        ${!mockIds ? `
          <div class="pills">
            <button class="pill ${dayFilter === 'all' ? 'active' : ''}" data-df="all">Tất cả</button>
            ${[1, 2, 3, 4, 5].map(d => `<button class="pill ${dayFilter === String(d) ? 'active' : ''}" data-df="${d}">Ngày ${d}</button>`).join('')}
            <select id="quizStatusSel" class="btn btn-sm" style="margin-left:auto">
              <option value="all" ${statusFilter === 'all' ? 'selected' : ''}>Tất cả trạng thái</option>
              <option value="unanswered" ${statusFilter === 'unanswered' ? 'selected' : ''}>Chưa làm</option>
              <option value="wrong" ${statusFilter === 'wrong' ? 'selected' : ''}>Chỉ câu làm sai</option>
            </select>
          </div>
        ` : ''}

        <div style="margin-bottom:10px;display:flex;gap:12px;font-size:13px">
          <span style="color:var(--green)"><strong>${correct}</strong> Đúng</span>
          <span style="color:var(--red)"><strong>${wrong}</strong> Sai</span>
          <span style="color:var(--text-muted)"><strong>${pool.length - correct - wrong}</strong> Chưa làm</span>
        </div>

        ${pool.map((q, idx) => {
          const picked = state.quizAnswers[q.id];
          const answered = picked !== undefined;
          return `
            <div class="card" data-qid="${q.id}">
              <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:6px">
                <strong>Câu ${idx + 1}. ${esc(q.q)}</strong>
                <span class="badge badge-muted">Ngày ${q.day}</span>
              </div>
              ${q.opts.map((opt, oi) => {
                let cls = '';
                if (answered) {
                  if (oi === q.ans) cls = 'correct';
                  else if (oi === picked) cls = 'wrong';
                }
                return `<button class="quiz-opt ${cls}" data-opt="${oi}" ${answered ? 'disabled' : ''}>${String.fromCharCode(65 + oi)}. ${esc(opt)}</button>`;
              }).join('')}
              ${answered ? `<div class="note" style="margin-top:8px">${esc(q.exp)}</div>` : ''}
            </div>
          `;
        }).join('')}
      `}
    `;

    $$('[data-sub]', main).forEach(b => b.addEventListener('click', () => { sub = b.dataset.sub; draw(); }));
    $$('[data-df]', main).forEach(b => b.addEventListener('click', () => { dayFilter = b.dataset.df; draw(); }));
    $('#quizStatusSel', main)?.addEventListener('change', (e) => { statusFilter = e.target.value; draw(); });

    $$('[data-opt]', main).forEach(btn => btn.addEventListener('click', () => {
      const qid = btn.closest('[data-qid]').dataset.qid;
      state.quizAnswers[qid] = Number(btn.dataset.opt);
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
      const shuffled = [...QUIZ_QUESTIONS].sort(() => Math.random() - 0.5).slice(0, 20);
      mockIds = shuffled.map(q => q.id);
      for (const id of mockIds) delete state.quizAnswers[id];
      saveState(state);
      mockSec = 900;
      if (quizTimerHandle) clearInterval(quizTimerHandle);
      quizTimerHandle = setInterval(() => {
        mockSec = Math.max(0, mockSec - 1);
        const el = $('#quizClock', main);
        if (el) el.textContent = `${String(Math.floor(mockSec / 60)).padStart(2, '0')}:${String(mockSec % 60).padStart(2, '0')}`;
        if (mockSec === 0) { clearInterval(quizTimerHandle); quizTimerHandle = null; toast('Hết giờ 15 phút!'); }
      }, 1000);
      draw();
    });
  };
  draw();
}

// === GLOBAL SEARCH ===
function buildSearchIndex() {
  const idx = [];
  DAYS.forEach(d => {
    idx.push({ title: `${d.shortTitle}: ${d.title}`, type: 'Ngày học', href: `#/day/${d.id}/theory`, text: d.examRefs.join(' ') });
    d.qa.forEach(q => idx.push({ title: q.q, type: `Vấn đáp ${d.shortTitle}`, href: `#/day/${d.id}/qa`, text: q.a }));
  });
  LABS.forEach(l => idx.push({ title: l.title, type: `Lab ${l.examTag}`, href: `#/day/${l.day}/lab`, text: l.sampleScript }));
  EXAMS.forEach(e => idx.push({ title: `${e.title}: ${e.tags.join(', ')}`, type: 'Đề K16', href: `#/exam/${e.id}`, text: `${e.q1} ${e.q2} ${e.q3} ${e.q4}` }));
  FHS_DIRS.forEach(f => idx.push({ title: `${f.path} — ${f.desc}`, type: 'FHS', href: '#/fhs', text: f.files }));
  COMMAND_GROUPS.forEach(g => g.items.forEach(it => idx.push({ title: it.cmd, type: 'Lệnh', href: '#/commands', text: it.desc })));
  return idx;
}

const SEARCH_INDEX = buildSearchIndex();

function initGlobalControls() {
  $('#themeToggle').addEventListener('click', () => {
    state.theme = state.theme === 'light' ? 'dark' : 'light';
    saveState(state);
    applyTheme();
  });

  $('#openSidebar').addEventListener('click', () => $('#sidebar').classList.add('open'));
  $('#closeSidebar').addEventListener('click', () => $('#sidebar').classList.remove('open'));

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
      ? hits.map(h => `<div class="search-hit" data-href="${h.href}"><span>${esc(h.title.slice(0, 78))}</span><small>${esc(h.type)}</small></div>`).join('')
      : '<div class="search-hit"><span>Không tìm thấy</span></div>';
    dd.classList.remove('hidden');
    $$('.search-hit[data-href]', dd).forEach(el => el.addEventListener('click', () => {
      location.hash = el.dataset.href;
      dd.classList.add('hidden');
      inp.value = '';
    }));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
      e.preventDefault();
      inp.focus();
    } else if (e.key === 'Escape') {
      dd.classList.add('hidden');
      $('#imageModal').classList.add('hidden');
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
initGlobalControls();
window.addEventListener('hashchange', render);
render();
