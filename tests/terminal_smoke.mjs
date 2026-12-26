// Automated smoke test for all 18 Labs + key Ubuntu VFS/POSIX/Mount/Network/Process behaviors

import { LinuxVM } from '../js/terminal/vfs.js';
import { UbuntuShell } from '../js/terminal/shell.js';
import { LABS } from '../js/data/labs.js';

let passed = 0;
let failed = 0;

function assert(name, cond, detail = '') {
  if (cond) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.error(`  FAIL  ${name}${detail ? ' — ' + detail : ''}`);
  }
}

console.log('=== 1. Testing all 18 Labs (Clean FAIL -> Sample PASS) ===');
for (const lab of LABS) {
  const vm = new LinuxVM('ubuntu-live');
  const shell = new UbuntuShell(vm);

  const before = lab.verify(vm);
  const beforeAllOk = before.every(c => c.ok);
  assert(`${lab.id} clean state fails`, !beforeAllOk);

  const lines = lab.sampleScript.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  for (const ln of lines) shell.executeLine(ln);

  const after = lab.verify(vm);
  const afterAllOk = after.every(c => c.ok);
  const failedChecks = after.filter(c => !c.ok).map(c => c.label).join('; ');
  assert(`${lab.id} sample script passes`, afterAllOk, failedChecks);
}

console.log('\n=== 2. Testing A01–A14 Edge Cases in Ubuntu Simulator ===');
{
  // Mount hides existing files & umount reveals them (A09) + busy umount
  const vm = new LinuxVM('ubuntu-live');
  const sh = new UbuntuShell(vm);
  sh.executeLine('sudo -i');
  sh.executeLine('mkdir -p /mnt/test');
  sh.executeLine('echo "old_local" > /mnt/test/local.txt');
  sh.executeLine('mount /dev/sdb1 /mnt/test');
  const hidden = !vm.resolve('/mnt/test/local.txt', 'root').node;
  assert('A09: mount hides pre-existing files in mount point', hidden);

  sh.executeLine('cd /mnt/test');
  const busyRes = sh.executeLine('umount /mnt/test');
  assert('A09: umount inside mount point reports target is busy', /busy/i.test(busyRes.stderr));

  sh.executeLine('cd /root');
  sh.executeLine('umount /mnt/test');
  const revealed = Boolean(vm.resolve('/mnt/test/local.txt', 'root').node);
  assert('A09: umount reveals pre-existing files', revealed);

  // Logical partition /dev/sdb5 can be formatted & mounted (A08)
  const logFmt = sh.executeLine('mkfs.ext4 /dev/sdb5');
  assert('A08: Logical partition /dev/sdb5 formats cleanly', logFmt.exitCode === 0);
  const extFmt = sh.executeLine('mkfs.ext4 /dev/sdb2');
  assert('A08: Extended partition /dev/sdb2 refuses mkfs', extFmt.exitCode !== 0);
  const rootFmt = sh.executeLine('mkfs.ext4 /dev/sda1');
  assert('A10: Root partition /dev/sda1 refuses mkfs', rootFmt.exitCode !== 0);

  // Typo traps
  const etx = sh.executeLine('mkfs.etx4 /dev/sdb1');
  assert('Typo trap: mkfs.etx4 rejected with hint', etx.exitCode === 127 && /ext4/.test(etx.stderr));
  const killName = sh.executeLine('kill nano');
  assert('Typo trap: kill nano rejected with pkill hint', killName.exitCode !== 0 && /pkill/.test(killName.stderr));
  const plainPass = sh.executeLine('useradd -m -p sv123456 baduser');
  assert('Trap: useradd -p plain text emits warning', /chpasswd/.test(plainPass.stdout));
}

console.log(`\nTotal: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
