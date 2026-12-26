// Authentic Ubuntu Linux commands + concise Vietnamese flag explainer

import { formatMode, normalizePath, dirname, basename, simpleMd5 } from './vfs.js';

function matchWildcard(str, pattern) {
  const esc = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
  return new RegExp('^' + esc + '$').test(str);
}

function applyChmod(mode, spec) {
  if (/^[0-7]{3,4}$/.test(spec)) {
    return parseInt(spec, 8);
  }
  let m = mode;
  for (const part of spec.split(',')) {
    const match = part.match(/^([ugoa]*)([+\-=])([rwxXt]+)$/);
    if (!match) return null;
    let [, who, op, perms] = match;
    if (!who) who = 'a';
    let bitMask = 0;
    const permVal = (perms.includes('r') ? 4 : 0) | (perms.includes('w') ? 2 : 0) | (perms.includes('x') ? 1 : 0);
    if (who.includes('a') || who.includes('u')) bitMask |= permVal << 6;
    if (who.includes('a') || who.includes('g')) bitMask |= permVal << 3;
    if (who.includes('a') || who.includes('o')) bitMask |= permVal;
    if (perms.includes('t')) bitMask |= 0o1000;

    if (op === '+') m |= bitMask;
    else if (op === '-') m &= ~bitMask;
    else if (op === '=') {
      let clearMask = 0;
      if (who.includes('a') || who.includes('u')) clearMask |= 0o700;
      if (who.includes('a') || who.includes('g')) clearMask |= 0o070;
      if (who.includes('a') || who.includes('o')) clearMask |= 0o007;
      if (perms.includes('t')) clearMask |= 0o1000;
      m = (m & ~clearMask) | bitMask;
    }
  }
  return m;
}

function maskToCidr(mask) {
  const parts = mask.split('.').map(Number);
  if (parts.length !== 4 || parts.some(n => Number.isNaN(n) || n < 0 || n > 255)) return null;
  const bin = parts.map(n => n.toString(2).padStart(8, '0')).join('');
  if (!/^1*0*$/.test(bin)) return null;
  return bin.indexOf('0') === -1 ? 32 : bin.indexOf('0');
}

function calcBroadcast(ip, mask) {
  const ipP = ip.split('.').map(Number);
  const mP = mask.split('.').map(Number);
  if (ipP.length !== 4 || mP.length !== 4) return '';
  return ipP.map((b, i) => (b | (~mP[i] & 255))).join('.');
}

function ipClassInfo(ip) {
  const first = Number(ip.split('.')[0]);
  if (first >= 1 && first <= 126) return 'A';
  if (first === 127) return 'Loopback';
  if (first >= 128 && first <= 191) return 'B';
  if (first >= 192 && first <= 223) return 'C';
  return 'Other';
}

export const COMMAND_LIST = [
  'pwd', 'cd', 'ls', 'mkdir', 'touch', 'cp', 'mv', 'rm', 'cat', 'echo', 'head', 'tail', 'more', 'less',
  'grep', 'find', 'locate', 'updatedb', 'stat', 'tree', 'wc', 'basename', 'mktemp', 'chmod', 'chown', 'chgrp', 'umask',
  'sudo', 'su', 'whoami', 'who', 'w', 'id', 'groups', 'useradd', 'adduser', 'chpasswd', 'passwd', 'usermod', 'userdel',
  'groupadd', 'groupmod', 'groupdel', 'gpasswd',
  'lscpu', 'free', 'df', 'pydf', 'du', 'lsblk', 'fdisk', 'cfdisk', 'gdisk', 'parted', 'blkid', 'findmnt', 'hwinfo', 'mkfs.ext4', 'mkfs.ext2', 'mkfs',
  'mount', 'umount', 'rsync', 'md5sum', 'gzip', 'gunzip', 'tar',
  'ifconfig', 'ip', 'ping', 'wget', 'curl', 'netstat', 'ps', 'top', 'htop', 'sleep', 'jobs', 'fg', 'bg', 'kill', 'pkill', 'killall', 'renice',
  'vi', 'vim', 'nano', 'clear', 'history', 'date', 'hostname', 'uname', 'crontab', 'journalctl', 'logger', 'apt', 'dpkg', 'rpm', 'yum', 'dnf',
  'bash', 'sh', 'exit', 'logout', 'help', 'awk', 'eval',
];

export function explainCommand(rawLine) {
  const line = rawLine.trim();
  if (!line || line.startsWith('#')) return null;
  const cmd = line.split(/\s+/)[0];
  const map = {
    'sudo': 'Chạy lệnh với quyền root (sudo -i mở phiên root đầy đủ).',
    'su': 'Chuyển user (su - user tải môi trường user; -c chạy 1 lệnh rồi thoát).',
    'useradd': 'Tạo user mới (-m tạo /home, -s chọn shell; tránh -p text trần).',
    'chpasswd': 'Đặt mật khẩu không tương tác qua stdin (user:pass | chpasswd).',
    'groupadd': 'Tạo nhóm mới trong /etc/group.',
    'usermod': 'Sửa user (-aG thêm nhóm phụ giữ nhóm cũ, -l đổi tên, -d -m đổi home, -L/-U khóa/mở).',
    'gpasswd': 'Quản trị nhóm (-a thêm thành viên, -d gỡ thành viên).',
    'id': 'Xem UID, GID và danh sách các nhóm của user.',
    'mkdir': 'Tạo thư mục (-p tạo luôn thư mục cha nếu chưa có).',
    'ls': 'Liệt kê file/thư mục (-a cả file ẩn, -l chi tiết, -t theo thời gian, -d chính thư mục).',
    'chmod': 'Đổi quyền truy cập (r=4, w=2, x=1; hoặc ký hiệu u/g/o/a +/-/=; +t Sticky bit).',
    'chown': 'Đổi chủ sở hữu và nhóm sở hữu (user:group, -R đệ quy).',
    'chgrp': 'Đổi nhóm sở hữu của file/thư mục.',
    'umask': 'Mặt nạ loại quyền mặc định khi tạo file (666 & ~mask) và thư mục (777 & ~mask).',
    'cp': 'Sao chép file hoặc thư mục (-r đệ quy cho thư mục).',
    'mv': 'Di chuyển hoặc đổi tên (cần quyền w+x trên thư mục cha).',
    'rm': 'Xóa file/thư mục (-r đệ quy, -f bỏ qua hỏi; phụ thuộc quyền w+x thư mục cha).',
    'gzip': 'Nén 1 file định dạng .gz (-k giữ file gốc, -c xuất stdout giữ gốc, -d giải nén).',
    'tar': 'Đóng gói/nén thư mục (-c tạo, -z gzip, -j bzip2, -x giải nén, -t xem danh sách, -f tên file).',
    'lsblk': 'Xem cây ổ đĩa, phân vùng và mount point (-f hiện thêm filesystem & UUID).',
    'fdisk': 'Xem (-l) hoặc tạo phân vùng ổ đĩa MBR.',
    'mkfs.ext4': 'Định dạng phân vùng sang ext4 (LUÔN kiểm tra lsblk trước để tránh xóa /).',
    'mkfs.ext2': 'Định dạng phân vùng sang ext2.',
    'mount': 'Gắn thiết bị vào mount point (-o ro chỉ đọc; -t iso9660 cho CD-ROM).',
    'umount': 'Hủy gắn kết thiết bị (đồng bộ cache; báo busy nếu đang đứng trong mount point).',
    'findmnt': 'Kiểm chứng phân vùng đang được gắn vào mount point.',
    'rsync': 'Đồng bộ/sao lưu dữ liệu (-a giữ thuộc tính, -v chi tiết, -h dễ đọc, --partial giữ dở).',
    'md5sum': 'Tính mã băm MD5 để kiểm tra toàn vẹn file.',
    'ifconfig': 'Xem/cấu hình IP, netmask, broadcast, MTU của card mạng.',
    'ip': 'Công cụ mạng hiện đại (ip a, ip -br address, ip route).',
    'ping': 'Kiểm tra kết nối ICMP (-c 4 giới hạn 4 gói; không có -c sẽ chạy tới khi Ctrl+C).',
    'ps': 'Chụp danh sách tiến trình tĩnh (ps aux hiện toàn bộ hệ thống).',
    'top': 'Giám sát tiến trình thời gian thực (q để thoát; -b -n 1 chụp nhanh trong script).',
    'kill': 'Gửi tín hiệu theo PID (SIGTERM=15, SIGKILL=9, SIGSTOP=19, SIGCONT=18).',
    'pkill': 'Gửi tín hiệu kết thúc tiến trình theo tên.',
    'renice': 'Đổi độ ưu tiên tiến trình (-20 cao nhất đến +19 thấp nhất).',
    'jobs': 'Xem các tác vụ nền/tạm dừng của shell hiện tại (dùng kèm fg, bg, Ctrl+Z).',
    'grep': 'Lọc dòng theo chuỗi (-i không phân biệt hoa thường, -v đảo ngược, -r đệ quy).',
    'find': 'Tìm file trực tiếp trên cây thư mục (-name mẫu, -type f/d).',
    'locate': 'Tìm nhanh theo cơ sở dữ liệu chỉ mục (cập nhật bằng updatedb).',
    'head': 'Xem N dòng đầu của file (mặc định 10 dòng, KHÔNG phải ký tự).',
    'tail': 'Xem N dòng cuối của file (-f theo dõi ghi mới theo thời gian thực).',
    'blkid': 'Xem UUID và loại hệ thống tệp (FSTYPE) của các thiết bị khối.',
    'pydf': 'Phiên bản màu/trực quan của df viết bằng Python (cần cài thêm).',
    'cfdisk': 'Phân vùng đĩa giao diện văn bản bán đồ họa (tránh nhầm typo #cdisk).',
    'hwinfo': 'Liệt kê chi tiết thông tin phần cứng toàn hệ thống (--disk, --short).',
    'df': 'Xem dung lượng các filesystem đã mount (-h dễ đọc).',
    'du': 'Xem dung lượng chiếm dụng của thư mục/file (-sh tổng gọn).',
    'vi': 'Trình soạn thảo Vi (i nhập, Esc thoát nhập, :wq lưu & thoát, :q! thoát không lưu, dd xóa dòng).',
    'nano': 'Trình soạn thảo Nano (Ctrl+O lưu, Ctrl+X thoát).',
    'cat': 'In nội dung file (cat > file tạo/ghi đè từ bàn phím, kết thúc bằng Ctrl+D).',
  };
  return map[cmd] ? `<strong>${cmd}</strong>: ${map[cmd]}` : null;
}

export function runBuiltin(vm, cmd, args, stdin = '', shellCtx = {}) {
  const out = [];
  const err = [];
  let code = 0;

  const isRoot = () => vm.getUser(vm.currentUser)?.uid === 0;
  const requireRoot = (name) => {
    if (!isRoot()) {
      err.push(`${name}: Permission denied (cần quyền root — chạy sudo -i trước)`);
      code = 1;
      return false;
    }
    return true;
  };

  // Common exam typo warnings
  if (cmd === 'mkfs.etx4' || cmd === 'mkfs.etx2') {
    const fixed = cmd.replace('etx', 'ext');
    return { stdout: '', stderr: `bash: ${cmd}: command not found (Bẫy đề cũ! Đúng là: ${fixed})\n`, exitCode: 127 };
  }
  if (cmd === 'unmount') {
    return { stdout: '', stderr: `bash: unmount: command not found (Đúng là: umount — không có chữ 'n')\n`, exitCode: 127 };
  }
  if (cmd === 'zip' && args.some(a => a.endsWith('.gz'))) {
    return { stdout: '', stderr: `Cảnh báo bẫy đề cũ: Không dùng zip để nén .gz! Hãy dùng gzip hoặc tar -czvf.\n`, exitCode: 1 };
  }

  switch (cmd) {
    case 'pwd': {
      out.push(vm.cwd);
      break;
    }

    case 'cd': {
      const target = args[0] || '~';
      const u = vm.getUser(vm.currentUser);
      const abs = normalizePath(target, vm.cwd, u.home);
      const { node } = vm.resolve(abs);
      if (!node) { err.push(`bash: cd: ${target}: No such file or directory`); code = 1; break; }
      if (node.type !== 'dir') { err.push(`bash: cd: ${target}: Not a directory`); code = 1; break; }
      if (!vm.checkPerm(node, vm.currentUser, 'x')) { err.push(`bash: cd: ${target}: Permission denied`); code = 1; break; }
      vm.cwd = abs;
      break;
    }

    case 'echo': {
      const noNewline = args[0] === '-n';
      const txt = (noNewline ? args.slice(1) : args).join(' ');
      out.push(txt);
      return { stdout: txt + (noNewline ? '' : '\n'), stderr: '', exitCode: 0 };
    }

    case 'ls': {
      let showAll = false, longFmt = false, sortTime = false, dirOnly = false, human = false, showInode = false;
      const targets = [];
      for (const a of args) {
        if (a.startsWith('-') && a.length > 1) {
          if (a.includes('a')) showAll = true;
          if (a.includes('l')) longFmt = true;
          if (a.includes('t')) sortTime = true;
          if (a.includes('d')) dirOnly = true;
          if (a.includes('h')) human = true;
          if (a.includes('i')) showInode = true;
        } else targets.push(a);
      }
      if (!targets.length) targets.push('.');

      const fmtSize = (n) => {
        if (!human) return String(n).padStart(5, ' ');
        if (n >= 1048576) return (n / 1048576).toFixed(1) + 'M';
        if (n >= 1024) return (n / 1024).toFixed(1) + 'K';
        return String(n);
      };

      const fmtEntry = (name, node) => {
        const prefix = showInode ? `${node.inode} ` : '';
        if (!longFmt) return prefix + name;
        const mStr = formatMode(node);
        const links = node.type === 'dir' ? Object.keys(node.children).length + 2 : 1;
        const dStr = 'Dec 26 08:30';
        return `${prefix}${mStr} ${String(links).padStart(2)} ${node.owner.padEnd(8)} ${node.group.padEnd(8)} ${fmtSize(node.size)} ${dStr} ${name}`;
      };

      for (let ti = 0; ti < targets.length; ti++) {
        const t = targets[ti];
        const { abs, node } = vm.resolve(t);
        if (!node) { err.push(`ls: cannot access '${t}': No such file or directory`); code = 2; continue; }
        if (targets.length > 1 && node.type === 'dir' && !dirOnly) out.push(`${t}:`);
        if (node.type !== 'dir' || dirOnly) {
          out.push(fmtEntry(t === '.' ? '.' : (t.includes('/') ? t : basename(abs)), node));
          continue;
        }
        if (!vm.checkPerm(node, vm.currentUser, 'r')) {
          err.push(`ls: cannot open directory '${t}': Permission denied`);
          code = 2;
          continue;
        }
        let entries = Object.entries(node.children).map(([k, v]) => ({ name: k, node: v }));
        if (showAll) {
          const parentRes = vm.resolve(dirname(abs));
          entries.unshift({ name: '..', node: parentRes.node || node });
          entries.unshift({ name: '.', node });
        } else {
          entries = entries.filter(e => !e.name.startsWith('.'));
        }
        if (sortTime) entries.sort((a, b) => (b.node.mtime - a.node.mtime) || a.name.localeCompare(b.name));
        else entries.sort((a, b) => a.name.localeCompare(b.name));

        if (longFmt) {
          out.push(`total ${entries.length * 4}`);
          for (const e of entries) out.push(fmtEntry(e.name, e.node));
        } else {
          if (entries.length) out.push(entries.map(e => fmtEntry(e.name, e.node)).join('  '));
        }
      }
      break;
    }

    case 'mkdir': {
      const recursive = args.includes('-p');
      const paths = args.filter(a => !a.startsWith('-'));
      if (!paths.length) { err.push('mkdir: missing operand'); code = 1; break; }
      for (const p of paths) {
        const r = vm.mkdir(p, recursive);
        if (!r.ok) { err.push(r.err); code = 1; }
      }
      break;
    }

    case 'touch': {
      const paths = args.filter(a => !a.startsWith('-'));
      if (!paths.length) { err.push('touch: missing file operand'); code = 1; break; }
      for (const p of paths) {
        const existing = vm.resolve(p);
        if (existing.node) {
          if (vm.isReadOnlyMount(existing.mount)) { err.push(`touch: cannot touch '${p}': Read-only file system`); code = 1; }
          else existing.node.mtime = new Date();
        } else {
          const r = vm.writeFile(p, '', false);
          if (!r.ok) { err.push(`touch: cannot touch '${r.err}'`); code = 1; }
        }
      }
      break;
    }

    case 'cat': {
      const paths = args.filter(a => !a.startsWith('-'));
      if (!paths.length) {
        if (stdin) out.push(stdin.replace(/\n$/, ''));
        else return { interactive: 'cat', stdout: '', stderr: '', exitCode: 0 };
        break;
      }
      for (const p of paths) {
        const r = vm.readFile(p);
        if (!r.ok) { err.push(`cat: ${r.err}`); code = 1; }
        else out.push(r.content.replace(/\n$/, ''));
      }
      break;
    }

    case 'more':
    case 'less': {
      const p = args.find(a => !a.startsWith('-'));
      if (!p) { out.push(stdin.replace(/\n$/, '')); break; }
      const r = vm.readFile(p);
      if (!r.ok) { err.push(`${cmd}: ${r.err}`); code = 1; }
      else out.push(r.content.replace(/\n$/, '') + `\n--(${cmd}: nhấn q để thoát trong Terminal thật)--`);
      break;
    }

    case 'head':
    case 'tail': {
      let n = 10;
      let follow = false;
      const files = [];
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-f') follow = true;
        else if (a === '-n' && args[i + 1]) { n = Math.abs(parseInt(args[++i], 10)) || 10; }
        else if (/^-\d+$/.test(a)) { n = parseInt(a.slice(1), 10); }
        else if (!a.startsWith('-')) files.push(a);
      }
      const processText = (txt) => {
        const lines = txt.replace(/\n$/, '').split('\n');
        const slice = cmd === 'head' ? lines.slice(0, n) : lines.slice(-n);
        out.push(slice.join('\n'));
      };
      if (!files.length) {
        if (stdin) processText(stdin);
      } else {
        for (const f of files) {
          const r = vm.readFile(f);
          if (!r.ok) { err.push(`${cmd}: ${r.err}`); code = 1; }
          else {
            processText(r.content);
            if (follow) out.push(`[tail -f đang theo dõi ${f} — nhấn Ctrl+C để dừng trên Ubuntu thật]`);
          }
        }
      }
      break;
    }

    case 'cp': {
      const recursive = args.some(a => a === '-r' || a === '-R' || a === '-a');
      const paths = args.filter(a => !a.startsWith('-'));
      if (paths.length < 2) { err.push('cp: missing destination file operand'); code = 1; break; }
      const dstRaw = paths[paths.length - 1];
      const srcs = paths.slice(0, -1);
      const dstRes = vm.resolve(dstRaw);
      const primaryGrp = vm.getUserGroups(vm.currentUser)[0] || vm.currentUser;

      for (const s of srcs) {
        const sRes = vm.resolve(s);
        if (!sRes.node) { err.push(`cp: cannot stat '${s}': No such file or directory`); code = 1; continue; }
        if (sRes.node.type === 'dir' && !recursive) { err.push(`cp: -r not specified; omitting directory '${s}'`); code = 1; continue; }
        if (!vm.checkPerm(sRes.node, vm.currentUser, 'r')) { err.push(`cp: cannot open '${s}': Permission denied`); code = 1; continue; }

        let targetParent, targetName, targetMount;
        if (dstRes.node && dstRes.node.type === 'dir') {
          targetParent = dstRes.node;
          targetName = basename(sRes.abs);
          targetMount = dstRes.mount;
        } else {
          const p = vm.resolveParent(dstRaw);
          if (!p.parentNode) { err.push(`cp: cannot create '${dstRaw}': No such file or directory`); code = 1; continue; }
          targetParent = p.parentNode;
          targetName = p.name;
          targetMount = p.mount;
        }
        const wCheck = vm.canWriteInDir(targetParent, targetMount);
        if (!wCheck.ok) { err.push(`cp: cannot create '${dstRaw}': ${wCheck.err}`); code = 1; continue; }
        targetParent.children[targetName] = vm.cloneNode(sRes.node, vm.currentUser, primaryGrp);
      }
      break;
    }

    case 'mv': {
      const paths = args.filter(a => !a.startsWith('-'));
      if (paths.length < 2) { err.push('mv: missing destination file operand'); code = 1; break; }
      const dstRaw = paths[paths.length - 1];
      const srcs = paths.slice(0, -1);
      const dstRes = vm.resolve(dstRaw);

      for (const s of srcs) {
        const sParent = vm.resolveParent(s);
        const sNode = sParent.parentNode?.children[sParent.name];
        if (!sNode) { err.push(`mv: cannot stat '${s}': No such file or directory`); code = 1; continue; }
        const delCheck = vm.canDeleteInDir(sParent.parentNode, sNode, sParent.mount);
        if (!delCheck.ok) { err.push(`mv: cannot move '${s}': ${delCheck.err}`); code = 1; continue; }

        let targetParent, targetName, targetMount;
        if (dstRes.node && dstRes.node.type === 'dir') {
          targetParent = dstRes.node;
          targetName = sParent.name;
          targetMount = dstRes.mount;
        } else {
          const p = vm.resolveParent(dstRaw);
          if (!p.parentNode) { err.push(`mv: cannot move '${s}' to '${dstRaw}': No such file or directory`); code = 1; continue; }
          targetParent = p.parentNode;
          targetName = p.name;
          targetMount = p.mount;
        }
        const wCheck = vm.canWriteInDir(targetParent, targetMount);
        if (!wCheck.ok) { err.push(`mv: cannot move '${s}' to '${dstRaw}': ${wCheck.err}`); code = 1; continue; }
        delete sParent.parentNode.children[sParent.name];
        targetParent.children[targetName] = sNode;
      }
      break;
    }

    case 'rm': {
      const recursive = args.some(a => a.startsWith('-') && (a.includes('r') || a.includes('R')));
      const force = args.some(a => a.startsWith('-') && a.includes('f'));
      const paths = args.filter(a => !a.startsWith('-'));
      if (!paths.length) { err.push('rm: missing operand'); code = 1; break; }
      for (const p of paths) {
        const r = vm.resolveParent(p);
        const target = r.parentNode?.children[r.name];
        if (!target) {
          if (!force) { err.push(`rm: cannot remove '${p}': No such file or directory`); code = 1; }
          continue;
        }
        if (target.type === 'dir' && !recursive) { err.push(`rm: cannot remove '${p}': Is a directory`); code = 1; continue; }
        const delCheck = vm.canDeleteInDir(r.parentNode, target, r.mount);
        if (!delCheck.ok) { err.push(`rm: cannot remove '${p}': ${delCheck.err}`); code = 1; continue; }
        delete r.parentNode.children[r.name];
      }
      break;
    }

    case 'stat': {
      const paths = args.filter(a => !a.startsWith('-'));
      for (const p of paths) {
        const { abs, node } = vm.resolve(p);
        if (!node) { err.push(`stat: cannot stat '${p}': No such file or directory`); code = 1; continue; }
        const oct = (node.mode & 0o7777).toString(8).padStart(4, '0');
        out.push(`  File: ${abs}`);
        out.push(`  Size: ${node.size}\tInode: ${node.inode}\tType: ${node.type === 'dir' ? 'directory' : 'regular file'}`);
        out.push(`Access: (${oct}/${formatMode(node)})  Uid: (${vm.getUser(node.owner)?.uid ?? 0}/${node.owner})   Gid: (${vm.groups[node.group]?.gid ?? 0}/${node.group})`);
      }
      break;
    }

    case 'basename': {
      out.push(basename(args[0] || ''));
      break;
    }

    case 'mktemp': {
      const isDir = args.includes('-d');
      const tpl = args.find(a => !a.startsWith('-')) || '/tmp/tmp.XXXXXX';
      const rand = Math.random().toString(36).slice(2, 8);
      const p = tpl.replace(/X+$/, rand);
      const r = isDir ? vm.mkdir(p, true) : vm.writeFile(p, '', false);
      if (!r.ok) { err.push(r.err); code = 1; }
      else out.push(normalizePath(p, vm.cwd, vm.getUser().home));
      break;
    }

    case 'umask': {
      if (!args.length) {
        out.push(vm.umask.toString(8).padStart(4, '0'));
      } else {
        const val = parseInt(args[0], 8);
        if (Number.isNaN(val) || val < 0 || val > 0o777) { err.push(`bash: umask: ${args[0]}: octal number out of range`); code = 1; }
        else vm.umask = val;
      }
      break;
    }

    case 'chmod': {
      const recursive = args.includes('-R');
      const clean = args.filter(a => !a.startsWith('-') || /^-[rwxXt]+$/.test(a));
      // Handle symbolic modes starting with '-' like nothing usually, standard is u-w
      const filtered = args.filter(a => a !== '-R' && a !== '-v');
      if (filtered.length < 2) { err.push('chmod: missing operand'); code = 1; break; }
      const spec = filtered[0];
      const targets = filtered.slice(1);
      const walkApply = (node) => {
        const newMode = applyChmod(node.mode, spec);
        if (newMode === null) return false;
        node.mode = newMode;
        if (recursive && node.type === 'dir') {
          for (const ch of Object.values(node.children)) walkApply(ch);
        }
        return true;
      };
      for (const t of targets) {
        const { node, mount } = vm.resolve(t);
        if (!node) { err.push(`chmod: cannot access '${t}': No such file or directory`); code = 1; continue; }
        if (vm.isReadOnlyMount(mount)) { err.push(`chmod: changing permissions of '${t}': Read-only file system`); code = 1; continue; }
        if (!isRoot() && node.owner !== vm.currentUser) { err.push(`chmod: changing permissions of '${t}': Operation not permitted`); code = 1; continue; }
        if (!walkApply(node)) { err.push(`chmod: invalid mode: '${spec}'`); code = 1; }
      }
      break;
    }

    case 'chown':
    case 'chgrp': {
      const recursive = args.includes('-R');
      const filtered = args.filter(a => !a.startsWith('-'));
      if (filtered.length < 2) { err.push(`${cmd}: missing operand`); code = 1; break; }
      const spec = filtered[0];
      const targets = filtered.slice(1);
      let newOwner = null, newGroup = null;
      if (cmd === 'chgrp') {
        newGroup = spec;
      } else {
        const [uPart, gPart] = spec.split(':');
        if (uPart) newOwner = uPart;
        if (gPart) newGroup = gPart;
      }
      if (newOwner && !vm.users[newOwner]) { err.push(`${cmd}: invalid user: '${newOwner}'`); code = 1; break; }
      if (newGroup && !vm.groups[newGroup]) { err.push(`${cmd}: invalid group: '${newGroup}'`); code = 1; break; }
      if (newOwner && !isRoot()) { err.push(`${cmd}: Operation not permitted`); code = 1; break; }

      const walkSet = (node) => {
        if (newOwner) node.owner = newOwner;
        if (newGroup) node.group = newGroup;
        if (recursive && node.type === 'dir') {
          for (const ch of Object.values(node.children)) walkSet(ch);
        }
      };
      for (const t of targets) {
        const { node, mount } = vm.resolve(t);
        if (!node) { err.push(`${cmd}: cannot access '${t}': No such file or directory`); code = 1; continue; }
        if (vm.isReadOnlyMount(mount)) { err.push(`${cmd}: changing ownership of '${t}': Read-only file system`); code = 1; continue; }
        walkSet(node);
      }
      break;
    }

    case 'grep': {
      let ignoreCase = false, invert = false, recursive = false, extended = false, showLine = false;
      const rest = [];
      for (const a of args) {
        if (a.startsWith('-') && a.length > 1) {
          if (a.includes('i')) ignoreCase = true;
          if (a.includes('v')) invert = true;
          if (a.includes('r') || a.includes('R')) recursive = true;
          if (a.includes('E')) extended = true;
          if (a.includes('n')) showLine = true;
        } else rest.push(a);
      }
      const pattern = rest[0];
      const files = rest.slice(1);
      if (pattern === undefined) { err.push('grep: missing pattern'); code = 2; break; }
      let rx;
      try { rx = new RegExp(pattern, ignoreCase ? 'i' : ''); }
      catch { err.push(`grep: invalid regex '${pattern}'`); code = 2; break; }

      let matchedAny = false;
      const scanText = (txt, label = '') => {
        const lines = txt.replace(/\n$/, '').split('\n');
        lines.forEach((ln, idx) => {
          const hit = rx.test(ln);
          if (invert ? !hit : hit) {
            matchedAny = true;
            const pref = (label ? label + ':' : '') + (showLine ? `${idx + 1}:` : '');
            out.push(pref + ln);
          }
        });
      };

      if (!files.length) {
        if (stdin) scanText(stdin);
      } else {
        const expandFiles = [];
        for (const f of files) {
          const r = vm.resolve(f);
          if (!r.node) { err.push(`grep: ${f}: No such file or directory`); continue; }
          if (r.node.type === 'dir') {
            if (!recursive) { err.push(`grep: ${f}: Is a directory`); continue; }
            for (const entry of vm.getAllPaths(r.abs)) {
              if (entry.node.type === 'file') expandFiles.push({ label: entry.path, node: entry.node });
            }
          } else expandFiles.push({ label: files.length > 1 ? f : '', node: r.node });
        }
        for (const item of expandFiles) {
          if (vm.checkPerm(item.node, vm.currentUser, 'r')) scanText(item.node.content, item.label);
        }
      }
      if (!matchedAny && code === 0) code = 1;
      break;
    }

    case 'find': {
      const start = args[0] && !args[0].startsWith('-') ? args[0] : '.';
      const rest = args[0] && !args[0].startsWith('-') ? args.slice(1) : args;
      let namePat = null, typeFilter = null, maxDepth = 99;
      for (let i = 0; i < rest.length; i++) {
        if (rest[i] === '-name' && rest[i + 1]) namePat = rest[++i];
        else if (rest[i] === '-type' && rest[i + 1]) typeFilter = rest[++i];
        else if (rest[i] === '-maxdepth' && rest[i + 1]) maxDepth = parseInt(rest[++i], 10);
      }
      const startRes = vm.resolve(start);
      if (!startRes.node) { err.push(`find: '${start}': No such file or directory`); code = 1; break; }
      const entries = vm.getAllPaths(startRes.abs, maxDepth);
      for (const e of entries) {
        if (typeFilter === 'f' && e.node.type !== 'file') continue;
        if (typeFilter === 'd' && e.node.type !== 'dir') continue;
        if (namePat && !matchWildcard(basename(e.path), namePat)) continue;
        let display = e.path;
        if (start === '.') display = e.path === startRes.abs ? '.' : '.' + e.path.slice(startRes.abs === '/' ? 0 : startRes.abs.length);
        out.push(display);
      }
      break;
    }

    case 'locate': {
      const pat = args.find(a => !a.startsWith('-'));
      if (!pat) { err.push('locate: missing pattern'); code = 1; break; }
      const all = vm.getAllPaths('/');
      for (const e of all) {
        if (pat.includes('*') ? matchWildcard(e.path, pat.startsWith('*') ? pat : '*' + pat + '*') : e.path.includes(pat)) {
          out.push(e.path);
        }
      }
      break;
    }

    case 'updatedb': {
      if (!requireRoot('updatedb')) break;
      out.push('Database mlocate đã được cập nhật.');
      break;
    }

    case 'tree': {
      const target = args[0] || '.';
      const r = vm.resolve(target);
      if (!r.node) { err.push(`${target} [error opening dir]`); code = 1; break; }
      out.push(target);
      const walk = (node, prefix) => {
        if (node.type !== 'dir') return;
        const keys = Object.keys(node.children).filter(k => !k.startsWith('.')).sort();
        keys.forEach((k, i) => {
          const last = i === keys.length - 1;
          out.push(`${prefix}${last ? '└── ' : '├── '}${k}`);
          if (node.children[k].type === 'dir') walk(node.children[k], prefix + (last ? '    ' : '│   '));
        });
      };
      walk(r.node, '');
      break;
    }

    case 'wc': {
      const txt = args.length && !args[0].startsWith('-') ? (vm.readFile(args[0]).content || '') : stdin;
      const lines = txt ? txt.replace(/\n$/, '').split('\n').length : 0;
      const words = txt.trim() ? txt.trim().split(/\s+/).length : 0;
      out.push(`${lines} ${words} ${txt.length}`);
      break;
    }

    // --- USER & GROUP ---
    case 'whoami': out.push(vm.currentUser); break;
    case 'who':
    case 'w': {
      out.push(`${vm.currentUser.padEnd(10)} pts/0        2026-12-26 08:30 (localhost)`);
      break;
    }

    case 'id': {
      const target = args[0] || vm.currentUser;
      const u = vm.users[target];
      if (!u) { err.push(`id: '${target}': no such user`); code = 1; break; }
      const pGrp = Object.values(vm.groups).find(g => g.gid === u.gid);
      const grps = vm.getUserGroups(target).map(gn => `${vm.groups[gn]?.gid ?? 0}(${gn})`);
      out.push(`uid=${u.uid}(${u.name}) gid=${u.gid}(${pGrp ? pGrp.name : u.name}) groups=${grps.join(',')}`);
      break;
    }

    case 'groups': {
      const target = args[0] || vm.currentUser;
      if (!vm.users[target]) { err.push(`groups: '${target}': no such user`); code = 1; break; }
      out.push(`${target} : ${vm.getUserGroups(target).join(' ')}`);
      break;
    }

    case 'sudo': {
      if (args[0] === '-i' || args[0] === 'su') {
        vm.userStack.push({ user: vm.currentUser, cwd: vm.cwd });
        vm.currentUser = 'root';
        vm.cwd = '/root';
        break;
      }
      if (!args.length) { err.push('usage: sudo -i | sudo <command>'); code = 1; break; }
      const prev = vm.currentUser;
      vm.currentUser = 'root';
      const subRes = shellCtx.execSub ? shellCtx.execSub(args.join(' ')) : runBuiltin(vm, args[0], args.slice(1), stdin, shellCtx);
      vm.currentUser = prev;
      return subRes;
    }

    case 'su': {
      let login = false, target = 'root', cmdStr = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-' || args[i] === '-l') login = true;
        else if (args[i] === '-c' && args[i + 1] !== undefined) cmdStr = args[++i];
        else target = args[i];
      }
      const u = vm.users[target];
      if (!u) { err.push(`su: user ${target} does not exist`); code = 1; break; }
      if (cmdStr !== null) {
        const prevUser = vm.currentUser;
        const prevCwd = vm.cwd;
        vm.currentUser = target;
        if (login) vm.cwd = u.home;
        const sub = shellCtx.execSub ? shellCtx.execSub(cmdStr) : { stdout: '', stderr: '', exitCode: 0 };
        vm.currentUser = prevUser;
        vm.cwd = prevCwd;
        return sub;
      }
      vm.userStack.push({ user: vm.currentUser, cwd: vm.cwd });
      vm.currentUser = target;
      if (login) vm.cwd = u.home;
      break;
    }

    case 'exit':
    case 'logout': {
      if (vm.userStack.length) {
        const prev = vm.userStack.pop();
        vm.currentUser = prev.user;
        vm.cwd = prev.cwd;
        out.push('logout');
      } else {
        out.push('Đang ở phiên gốc (dùng Khôi phục máy ảo sạch để reset).');
      }
      break;
    }

    case 'useradd': {
      if (!requireRoot('useradd')) break;
      let createHome = false, shell = '/bin/sh', homeDir = null, passArg = null, extraGrps = [], primaryG = null, username = null;
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-m') createHome = true;
        else if (a === '-s') shell = args[++i];
        else if (a === '-d') homeDir = args[++i];
        else if (a === '-p') passArg = args[++i];
        else if (a === '-G') extraGrps = (args[++i] || '').split(',').filter(Boolean);
        else if (a === '-g') primaryG = args[++i];
        else if (!a.startsWith('-')) username = a;
      }
      if (!username) { err.push('Usage: useradd [options] LOGIN'); code = 2; break; }
      if (vm.users[username]) { err.push(`useradd: user '${username}' already exists`); code = 9; break; }

      const uid = vm.nextUid++;
      let gid;
      if (primaryG && vm.groups[primaryG]) {
        gid = vm.groups[primaryG].gid;
      } else {
        gid = vm.nextGid++;
        vm.groups[username] = { name: username, gid, members: [] };
      }
      const home = homeDir || `/home/${username}`;
      const plainWarn = Boolean(passArg && !passArg.startsWith('$'));
      vm.users[username] = {
        name: username, uid, gid, comment: '', home, shell,
        passHash: passArg || '!', locked: !passArg, plainPassWarning: plainWarn,
      };
      for (const g of extraGrps) {
        if (vm.groups[g] && !vm.groups[g].members.includes(username)) vm.groups[g].members.push(username);
      }
      if (createHome) {
        const pGrpName = Object.values(vm.groups).find(g => g.gid === gid)?.name || username;
        vm._forceMkdir(home, username, pGrpName, 0o755);
      }
      vm.syncEtcFiles();
      if (plainWarn) {
        out.push(`⚠️ Cảnh báo: -p nhận chuỗi mã hóa hash! Ghi plain text '${passArg}' sẽ không đăng nhập được. Nên dùng: echo "${username}:${passArg}" | chpasswd`);
      }
      break;
    }

    case 'adduser': {
      if (!requireRoot('adduser')) break;
      const username = args.find(a => !a.startsWith('-'));
      if (!username) { err.push('adduser: missing username'); code = 1; break; }
      if (vm.users[username]) { err.push(`adduser: The user '${username}' already exists.`); code = 1; break; }
      const r = runBuiltin(vm, 'useradd', ['-m', '-s', '/bin/bash', username], '', shellCtx);
      out.push(`Adding user '${username}' ... (lưu ý: trong Bash script ưu tiên useradd -m + chpasswd)`);
      if (r.stderr) err.push(r.stderr.trim());
      break;
    }

    case 'chpasswd': {
      if (!requireRoot('chpasswd')) break;
      const lines = stdin.trim().split('\n').filter(Boolean);
      if (!lines.length) { err.push('chpasswd: cần truyền stdin dạng echo "user:pass" | chpasswd'); code = 1; break; }
      for (const ln of lines) {
        const idx = ln.indexOf(':');
        if (idx < 1) { err.push(`chpasswd: invalid line '${ln}'`); code = 1; continue; }
        const uName = ln.slice(0, idx).trim();
        const pass = ln.slice(idx + 1);
        const u = vm.users[uName];
        if (!u) { err.push(`chpasswd: user '${uName}' does not exist`); code = 1; continue; }
        u.passHash = `$6$${simpleMd5(uName + ':' + pass).slice(0, 12)}`;
        u.plainPass = pass;
        u.locked = false;
        u.plainPassWarning = false;
      }
      vm.syncEtcFiles();
      break;
    }

    case 'passwd': {
      const target = args[0] || vm.currentUser;
      if (!vm.users[target]) { err.push(`passwd: user '${target}' does not exist`); code = 1; break; }
      if (target !== vm.currentUser && !requireRoot('passwd')) break;
      out.push(`passwd: password updated successfully for ${target} (mô phỏng nhanh; trong script dùng chpasswd)`);
      vm.users[target].locked = false;
      vm.syncEtcFiles();
      break;
    }

    case 'groupadd': {
      if (!requireRoot('groupadd')) break;
      const gName = args.find(a => !a.startsWith('-'));
      if (!gName) { err.push('Usage: groupadd GROUP'); code = 2; break; }
      if (vm.groups[gName]) { err.push(`groupadd: group '${gName}' already exists`); code = 9; break; }
      vm.groups[gName] = { name: gName, gid: vm.nextGid++, members: [] };
      vm.syncEtcFiles();
      break;
    }

    case 'groupmod': {
      if (!requireRoot('groupmod')) break;
      let newName = null, oldName = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n') newName = args[++i];
        else if (!args[i].startsWith('-')) oldName = args[i];
      }
      if (!oldName || !vm.groups[oldName] || !newName) { err.push('Usage: groupmod -n NEW_NAME OLD_NAME'); code = 1; break; }
      const g = vm.groups[oldName];
      delete vm.groups[oldName];
      g.name = newName;
      vm.groups[newName] = g;
      vm.syncEtcFiles();
      break;
    }

    case 'groupdel': {
      if (!requireRoot('groupdel')) break;
      const gName = args[0];
      if (!gName || !vm.groups[gName]) { err.push(`groupdel: group '${gName}' does not exist`); code = 6; break; }
      delete vm.groups[gName];
      vm.syncEtcFiles();
      break;
    }

    case 'gpasswd': {
      if (!requireRoot('gpasswd')) break;
      let mode = null, uName = null, gName = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-a') { mode = 'a'; uName = args[++i]; }
        else if (args[i] === '-d') { mode = 'd'; uName = args[++i]; }
        else if (!args[i].startsWith('-')) gName = args[i];
      }
      if (!mode || !uName || !gName || !vm.groups[gName] || !vm.users[uName]) {
        err.push('Usage: gpasswd -a|-d USER GROUP'); code = 1; break;
      }
      const grp = vm.groups[gName];
      if (mode === 'a') {
        if (!grp.members.includes(uName)) grp.members.push(uName);
        out.push(`Adding user ${uName} to group ${gName}`);
      } else {
        grp.members = grp.members.filter(m => m !== uName);
        out.push(`Removing user ${uName} from group ${gName}`);
      }
      vm.syncEtcFiles();
      break;
    }

    case 'usermod': {
      if (!requireRoot('usermod')) break;
      let append = false, groupsList = null, primaryG = null, newLogin = null, newHome = null, moveHome = false, lock = false, unlock = false, user = null;
      for (let i = 0; i < args.length; i++) {
        const a = args[i];
        if (a === '-a') append = true;
        else if (a === '-aG') { append = true; groupsList = (args[++i] || '').split(',').filter(Boolean); }
        else if (a === '-G') groupsList = (args[++i] || '').split(',').filter(Boolean);
        else if (a === '-g') primaryG = args[++i];
        else if (a === '-l') newLogin = args[++i];
        else if (a === '-d') newHome = args[++i];
        else if (a === '-m') moveHome = true;
        else if (a === '-L') lock = true;
        else if (a === '-U') unlock = true;
        else if (!a.startsWith('-')) user = a;
      }
      if (!user || !vm.users[user]) { err.push(`usermod: user '${user || ''}' does not exist`); code = 6; break; }
      const u = vm.users[user];

      if (primaryG) {
        if (!vm.groups[primaryG]) { err.push(`usermod: group '${primaryG}' does not exist`); code = 6; break; }
        u.gid = vm.groups[primaryG].gid;
      }
      if (groupsList) {
        for (const g of groupsList) {
          if (!vm.groups[g]) { err.push(`usermod: group '${g}' does not exist`); code = 6; break; }
        }
        if (code !== 0) break;
        if (!append) {
          for (const g of Object.values(vm.groups)) g.members = g.members.filter(m => m !== user);
        }
        for (const g of groupsList) {
          if (!vm.groups[g].members.includes(user)) vm.groups[g].members.push(user);
        }
      }
      if (newHome) {
        const parentRes = vm.resolve(dirname(newHome));
        if (moveHome && !parentRes.node) { err.push(`usermod: cannot create directory ${newHome}: No such file or directory`); code = 12; break; }
        if (moveHome && vm.resolve(u.home).node) {
          runBuiltin(vm, 'mv', [u.home, newHome], '', shellCtx);
        }
        u.home = newHome;
      }
      if (lock) u.locked = true;
      if (unlock) u.locked = false;
      if (newLogin) {
        if (vm.users[newLogin]) { err.push(`usermod: user '${newLogin}' already exists`); code = 9; break; }
        delete vm.users[user];
        u.name = newLogin;
        vm.users[newLogin] = u;
        for (const g of Object.values(vm.groups)) {
          g.members = g.members.map(m => (m === user ? newLogin : m));
        }
        // Note: home dir and primary group name do NOT auto-rename (accurate Linux behavior!)
        const updateOwners = (node) => {
          if (node.owner === user) node.owner = newLogin;
          if (node.type === 'dir') Object.values(node.children).forEach(updateOwners);
        };
        updateOwners(vm.root);
      }
      vm.syncEtcFiles();
      break;
    }

    case 'userdel': {
      if (!requireRoot('userdel')) break;
      const removeHome = args.includes('-r');
      const uName = args.find(a => !a.startsWith('-'));
      if (!uName || !vm.users[uName]) { err.push(`userdel: user '${uName || ''}' does not exist`); code = 6; break; }
      const home = vm.users[uName].home;
      delete vm.users[uName];
      for (const g of Object.values(vm.groups)) g.members = g.members.filter(m => m !== uName);
      if (removeHome) runBuiltin(vm, 'rm', ['-rf', home], '', shellCtx);
      vm.syncEtcFiles();
      break;
    }

    // --- DISK, MOUNT & ARCHIVE ---
    case 'lscpu': {
      out.push('Architecture:            x86_64');
      out.push('CPU op-mode(s):          32-bit, 64-bit');
      out.push('CPU(s):                  4');
      out.push('Model name:              Intel(R) Core(TM) i5-12400 @ 2.50GHz (VM)');
      out.push('Virtualization:          VT-x');
      break;
    }

    case 'free': {
      const h = args.includes('-h');
      out.push('               total        used        free      shared  buff/cache   available');
      out.push(h
        ? 'Mem:           3.8Gi       812Mi       2.1Gi        24Mi       940Mi       2.8Gi'
        : 'Mem:         4015104      831488     2203648       24576      962560     2936832');
      out.push(h
        ? 'Swap:          2.0Gi          0B       2.0Gi'
        : 'Swap:        2097148           0     2097148');
      break;
    }

    case 'df':
    case 'pydf': {
      out.push('Filesystem      Size  Used Avail Use% Mounted on');
      for (const m of vm.mounts) {
        const dev = vm.devices[m.device];
        const sz = dev ? dev.size : '1G';
        const use = m.target === '/' ? '34%' : (m.fstype === 'iso9660' ? '100%' : '2%');
        out.push(`${m.device.padEnd(15)} ${sz.padStart(4)}  ${m.target === '/' ? '6.5G' : '24M '}  ${m.target === '/' ? '12.5G' : '970M'} ${use.padStart(4)} ${m.target}`);
      }
      break;
    }

    case 'cfdisk':
    case 'gdisk': {
      out.push(`${cmd}: Công cụ phân vùng đĩa (${cmd === 'gdisk' ? 'chuẩn GPT' : 'giao diện văn bản bán đồ họa MBR/GPT'}). Các phân vùng hiện có: /dev/sda1 (/), /dev/sdb1 (Primary), /dev/sdb2 (Extended), /dev/sdb5 (Logical).`);
      break;
    }

    case 'hwinfo': {
      out.push('disk:');
      out.push('  /dev/sda             VMware Virtual NVMe/SATA Disk (20 GB)');
      out.push('  /dev/sdb             VMware Virtual Lab Disk (2 GB)');
      out.push('cdrom:');
      out.push('  /dev/sr0             VMware Virtual IDE CDROM Drive');
      out.push('network:');
      out.push('  ens33                Intel 82545EM Gigabit Ethernet');
      break;
    }

    case 'du': {
      const summary = args.some(a => a.startsWith('-') && a.includes('s'));
      const target = args.find(a => !a.startsWith('-')) || '.';
      const r = vm.resolve(target);
      if (!r.node) { err.push(`du: cannot access '${target}': No such file or directory`); code = 1; break; }
      const calc = (node) => {
        if (node.type !== 'dir') return Math.max(4, Math.ceil(node.size / 1024));
        return 4 + Object.values(node.children).reduce((s, c) => s + calc(c), 0);
      };
      if (summary || r.node.type !== 'dir') {
        out.push(`${calc(r.node)}K\t${target}`);
      } else {
        for (const [k, v] of Object.entries(r.node.children)) {
          if (v.type === 'dir') out.push(`${calc(v)}K\t${target}/${k}`);
        }
        out.push(`${calc(r.node)}K\t${target}`);
      }
      break;
    }

    case 'lsblk': {
      const showFs = args.includes('-f');
      const target = args.find(a => !a.startsWith('-'));
      const mntOf = (devPath) => vm.mounts.find(m => m.device === devPath)?.target || '';
      if (showFs) out.push('NAME   FSTYPE  FSVER LABEL       UUID                MOUNTPOINT');
      else out.push('NAME   MAJ:MIN RM  SIZE RO TYPE MOUNTPOINT');

      const renderDev = (devPath, prefix = '') => {
        const d = vm.devices[devPath];
        if (!d) return;
        const mp = mntOf(devPath);
        if (showFs) {
          out.push(`${(prefix + d.name).padEnd(8)} ${(d.fstype || '').padEnd(7)}       ${(d.label || '').padEnd(11)} ${(d.uuid || '').padEnd(19)} ${mp}`);
        } else {
          out.push(`${(prefix + d.name).padEnd(8)} 8:0    ${d.type === 'rom' ? '1' : '0'} ${d.size.padStart(5)}  ${d.readOnlyDevice ? '1' : '0'} ${d.type.padEnd(4)} ${mp}`);
        }
      };

      if (target) {
        if (!vm.devices[target]) { err.push(`lsblk: ${target}: not a block device`); code = 32; break; }
        renderDev(target);
      } else {
        renderDev('/dev/sda'); renderDev('/dev/sda1', '└─');
        renderDev('/dev/sdb'); renderDev('/dev/sdb1', '├─'); renderDev('/dev/sdb2', '├─'); renderDev('/dev/sdb5', '└─');
        renderDev('/dev/sr0');
      }
      break;
    }

    case 'fdisk':
    case 'parted': {
      if (args.includes('-l') || !args.length) {
        out.push('Disk /dev/sda: 20 GiB (System root /)');
        out.push('Device     Boot Start      End  Sectors Size Id Type');
        out.push('/dev/sda1  *     2048 41943039 41940992  20G 83 Linux (mounted /)');
        out.push('');
        out.push('Disk /dev/sdb: 2 GiB (Lab practice disk)');
        out.push('Device     Boot   Start     End Sectors  Size Id Type');
        out.push(`/dev/sdb1          2048 2099199 2097152    1G 83 Linux (${vm.devices['/dev/sdb1'].fstype || 'raw'})`);
        out.push('/dev/sdb2       2099200 4194303 2095104    1G  5 Extended');
        out.push(`/dev/sdb5       2101248 4194303 2093056  900M 83 Linux (${vm.devices['/dev/sdb5'].fstype || 'raw'})`);
      } else {
        out.push(`fdisk ${args[0]}: Phân vùng /dev/sdb1 (Primary) và /dev/sdb5 (Logical) đã sẵn sàng để thực hành mkfs/mount.`);
      }
      break;
    }

    case 'blkid': {
      for (const [p, d] of Object.entries(vm.devices)) {
        if (d.fstype) out.push(`${p}: UUID="${d.uuid}" TYPE="${d.fstype}"`);
      }
      break;
    }

    case 'findmnt': {
      const target = args.find(a => !a.startsWith('-'));
      const list = target ? vm.mounts.filter(m => m.target === normalizePath(target, vm.cwd, vm.getUser().home)) : vm.mounts;
      if (!list.length) { code = 1; break; }
      out.push('TARGET         SOURCE    FSTYPE  OPTIONS');
      for (const m of list) out.push(`${m.target.padEnd(14)} ${m.device.padEnd(9)} ${m.fstype.padEnd(7)} ${m.options.join(',')}`);
      break;
    }

    case 'mkfs':
    case 'mkfs.ext4':
    case 'mkfs.ext2': {
      if (!requireRoot(cmd)) break;
      let fsType = cmd === 'mkfs.ext2' ? 'ext2' : 'ext4';
      let devPath = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-t') fsType = args[++i];
        else if (!args[i].startsWith('-')) devPath = args[i];
      }
      if (!devPath || !vm.devices[devPath]) { err.push(`${cmd}: device '${devPath || ''}' not found`); code = 1; break; }
      const d = vm.devices[devPath];
      if (d.protected) { err.push(`${cmd}: ${devPath} đang chứa hệ điều hành '/' — CHẶN ĐỂ AN TOÀN! Hãy dùng /dev/sdb1 hoặc /dev/sdb5.`); code = 1; break; }
      if (d.isExtended) { err.push(`${cmd}: ${devPath} là Extended partition (chỉ chứa Logical) — không format trực tiếp! Dùng /dev/sdb1 hoặc /dev/sdb5.`); code = 1; break; }
      if (d.readOnlyDevice) { err.push(`${cmd}: ${devPath} is read-only CD-ROM`); code = 1; break; }
      if (vm.mounts.some(m => m.device === devPath)) { err.push(`${cmd}: ${devPath} is mounted; will not make a filesystem here! (hãy umount trước)`); code = 1; break; }
      d.fstype = fsType;
      d.fsRoot = vm._makeDir('root', 'root', 0o755);
      d.fsRoot.children['lost+found'] = vm._makeDir('root', 'root', 0o700);
      out.push(`mke2fs 1.46.5 (30-Dec-2021)`);
      out.push(`Creating filesystem (${fsType}) on ${devPath} ... done`);
      break;
    }

    case 'mount': {
      if (!args.length) {
        for (const m of vm.mounts) out.push(`${m.device} on ${m.target} type ${m.fstype} (${m.options.join(',')})`);
        break;
      }
      if (!requireRoot('mount')) break;
      let fsType = null, opts = ['rw'];
      const pos = [];
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-t') fsType = args[++i];
        else if (args[i] === '-o') opts = (args[++i] || '').split(',');
        else if (!args[i].startsWith('-')) pos.push(args[i]);
      }
      if (pos.length < 2) { err.push('Usage: mount [-t fstype] [-o ro|rw] <device> <dir>'); code = 1; break; }
      const [devPath, targetRaw] = pos;
      const dev = vm.devices[devPath];
      if (!dev) { err.push(`mount: special device ${devPath} does not exist`); code = 32; break; }
      if (dev.isExtended || !dev.fsRoot) { err.push(`mount: wrong fs type or extended partition on ${devPath}`); code = 32; break; }
      const targetRes = vm.resolve(targetRaw);
      if (!targetRes.node || targetRes.node.type !== 'dir') { err.push(`mount: ${targetRaw}: mount point does not exist`); code = 32; break; }
      if (vm.mounts.some(m => m.target === targetRes.abs)) { err.push(`mount: ${targetRes.abs}: already mounted`); code = 32; break; }
      if (dev.readOnlyDevice && !opts.includes('ro')) {
        opts = ['ro'];
        out.push(`mount: ${targetRes.abs}: WARNING: source write-protected, mounted read-only.`);
      }
      vm.mounts.push({
        device: devPath,
        target: targetRes.abs,
        fstype: fsType || dev.fstype || 'ext4',
        options: opts,
        fsRoot: dev.fsRoot,
      });
      break;
    }

    case 'umount': {
      if (!requireRoot('umount')) break;
      const targetRaw = args.find(a => !a.startsWith('-'));
      if (!targetRaw) { err.push('umount: bad usage'); code = 1; break; }
      const abs = normalizePath(targetRaw, vm.cwd, vm.getUser().home);
      const idx = vm.mounts.findIndex(m => m.target === abs || m.device === targetRaw);
      if (idx <= 0) { err.push(`umount: ${targetRaw}: not mounted`); code = 32; break; }
      const m = vm.mounts[idx];
      if (vm.cwd === m.target || vm.cwd.startsWith(m.target + '/')) {
        err.push(`umount: ${m.target}: target is busy. (đang đứng trong thư mục mount — hãy cd / trước!)`);
        code = 32;
        break;
      }
      vm.mounts.splice(idx, 1);
      break;
    }

    case 'rsync': {
      const paths = args.filter(a => !a.startsWith('-'));
      if (paths.length < 2) { err.push('rsync: missing source/destination'); code = 1; break; }
      const [src, dst] = paths;
      const r = runBuiltin(vm, 'cp', ['-r', src, dst], '', shellCtx);
      if (r.exitCode !== 0) return { stdout: '', stderr: r.stderr.replace(/^cp:/, 'rsync:'), exitCode: r.exitCode };
      out.push('sending incremental file list');
      out.push(basename(src));
      out.push('sent 218 bytes  received 35 bytes  total size ok (local whole-file mode)');
      break;
    }

    case 'md5sum': {
      const files = args.filter(a => !a.startsWith('-'));
      for (const f of files) {
        const r = vm.readFile(f);
        if (!r.ok) { err.push(`md5sum: ${r.err}`); code = 1; }
        else out.push(`${simpleMd5(r.content)}  ${f}`);
      }
      break;
    }

    case 'gzip':
    case 'gunzip': {
      const decompress = cmd === 'gunzip' || args.includes('-d');
      const keep = args.includes('-k');
      const toStdout = args.includes('-c');
      const files = args.filter(a => !a.startsWith('-'));
      if (!files.length) { err.push(`${cmd}: missing file`); code = 1; break; }
      for (const f of files) {
        const r = vm.readFile(f);
        if (!r.ok) { err.push(`${cmd}: ${r.err}`); code = 1; continue; }
        if (decompress) {
          const plain = r.content.replace(/^\[GZIP\]\n/, '');
          if (toStdout) out.push(plain);
          else {
            const outPath = f.endsWith('.gz') ? f.slice(0, -3) : f + '.out';
            const w = vm.writeFile(outPath, plain, false);
            if (!w.ok) { err.push(`${cmd}: ${w.err}`); code = 1; continue; }
            if (!keep) runBuiltin(vm, 'rm', ['-f', f], '', shellCtx);
          }
        } else {
          const gzContent = `[GZIP]\n${r.content}`;
          if (toStdout) {
            out.push(gzContent);
          } else {
            const w = vm.writeFile(f + '.gz', gzContent, false);
            if (!w.ok) { err.push(`${cmd}: ${w.err}`); code = 1; continue; }
            if (!keep) runBuiltin(vm, 'rm', ['-f', f], '', shellCtx);
          }
        }
      }
      break;
    }

    case 'tar': {
      const flags = args.filter(a => a.startsWith('-')).join('');
      const nonFlags = args.filter(a => !a.startsWith('-'));
      const isCreate = flags.includes('c');
      const isList = flags.includes('t');
      const isExtract = flags.includes('x');
      const isGz = flags.includes('z');
      const isBz2 = flags.includes('j');
      const verbose = flags.includes('v');
      const archive = nonFlags[0];
      const targets = nonFlags.slice(1);

      if (!archive) { err.push('tar: missing archive filename'); code = 2; break; }
      if (isCreate) {
        if (!targets.length) { err.push('tar: Cowardly refusing to create an empty archive'); code = 2; break; }
        const entries = [];
        for (const t of targets) {
          const r = vm.resolve(t);
          if (!r.node) { err.push(`tar: ${t}: Cannot stat: No such file or directory`); code = 2; continue; }
          for (const e of vm.getAllPaths(r.abs)) entries.push(e.path);
        }
        const algo = isGz ? 'GZIP' : isBz2 ? 'BZIP2' : 'TAR_UNCOMPRESSED';
        const payload = `[ARCHIVE:${algo}]\n` + entries.join('\n') + '\n';
        const w = vm.writeFile(archive, payload, false);
        if (!w.ok) { err.push(`tar: ${w.err}`); code = 2; break; }
        if (verbose) out.push(...entries);
      } else if (isList) {
        const r = vm.readFile(archive);
        if (!r.ok) { err.push(`tar: ${r.err}`); code = 2; break; }
        out.push(...r.content.split('\n').slice(1).filter(Boolean));
      } else if (isExtract) {
        const r = vm.readFile(archive);
        if (!r.ok) { err.push(`tar: ${r.err}`); code = 2; break; }
        const list = r.content.split('\n').slice(1).filter(Boolean);
        if (verbose) out.push(...list);
        out.push(`Extracted ${list.length} entries from ${archive}`);
      }
      break;
    }

    // --- NETWORK & PROCESSES ---
    case 'ifconfig': {
      const showIf = (iface) => {
        const flags = iface.up ? 'UP,BROADCAST,RUNNING,MULTICAST' : 'BROADCAST,MULTICAST';
        out.push(`${iface.name}: flags=<${flags}>  mtu ${iface.mtu}`);
        out.push(`        inet ${iface.ip}  netmask ${iface.netmask}${iface.broadcast ? '  broadcast ' + iface.broadcast : ''}  (Lớp ${ipClassInfo(iface.ip)})`);
        out.push(`        ether ${iface.mac}`);
        out.push('');
      };
      if (!args.length || args[0] === '-a') {
        Object.values(vm.interfaces).forEach(showIf);
        break;
      }
      const name = args[0];
      const iface = vm.interfaces[name];
      if (!iface) { err.push(`${name}: error fetching interface information: Device not found`); code = 1; break; }
      if (args.length === 1) { showIf(iface); break; }
      if (!requireRoot('ifconfig')) break;
      for (let i = 1; i < args.length; i++) {
        const a = args[i];
        if (a === 'up') iface.up = true;
        else if (a === 'down') iface.up = false;
        else if (a === 'netmask' && args[i + 1]) {
          const m = args[++i];
          const cidr = maskToCidr(m);
          if (cidr === null) { err.push(`ifconfig: invalid netmask '${m}'`); code = 1; break; }
          iface.netmask = m;
          iface.cidr = cidr;
          iface.broadcast = calcBroadcast(iface.ip, iface.netmask);
        } else if (a === 'mtu' && args[i + 1]) {
          const mtu = parseInt(args[++i], 10);
          if (Number.isNaN(mtu) || mtu < 68 || mtu > 9000) { err.push(`ifconfig: invalid MTU`); code = 1; break; }
          iface.mtu = mtu;
        } else if (/^\d+\.\d+\.\d+\.\d+$/.test(a)) {
          iface.ip = a;
          iface.broadcast = calcBroadcast(iface.ip, iface.netmask);
          if (a === '192.168.1.200' && (args.includes('255.255.255.252') || iface.cidr === 30)) {
            out.push('⚠️ Ghi chú đề 3: 192.168.1.200/30 theo chuẩn subnet là địa chỉ mạng (.201–.202 là host, .203 broadcast). Linux >=5.14 vẫn cho gán nhưng nên lưu ý khi vấn đáp.');
          }
        }
      }
      break;
    }

    case 'ip': {
      const sub = args.join(' ');
      if (args.includes('link') && args.includes('-o')) {
        Object.values(vm.interfaces).forEach((ifc, idx) => {
          out.push(`${idx + 1}: ${ifc.name}: <${ifc.up ? 'UP' : 'DOWN'}> mtu ${ifc.mtu}`);
        });
      } else if (sub.includes('route')) {
        out.push(...vm.routes);
      } else if (args[0] === '-br') {
        Object.values(vm.interfaces).forEach(ifc => {
          out.push(`${ifc.name.padEnd(10)} ${(ifc.up ? 'UP' : 'DOWN').padEnd(8)} ${ifc.ip}/${ifc.cidr}`);
        });
      } else {
        Object.values(vm.interfaces).forEach((ifc, idx) => {
          out.push(`${idx + 1}: ${ifc.name}: <${ifc.up ? 'UP' : 'DOWN'}> mtu ${ifc.mtu}`);
          out.push(`    inet ${ifc.ip}/${ifc.cidr}${ifc.broadcast ? ' brd ' + ifc.broadcast : ''}`);
        });
      }
      break;
    }

    case 'ping': {
      let count = null, host = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-c' && args[i + 1]) count = parseInt(args[++i], 10);
        else if (!args[i].startsWith('-')) host = args[i];
      }
      if (!host) { err.push('ping: usage error: Destination address required'); code = 2; break; }
      const targetIp = host === 'localhost' ? '127.0.0.1' : host;
      const n = count || 4;
      out.push(`PING ${host} (${targetIp}) 56(84) bytes of data.`);
      for (let i = 1; i <= Math.min(n, 8); i++) {
        out.push(`64 bytes from ${targetIp}: icmp_seq=${i} ttl=64 time=${(0.18 + i * 0.04).toFixed(2)} ms`);
      }
      if (count === null) {
        out.push('^C  (Lưu ý: thiếu -c sẽ chạy vô hạn trên Ubuntu thật! Nhấn Ctrl+C để dừng)');
      }
      out.push(`--- ${host} ping statistics ---`);
      out.push(`${n} packets transmitted, ${n} received, 0% packet loss`);
      break;
    }

    case 'wget':
    case 'curl': {
      let outFile = null, url = null;
      for (let i = 0; i < args.length; i++) {
        if ((args[i] === '-O' && cmd === 'wget') || (args[i] === '-o' && cmd === 'curl')) outFile = args[++i];
        else if (!args[i].startsWith('-')) url = args[i];
      }
      if (!url) { err.push(`${cmd}: missing URL`); code = 1; break; }
      const dest = outFile || basename(url) || 'index.html';
      const w = vm.writeFile(dest, `Downloaded from ${url}\n`, false);
      if (!w.ok) { err.push(`${cmd}: ${w.err}`); code = 1; break; }
      out.push(`200 OK — Saved '${dest}' from ${url}`);
      break;
    }

    case 'netstat': {
      out.push('Proto Recv-Q Send-Q Local Address           Foreign Address         State');
      out.push('tcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN');
      out.push('udp        0      0 127.0.0.53:53           0.0.0.0:*');
      break;
    }

    case 'ps': {
      const pidIdx = args.indexOf('-p');
      const onlyPid = pidIdx >= 0 ? parseInt(args[pidIdx + 1], 10) : null;
      const list = onlyPid ? vm.processes.filter(p => p.pid === onlyPid) : vm.processes;
      if (args.includes('-o')) {
        out.push('  PID STAT  NI CMD');
        for (const p of list) out.push(`${String(p.pid).padStart(5)} ${p.stat.padEnd(4)} ${String(p.nice).padStart(3)} ${p.cmd}`);
      } else {
        out.push('USER         PID %CPU %MEM  NI STAT COMMAND');
        for (const p of list) {
          out.push(`${p.user.padEnd(10)} ${String(p.pid).padStart(5)} ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${String(p.nice).padStart(3)} ${p.stat.padEnd(4)} ${p.cmd}`);
        }
      }
      break;
    }

    case 'top':
    case 'htop': {
      out.push(`top - 08:35:00 up 35 min,  1 user,  load average: 0.08, 0.04, 0.01`);
      out.push(`Tasks: ${vm.processes.length} total, 1 running, ${vm.processes.length - 1} sleeping`);
      out.push('  PID USER      NI  %CPU %MEM STAT COMMAND');
      for (const p of vm.processes) {
        out.push(`${String(p.pid).padStart(5)} ${p.user.padEnd(9)} ${String(p.nice).padStart(2)}  ${p.cpu.toFixed(1).padStart(4)} ${p.mem.toFixed(1).padStart(4)} ${p.stat.padEnd(4)} ${p.cmd}`);
      }
      if (!args.includes('-b')) out.push('(Trong Ubuntu thật nhấn q để thoát top; trong script dùng top -b -n 1)');
      break;
    }

    case 'sleep': {
      const sec = parseInt(args[0], 10) || 1;
      if (shellCtx.background) {
        const pid = vm.nextPid++;
        const proc = { pid, user: vm.currentUser, cpu: 0.0, mem: 0.0, stat: 'S', nice: 0, cmd: `sleep ${sec}` };
        vm.processes.push(proc);
        const jobId = vm.jobs.length + 1;
        vm.jobs.push({ id: jobId, pid, state: 'Running', cmd: `sleep ${sec} &` });
        vm.lastBgPid = pid;
        out.push(`[${jobId}] ${pid}`);
      } else {
        out.push(`(sleep ${sec}s hoàn tất — thêm & ở cuối để chạy nền: sleep ${sec} &)`);
      }
      break;
    }

    case 'jobs': {
      for (const j of vm.jobs) {
        if (vm.processes.some(p => p.pid === j.pid)) {
          out.push(`[${j.id}]+  ${j.state.padEnd(10)} ${j.cmd} (PID ${j.pid})`);
        }
      }
      break;
    }

    case 'bg':
    case 'fg': {
      const j = vm.jobs[vm.jobs.length - 1];
      if (!j) { err.push(`bash: ${cmd}: current: no such job`); code = 1; break; }
      j.state = 'Running';
      const proc = vm.processes.find(p => p.pid === j.pid);
      if (proc) proc.stat = cmd === 'bg' ? 'S' : 'S+';
      out.push(`[${j.id}]+ ${j.cmd} (${cmd === 'bg' ? 'đang chạy nền' : 'đưa lên foreground'})`);
      break;
    }

    case 'kill': {
      if (args.includes('-l')) {
        out.push(' 1) SIGHUP   2) SIGINT   9) SIGKILL  15) SIGTERM  18) SIGCONT  19) SIGSTOP');
        break;
      }
      let sig = 'SIGTERM';
      const pids = [];
      for (const a of args) {
        if (a.startsWith('-')) sig = a.slice(1).toUpperCase();
        else pids.push(a);
      }
      if (!pids.length) { err.push('kill: usage: kill [-SIGNAL] PID'); code = 2; break; }
      for (const raw of pids) {
        if (!/^\d+$/.test(raw)) {
          err.push(`bash: kill: ${raw}: arguments must be process or job IDs (Bẫy đề 8! Theo tên phải dùng pkill ${raw})`);
          code = 1;
          continue;
        }
        const pid = parseInt(raw, 10);
        const idx = vm.processes.findIndex(p => p.pid === pid);
        if (idx < 0) { err.push(`bash: kill: (${pid}) - No such process`); code = 1; continue; }
        const p = vm.processes[idx];
        if (sig === 'SIGSTOP' || sig === 'STOP' || sig === '19') {
          p.stat = 'T';
          const jb = vm.jobs.find(j => j.pid === pid);
          if (jb) jb.state = 'Stopped';
        } else if (sig === 'SIGCONT' || sig === 'CONT' || sig === '18') {
          p.stat = 'S';
          const jb = vm.jobs.find(j => j.pid === pid);
          if (jb) jb.state = 'Running';
        } else {
          if (pid === 1) { err.push('kill: cannot kill PID 1'); code = 1; continue; }
          vm.processes.splice(idx, 1);
          vm.jobs = vm.jobs.filter(j => j.pid !== pid);
        }
      }
      break;
    }

    case 'pkill':
    case 'killall': {
      const name = args.find(a => !a.startsWith('-'));
      if (!name) { err.push(`${cmd}: missing process name`); code = 1; break; }
      const before = vm.processes.length;
      vm.processes = vm.processes.filter(p => p.pid === 1 || !p.cmd.includes(name));
      if (vm.processes.length === before) { err.push(`${cmd}: no process matching '${name}'`); code = 1; }
      break;
    }

    case 'renice': {
      let niceVal = null, pid = null;
      for (let i = 0; i < args.length; i++) {
        if (args[i] === '-n') niceVal = parseInt(args[++i], 10);
        else if (args[i] === '-p') pid = parseInt(args[++i], 10);
        else if (niceVal === null && /^-?\d+$/.test(args[i])) niceVal = parseInt(args[i], 10);
      }
      if (niceVal === null || pid === null) { err.push('Usage: renice -n PRIORITY -p PID'); code = 1; break; }
      if (niceVal < 0 && !isRoot()) { err.push('renice: Permission denied (chỉ root mới đặt nice âm)'); code = 1; break; }
      const p = vm.processes.find(pr => pr.pid === pid);
      if (!p) { err.push(`renice: failed to get priority for ${pid}: No such process`); code = 1; break; }
      const old = p.nice;
      p.nice = Math.max(-20, Math.min(19, niceVal));
      out.push(`${pid} (process ID) old priority ${old}, new priority ${p.nice}`);
      break;
    }

    // --- EDITORS & SYSTEM ---
    case 'vi':
    case 'vim':
    case 'nano': {
      const target = args.find(a => !a.startsWith('-')) || '/tmp/untitled.txt';
      return { interactive: cmd === 'nano' ? 'nano' : 'vi', target, stdout: '', stderr: '', exitCode: 0 };
    }

    case 'awk': {
      // Minimal support for `awk -F': ' '{print $2}'` used in IFACE detection
      let sep = /\s+/;
      let field = 1;
      for (let i = 0; i < args.length; i++) {
        if (args[i].startsWith('-F')) sep = args[i].length > 2 ? args[i].slice(2) : args[++i];
        else {
          const m = args[i].match(/\$(\d+)/);
          if (m) field = parseInt(m[1], 10);
        }
      }
      for (const ln of stdin.split('\n').filter(Boolean)) {
        const cols = typeof sep === 'string' ? ln.split(sep) : ln.trim().split(sep);
        out.push(cols[field - 1] ?? '');
      }
      break;
    }

    case 'eval': {
      const sub = args.join(' ');
      if (shellCtx.execSub) return shellCtx.execSub(sub);
      break;
    }

    case 'history': {
      vm.history.forEach((h, i) => out.push(`${String(i + 1).padStart(4)}  ${h}`));
      break;
    }

    case 'clear': return { clear: true, stdout: '', stderr: '', exitCode: 0 };
    case 'date': out.push('Sat Dec 26 08:45:00 +07 2026'); break;
    case 'hostname': out.push(args.includes('-I') ? vm.interfaces.ens33.ip : vm.hostname); break;
    case 'uname': out.push(args.includes('-a') ? `Linux ${vm.hostname} 5.15.0-kma x86_64 GNU/Linux` : 'Linux'); break;
    case 'crontab': out.push('# m h dom mon dow command\n0 2 * * 1 /usr/local/bin/backup.sh  # 02:00 sáng thứ 2 hàng tuần'); break;
    case 'journalctl': out.push('Dec 26 08:00:01 kma-vm systemd[1]: Reached target Multi-User System.\nDec 26 08:02:00 kma-vm cron[502]: job ok'); break;
    case 'logger': {
      const msg = args.join(' ');
      vm.writeFile('/var/log/syslog', `Dec 26 08:45:00 ${vm.hostname} ${vm.currentUser}: ${msg}\n`, true, 'root');
      break;
    }
    case 'apt':
    case 'dpkg':
    case 'rpm':
    case 'yum':
    case 'dnf': {
      out.push(`${cmd}: Đã mô phỏng thành công (${cmd} ${args.join(' ')})`);
      break;
    }
    case 'help': {
      out.push('Nhóm lệnh hỗ trợ: sudo -i, su, useradd, chpasswd, groupadd, usermod, gpasswd, id, mkdir, ls, cp, mv, rm, chmod, chown, chgrp, umask, vi, nano, cat >, gzip, tar, lsblk, fdisk, mkfs.ext4/ext2, mount (-o ro), umount, findmnt, rsync, md5sum, ifconfig, ip, ping, wget, ps, top, sleep &, jobs, fg, bg, kill, pkill, renice, grep, find, locate, head, tail, df, du, free, lscpu.');
      break;
    }

    default: {
      err.push(`bash: ${cmd}: command not found`);
      code = 127;
    }
  }

  return {
    stdout: out.length ? out.join('\n') + '\n' : '',
    stderr: err.length ? err.join('\n') + '\n' : '',
    exitCode: code,
  };
}
