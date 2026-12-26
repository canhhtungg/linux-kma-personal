// Minimal Ubuntu 22.04 Live Terminal widget (vi, nano, cat >, Script Editor, live flag explainer)

import { LinuxVM } from './vfs.js';
import { UbuntuShell } from './shell.js';

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export class TerminalWidget {
  constructor(container, opts = {}) {
    this.container = container;
    this.vm = opts.vm || new LinuxVM();
    this.shell = new UbuntuShell(this.vm);
    this.tall = Boolean(opts.tall);
    this.onCommand = opts.onCommand || null;
    this.onToggleExpand = opts.onToggleExpand || null;
    this.expanded = false;
    this.histIdx = 0;
    this.scriptOpen = false;
    this.interactiveMode = null;
    this.lines = [];
    this.fontSize = this._loadFontSize();
    this.lastExplainer = 'Ubuntu 22.04 Live · Gõ <strong>sudo -i</strong> để lên root, <strong>help</strong> để xem lệnh.';

    this._bootBanner();
    this.render();
  }

  _loadFontSize() {
    try {
      const v = parseFloat(localStorage.getItem('linux_kma_term_font'));
      return Number.isFinite(v) ? Math.max(10, Math.min(24, v)) : 13.5;
    } catch {
      return 13.5;
    }
  }

  setFontSize(px) {
    const clamped = Math.max(10, Math.min(24, Math.round(px * 2) / 2));
    this.fontSize = clamped;
    try { localStorage.setItem('linux_kma_term_font', String(clamped)); } catch {}
    const wrap = this.container.querySelector('.ubu-term-wrap');
    if (wrap) wrap.style.setProperty('--term-font-size', `${clamped}px`);
  }

  _bootBanner() {
    this.lines = [];
  }

  resetVM() {
    this.vm.reset();
    this.interactiveMode = null;
    this.histIdx = 0;
    this._bootBanner();
    this.lastExplainer = 'Đã khôi phục máy ảo sạch.';
    this.render();
    if (this.onCommand) this.onCommand(this.vm);
  }

  runCommands(cmdText) {
    const lines = cmdText.replace(/\r\n/g, '\n').split('\n');
    for (const raw of lines) {
      const t = raw.trim();
      if (!t) continue;
      this.execUserLine(t);
    }
  }

  loadScriptIntoEditor(filename, content) {
    this.scriptOpen = true;
    this.render();
    const nameEl = this.container.querySelector('.ubu-script-name');
    const areaEl = this.container.querySelector('.ubu-script-area');
    if (nameEl) nameEl.value = filename;
    if (areaEl) areaEl.value = content;
  }

  execUserLine(raw) {
    const p = this.vm.formatPrompt();
    this.lines.push({ prompt: p, text: raw });

    const res = this.shell.executeLine(raw);
    this.histIdx = this.vm.history.length;

    if (res.clear) {
      this.lines = [];
    } else if (res.interactive) {
      this._enterInteractive(res);
      return;
    } else {
      if (res.stdout) this.lines.push({ cls: '', text: res.stdout.replace(/\n$/, '') });
      if (res.stderr) this.lines.push({ cls: 'ubu-out-err', text: res.stderr.replace(/\n$/, '') });
    }

    if (res.explainer) this.lastExplainer = res.explainer;
    this.render();
    this._scrollBottom();
    if (this.onCommand) this.onCommand(this.vm);
  }

  _enterInteractive(res) {
    const existing = this.vm.readFile(res.target);
    const initial = res.interactive === 'cat' ? '' : (existing.ok ? existing.content : '');
    this.interactiveMode = {
      type: res.interactive,
      target: res.target,
      append: Boolean(res.append),
      viMode: 'NORMAL',
      viCmd: '',
      content: initial,
      statusMsg: res.interactive === 'vi'
        ? `"${res.target}" [NORMAL] — i nhập · dd xóa dòng · :wq lưu · :q! hủy`
        : res.interactive === 'nano'
          ? `GNU nano — ${res.target} · Ctrl+O Lưu · Ctrl+X Thoát`
          : `cat ${res.append ? '>>' : '>'} ${res.target} · Ctrl+D lưu · Ctrl+Z tạm dừng`,
    };
    this.render();
  }

  _saveInteractive(close = true) {
    const m = this.interactiveMode;
    if (!m) return;
    const text = m.content.endsWith('\n') || !m.content ? m.content : m.content + '\n';
    const w = this.vm.writeFile(m.target, text, m.type === 'cat' ? m.append : false);
    if (!w.ok) {
      this.lines.push({ cls: 'ubu-out-err', text: `${m.type}: ${w.err}` });
    } else {
      this.vm.commandLog.push({ raw: `${m.type} ${m.target} [saved]`, user: this.vm.currentUser, cwd: this.vm.cwd, exitCode: 0, stdout: '', stderr: '' });
      this.lines.push({ cls: 'ubu-out-ok', text: `[${m.type}] Đã lưu ${m.target} (${text.length} bytes)` });
    }
    if (close) this.interactiveMode = null;
    this.render();
    this._scrollBottom();
    if (this.onCommand) this.onCommand(this.vm);
  }

  _scrollBottom() {
    const scr = this.container.querySelector('.ubu-screen');
    if (scr) scr.scrollTop = scr.scrollHeight;
    const inp = this.container.querySelector('.ubu-input');
    if (inp) inp.focus();
  }

  render() {
    const p = this.vm.formatPrompt();
    const title = `${p.user}@${p.host}: ${p.cwd}`;

    const linesHtml = this.lines.map(l => {
      if (l.prompt) {
        const uCls = l.prompt.user === 'root' ? 'ubu-prompt-root' : 'ubu-prompt-user';
        return `<div class="ubu-line"><span class="${uCls}">${escHtml(l.prompt.user)}@${escHtml(l.prompt.host)}</span><span class="ubu-prompt-colon">:</span><span class="ubu-prompt-cwd">${escHtml(l.prompt.cwd)}</span><span>${escHtml(l.prompt.sym)} </span>${escHtml(l.text)}</div>`;
      }
      return `<div class="ubu-line ${l.cls || ''}">${escHtml(l.text)}</div>`;
    }).join('');

    const uCls = p.user === 'root' ? 'ubu-prompt-root' : 'ubu-prompt-user';
    const promptPrefix = `<span class="${uCls}">${escHtml(p.user)}@${escHtml(p.host)}</span><span class="ubu-prompt-colon">:</span><span class="ubu-prompt-cwd">${escHtml(p.cwd)}</span><span>${escHtml(p.sym)} </span>`;

    let bodyHtml = '';
    if (this.interactiveMode) {
      const m = this.interactiveMode;
      const isVi = m.type === 'vi';
      bodyHtml = `
        <div class="ubu-editor-pane">
          <div class="ubu-ed-head">
            <span>${m.type.toUpperCase()} — ${escHtml(m.target)} ${isVi ? `[${m.viMode}]` : ''}</span>
            <div style="display:flex;gap:5px;">
              ${isVi ? `<button class="ubu-tbtn" data-ed="vi-insert">i</button><button class="ubu-tbtn" data-ed="vi-dd">dd</button>` : ''}
              <button class="ubu-tbtn active" data-ed="save-quit">${isVi ? ':wq' : m.type === 'nano' ? 'Lưu & Thoát' : 'Ctrl+D Lưu'}</button>
              <button class="ubu-tbtn" data-ed="quit-discard">${isVi ? ':q!' : m.type === 'cat' ? 'Ctrl+Z' : 'Hủy'}</button>
            </div>
          </div>
          <textarea class="ubu-ed-textarea" ${isVi && m.viMode === 'NORMAL' ? 'readonly' : ''} spellcheck="false">${escHtml(m.content)}</textarea>
          <div class="ubu-ed-status">
            ${isVi && m.viMode === 'CMD'
              ? `<input class="ubu-ed-cmd" value="${escHtml(m.viCmd)}" placeholder=":wq hoặc :q!" />`
              : `<span>${escHtml(m.statusMsg)}</span>`}
          </div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="ubu-screen ${this.tall ? 'tall' : ''}">
          ${linesHtml}
          <div class="ubu-input-row">
            <span class="ubu-input-prefix">${promptPrefix}</span>
            <input class="ubu-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" />
          </div>
        </div>
      `;
    }

    const scriptHtml = this.scriptOpen ? `
      <div class="ubu-script-drawer">
        <div class="ubu-script-head">
          <input class="ubu-script-name" value="/root/AT160230_bai3.sh" placeholder="Đường dẫn script (.sh)" />
          <button class="ubu-tbtn active" data-act="save-run-script">Lưu &amp; Chạy</button>
          <button class="ubu-tbtn" data-act="save-script">Chỉ lưu</button>
          <button class="ubu-tbtn" data-act="close-script">Đóng</button>
        </div>
        <textarea class="ubu-script-area" spellcheck="false" placeholder="#!/bin/bash&#10;# Viết lệnh thực hành vào đây..."></textarea>
      </div>
    ` : '';

    this.container.innerHTML = `
      <div class="ubu-term-wrap" style="--term-font-size: ${this.fontSize}px">
        <div class="ubu-header">
          <div class="ubu-head-left">
            <div class="ubu-dots">
              <span class="ubu-dot ubu-dot-r"></span>
              <span class="ubu-dot ubu-dot-y"></span>
              <span class="ubu-dot ubu-dot-g"></span>
            </div>
            <span class="ubu-title-text">${escHtml(title)}</span>
          </div>
          <div class="ubu-actions">
            <button class="ubu-tbtn" data-act="quick-root">sudo -i</button>
            <button class="ubu-tbtn ${this.scriptOpen ? 'active' : ''}" data-act="toggle-script">Script</button>
            <button class="ubu-tbtn" data-act="clear">Clear</button>
            <button class="ubu-tbtn" data-act="reset">Khôi phục</button>
            ${this.onToggleExpand ? `<button class="ubu-tbtn ${this.expanded ? 'active' : ''}" data-act="toggle-expand" title="Mở rộng / Thu gọn Terminal">${this.expanded ? 'Thu gọn' : 'Mở rộng'}</button>` : ''}
          </div>
        </div>
        ${bodyHtml}
        ${scriptHtml}
        <div class="ubu-explainer">${this.lastExplainer || ''}</div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const root = this.container;
    const wrap = root.querySelector('.ubu-term-wrap');
    if (wrap) {
      wrap.addEventListener('wheel', (e) => {
        if (!e.ctrlKey) return;
        e.preventDefault();
        this.setFontSize(this.fontSize + (e.deltaY < 0 ? 1 : -1));
      }, { passive: false });

      wrap.addEventListener('keydown', (e) => {
        if (!e.ctrlKey) return;
        if (e.key === '=' || e.key === '+') { e.preventDefault(); this.setFontSize(this.fontSize + 1); }
        else if (e.key === '-') { e.preventDefault(); this.setFontSize(this.fontSize - 1); }
        else if (e.key === '0') { e.preventDefault(); this.setFontSize(13.5); }
      });
    }

    root.querySelectorAll('[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.act;
        if (act === 'quick-root') this.execUserLine('sudo -i');
        else if (act === 'toggle-script') { this.scriptOpen = !this.scriptOpen; this.render(); }
        else if (act === 'close-script') { this.scriptOpen = false; this.render(); }
        else if (act === 'clear') { this.lines = []; this.render(); this._scrollBottom(); }
        else if (act === 'reset') this.resetVM();
        else if (act === 'toggle-expand' && this.onToggleExpand) {
          this.expanded = !this.expanded;
          this.onToggleExpand(this.expanded);
          this.render();
          this._scrollBottom();
        }
        else if (act === 'save-script' || act === 'save-run-script') {
          const fname = root.querySelector('.ubu-script-name')?.value.trim() || '/root/bai_thi.sh';
          const body = root.querySelector('.ubu-script-area')?.value || '';
          const w = this.vm.writeFile(fname, body.endsWith('\n') ? body : body + '\n', false);
          if (!w.ok) {
            this.lines.push({ cls: 'ubu-out-err', text: `Không lưu được ${fname}: ${w.err} (chạy sudo -i nếu lưu vào /root)` });
            this.render();
            return;
          }
          this.lines.push({ cls: 'ubu-out-ok', text: `Đã lưu: ${fname}` });
          if (act === 'save-run-script') {
            this.execUserLine(`chmod +x ${fname}`);
            this.execUserLine(fname.startsWith('/') ? fname : `./${fname}`);
          } else {
            this.render();
          }
        }
      });
    });

    if (this.interactiveMode) {
      const m = this.interactiveMode;
      const ta = root.querySelector('.ubu-ed-textarea');
      const cmdInp = root.querySelector('.ubu-ed-cmd');

      if (ta) {
        ta.focus();
        ta.addEventListener('input', () => { m.content = ta.value; });
        ta.addEventListener('keydown', (e) => {
          if (m.type === 'vi') {
            if (m.viMode === 'INSERT' && e.key === 'Escape') {
              e.preventDefault();
              m.viMode = 'NORMAL';
              m.statusMsg = '-- NORMAL -- (:wq lưu, :q! hủy, i nhập, dd xóa dòng)';
              this.render();
            } else if (m.viMode === 'NORMAL') {
              if (e.key === 'i' || e.key === 'a' || e.key === 'o') {
                e.preventDefault();
                if (e.key === 'o') m.content = (m.content ? m.content + '\n' : '');
                m.viMode = 'INSERT';
                m.statusMsg = '-- INSERT -- (Esc để về NORMAL)';
                this.render();
              } else if (e.key === ':') {
                e.preventDefault();
                m.viMode = 'CMD';
                m.viCmd = ':';
                this.render();
              } else if (e.key === 'G') {
                e.preventDefault();
                ta.selectionStart = ta.selectionEnd = ta.value.length;
              }
            }
          } else if (m.type === 'nano') {
            if (e.ctrlKey && e.key.toLowerCase() === 'o') { e.preventDefault(); this._saveInteractive(false); }
            else if (e.ctrlKey && e.key.toLowerCase() === 'x') { e.preventDefault(); this.interactiveMode = null; this.render(); this._scrollBottom(); }
          } else if (m.type === 'cat') {
            if (e.ctrlKey && e.key.toLowerCase() === 'd') { e.preventDefault(); this._saveInteractive(true); }
            else if (e.ctrlKey && e.key.toLowerCase() === 'z') {
              e.preventDefault();
              const pid = this.vm.nextPid++;
              this.vm.processes.push({ pid, user: this.vm.currentUser, cpu: 0, mem: 0, stat: 'T', nice: 0, cmd: `cat > ${m.target}` });
              this.vm.jobs.push({ id: this.vm.jobs.length + 1, pid, state: 'Stopped', cmd: `cat > ${m.target}` });
              this.lines.push({ cls: 'ubu-out-warn', text: `^Z  Stopped cat > ${m.target} (Ctrl+Z tạm dừng — dùng Ctrl+D để kết thúc EOF)` });
              this.interactiveMode = null;
              this.render();
              this._scrollBottom();
            }
          }
        });
      }

      if (cmdInp) {
        cmdInp.focus();
        cmdInp.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') { m.viMode = 'NORMAL'; this.render(); }
          if (e.key === 'Enter') {
            const v = cmdInp.value.trim();
            if (v === ':wq' || v === ':wq!' || v === ':x') this._saveInteractive(true);
            else if (v === ':w' || v === ':w!') { this._saveInteractive(false); m.viMode = 'NORMAL'; m.statusMsg = 'Đã lưu'; this.render(); }
            else if (v === ':q' || v === ':q!') { this.interactiveMode = null; this.lines.push({ cls: 'ubu-out-muted', text: '[vi] Đã thoát không lưu' }); this.render(); this._scrollBottom(); }
            else { m.viMode = 'NORMAL'; m.statusMsg = `Lệnh không hỗ trợ: ${v} (dùng :wq, :w, :q!)`; this.render(); }
          }
        });
      }

      root.querySelectorAll('[data-ed]').forEach(btn => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.ed;
          if (act === 'vi-insert') { m.viMode = 'INSERT'; m.statusMsg = '-- INSERT --'; this.render(); }
          else if (act === 'vi-dd') {
            const arr = m.content.split('\n');
            arr.pop();
            m.content = arr.join('\n');
            this.render();
          } else if (act === 'save-quit') this._saveInteractive(true);
          else if (act === 'quit-discard') {
            if (m.type === 'cat') {
              const pid = this.vm.nextPid++;
              this.vm.processes.push({ pid, user: this.vm.currentUser, cpu: 0, mem: 0, stat: 'T', nice: 0, cmd: `cat > ${m.target}` });
              this.vm.jobs.push({ id: this.vm.jobs.length + 1, pid, state: 'Stopped', cmd: `cat > ${m.target}` });
              this.lines.push({ cls: 'ubu-out-warn', text: `^Z  Stopped cat > ${m.target} (Ctrl+D mới kết thúc nhập)` });
            } else {
              this.lines.push({ cls: 'ubu-out-muted', text: `[${m.type}] Đã thoát không lưu` });
            }
            this.interactiveMode = null;
            this.render();
            this._scrollBottom();
          }
        });
      });
      return;
    }

    const screen = root.querySelector('.ubu-screen');
    const inp = root.querySelector('.ubu-input');
    if (screen && inp) {
      screen.addEventListener('click', () => {
        if (window.getSelection().toString() === '') inp.focus();
      });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = inp.value;
          inp.value = '';
          this.execUserLine(val);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (this.histIdx > 0) inp.value = this.vm.history[--this.histIdx] || '';
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (this.histIdx < this.vm.history.length - 1) inp.value = this.vm.history[++this.histIdx] || '';
          else { this.histIdx = this.vm.history.length; inp.value = ''; }
        } else if (e.key === 'Tab') {
          e.preventDefault();
          const { hits, replaceFrom } = this.shell.complete(inp.value);
          if (hits.length === 1) {
            inp.value = inp.value.slice(0, replaceFrom) + hits[0];
          } else if (hits.length > 1) {
            this.lines.push({ prompt: this.vm.formatPrompt(), text: inp.value });
            this.lines.push({ cls: 'ubu-out-muted', text: hits.join('   ') });
            const curVal = inp.value;
            this.render();
            const newInp = this.container.querySelector('.ubu-input');
            if (newInp) { newInp.value = curVal; newInp.focus(); }
            this._scrollBottom();
          }
        } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
          e.preventDefault();
          this.lines = [];
          this.render();
          this._scrollBottom();
        } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          this.lines.push({ prompt: this.vm.formatPrompt(), text: inp.value + '^C' });
          this.render();
          this._scrollBottom();
        } else if (e.ctrlKey && e.key.toLowerCase() === 'd' && !inp.value) {
          e.preventDefault();
          this.execUserLine('exit');
        }
      });
    }
  }
}
