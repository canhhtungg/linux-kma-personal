// 18 bài Lab thực hành có chấm tự động trực tiếp trên LinuxVM

export const LABS = [
  // === NGÀY 1 ===
  {
    id: 'lab-1-1',
    day: 1,
    title: 'Lab 1.1 — Viết & chạy script đầu tiên',
    examTag: 'Nền tảng 8/8 đề',
    scriptName: '/root/ngay1_test.sh',
    steps: [
      'Lên quyền root bằng <code>sudo -i</code>.',
      'Tạo thư mục <code>/tmp/on_thi_1</code> và ghi 4 dòng vào <code>/tmp/on_thi_1/oss1.txt</code> bằng <code>&gt;</code> và <code>&gt;&gt;</code> (gồm dòng chứa <code>cntt</code> và dòng chứa <code>httt</code>).',
      'Lưu thành script <code>/root/ngay1_test.sh</code> (có <code>#!/bin/bash</code>), cấp <code>chmod +x</code> và chạy kiểm chứng với <code>head -2</code>, <code>grep -v httt</code>, <code>find</code>.',
    ],
    hint: 'Bấm nút "Script (.sh)" trên thanh Terminal, dán nội dung script rồi bấm "Lưu + chmod +x + Chạy".',
    sampleScript: `#!/bin/bash
sudo -i
mkdir -p /tmp/on_thi_1
echo "Dong 1: Linux" > /tmp/on_thi_1/oss1.txt
echo "Dong 2: Ubuntu" >> /tmp/on_thi_1/oss1.txt
echo "Dong 3: cntt KMA" >> /tmp/on_thi_1/oss1.txt
echo "Dong 4: httt" >> /tmp/on_thi_1/oss1.txt
head -2 /tmp/on_thi_1/oss1.txt
grep -v "httt" /tmp/on_thi_1/oss1.txt
find /tmp/on_thi_1 -name "*.txt"`,
    verify: (vm) => {
      const f = vm.resolve('/tmp/on_thi_1/oss1.txt', 'root').node;
      const lines = f ? f.content.trim().split('\n') : [];
      const ranHead = vm.commandLog.some(c => /\bhead\b/.test(c.raw));
      const ranGrep = vm.commandLog.some(c => /\bgrep\b/.test(c.raw));
      return [
        { label: 'Đã chuyển sang quyền root', ok: vm.currentUser === 'root' },
        { label: 'Tạo /tmp/on_thi_1/oss1.txt có >= 3 dòng', ok: Boolean(f && lines.length >= 3) },
        { label: 'Nội dung chứa cntt và httt', ok: Boolean(f && /cntt/i.test(f.content) && /httt/i.test(f.content)) },
        { label: 'Đã chạy lệnh head hoặc grep kiểm chứng', ok: ranHead || ranGrep },
      ];
    },
  },
  {
    id: 'lab-1-2',
    day: 1,
    title: 'Lab 1.2 — Tìm kiếm & lọc file (Đề 5-C2, 6-C2)',
    examTag: 'Đề 5-C2 · Đề 6-C2',
    scriptName: '/root/lab1_search.sh',
    steps: [
      'Chạy <code>ls -alt</code> và <code>ls -d .*</code> tại thư mục <code>/home/ubuntu</code>.',
      'Chạy <code>head -10 oss1.txt</code> và <code>tail -20 oss2.txt</code>.',
      'Chạy <code>grep -ri "cntt" .</code> và <code>find . -type f -name "*.pdf"</code>.',
    ],
    hint: 'Từ /home/ubuntu (mặc định khi mới mở Terminal), chạy lần lượt 4 nhóm lệnh xem & tìm file.',
    sampleScript: `ls -alt
ls -d .*
head -10 /home/ubuntu/oss1.txt
tail -20 /home/ubuntu/oss2.txt
grep -ri "cntt" /home/ubuntu
find /home/ubuntu -type f -name "*.pdf"`,
    verify: (vm) => {
      const has = (rx) => vm.commandLog.some(c => rx.test(c.raw) && c.exitCode === 0);
      return [
        { label: 'Đã chạy ls -alt hoặc ls -d .*', ok: has(/\bls\b.*-(alt|d)/) },
        { label: 'Đã chạy head -10 và tail -20', ok: has(/\bhead\b.*10/) && has(/\btail\b.*20/) },
        { label: 'Đã chạy grep -ri', ok: has(/\bgrep\b.*-ri/) },
        { label: 'Đã chạy find tìm *.pdf', ok: has(/\bfind\b.*\.pdf/) },
      ];
    },
  },

  // === NGÀY 2 ===
  {
    id: 'lab-2-1',
    day: 2,
    title: 'Lab 2.1 — Đề 1 Câu 3: Tạo U1/U2, KMA_U1 & mv',
    examTag: 'Đề 1-C3',
    scriptName: '/root/AT160230_bai3.sh',
    steps: [
      'Lên <code>root</code>, tạo <code>U1</code> và <code>U2</code> có <code>/home</code> cùng mật khẩu <code>sv123456</code> bằng <code>chpasswd</code>.',
      'Xem thông tin <code>U1</code>, <code>U2</code> (<code>id</code> / <code>grep /etc/passwd</code>) và đường dẫn hiện tại với <code>U1</code> (<code>su - U1 -c "pwd"</code>).',
      'Tạo thư mục <code>KMA_U1</code> trong thư mục chủ <code>U1</code> rồi di chuyển sang <code>/home/U2/</code> và kiểm tra.',
    ],
    hint: 'Tạo KMA_U1 bằng su - U1 -c "mkdir -p ~/KMA_U1" rồi mv /home/U1/KMA_U1 /home/U2/.',
    sampleScript: `#!/bin/bash
sudo -i
useradd -m -s /bin/bash U1
echo "U1:sv123456" | chpasswd
useradd -m -s /bin/bash U2
echo "U2:sv123456" | chpasswd
id U1
id U2
su - U1 -c "pwd"
su - U1 -c "mkdir -p ~/KMA_U1"
mv /home/U1/KMA_U1 /home/U2/
ls -la /home/U2`,
    verify: (vm) => [
      { label: 'Tạo U1 & U2 có mật khẩu sv123456 (đã hash)', ok: vm.users.U1?.plainPass === 'sv123456' && vm.users.U2?.plainPass === 'sv123456' },
      { label: '/home/U2/KMA_U1 tồn tại', ok: Boolean(vm.resolve('/home/U2/KMA_U1', 'root').node?.type === 'dir') },
      { label: '/home/U1/KMA_U1 đã được di chuyển đi', ok: !vm.resolve('/home/U1/KMA_U1', 'root').node },
      { label: 'Đã kiểm tra thông tin bằng id hoặc /etc/passwd', ok: vm.commandLog.some(c => /\b(id|passwd)\b/.test(c.raw)) },
    ],
  },
  {
    id: 'lab-2-2',
    day: 2,
    title: 'Lab 2.2 — Đề 2 Câu 3: U3/U4 vào nhóm root & xóa /KMA2',
    examTag: 'Đề 2-C3',
    scriptName: '/root/AT160230_bai3.sh',
    steps: [
      'Tạo <code>U3</code> (mật khẩu <code>u3_123</code>) và <code>U4</code> (mật khẩu <code>u4_456</code>).',
      'Gán <code>U3</code>, <code>U4</code> vào nhóm phụ <code>root</code> (<code>usermod -aG root</code>).',
      'Tạo <code>/KMA2</code>, sao chép vào <code>/home/U3/</code>.',
      'Thử xóa <code>/KMA2</code> bằng tài khoản <code>U3</code> (<code>su - U3 -c "rm -r /KMA2"</code>) và xác nhận báo <code>Permission denied</code>.',
    ],
    hint: 'Dùng usermod -aG root U3 (nhớ -a). Khi U3 chạy rm -r /KMA2, lỗi Permission denied là KẾT QUẢ ĐÚNG cần kiểm chứng!',
    sampleScript: `#!/bin/bash
sudo -i
useradd -m -s /bin/bash U3 && echo "U3:u3_123" | chpasswd
useradd -m -s /bin/bash U4 && echo "U4:u4_456" | chpasswd
usermod -aG root U3
usermod -aG root U4
id U3
mkdir -p /KMA2
cp -r /KMA2 /home/U3/
su - U3 -c "rm -r /KMA2"
ls -ld /KMA2`,
    verify: (vm) => {
      const triedFail = vm.commandLog.some(c => /rm\s+-r\s+\/KMA2/.test(c.raw) && /Permission denied/i.test(c.stderr));
      return [
        { label: 'Tạo U3 (u3_123) và U4 (u4_456)', ok: vm.users.U3?.plainPass === 'u3_123' && vm.users.U4?.plainPass === 'u4_456' },
        { label: 'U3 và U4 thuộc nhóm phụ root', ok: vm.groups.root.members.includes('U3') && vm.groups.root.members.includes('U4') },
        { label: '/KMA2 vẫn tồn tại và đã copy sang /home/U3/KMA2', ok: Boolean(vm.resolve('/KMA2', 'root').node && vm.resolve('/home/U3/KMA2', 'root').node) },
        { label: 'U3 đã thử xóa /KMA2 và nhận Permission denied', ok: triedFail },
      ];
    },
  },
  {
    id: 'lab-2-3',
    day: 2,
    title: 'Lab 2.3 — Đề 4 Câu 3: U1 (abc@123), F1.txt & f1.txt',
    examTag: 'Đề 4-C3 · Sửa A03',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Tạo <code>U1</code> với đúng mật khẩu ảnh đề <strong><code>abc@123</code></strong> (A03).',
      'Tạo cả hai tệp <code>F1.txt</code> và <code>f1.txt</code> trong <code>/home/U1</code> bằng quyền <code>U1</code>.',
      'Xem thuộc tính cả hai tệp bằng <code>ls -la /home/U1</code> hoặc <code>stat</code>.',
    ],
    hint: 'Nhớ mật khẩu là abc@123 (không phải abc2123). Kiểm chứng 2 số inode khác nhau bằng stat.',
    sampleScript: `#!/bin/bash
sudo -i
useradd -m -s /bin/bash U1
echo "U1:abc@123" | chpasswd
su - U1 -c "echo 'Chu hoa F1' > ~/F1.txt"
su - U1 -c "echo 'Chu thuong f1' > ~/f1.txt"
ls -la /home/U1
stat /home/U1/F1.txt /home/U1/f1.txt`,
    verify: (vm) => {
      const f1 = vm.resolve('/home/U1/F1.txt', 'root').node;
      const f2 = vm.resolve('/home/U1/f1.txt', 'root').node;
      return [
        { label: 'Tạo U1 với mật khẩu đúng abc@123', ok: vm.users.U1?.plainPass === 'abc@123' },
        { label: 'Tồn tại cả /home/U1/F1.txt và /home/U1/f1.txt', ok: Boolean(f1 && f2 && f1.inode !== f2.inode) },
        { label: 'Chủ sở hữu cả hai file là U1', ok: f1?.owner === 'U1' && f2?.owner === 'U1' },
      ];
    },
  },
  {
    id: 'lab-2-4',
    day: 2,
    title: 'Lab 2.4 — Đề 5 & 7 Câu 3: user1, group1, id & file1.txt',
    examTag: 'Đề 5-C3 · Đề 7-C3',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Tạo <code>user1</code> (mật khẩu tùy ý) và tạo nhóm <code>group1</code>.',
      'Gán <code>user1</code> vào <code>group1</code> (<code>usermod -aG group1 user1</code>), xem UID/GID bằng <code>id user1</code>.',
      'Tạo <code>/home/user1/file1.txt</code> có nội dung tùy ý, xem nội dung (<code>cat</code>) và thuộc tính (<code>ls -la</code>).',
    ],
    hint: 'Dùng su - user1 -c "echo \'Noi dung\' > ~/file1.txt" để file1.txt thuộc quyền user1.',
    sampleScript: `#!/bin/bash
sudo -i
useradd -m -s /bin/bash user1
echo "user1:123456" | chpasswd
groupadd group1
usermod -aG group1 user1
id user1
su - user1 -c "pwd && echo 'Noi dung file1' > ~/file1.txt"
cat /home/user1/file1.txt
ls -la /home/user1/file1.txt`,
    verify: (vm) => {
      const f = vm.resolve('/home/user1/file1.txt', 'root').node;
      return [
        { label: 'Tạo user1 & nhóm group1', ok: Boolean(vm.users.user1 && vm.groups.group1) },
        { label: 'user1 thuộc nhóm group1', ok: Boolean(vm.groups.group1?.members.includes('user1')) },
        { label: 'Tạo /home/user1/file1.txt có nội dung', ok: Boolean(f && f.content.trim().length > 0) },
      ];
    },
  },

  // === NGÀY 3 ===
  {
    id: 'lab-3-1',
    day: 3,
    title: 'Lab 3.1 — Đề 4 Câu 4: chmod 744 & U25 sửa/đổi tên file',
    examTag: 'Đề 4-C4',
    scriptName: '/root/AT16230.sh',
    steps: [
      'Tạo <code>/KMA/Baitap/vanban2.txt</code> (dùng <code>/</code>, không dùng <code>\\</code>), gán quyền <code>chmod 744</code>.',
      'Tạo <code>U25</code>, cấp quyền an toàn (<code>chown -R :U25 /KMA/Baitap</code> + <code>chmod 775 /KMA/Baitap</code> + <code>chmod 664</code> file) để <code>U25</code> vừa sửa nội dung vừa đổi tên được.',
      'Dùng <code>U25</code> ghi thêm nội dung vào <code>vanban2.txt</code>, đổi tên thành <code>soanthao.txt</code>, và xem IP/broadcast (<code>ifconfig -a</code>).',
    ],
    hint: 'Đổi tên cần quyền w+x trên thư mục cha /KMA/Baitap! Nhớ test sửa nội dung bằng U25 trước khi mv.',
    sampleScript: `#!/bin/bash
sudo -i
mkdir -p /KMA/Baitap
echo "Thi KTHP Linux" > /KMA/Baitap/vanban2.txt
chmod 744 /KMA/Baitap/vanban2.txt
ls -la /KMA/Baitap/vanban2.txt
useradd -m -s /bin/bash U25 && echo "U25:123456" | chpasswd
chown -R :U25 /KMA/Baitap
chmod 775 /KMA/Baitap
chmod 664 /KMA/Baitap/vanban2.txt
su - U25 -c "echo 'U25 da sua' >> /KMA/Baitap/vanban2.txt && mv /KMA/Baitap/vanban2.txt /KMA/Baitap/soanthao.txt"
ls -la /KMA/Baitap
ifconfig -a`,
    verify: (vm) => {
      const f = vm.resolve('/KMA/Baitap/soanthao.txt', 'root').node;
      const old = vm.resolve('/KMA/Baitap/vanban2.txt', 'root').node;
      return [
        { label: 'Đã tạo U25', ok: Boolean(vm.users.U25) },
        { label: 'Đã chạy chmod 744', ok: vm.commandLog.some(c => /chmod\s+744/.test(c.raw)) },
        { label: 'U25 đã đổi tên thành /KMA/Baitap/soanthao.txt', ok: Boolean(f && !old) },
        { label: 'Đã kiểm tra IP/broadcast (ifconfig hoặc ip)', ok: vm.commandLog.some(c => /\b(ifconfig|ip)\b/.test(c.raw)) },
      ];
    },
  },
  {
    id: 'lab-3-2',
    day: 3,
    title: 'Lab 3.2 — Đề 5 Câu 4: User123/G123, nén .gz & full ps aux',
    examTag: 'Đề 5-C4 · Sửa A13',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Tạo <code>User123</code> (mật khẩu <code>2711</code>) và nhóm <code>G123</code>, thêm <code>User123</code> vào <code>G123</code>.',
      'Tạo <code>/KMA/test2.txt</code>, cấp quyền đọc &amp; thực thi cho <code>User123</code> và <code>G123</code> (<code>chown User123:G123</code> + <code>chmod 550</code> hoặc <code>chgrp G123</code> + <code>chmod 750</code>).',
      'Dùng <code>User123</code> nén <code>/KMA/test2.txt</code> thành <code>~/filenen.gz</code> bằng <code>gzip -c</code>.',
      'Hiển thị danh mục tiến trình đầy đủ bằng <strong><code>ps aux</code></strong> (không cắt bớt).',
    ],
    hint: 'Ghi chú tên test2.txt (đề có typo test.txt ở ý nén). Dùng ps aux đầy đủ (A13).',
    sampleScript: `#!/bin/bash
sudo -i
useradd -m -s /bin/bash User123 && echo "User123:2711" | chpasswd
groupadd G123
usermod -aG G123 User123
mkdir -p /KMA
echo "Noi dung test2" > /KMA/test2.txt
chown User123:G123 /KMA/test2.txt
chmod 550 /KMA/test2.txt
ls -la /KMA/test2.txt
su - User123 -c "gzip -c /KMA/test2.txt > ~/filenen.gz"
ls -la /home/User123/filenen.gz
ps aux`,
    verify: (vm) => {
      const t2 = vm.resolve('/KMA/test2.txt', 'root').node;
      const gz = vm.resolve('/home/User123/filenen.gz', 'root').node;
      const fullPs = vm.commandLog.some(c => /^\s*ps\s+aux\s*$/.test(c.raw));
      return [
        { label: 'User123 (pass 2711) thuộc G123', ok: vm.users.User123?.plainPass === '2711' && vm.groups.G123?.members.includes('User123') },
        { label: '/KMA/test2.txt thuộc nhóm G123 và có quyền r-x', ok: Boolean(t2 && t2.group === 'G123' && (t2.mode & 0o050) === 0o050) },
        { label: 'Tạo thành công /home/User123/filenen.gz', ok: Boolean(gz) },
        { label: 'Đã chạy ps aux đầy đủ (không cắt | head)', ok: fullPs },
      ];
    },
  },
  {
    id: 'lab-3-3',
    day: 3,
    title: 'Lab 3.3 — Đề 6 Câu 3: Editor, nối dòng >> & nén kma...gz2',
    examTag: 'Đề 6-C3 · Sửa A06',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Tạo thư mục <code>/KMA</code>, tạo file <code>/KMA/svktmm.txt</code> chứa <code>Mot ngay tot lanh</code> (khuyến khích mở bằng <code>vi /KMA/svktmm.txt</code> rồi <code>:wq</code>).',
      'Nối thêm họ tên ở dòng cuối bằng <code>&gt;&gt;</code> và xem lại bằng <code>cat</code>.',
      'Nén thư mục <code>/KMA</code> giữ đúng tên yêu cầu <code>/root/kma...gz2</code> bằng <code>tar -czvf</code> (hoặc <code>-cjvf</code> nếu giả định bzip2).',
    ],
    hint: 'Gõ vi /KMA/svktmm.txt (bấm i, gõ nội dung, Esc, :wq) rồi echo "Ten cua ban" >> /KMA/svktmm.txt và tar -czvf /root/kma...gz2 /KMA.',
    sampleScript: `#!/bin/bash
sudo -i
mkdir -p /KMA
echo "Mot ngay tot lanh" > /KMA/svktmm.txt
echo "Nguyen Van A" >> /KMA/svktmm.txt
cat /KMA/svktmm.txt
tar -czvf /root/kma...gz2 /KMA
tar -tzvf /root/kma...gz2`,
    verify: (vm) => {
      const f = vm.resolve('/KMA/svktmm.txt', 'root').node;
      const lines = f ? f.content.trim().split('\n') : [];
      const arc = vm.resolve('/root/kma...gz2', 'root').node || vm.resolve('/root/kma.tar.gz', 'root').node;
      return [
        { label: '/KMA/svktmm.txt tồn tại với >= 2 dòng (có dòng gốc + tên)', ok: lines.length >= 2 },
        { label: 'Đã nén thư mục /KMA thành file archive (/root/kma...gz2)', ok: Boolean(arc) },
      ];
    },
  },
  {
    id: 'lab-3-4',
    day: 3,
    title: 'Lab 3.4 — Đề 7 Câu 4: user123/user456, quyền, nén & usermod -l',
    examTag: 'Đề 7-C4',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Tạo <code>user123</code> và <code>user456</code> cùng mật khẩu <code>123</code>.',
      'Tạo <code>/baitap</code> giao cho <code>user123</code>, đăng nhập <code>user123</code> tạo <code>/baitap/test.txt</code>.',
      'Cấp quyền xem (<code>r</code>) và sửa (<code>w</code>) — không thực thi — cho <code>user456</code>, thử kiểm chứng đọc/ghi bằng <code>user456</code>.',
      'Nén <code>/baitap</code> thành <code>/root/baitap.gz</code> bằng <code>tar -czvf</code> rồi đổi tên <code>user456</code> thành <code>789user</code>.',
    ],
    hint: 'Nhớ cấp quyền r-x trên thư mục /baitap cho nhóm user456 thì user456 mới vào được file test.txt.',
    sampleScript: `#!/bin/bash
sudo -i
useradd -m -s /bin/bash user123 && echo "user123:123" | chpasswd
useradd -m -s /bin/bash user456 && echo "user456:123" | chpasswd
mkdir -p /baitap && chown user123:user456 /baitap && chmod 750 /baitap
su - user123 -c "echo 'MSSV - Ho Ten' > /baitap/test.txt"
chown user123:user456 /baitap/test.txt && chmod 660 /baitap/test.txt
su - user456 -c "cat /baitap/test.txt && echo 'user456 edited' >> /baitap/test.txt"
su - user123 -c "ls -ld /baitap && ls -la /baitap"
tar -czvf /root/baitap.gz /baitap
usermod -l 789user user456
id 789user`,
    verify: (vm) => {
      const f = vm.resolve('/baitap/test.txt', 'root').node;
      const gz = vm.resolve('/root/baitap.gz', 'root').node;
      return [
        { label: 'user123 tạo /baitap/test.txt (nhóm quyền rw-, không x)', ok: Boolean(f && (f.mode & 0o070) === 0o060) },
        { label: 'Đã nén /baitap thành /root/baitap.gz', ok: Boolean(gz) },
        { label: 'Đã đổi tên user456 thành 789user', ok: Boolean(vm.users['789user'] && !vm.users.user456) },
      ];
    },
  },
  {
    id: 'lab-3-5',
    day: 3,
    title: 'Lab 3.5 — Học bù: umask (022 vs 077) & Editor vi/nano',
    examTag: 'Học bù · Linux-04',
    scriptName: '/root/on_umask.sh',
    steps: [
      'Tạo thư mục mới <code>/tmp/on_umask</code> và <code>cd /tmp/on_umask</code>.',
      'Đặt <code>umask 022</code>, tạo <code>f022</code> và <code>d022</code> → kiểm chứng <code>644</code> / <code>755</code>.',
      'Đặt <code>umask 077</code>, tạo <code>f077</code> và <code>d077</code> → kiểm chứng <code>600</code> / <code>700</code>, rồi trả <code>umask 022</code>.',
      'Mở thử <code>vi /tmp/on_umask/demo.txt</code> (bấm <code>i</code>, gõ chữ, <code>Esc</code>, <code>:wq</code>).',
    ],
    hint: 'touch không đổi quyền file đã có, nên luôn tạo file mới trong thư mục trống khi thử umask.',
    sampleScript: `mkdir -p /tmp/on_umask && cd /tmp/on_umask
umask 022 && touch f022 && mkdir d022
umask 077 && touch f077 && mkdir d077
ls -ld f022 d022 f077 d077
umask 022`,
    verify: (vm) => {
      const f022 = vm.resolve('/tmp/on_umask/f022', 'root').node;
      const d022 = vm.resolve('/tmp/on_umask/d022', 'root').node;
      const f077 = vm.resolve('/tmp/on_umask/f077', 'root').node;
      const d077 = vm.resolve('/tmp/on_umask/d077', 'root').node;
      return [
        { label: 'f022 có quyền 644 & d022 có quyền 755', ok: (f022?.mode & 0o777) === 0o644 && (d022?.mode & 0o777) === 0o755 },
        { label: 'f077 có quyền 600 & d077 có quyền 700', ok: (f077?.mode & 0o777) === 0o600 && (d077?.mode & 0o777) === 0o700 },
      ];
    },
  },

  {
    id: 'lab-3-6',
    day: 3,
    title: 'Lab 3.6 — KTHP De 2 & 3.1: Pass root, /etc/inittab & backup /KMA_MM',
    examTag: 'KTHP 2025–2026',
    scriptName: '/root/KTHP_bai4.sh',
    steps: [
      'Lên <code>root</code>, đổi mật khẩu <code>root</code> thành <code>87654321</code> bằng <code>chpasswd</code>.',
      'Tạo thư mục <code>/KMA_MM</code> và copy <code>/etc/inittab</code> vào <code>/KMA_MM/</code>.',
      'Mở <code>vi /KMA_MM/inittab</code> (hoặc <code>echo "abcd" &gt;&gt; /KMA_MM/inittab</code>) để thêm dòng cuối <code>abcd</code> rồi kiểm tra bằng <code>tail -n 5</code>.',
      'Sao lưu thư mục <code>/KMA_MM</code> sang <code>/</code> thành <code>/KMA_MM_backup.tar.gz</code> bằng <code>tar -czvf</code>.',
    ],
    hint: 'Trong vi: nhấn G xuống cuối, o mở dòng mới, gõ abcd, Esc, :wq. Sau đó chạy tar -czvf /KMA_MM_backup.tar.gz /KMA_MM.',
    sampleScript: `#!/bin/bash
sudo -i
echo "root:87654321" | chpasswd
mkdir -p /KMA_MM
cp /etc/inittab /KMA_MM/
echo "abcd" >> /KMA_MM/inittab
tail -n 5 /KMA_MM/inittab
tar -czvf /KMA_MM_backup.tar.gz /KMA_MM
ls -lh /KMA_MM_backup.tar.gz`,
    verify: (vm) => {
      const f = vm.resolve('/KMA_MM/inittab', 'root').node;
      const arc = vm.resolve('/KMA_MM_backup.tar.gz', 'root').node;
      return [
        { label: 'Đổi mật khẩu root thành 87654321', ok: vm.users.root?.plainPass === '87654321' },
        { label: 'Copy /etc/inittab sang /KMA_MM/inittab và có dòng abcd', ok: Boolean(f && /\babcd\b/.test(f.content)) },
        { label: 'Sao lưu /KMA_MM sang /KMA_MM_backup.tar.gz', ok: Boolean(arc) },
      ];
    },
  },

  // === NGÀY 4 ===
  {
    id: 'lab-4-1',
    day: 4,
    title: 'Lab 4.1 — Đề 1 Câu 4: mkfs.ext4, mount, rsync, md5sum & umount',
    examTag: 'Đề 1-C4 · Sửa A09–A11',
    scriptName: '/root/AT160230_bai4.sh',
    steps: [
      'Kiểm tra đĩa bằng <code>lsblk -f</code>, định dạng phân vùng rảnh <code>/dev/sdb1</code> thành <code>ext4</code> (dừng nếu lỗi).',
      'Tạo <code>/THI1_HK</code>, <code>/THI2_HK</code>, gắn <code>/dev/sdb1</code> vào <code>/THI1_HK</code> và kiểm chứng bằng <code>findmnt /THI1_HK</code>.',
      'Tạo <code>/THI1_HK/sample.txt</code>, sao lưu sang <code>/THI2_HK/</code> bằng <code>rsync -avh</code> và kiểm tra <code>md5sum</code>.',
      'Copy <code>/etc/hostname</code> vào <code>/THI1_HK/</code>, hủy gắn kết <code>umount /THI1_HK</code> và kiểm tra <code>ls -la /THI1_HK</code>.',
    ],
    hint: 'Đứng ở /root trước khi umount /THI1_HK (nếu đang cd trong /THI1_HK sẽ báo target is busy).',
    sampleScript: `#!/bin/bash
sudo -i
lsblk -f
mkfs.ext4 /dev/sdb1 || exit 1
mkdir -p /THI1_HK /THI2_HK
mount /dev/sdb1 /THI1_HK || exit 1
findmnt /THI1_HK || exit 1
echo "Du lieu kiem tra rsync" > /THI1_HK/sample.txt
rsync -avh /THI1_HK/sample.txt /THI2_HK/
md5sum /THI1_HK/sample.txt /THI2_HK/sample.txt
cp /etc/hostname /THI1_HK/
umount /THI1_HK
ls -la /THI1_HK`,
    verify: (vm) => {
      const dev = vm.devices['/dev/sdb1'];
      const backup = vm.resolve('/THI2_HK/sample.txt', 'root').node;
      const onDisk = dev.fsRoot?.children['sample.txt'];
      const mounted = vm.mounts.some(m => m.target === '/THI1_HK');
      return [
        { label: '/dev/sdb1 được định dạng ext4', ok: dev.fstype === 'ext4' },
        { label: 'File sample.txt nằm trên đĩa /dev/sdb1 và đã rsync sang /THI2_HK', ok: Boolean(onDisk && backup) },
        { label: 'Đã kiểm chứng toàn vẹn bằng md5sum', ok: vm.commandLog.some(c => /\bmd5sum\b/.test(c.raw)) },
        { label: 'Đã hủy gắn kết umount /THI1_HK', ok: !mounted && Boolean(vm.resolve('/THI1_HK', 'root').node) },
      ];
    },
  },
  {
    id: 'lab-4-2',
    day: 4,
    title: 'Lab 4.2 — Đề 2 Câu 4: Cấu hình, ext2 & mount -o ro',
    examTag: 'Đề 2-C4 · Sửa A10',
    scriptName: '/root/AT160230_bai4.sh',
    steps: [
      'Kiểm tra cấu hình máy bằng <code>lscpu</code>, <code>free -h</code>, <code>lsblk</code>.',
      'Định dạng <code>/dev/sdb1</code> sang <code>ext2</code>, tạo <code>/THI/THUCHANH</code>, mount và copy 1 file vào đó.',
      'Hủy mount (<code>umount /THI/THUCHANH</code>), gắn lại ở chế độ chỉ đọc <code>mount -o ro /dev/sdb1 /THI/THUCHANH</code>.',
      'Kiểm chứng lệnh <code>touch</code> hoặc <code>rm</code> trong <code>/THI/THUCHANH</code> bị từ chối <code>Read-only file system</code>.',
    ],
    hint: 'Sau khi mount -o ro, thử touch /THI/THUCHANH/test.txt — lỗi Read-only file system chính là bằng chứng hoàn thành!',
    sampleScript: `#!/bin/bash
sudo -i
lscpu
free -h
lsblk
umount /dev/sdb1 2>/dev/null
mkfs.ext2 /dev/sdb1 || exit 1
mkdir -p /THI/THUCHANH
mount /dev/sdb1 /THI/THUCHANH || exit 1
cp /etc/hostname /THI/THUCHANH/
umount /THI/THUCHANH
mount -o ro /dev/sdb1 /THI/THUCHANH || exit 1
findmnt /THI/THUCHANH
touch /THI/THUCHANH/thu_ghi.txt`,
    verify: (vm) => {
      const m = vm.mounts.find(x => x.target === '/THI/THUCHANH');
      const blockedWrite = vm.commandLog.some(c => /Read-only file system/i.test(c.stderr));
      return [
        { label: '/dev/sdb1 định dạng ext2', ok: vm.devices['/dev/sdb1'].fstype === 'ext2' },
        { label: '/THI/THUCHANH đang mount ở chế độ chỉ đọc (ro)', ok: Boolean(m && m.options.includes('ro')) },
        { label: 'Đã copy ít nhất 1 file lên đĩa trước khi mount ro', ok: Object.keys(vm.devices['/dev/sdb1'].fsRoot?.children || {}).some(k => k !== 'lost+found') },
        { label: 'Đã kiểm chứng ghi/xóa bị chặn (Read-only file system)', ok: blockedWrite },
      ];
    },
  },
  {
    id: 'lab-4-3',
    day: 4,
    title: 'Lab 4.3 — Đề 3 Câu 3: Mount CD-ROM (/dev/sr0) → /KMA/Security',
    examTag: 'Đề 3-C3',
    scriptName: '/root/AT160230_bai3.sh',
    steps: [
      'Xem danh sách ổ đĩa bằng <code>lsblk</code>.',
      'Tạo thư mục <code>/KMA/Security</code> và <code>/THI</code>.',
      'Gắn ổ đĩa CD-ROM <code>/dev/sr0</code> vào <code>/KMA/Security</code> (<code>mount -t iso9660 -o ro /dev/sr0 /KMA/Security</code>).',
      'Sao chép 1 file có thật từ <code>/KMA/Security</code> (vd <code>md5sum.txt</code>) sang <code>/THI/</code>.',
    ],
    hint: 'Kiểm tra file có thật trong ISO bằng ls /KMA/Security trước khi cp.',
    sampleScript: `#!/bin/bash
sudo -i
lsblk
mkdir -p /KMA/Security /THI
mount -t iso9660 -o ro /dev/sr0 /KMA/Security || exit 1
findmnt /KMA/Security
ls -la /KMA/Security
cp /KMA/Security/md5sum.txt /THI/
ls -la /THI`,
    verify: (vm) => {
      const m = vm.mounts.find(x => x.target === '/KMA/Security' && x.device === '/dev/sr0');
      const thi = vm.resolve('/THI', 'root').node;
      return [
        { label: '/dev/sr0 được mount vào /KMA/Security (iso9660 ro)', ok: Boolean(m && m.options.includes('ro')) },
        { label: 'Đã copy ít nhất 1 file từ ISO sang /THI', ok: Boolean(thi && Object.keys(thi.children).length > 0) },
      ];
    },
  },
  {
    id: 'lab-4-4',
    day: 4,
    title: 'Lab 4.4 — Đề 8 Câu 3: Mount CD-ROM → /KMA/data & copy ra /',
    examTag: 'Đề 8-C3',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Xem danh sách ổ đĩa bằng <code>fdisk -l</code> hoặc <code>lsblk</code>.',
      'Tạo <code>/KMA/data</code>, gắn <code>/dev/sr0</code> vào <code>/KMA/data</code>.',
      'Copy 1 file từ <code>/KMA/data</code> (vd <code>README.diskdefines</code>) ra thư mục gốc <code>/</code> và kiểm tra.',
    ],
    hint: 'mount -t iso9660 -o ro /dev/sr0 /KMA/data && cp /KMA/data/README.diskdefines /',
    sampleScript: `#!/bin/bash
sudo -i
lsblk
mkdir -p /KMA/data
mount -t iso9660 -o ro /dev/sr0 /KMA/data || exit 1
ls -la /KMA/data
cp /KMA/data/README.diskdefines /
ls -la /README.diskdefines`,
    verify: (vm) => {
      const m = vm.mounts.find(x => x.target === '/KMA/data' && x.device === '/dev/sr0');
      const isoFiles = ['md5sum.txt', 'README.diskdefines', 'kma_iso_info.txt'];
      const copied = isoFiles.some(fn => Boolean(vm.root.children[fn]));
      return [
        { label: '/dev/sr0 được mount vào /KMA/data', ok: Boolean(m) },
        { label: 'Đã copy 1 file từ /KMA/data ra thư mục gốc /', ok: copied },
      ];
    },
  },

  // === NGÀY 5 ===
  {
    id: 'lab-5-1',
    day: 5,
    title: 'Lab 5.1 — Đề 3 Câu 4: IP tĩnh, ping LAN & đổi .200/30',
    examTag: 'Đề 3-C4 · Sửa A04–A05',
    scriptName: '/root/AT160230_bai4.sh',
    steps: [
      'Xem card mạng và route bằng <code>ip -br address</code>, <code>ip route</code>.',
      'Đặt IP tĩnh <code>192.168.0.100</code> netmask <code>255.255.255.0</code> cho <code>ens33</code>.',
      'Kiểm tra loopback (<code>ifconfig lo</code>) và kiểm tra thông mạng LAN bằng <strong><code>ping -c 4 192.168.0.1</code></strong> (không chỉ ping 127.0.0.1!).',
      'Đổi sang <code>192.168.1.200</code> netmask <code>255.255.255.252</code>, xem lại IP và thử cú pháp <code>wget</code>.',
    ],
    hint: 'Nhớ kiểm tra cả ping -c 4 tới IP LAN (192.168.0.1) và đọc ghi chú về subnet 192.168.1.200/30.',
    sampleScript: `#!/bin/bash
sudo -i
ip -br address
ip route
ifconfig ens33 192.168.0.100 netmask 255.255.255.0 up
ifconfig lo
ping -c 4 192.168.0.1
ifconfig ens33 192.168.1.200 netmask 255.255.255.252
ifconfig ens33
mkdir -p /THI
wget http://download.net/file1 -O /THI/file1`,
    verify: (vm) => {
      const ifc = vm.interfaces.ens33;
      const setFirst = vm.commandLog.some(c => /192\.168\.0\.100/.test(c.raw));
      const pingLan = vm.commandLog.some(c => /\bping\b.*-c\s+\d+/.test(c.raw) && !/127\.0\.0\.1|localhost/.test(c.raw));
      return [
        { label: 'Đã đặt IP 192.168.0.100/24', ok: setFirst },
        { label: 'Đã ping -c tới IP máy LAN/vật lý (không chỉ loopback)', ok: pingLan },
        { label: 'IP cuối là 192.168.1.200 với netmask 255.255.255.252', ok: ifc.ip === '192.168.1.200' && ifc.netmask === '255.255.255.252' },
      ];
    },
  },
  {
    id: 'lab-5-2',
    day: 5,
    title: 'Lab 5.2 — Đề 6 Câu 4: Đổi lớp IP, đổi MTU & gzip -k',
    examTag: 'Đề 6-C4',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Kiểm tra cấu hình máy (<code>lscpu</code>, <code>free -h</code>) và IP/MTU hiện tại (<code>ifconfig ens33</code> — đang là lớp C <code>192.168.10.50</code>, MTU <code>1500</code>).',
      'Đổi sang lớp IP khác (vd lớp B <code>172.16.0.10</code> netmask <code>255.255.0.0</code>) và đổi MTU sang giá trị khác (vd <code>1492</code>).',
      'Tạo <code>/tmp/baocao.txt</code> và nén giữ nguyên file gốc bằng <code>gzip -k /tmp/baocao.txt</code>.',
    ],
    hint: 'ifconfig ens33 172.16.0.10 netmask 255.255.0.0 up && ifconfig ens33 mtu 1492',
    sampleScript: `#!/bin/bash
sudo -i
lscpu
free -h
ifconfig ens33
ifconfig ens33 172.16.0.10 netmask 255.255.0.0 up
ifconfig ens33 mtu 1492
ifconfig ens33
echo "Test giu ten goc" > /tmp/baocao.txt
gzip -k /tmp/baocao.txt
ls -lh /tmp/baocao.txt /tmp/baocao.txt.gz`,
    verify: (vm) => {
      const ifc = vm.interfaces.ens33;
      const firstOct = Number(ifc.ip.split('.')[0]);
      const diffClass = firstOct < 192; // changed from Class C (192.x) to Class A or B
      const orig = vm.resolve('/tmp/baocao.txt', 'root').node;
      const gz = vm.resolve('/tmp/baocao.txt.gz', 'root').node;
      return [
        { label: 'Đã đổi IP sang lớp khác (A hoặc B)', ok: diffClass },
        { label: 'Đã đổi MTU khác 1500', ok: ifc.mtu !== 1500 },
        { label: 'Nén /tmp/baocao.txt.gz nhưng vẫn giữ file gốc', ok: Boolean(orig && gz) },
      ];
    },
  },
  {
    id: 'lab-5-3',
    day: 5,
    title: 'Lab 5.3 — Đề 8 Câu 4: Tiến trình, renice, kill, RAM/Đĩa & nén',
    examTag: 'Đề 8-C4 · Sửa A13',
    scriptName: '/root/AT160230.sh',
    steps: [
      'Xem danh mục đầy đủ tiến trình bằng <strong><code>ps aux</code></strong>.',
      'Tạo tiến trình nền an toàn <code>sleep 300 &amp;</code>, lưu <code>PID=$!</code>, tạm dừng (<code>kill -SIGSTOP $PID</code>), đổi ưu tiên (<code>renice -n 10 -p $PID</code>), rồi kết thúc (<code>kill -SIGKILL $PID</code>).',
      'Xem RAM (<code>free -h</code>) và đĩa (<code>df -h</code>).',
      'Tạo <code>/tmp/test.txt</code>, xem quyền, ghi nội dung và nén thành <code>/tmp/test.txt.gz</code>.',
    ],
    hint: 'Tránh gõ kill sleep (sai vì kill nhận PID). Kiểm tra lại ps aux sau khi kill.',
    sampleScript: `#!/bin/bash
sudo -i
ps aux
sleep 300 &
PID=$!
kill -SIGSTOP $PID
renice -n 10 -p $PID
kill -SIGKILL $PID
free -h
df -h
touch /tmp/test.txt
ls -la /tmp/test.txt
echo "Xin chao Linux" > /tmp/test.txt
gzip /tmp/test.txt
ls -la /tmp/test.txt.gz`,
    verify: (vm) => {
      const fullPs = vm.commandLog.some(c => /^\s*ps\s+aux\s*$/.test(c.raw));
      const didStop = vm.commandLog.some(c => /kill\s+-(SIGSTOP|STOP|19)/.test(c.raw));
      const didRenice = vm.commandLog.some(c => /\brenice\b/.test(c.raw));
      const didKill = vm.commandLog.some(c => /kill\s+-(SIGKILL|KILL|9)/.test(c.raw));
      const gz = vm.resolve('/tmp/test.txt.gz', 'root').node;
      return [
        { label: 'Đã chạy ps aux đầy đủ (A13)', ok: fullPs },
        { label: 'Đã tạm dừng (SIGSTOP), đổi renice và kết thúc (SIGKILL)', ok: didStop && didRenice && didKill },
        { label: 'Đã xem RAM (free) và ổ đĩa (df)', ok: vm.commandLog.some(c => /\bfree\b/.test(c.raw)) && vm.commandLog.some(c => /\bdf\b/.test(c.raw)) },
        { label: 'Đã tạo, ghi và nén /tmp/test.txt.gz', ok: Boolean(gz) },
      ];
    },
  },
  {
    id: 'lab-5-4',
    day: 5,
    title: 'Lab 5.4 — Học bù: Job Control (jobs/bg/fg) & Pipe |',
    examTag: 'Học bù · Chương 5',
    scriptName: '/root/on_jobs.sh',
    steps: [
      'Chạy 1 tiến trình nền: <code>sleep 60 &amp;</code> rồi xem danh sách bằng <code>jobs</code>.',
      'Thử dừng bằng <code>kill -SIGSTOP $!</code> rồi khôi phục chạy nền bằng <code>bg</code> (hoặc đưa lên bằng <code>fg</code>).',
      'Thực hành pipe: <code>ps aux | grep sleep</code> và kết thúc bằng <code>pkill sleep</code>.',
    ],
    hint: 'Phân biệt Job ID ([1]) của shell với PID của hệ điều hành.',
    sampleScript: `sleep 60 &
jobs
kill -SIGSTOP $!
bg
ps aux | grep sleep
pkill sleep`,
    verify: (vm) => [
      { label: 'Đã chạy sleep nền & kiểm tra jobs', ok: vm.commandLog.some(c => /\bjobs\b/.test(c.raw)) },
      { label: 'Đã dùng pipe | lọc tiến trình', ok: vm.commandLog.some(c => /\|/.test(c.raw)) },
      { label: 'Đã dọn tiến trình sleep bằng pkill/kill', ok: !vm.processes.some(p => p.cmd.startsWith('sleep')) },
    ],
  },
];
