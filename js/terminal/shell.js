// Bash-like shell parser & executor on top of LinuxVM

import { runBuiltin, COMMAND_LIST, explainCommand } from './commands.js';
import { normalizePath, dirname, basename } from './vfs.js';

function splitTopLevel(line, delimiters) {
  const parts = [];
  let buf = '';
  let inSingle = false, inDouble = false, depth = 0;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '\\' && !inSingle && i + 1 < line.length) {
      buf += ch + line[++i];
      continue;
    }
    if (ch === "'" && !inDouble) { inSingle = !inSingle; buf += ch; continue; }
    if (ch === '"' && !inSingle) { inDouble = !inDouble; buf += ch; continue; }
    if (!inSingle) {
      if (ch === '$' && line[i + 1] === '(') { depth++; buf += '$('; i++; continue; }
      if (ch === ')' && depth > 0) { depth--; buf += ch; continue; }
    }
    if (!inSingle && !inDouble && depth === 0) {
      let matched = null;
      for (const d of delimiters) {
        if (line.startsWith(d, i)) { matched = d; break; }
      }
      if (matched) {
        parts.push({ text: buf.trim(), op: matched });
        buf = '';
        i += matched.length - 1;
        continue;
      }
    }
    buf += ch;
  }
  if (buf.trim()) parts.push({ text: buf.trim(), op: null });
  return parts;
}

function stripComment(line) {
  let inSingle = false, inDouble = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
      return line.slice(0, i).trim();
    }
  }
  return line.trim();
}

function tokenize(str) {
  const tokens = [];
  let cur = '';
  let quote = null;
  let hasQuote = false;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (quote === "'") {
      if (ch === "'") quote = null;
      else cur += ch;
    } else if (quote === '"') {
      if (ch === '\\' && i + 1 < str.length) cur += str[++i];
      else if (ch === '"') quote = null;
      else cur += ch;
    } else {
      if (ch === '\\' && i + 1 < str.length) cur += str[++i];
      else if (ch === "'" || ch === '"') { quote = ch; hasQuote = true; }
      else if (/\s/.test(ch)) {
        if (cur || hasQuote) { tokens.push({ val: cur, quoted: hasQuote }); cur = ''; hasQuote = false; }
      } else cur += ch;
    }
  }
  if (cur || hasQuote) tokens.push({ val: cur, quoted: hasQuote });
  return tokens;
}

function matchGlob(name, pat) {
  if (!pat.startsWith('.') && name.startsWith('.')) return false;
  const rx = new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
  return rx.test(name);
}

export class UbuntuShell {
  constructor(vm) {
    this.vm = vm;
  }

  expandVars(str) {
    // Handle $(...) command substitution
    let out = str;
    let safety = 0;
    while (out.includes('$(') && safety++ < 8) {
      const start = out.indexOf('$(');
      let depth = 1, end = -1;
      for (let i = start + 2; i < out.length; i++) {
        if (out[i] === '(') depth++;
        else if (out[i] === ')') { depth--; if (depth === 0) { end = i; break; } }
      }
      if (end < 0) break;
      const inner = out.slice(start + 2, end);
      const res = this.executeLine(inner, { recordHistory: false });
      out = out.slice(0, start) + res.stdout.replace(/\n+$/, '') + out.slice(end + 1);
    }

    // Expand $?, $!, ${VAR}, $VAR (respecting single quotes)
    let res = '';
    let inSingle = false, inDouble = false;
    for (let i = 0; i < out.length; i++) {
      const ch = out[i];
      if (ch === "'" && !inDouble) { inSingle = !inSingle; res += ch; continue; }
      if (ch === '"' && !inSingle) { inDouble = !inDouble; res += ch; continue; }
      if (ch === '$' && !inSingle) {
        const next = out[i + 1];
        if (next === '?') { res += String(this.vm.lastExitCode); i++; continue; }
        if (next === '!') { res += String(this.vm.lastBgPid); i++; continue; }
        if (next === '{') {
          const close = out.indexOf('}', i + 2);
          if (close > i) {
            const key = out.slice(i + 2, close);
            res += this.vm.env[key] ?? '';
            i = close;
            continue;
          }
        }
        const m = out.slice(i + 1).match(/^([A-Za-z_][A-Za-z0-9_]*)/);
        if (m) {
          res += this.vm.env[m[1]] ?? '';
          i += m[1].length;
          continue;
        }
      }
      res += ch;
    }
    return res;
  }

  expandTildeAndGlobs(tokens) {
    const out = [];
    const curU = this.vm.getUser(this.vm.currentUser);
    for (const t of tokens) {
      let val = t.val;
      if (!t.quoted) {
        if (val === '~') val = curU.home;
        else if (val.startsWith('~/')) val = curU.home + val.slice(1);
        else if (/^~[A-Za-z0-9_-]+/.test(val)) {
          const m = val.match(/^~([A-Za-z0-9_-]+)(.*)$/);
          if (m && this.vm.users[m[1]]) val = this.vm.users[m[1]].home + m[2];
        }
      }

      if (!t.quoted && (val.includes('*') || val.includes('?'))) {
        const dirRaw = val.includes('/') ? dirname(val) : '.';
        const pat = basename(val);
        const dirRes = this.vm.resolve(dirRaw);
        if (dirRes.node && dirRes.node.type === 'dir') {
          const names = Object.keys(dirRes.node.children);
          if (pat.startsWith('.')) names.unshift('.', '..');
          const hits = names.filter(n => matchGlob(n, pat)).sort();
          if (hits.length) {
            for (const h of hits) out.push(dirRaw === '.' ? h : (dirRaw === '/' ? '/' + h : dirRaw + '/' + h));
            continue;
          }
        }
      }
      out.push(val);
    }
    return out;
  }

  executeScript(scriptText, opts = {}) {
    const rawLines = scriptText.replace(/\r\n/g, '\n').split('\n');
    let stdout = '', stderr = '', exitCode = 0;

    for (let i = 0; i < rawLines.length; i++) {
      const line = rawLines[i].trim();
      if (!line || line.startsWith('#')) continue;

      // Support simple heredoc: cat << 'EOF' > /path
      const hdMatch = line.match(/^cat\s+<<\s*'?([A-Za-z0-9_]+)'?\s*(>>?)\s*(\S+)$/);
      if (hdMatch) {
        const [, marker, redir, target] = hdMatch;
        const body = [];
        while (++i < rawLines.length && rawLines[i].trim() !== marker) {
          body.push(rawLines[i]);
        }
        const w = this.vm.writeFile(target, body.join('\n') + '\n', redir === '>>');
        if (!w.ok) { stderr += `bash: ${w.err}\n`; exitCode = 1; }
        else exitCode = 0;
        this.vm.lastExitCode = exitCode;
        continue;
      }

      // Support simple `if [ "$?" -ne 0 ]; then ... fi`
      if (line.startsWith('if [')) {
        const condMatch = line.match(/\[\s*"?\$\?"?\s+-ne\s+0\s*\]/);
        const block = [];
        while (++i < rawLines.length && rawLines[i].trim() !== 'fi') {
          if (rawLines[i].trim() !== 'then') block.push(rawLines[i]);
        }
        if (condMatch && this.vm.lastExitCode !== 0) {
          const r = this.executeScript(block.join('\n'), { recordHistory: false });
          stdout += r.stdout; stderr += r.stderr; exitCode = r.exitCode;
          if (block.some(b => /\bexit\s+\d+/.test(b))) break;
        }
        continue;
      }

      if (/^exit\s+(\d+)$/.test(line)) {
        exitCode = parseInt(line.split(/\s+/)[1], 10);
        this.vm.lastExitCode = exitCode;
        break;
      }

      const res = this.executeLine(line, { recordHistory: opts.recordHistory ?? false });
      stdout += res.stdout;
      stderr += res.stderr;
      exitCode = res.exitCode;
      if (res.stoppedScript) break;
    }

    return { stdout, stderr, exitCode };
  }

  executeLine(rawInput, opts = {}) {
    const recordHistory = opts.recordHistory !== false;
    let line = rawInput.trim();
    if (!line) return { stdout: '', stderr: '', exitCode: 0 };

    // History expansion: !! and !N
    if (line === '!!') {
      if (!this.vm.history.length) return { stdout: '', stderr: 'bash: !!: event not found\n', exitCode: 1 };
      line = this.vm.history[this.vm.history.length - 1];
    } else if (/^!\d+$/.test(line)) {
      const idx = parseInt(line.slice(1), 10) - 1;
      if (!this.vm.history[idx]) return { stdout: '', stderr: `bash: ${line}: event not found\n`, exitCode: 1 };
      line = this.vm.history[idx];
    }

    if (recordHistory) this.vm.history.push(line);

    const stripped = stripComment(line);
    if (!stripped) return { stdout: '', stderr: '', exitCode: 0 };

    const seq = splitTopLevel(stripped, ['&&', '||', ';']);
    let totalOut = '', totalErr = '', lastCode = 0, lastOp = null;
    let special = {};

    for (const part of seq) {
      if (lastOp === '&&' && lastCode !== 0) { lastOp = part.op; continue; }
      if (lastOp === '||' && lastCode === 0) { lastOp = part.op; continue; }
      if (!part.text) { lastOp = part.op; continue; }

      const r = this._execPipeline(part.text);
      totalOut += r.stdout;
      totalErr += r.stderr;
      lastCode = r.exitCode;
      this.vm.lastExitCode = lastCode;
      if (r.clear) special.clear = true;
      if (r.interactive) special = { ...special, interactive: r.interactive, target: r.target, append: r.append };
      if (r.stoppedScript) { special.stoppedScript = true; break; }
      lastOp = part.op;
    }

    if (recordHistory) {
      this.vm.commandLog.push({
        raw: line,
        user: this.vm.currentUser,
        cwd: this.vm.cwd,
        exitCode: lastCode,
        stdout: totalOut,
        stderr: totalErr,
      });
    }

    return {
      stdout: totalOut,
      stderr: totalErr,
      exitCode: lastCode,
      explainer: explainCommand(stripped),
      ...special,
    };
  }

  _execPipeline(text) {
    let background = false;
    let clean = text.trim();
    if (clean.endsWith('&') && !clean.endsWith('&&') && !clean.endsWith('>&2')) {
      background = true;
      clean = clean.slice(0, -1).trim();
    }

    const stages = splitTopLevel(clean, ['|']);
    let pipeData = '';
    let totalErr = '';
    let lastCode = 0;
    let special = {};

    for (let i = 0; i < stages.length; i++) {
      const stageText = this.expandVars(stages[i].text);

      // Variable assignment: VAR=value
      const assignMatch = stageText.match(/^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
      if (assignMatch && !stageText.includes(' ') || (assignMatch && /^([A-Za-z_][A-Za-z0-9_]*)=(".*"|'.*')$/.test(stageText))) {
        const [, k, rawV] = assignMatch;
        const v = rawV.replace(/^["']|["']$/g, '');
        this.vm.env[k] = v;
        pipeData = '';
        lastCode = 0;
        continue;
      }

      // Extract redirections
      let redirOut = null, redirAppend = false, suppressErr = false, errToStderr = false;
      const rawTokens = tokenize(stageText);
      const cmdTokens = [];
      for (let ti = 0; ti < rawTokens.length; ti++) {
        const tv = rawTokens[ti].val;
        if (!rawTokens[ti].quoted && (tv === '>' || tv === '>>') && rawTokens[ti + 1]) {
          redirOut = rawTokens[++ti].val;
          redirAppend = tv === '>>';
        } else if (!rawTokens[ti].quoted && tv === '2>/dev/null') {
          suppressErr = true;
        } else if (!rawTokens[ti].quoted && tv === '>&2') {
          errToStderr = true;
        } else {
          cmdTokens.push(rawTokens[ti]);
        }
      }

      const expanded = this.expandTildeAndGlobs(cmdTokens);
      if (!expanded.length) continue;

      const cmd = expanded[0];
      const args = expanded.slice(1);

      // Interactive `cat > file` or `cat >> file`
      if (cmd === 'cat' && !args.length && redirOut && !pipeData) {
        return {
          stdout: '', stderr: '', exitCode: 0,
          interactive: 'cat', target: redirOut, append: redirAppend,
        };
      }

      let res;
      if (cmd === 'exit' && args[0] && /^\d+$/.test(args[0])) {
        return { stdout: '', stderr: '', exitCode: parseInt(args[0], 10), stoppedScript: true };
      } else if (cmd === 'bash' || cmd === 'sh') {
        if (!args[0]) { res = { stdout: '', stderr: '', exitCode: 0 }; }
        else {
          const rf = this.vm.readFile(args[0]);
          if (!rf.ok) res = { stdout: '', stderr: `${cmd}: ${rf.err}\n`, exitCode: 127 };
          else res = this.executeScript(rf.content, { recordHistory: false });
        }
      } else if (cmd.startsWith('./') || cmd.startsWith('/')) {
        const rf = this.vm.resolve(cmd);
        if (!rf.node) res = { stdout: '', stderr: `bash: ${cmd}: No such file or directory\n`, exitCode: 127 };
        else if (rf.node.type === 'dir') res = { stdout: '', stderr: `bash: ${cmd}: Is a directory\n`, exitCode: 126 };
        else if (!this.vm.checkPerm(rf.node, this.vm.currentUser, 'x')) {
          res = { stdout: '', stderr: `bash: ${cmd}: Permission denied (quên chmod +x ${cmd}?)\n`, exitCode: 126 };
        } else {
          res = this.executeScript(rf.node.content, { recordHistory: false });
        }
      } else {
        res = runBuiltin(this.vm, cmd, args, pipeData, {
          background,
          execSub: (subCmd) => this.executeLine(subCmd, { recordHistory: false }),
        });
      }

      if (res.clear) special.clear = true;
      if (res.interactive) return { ...res, stdout: '', stderr: totalErr };

      if (!suppressErr && res.stderr) totalErr += res.stderr;
      if (errToStderr && res.stdout) { totalErr += res.stdout; res.stdout = ''; }

      if (redirOut) {
        const w = this.vm.writeFile(redirOut, res.stdout, redirAppend);
        if (!w.ok) {
          totalErr += `bash: ${w.err}\n`;
          lastCode = 1;
        } else {
          pipeData = '';
          lastCode = res.exitCode;
        }
      } else {
        pipeData = res.stdout;
        lastCode = res.exitCode;
      }
    }

    return { stdout: pipeData, stderr: totalErr, exitCode: lastCode, ...special };
  }

  complete(input) {
    const parts = input.split(/\s+/);
    if (parts.length <= 1) {
      const pref = parts[0] || '';
      const hits = COMMAND_LIST.filter(c => c.startsWith(pref)).sort();
      return { hits, replaceFrom: 0 };
    }
    const last = parts[parts.length - 1];
    const replaceFrom = input.length - last.length;
    const hasSlash = last.includes('/');
    const dirPart = hasSlash ? last.slice(0, last.lastIndexOf('/') + 1) : '';
    const filePart = hasSlash ? last.slice(last.lastIndexOf('/') + 1) : last;
    const dirRes = this.vm.resolve(dirPart || '.');
    if (!dirRes.node || dirRes.node.type !== 'dir') return { hits: [], replaceFrom };
    const hits = Object.keys(dirRes.node.children)
      .filter(k => k.startsWith(filePart))
      .sort()
      .map(k => dirPart + k + (dirRes.node.children[k].type === 'dir' ? '/' : ''));
    return { hits, replaceFrom };
  }
}
