// Virtual Ubuntu 22.04 LTS filesystem, POSIX permissions, users, block devices, mounts, network, processes

export function formatMode(node) {
  const typeChar = node.type === 'dir' ? 'd' : node.type === 'link' ? 'l' : node.type === 'dev' ? 'b' : '-';
  const m = node.mode & 0o7777;
  const bits = [
    (m & 0o400) ? 'r' : '-', (m & 0o200) ? 'w' : '-', (m & 0o100) ? 'x' : '-',
    (m & 0o040) ? 'r' : '-', (m & 0o020) ? 'w' : '-', (m & 0o010) ? 'x' : '-',
    (m & 0o004) ? 'r' : '-', (m & 0o002) ? 'w' : '-',
    (m & 0o1000) ? ((m & 0o001) ? 't' : 'T') : ((m & 0o001) ? 'x' : '-'),
  ];
  return typeChar + bits.join('');
}

export function normalizePath(input, cwd = '/', home = '/root') {
  if (!input || input === '') return cwd;
  let p = input;
  if (p === '~') p = home;
  else if (p.startsWith('~/')) p = home + p.slice(1);
  if (!p.startsWith('/')) p = (cwd.endsWith('/') ? cwd : cwd + '/') + p;
  const parts = [];
  for (const seg of p.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') parts.pop();
    else parts.push(seg);
  }
  return '/' + parts.join('/');
}

export function dirname(p) {
  if (p === '/') return '/';
  const i = p.lastIndexOf('/');
  return i <= 0 ? '/' : p.slice(0, i);
}

export function basename(p) {
  if (p === '/') return '/';
  const clean = p.endsWith('/') ? p.slice(0, -1) : p;
  const i = clean.lastIndexOf('/');
  return i < 0 ? clean : clean.slice(i + 1);
}

export function simpleMd5(str) {
  // Deterministic 32-hex digest for md5sum verification in simulator
  let h1 = 0x67452301, h2 = 0xefcdab89, h3 = 0x98badcfe, h4 = 0x10325476;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = (Math.imul(h1 ^ c, 2654435761) + (h2 >>> 3)) >>> 0;
    h2 = (Math.imul(h2 ^ (c + i), 2246822519) + (h3 >>> 5)) >>> 0;
    h3 = (Math.imul(h3 ^ (c * 31), 3266489917) + (h4 >>> 7)) >>> 0;
    h4 = (Math.imul(h4 ^ (c + 17), 668265263) + (h1 >>> 11)) >>> 0;
  }
  return [h1, h2, h3, h4].map(n => n.toString(16).padStart(8, '0')).join('');
}

export class LinuxVM {
  constructor(mode = 'ubuntu-live') {
    this.distroMode = mode; // 'ubuntu-live' | 'fedora-live'
    this.reset();
  }

  reset(mode = this.distroMode) {
    this.distroMode = mode;
    this.nextInode = 100;
    this.nextUid = 1001;
    this.nextGid = 1001;
    this.nextPid = 1200;
    this.hostname = mode === 'fedora-live' ? 'fedora-kma' : 'kma-vm';
    this.umask = 0o022;
    this.lastExitCode = 0;
    this.lastBgPid = 0;
    this.env = { PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin', SHELL: '/bin/bash' };
    this.history = [];
    this.commandLog = [];
    this.userStack = [];

    const defaultUser = mode === 'fedora-live' ? 'liveuser' : 'ubuntu';
    this.currentUser = defaultUser;
    this.cwd = `/home/${defaultUser}`;

    this.users = {
      root: {
        name: 'root', uid: 0, gid: 0, comment: 'root', home: '/root', shell: '/bin/bash',
        passHash: '$6$root$hashed', locked: false, plainPassWarning: false,
      },
      [defaultUser]: {
        name: defaultUser, uid: 1000, gid: 1000, comment: 'KMA Student',
        home: `/home/${defaultUser}`, shell: '/bin/bash',
        passHash: '$6$kma$hashed', locked: false, plainPassWarning: false,
      },
    };

    this.groups = {
      root: { name: 'root', gid: 0, members: [] },
      sudo: { name: 'sudo', gid: 27, members: [defaultUser] },
      shadow: { name: 'shadow', gid: 42, members: [] },
      [defaultUser]: { name: defaultUser, gid: 1000, members: [] },
    };

    this.root = this._makeDir('root', 'root', 0o755);
    this._initBaseFs(defaultUser);
    this._initDevices();
    this._initNetwork();
    this._initProcesses();
    this.syncEtcFiles();
  }

  _makeDir(owner = 'root', group = 'root', mode = 0o755) {
    return {
      inode: this.nextInode++,
      type: 'dir',
      owner,
      group,
      mode,
      children: {},
      mtime: new Date('2026-12-26T08:00:00Z'),
      size: 4096,
    };
  }

  _makeFile(content = '', owner = 'root', group = 'root', mode = 0o644) {
    return {
      inode: this.nextInode++,
      type: 'file',
      owner,
      group,
      mode,
      content: String(content),
      mtime: new Date('2026-12-26T08:00:00Z'),
      size: String(content).length,
    };
  }

  _initBaseFs(defaultUser) {
    const dirs = [
      ['/bin', 0o755], ['/sbin', 0o755], ['/etc', 0o755], ['/dev', 0o755],
      ['/home', 0o755], [`/home/${defaultUser}`, 0o755], ['/root', 0o700],
      ['/boot', 0o755], ['/proc', 0o555], ['/sys', 0o555], ['/var', 0o755],
      ['/var/log', 0o755], ['/tmp', 0o1777], ['/lib', 0o755], ['/usr', 0o755],
      ['/usr/bin', 0o755], ['/usr/oss', 0o755], ['/mnt', 0o755], ['/media', 0o755],
      ['/opt', 0o755], ['/srv', 0o755], ['/lost+found', 0o700],
    ];
    for (const [p, m] of dirs) {
      const owner = p === `/home/${defaultUser}` ? defaultUser : 'root';
      const group = p === `/home/${defaultUser}` ? defaultUser : 'root';
      this._forceMkdir(p, owner, group, m);
    }

    this._forceWrite('/etc/hostname', `${this.hostname}\n`, 'root', 'root', 0o644);
    this._forceWrite('/etc/inittab', '# Default runlevel (SysVinit exam reference)\nid:3:initdefault:\n', 'root', 'root', 0o644);
    this._forceWrite('/etc/fstab', 'UUID=a1b2-c3d4 / ext4 errors=remount-ro 0 1\n/swapfile none swap sw 0 0\n', 'root', 'root', 0o644);
    this._forceWrite('/var/log/syslog', 'Dec 26 08:00:01 kma-vm systemd[1]: Started Ubuntu 22.04 KMA Lab.\nDec 26 08:01:10 kma-vm kernel: Linux 5.15.0-kma x86_64\nDec 26 08:02:00 kma-vm cron[502]: pmmnm backup check ok\n', 'root', 'root', 0o640);
    this._forceWrite('/usr/oss/linux_guide.txt', 'Linux & PMMNM KMA\nGNU GPL\nBSD\nMIT\nApache 2.0\n', 'root', 'root', 0o644);
    this._forceWrite(`/home/${defaultUser}/.bashrc`, '# ~/.bashrc\nexport PS1="\\u@\\h:\\w\\$ "\n', defaultUser, defaultUser, 0o644);
    this._forceWrite(`/home/${defaultUser}/oss1.txt`, Array.from({ length: 15 }, (_, i) => `Dong ${i + 1}: Linux PMMNM KMA`).join('\n') + '\n', defaultUser, defaultUser, 0o644);
    this._forceWrite(`/home/${defaultUser}/oss2.txt`, Array.from({ length: 25 }, (_, i) => `Line ${i + 1}: tail test`).join('\n') + '\n', defaultUser, defaultUser, 0o644);
    this._forceWrite(`/home/${defaultUser}/oss3.txt`, 'Log 1: boot ok\nLog 2: service ready\n', defaultUser, defaultUser, 0o755);
    this._forceWrite(`/home/${defaultUser}/bao_cao.doc`, 'Tai lieu mau .doc\n', defaultUser, defaultUser, 0o644);
    this._forceWrite(`/home/${defaultUser}/de_cuong.pdf`, '%PDF-1.4 sample\n', defaultUser, defaultUser, 0o644);
    this._forceWrite(`/home/${defaultUser}/danh_sach.xls`, 'STT\tTen\n1\tKMA\n', defaultUser, defaultUser, 0o644);
    this._forceWrite(`/home/${defaultUser}/notes.txt`, 'cntt KMA\nhttt lop A\nAn toan thong tin CNTT\n', defaultUser, defaultUser, 0o644);
  }

  _initDevices() {
    // ISO filesystem root for /dev/sr0
    const isoRoot = this._makeDir('root', 'root', 0o555);
    isoRoot.children['md5sum.txt'] = this._makeFile('d41d8cd98f00b204e9800998ecf8427e  ./README.diskdefines\n', 'root', 'root', 0o444);
    isoRoot.children['README.diskdefines'] = this._makeFile('#define DISKNAME  Ubuntu 22.04 LTS "Jammy Jellyfish" - KMA Live\n', 'root', 'root', 0o444);
    isoRoot.children['kma_iso_info.txt'] = this._makeFile('KMA Linux Live CD-ROM sample file\n', 'root', 'root', 0o444);

    // Free practice partitions
    const sdb1Root = this._makeDir('root', 'root', 0o755);
    sdb1Root.children['lost+found'] = this._makeDir('root', 'root', 0o700);
    const sdb5Root = this._makeDir('root', 'root', 0o755);

    this.devices = {
      '/dev/sda': { name: 'sda', type: 'disk', size: '20G', fstype: '', label: 'SystemDisk', children: ['sda1'] },
      '/dev/sda1': { name: 'sda1', parent: 'sda', type: 'part', partType: 'Primary', size: '20G', fstype: 'ext4', uuid: 'a1b2-c3d4-e5f6', fsRoot: this.root, protected: true },
      '/dev/sdb': { name: 'sdb', type: 'disk', size: '2G', fstype: '', label: 'LabDisk', children: ['sdb1', 'sdb2', 'sdb5'] },
      '/dev/sdb1': { name: 'sdb1', parent: 'sdb', type: 'part', partType: 'Primary', size: '1G', fstype: 'ext4', uuid: 'b100-1111-lab1', fsRoot: sdb1Root, protected: false },
      '/dev/sdb2': { name: 'sdb2', parent: 'sdb', type: 'part', partType: 'Extended', size: '1G', fstype: '', uuid: '', fsRoot: null, protected: false, isExtended: true },
      '/dev/sdb5': { name: 'sdb5', parent: 'sdb', type: 'part', partType: 'Logical', size: '900M', fstype: 'ext4', uuid: 'b500-5555-log1', fsRoot: sdb5Root, protected: false },
      '/dev/sr0': { name: 'sr0', type: 'rom', partType: 'ISO9660', size: '3.6G', fstype: 'iso9660', uuid: '2026-12-26-kma-iso', fsRoot: isoRoot, readOnlyDevice: true },
    };

    for (const devPath of Object.keys(this.devices)) {
      const name = basename(devPath);
      this.root.children.dev.children[name] = {
        inode: this.nextInode++,
        type: 'dev',
        owner: 'root',
        group: 'root',
        mode: 0o660,
        content: '',
        mtime: new Date('2026-12-26T08:00:00Z'),
        size: 0,
      };
    }

    this.mounts = [
      { device: '/dev/sda1', target: '/', fstype: 'ext4', options: ['rw', 'relatime'], fsRoot: this.root },
    ];
  }

  _initNetwork() {
    this.interfaces = {
      lo: { name: 'lo', ip: '127.0.0.1', netmask: '255.0.0.0', cidr: 8, broadcast: '', mtu: 65536, up: true, mac: '00:00:00:00:00:00' },
      ens33: { name: 'ens33', ip: '192.168.10.50', netmask: '255.255.255.0', cidr: 24, broadcast: '192.168.10.255', mtu: 1500, up: true, mac: '00:0c:29:4a:7b:12' },
    };
    this.routes = [
      'default via 192.168.10.1 dev ens33',
      '192.168.10.0/24 dev ens33 proto kernel scope link src 192.168.10.50',
    ];
    this.lanPeers = ['192.168.0.1', '192.168.10.1', '192.168.1.201', '172.16.0.1', '10.0.0.1'];
  }

  _initProcesses() {
    this.processes = [
      { pid: 1, user: 'root', cpu: 0.0, mem: 0.4, stat: 'Ss', nice: 0, cmd: '/sbin/init' },
      { pid: 214, user: 'root', cpu: 0.0, mem: 0.3, stat: 'Ss', nice: 0, cmd: '/lib/systemd/systemd-journald' },
      { pid: 412, user: 'root', cpu: 0.0, mem: 0.2, stat: 'Ss', nice: 0, cmd: '/usr/sbin/sshd -D' },
      { pid: 502, user: 'root', cpu: 0.0, mem: 0.1, stat: 'Ss', nice: 0, cmd: '/usr/sbin/cron -f' },
      { pid: 615, user: this.currentUser, cpu: 0.1, mem: 0.5, stat: 'Ss', nice: 0, cmd: '-bash' },
      { pid: 820, user: this.currentUser, cpu: 0.0, mem: 0.2, stat: 'S+', nice: 0, cmd: 'nano /tmp/draft.txt' },
    ];
    this.jobs = [];
  }

  syncEtcFiles() {
    const passwdLines = Object.values(this.users)
      .sort((a, b) => a.uid - b.uid)
      .map(u => `${u.name}:x:${u.uid}:${u.gid}:${u.comment}:${u.home}:${u.shell}`);
    this._forceWrite('/etc/passwd', passwdLines.join('\n') + '\n', 'root', 'root', 0o644);

    const shadowLines = Object.values(this.users)
      .sort((a, b) => a.uid - b.uid)
      .map(u => {
        const hash = u.locked ? '!' + u.passHash : u.passHash;
        return `${u.name}:${hash}:20448:0:99999:7:::`;
      });
    this._forceWrite('/etc/shadow', shadowLines.join('\n') + '\n', 'root', 'shadow', 0o640);

    const groupLines = Object.values(this.groups)
      .sort((a, b) => a.gid - b.gid)
      .map(g => `${g.name}:x:${g.gid}:${g.members.join(',')}`);
    this._forceWrite('/etc/group', groupLines.join('\n') + '\n', 'root', 'root', 0o644);

    const gshadowLines = Object.values(this.groups)
      .sort((a, b) => a.gid - b.gid)
      .map(g => `${g.name}:!::${g.members.join(',')}`);
    this._forceWrite('/etc/gshadow', gshadowLines.join('\n') + '\n', 'root', 'shadow', 0o640);
  }

  getUser(name = this.currentUser) {
    return this.users[name] || null;
  }

  getUserGroups(username) {
    const u = this.users[username];
    if (!u) return [];
    const primary = Object.values(this.groups).find(g => g.gid === u.gid);
    const list = primary ? [primary.name] : [];
    for (const g of Object.values(this.groups)) {
      if (g.members.includes(username) && !list.includes(g.name)) list.push(g.name);
    }
    return list;
  }

  // Mount-aware path resolution
  _findMountForPath(absPath) {
    let best = this.mounts[0];
    for (const m of this.mounts) {
      if (m.target === '/') continue;
      if (absPath === m.target || absPath.startsWith(m.target + '/')) {
        if (m.target.length > best.target.length) best = m;
      }
    }
    return best;
  }

  resolve(rawPath, user = this.currentUser) {
    const u = this.getUser(user);
    const abs = normalizePath(rawPath, this.cwd, u ? u.home : '/root');
    const mount = this._findMountForPath(abs);
    const rel = mount.target === '/' ? abs.slice(1) : abs.slice(mount.target.length).replace(/^\//, '');
    let node = mount.fsRoot;
    const parts = rel ? rel.split('/') : [];
    for (const seg of parts) {
      if (!node || node.type !== 'dir' || !node.children[seg]) {
        return { abs, node: null, mount };
      }
      node = node.children[seg];
    }
    return { abs, node, mount };
  }

  resolveParent(rawPath, user = this.currentUser) {
    const u = this.getUser(user);
    const abs = normalizePath(rawPath, this.cwd, u ? u.home : '/root');
    const parentAbs = dirname(abs);
    const name = basename(abs);
    const p = this.resolve(parentAbs, user);
    return { abs, parentAbs, name, parentNode: p.node, mount: p.mount };
  }

  checkTraverse(absPath, user = this.currentUser) {
    const u = this.getUser(user);
    if (!u) return false;
    if (u.uid === 0) return true;
    const parts = absPath.split('/').filter(Boolean);
    let cur = '';
    for (let i = 0; i < parts.length - 1; i++) {
      cur += '/' + parts[i];
      const { node } = this.resolve(cur, user);
      if (!node || node.type !== 'dir') return false;
      if (!this.checkPerm(node, user, 'x')) return false;
    }
    return true;
  }

  checkPerm(node, user, perm) {
    const u = this.getUser(user);
    if (!u || !node) return false;
    if (u.uid === 0) {
      if (perm === 'x' && node.type === 'file') {
        return (node.mode & 0o111) !== 0;
      }
      return true;
    }
    const groups = this.getUserGroups(user);
    const mask = perm === 'r' ? 4 : perm === 'w' ? 2 : 1;
    let shift = 0;
    if (node.owner === user) shift = 6;
    else if (groups.includes(node.group)) shift = 3;
    else shift = 0;
    return (((node.mode >> shift) & mask) !== 0);
  }

  isReadOnlyMount(mount) {
    return mount && mount.options.includes('ro');
  }

  canWriteInDir(parentNode, mount, user = this.currentUser) {
    if (this.isReadOnlyMount(mount)) return { ok: false, err: 'Read-only file system' };
    if (!this.checkPerm(parentNode, user, 'w') || !this.checkPerm(parentNode, user, 'x')) {
      return { ok: false, err: 'Permission denied' };
    }
    return { ok: true };
  }

  canDeleteInDir(parentNode, targetNode, mount, user = this.currentUser) {
    if (this.isReadOnlyMount(mount)) return { ok: false, err: 'Read-only file system' };
    const u = this.getUser(user);
    if (u && u.uid === 0) return { ok: true };
    if (!this.checkPerm(parentNode, user, 'w') || !this.checkPerm(parentNode, user, 'x')) {
      return { ok: false, err: 'Permission denied' };
    }
    // Sticky bit check: owner of file OR owner of dir OR root
    if ((parentNode.mode & 0o1000) && targetNode.owner !== user && parentNode.owner !== user) {
      return { ok: false, err: 'Operation not permitted' };
    }
    return { ok: true };
  }

  _forceMkdir(absPath, owner = 'root', group = 'root', mode = 0o755) {
    const parts = absPath.split('/').filter(Boolean);
    let node = this.root;
    for (const seg of parts) {
      if (!node.children[seg]) node.children[seg] = this._makeDir(owner, group, mode);
      node = node.children[seg];
    }
    return node;
  }

  _forceWrite(absPath, content, owner = 'root', group = 'root', mode = 0o644) {
    const pAbs = dirname(absPath);
    const name = basename(absPath);
    const parent = this._forceMkdir(pAbs, 'root', 'root', 0o755);
    parent.children[name] = this._makeFile(content, owner, group, mode);
    return parent.children[name];
  }

  cloneNode(node, owner, group) {
    if (node.type === 'dir') {
      const copy = this._makeDir(owner, group, node.mode);
      for (const [k, v] of Object.entries(node.children)) {
        copy.children[k] = this.cloneNode(v, owner, group);
      }
      return copy;
    }
    return this._makeFile(node.content, owner, group, node.mode);
  }

  mkdir(rawPath, recursive = false, user = this.currentUser) {
    const u = this.getUser(user);
    const abs = normalizePath(rawPath, this.cwd, u.home);
    const parts = abs.split('/').filter(Boolean);
    let cur = '';
    for (let i = 0; i < parts.length; i++) {
      const next = cur + '/' + parts[i];
      const existing = this.resolve(next, user);
      if (existing.node) {
        if (existing.node.type !== 'dir') return { ok: false, err: `mkdir: cannot create directory '${rawPath}': File exists` };
        if (!recursive && i === parts.length - 1) return { ok: false, err: `mkdir: cannot create directory '${rawPath}': File exists` };
        cur = next;
        continue;
      }
      if (!recursive && i < parts.length - 1) {
        return { ok: false, err: `mkdir: cannot create directory '${rawPath}': No such file or directory` };
      }
      const parentRes = this.resolve(cur || '/', user);
      const check = this.canWriteInDir(parentRes.node, parentRes.mount, user);
      if (!check.ok) return { ok: false, err: `mkdir: cannot create directory '${rawPath}': ${check.err}` };
      const primaryGrp = this.getUserGroups(user)[0] || user;
      const mode = 0o777 & ~this.umask;
      parentRes.node.children[parts[i]] = this._makeDir(user, primaryGrp, mode);
      cur = next;
    }
    return { ok: true };
  }

  writeFile(rawPath, content, append = false, user = this.currentUser) {
    const u = this.getUser(user);
    const { abs, parentNode, name, mount } = this.resolveParent(rawPath, user);
    if (!parentNode || parentNode.type !== 'dir') return { ok: false, err: `${rawPath}: No such file or directory` };
    if (!this.checkTraverse(abs, user)) return { ok: false, err: `${rawPath}: Permission denied` };
    const existing = parentNode.children[name];
    if (existing) {
      if (existing.type === 'dir') return { ok: false, err: `${rawPath}: Is a directory` };
      if (this.isReadOnlyMount(mount)) return { ok: false, err: `${rawPath}: Read-only file system` };
      if (!this.checkPerm(existing, user, 'w')) return { ok: false, err: `${rawPath}: Permission denied` };
      existing.content = append ? existing.content + content : content;
      existing.size = existing.content.length;
      existing.mtime = new Date();
      return { ok: true, node: existing };
    }
    const wCheck = this.canWriteInDir(parentNode, mount, user);
    if (!wCheck.ok) return { ok: false, err: `${rawPath}: ${wCheck.err}` };
    const primaryGrp = this.getUserGroups(user)[0] || user;
    const mode = 0o666 & ~this.umask;
    parentNode.children[name] = this._makeFile(content, user, primaryGrp, mode);
    return { ok: true, node: parentNode.children[name] };
  }

  readFile(rawPath, user = this.currentUser) {
    const { abs, node } = this.resolve(rawPath, user);
    if (!this.checkTraverse(abs, user)) return { ok: false, err: `${rawPath}: Permission denied` };
    if (!node) return { ok: false, err: `${rawPath}: No such file or directory` };
    if (node.type === 'dir') return { ok: false, err: `${rawPath}: Is a directory` };
    if (!this.checkPerm(node, user, 'r')) return { ok: false, err: `${rawPath}: Permission denied` };
    return { ok: true, content: node.content, node };
  }

  getAllPaths(basePath = '/', maxDepth = 99) {
    const res = [];
    const walk = (abs, depth) => {
      const { node } = this.resolve(abs, 'root');
      if (!node) return;
      res.push({ path: abs, node });
      if (node.type === 'dir' && depth < maxDepth) {
        for (const name of Object.keys(node.children).sort()) {
          const childPath = abs === '/' ? '/' + name : abs + '/' + name;
          walk(childPath, depth + 1);
        }
      }
    };
    walk(basePath, 0);
    return res;
  }

  formatPrompt() {
    const u = this.getUser(this.currentUser);
    let displayCwd = this.cwd;
    if (u && displayCwd === u.home) displayCwd = '~';
    else if (u && displayCwd.startsWith(u.home + '/')) displayCwd = '~' + displayCwd.slice(u.home.length);
    const sym = this.currentUser === 'root' ? '#' : '$';
    return { user: this.currentUser, host: this.hostname, cwd: displayCwd, sym };
  }
}
