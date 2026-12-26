// Bảng tra cứu lệnh đã kiểm chuẩn (tách riêng từng lệnh, KHÔNG gom chạy nguyên khối)

export const COMMAND_GROUPS = [
  {
    id: 'user',
    title: '1. User & Group',
    items: [
      { cmd: 'sudo -i', desc: 'Chuyển sang root (Ubuntu Live). Trên Fedora Live dùng su.', run: 'sudo -i' },
      { cmd: 'useradd -m -s /bin/bash u1 && echo "u1:123456" | chpasswd', desc: 'Tạo user có /home + đặt mật khẩu không tương tác (tránh -p text trần).', run: 'useradd -m -s /bin/bash u1 && echo "u1:123456" | chpasswd && id u1' },
      { cmd: 'groupadd g1 && usermod -aG g1 u1', desc: 'Tạo nhóm và thêm user vào nhóm phụ giữ nguyên nhóm cũ.', run: 'groupadd g1 && usermod -aG g1 u1 && id u1' },
      { cmd: 'usermod -l ten_moi ten_cu', desc: 'Đổi tên đăng nhập (home và nhóm không tự đổi tên).', run: 'id u1' },
      { cmd: 'usermod -d /KMA/u1 -m u1', desc: 'Đổi thư mục chủ và di chuyển dữ liệu (cần /KMA tồn tại trước).', run: 'grep "^u1:" /etc/passwd' },
      { cmd: 'usermod -L u1 / usermod -U u1', desc: 'Khóa / mở khóa xác thực bằng mật khẩu.', run: 'grep "^u1:" /etc/shadow' },
      { cmd: 'gpasswd -a u1 g1 / gpasswd -d u1 g1', desc: 'Thêm / bỏ thành viên khỏi nhóm phụ.', run: 'grep "^g1:" /etc/group' },
      { cmd: 'su - u1 -c "pwd"', desc: 'Chạy 1 lệnh dưới quyền u1 mà không dừng script.', run: 'su - u1 -c "pwd"' },
      { cmd: 'id u1 ; who ; w', desc: 'Xem UID/GID/nhóm và phiên đang đăng nhập.', run: 'id ; who' },
    ],
  },
  {
    id: 'file',
    title: '2. File, Thư mục & Tìm kiếm',
    items: [
      { cmd: 'mkdir -p /KMA/Baitap', desc: 'Tạo cây thư mục nhiều cấp.', run: 'mkdir -p /KMA/Baitap && ls -ld /KMA/Baitap' },
      { cmd: 'ls -alt ; ls -d .* ; ls *.doc', desc: 'Liệt kê tất cả theo thời gian / chỉ file ẩn / lọc đuôi.', run: 'ls -alt' },
      { cmd: 'head -10 oss1.txt ; tail -20 oss2.txt ; tail -f oss3.txt', desc: '10 dòng đầu / 20 dòng cuối / theo dõi log thời gian thực.', run: 'head -5 oss1.txt' },
      { cmd: 'grep -ri "cntt" . ; grep -v "httt" *.txt', desc: 'Tìm đệ quy không phân biệt hoa thường / lọc dòng không chứa chuỗi.', run: 'grep -ri "cntt" .' },
      { cmd: 'find . -type f -name "*.pdf"', desc: 'Tìm trực tiếp tệp .pdf từ thư mục hiện tại.', run: 'find . -type f -name "*.pdf"' },
      { cmd: 'locate "*.xls"', desc: 'Tìm nhanh theo chỉ mục (cập nhật bằng updatedb).', run: 'locate "*.xls"' },
      { cmd: 'cp -r src dst ; mv old new ; rm -r dir', desc: 'Sao chép thư mục / di chuyển-đổi tên / xóa đệ quy.', run: 'stat oss1.txt' },
    ],
  },
  {
    id: 'perm',
    title: '3. Phân quyền, Editor & Nén',
    items: [
      { cmd: 'chmod 744 file', desc: 'Gán quyền số: u=rwx(7), g=r--(4), o=r--(4).', run: 'chmod 744 oss1.txt && ls -l oss1.txt' },
      { cmd: 'chmod go+r oss1.txt ; chmod u-w oss2.txt ; chmod a-x oss3.txt', desc: 'Thay đổi quyền theo ký hiệu (Đề 7 & 8 Câu 2).', run: 'chmod go+r oss1.txt && ls -l oss1.txt' },
      { cmd: 'chown user:group file ; chgrp group file', desc: 'Đổi chủ sở hữu & nhóm / chỉ đổi nhóm sở hữu.', run: 'ls -la /tmp' },
      { cmd: 'umask 022 / umask 077', desc: 'Mặt nạ quyền khi tạo mới (022 → 644/755; 077 → 600/700).', run: 'umask' },
      { cmd: 'vi file.txt / nano file.txt / cat > file.txt', desc: 'vi (:wq / :q!), nano (Ctrl+O / Ctrl+X), cat > (Ctrl+D kết thúc).', run: 'vi /tmp/demo_vi.txt' },
      { cmd: 'gzip -k file.txt ; gzip -c file.txt > filenen.gz', desc: 'Nén .gz giữ nguyên file gốc.', run: 'gzip -c oss1.txt > /tmp/filenen.gz && ls -lh /tmp/filenen.gz' },
      { cmd: 'tar -czvf kma.tar.gz /KMA ; tar -cjvf kma.tar.bz2 /KMA', desc: 'Nén thư mục bằng gzip (-z) hoặc bzip2 (-j).', run: 'tar -tvf /tmp/filenen.gz 2>/dev/null || ls -la /tmp' },
    ],
  },
  {
    id: 'disk',
    title: '4. Ổ đĩa, Phân vùng & Mount',
    items: [
      { cmd: 'lscpu ; free -h ; lsblk -f ; fdisk -l', desc: 'Xem CPU, RAM và danh sách phân vùng/filesystem (chạy trước mkfs!).', run: 'lsblk -f' },
      { cmd: 'mkfs.ext4 /dev/sdb1 ; mkfs.ext2 /dev/sdb1', desc: 'Định dạng ext4 hoặc ext2 (CHỈ chạy trên phân vùng rảnh!).', run: 'fdisk -l' },
      { cmd: 'mount /dev/sdb1 /THI1_HK && findmnt /THI1_HK', desc: 'Gắn phân vùng và kiểm chứng mount thành công.', run: 'findmnt' },
      { cmd: 'mount -o ro /dev/sdb1 /THI/THUCHANH', desc: 'Gắn chế độ chỉ đọc (chặn ghi/xóa kể cả root).', run: 'mount' },
      { cmd: 'mount -t iso9660 -o ro /dev/sr0 /KMA/Security', desc: 'Gắn ổ CD-ROM/ISO chỉ đọc.', run: 'lsblk | grep rom' },
      { cmd: 'rsync -avh /src/f /dst/ && md5sum /src/f /dst/f', desc: 'Sao lưu và kiểm tra toàn vẹn bằng MD5.', run: 'md5sum /etc/hostname' },
      { cmd: 'cfdisk ; parted -l ; blkid ; pydf ; hwinfo', desc: '7 lệnh so sánh đĩa & phần cứng (KTHP De 1.1 & 3.2).', run: 'blkid && hwinfo' },
      { cmd: 'mount /dev/sdb1 /mnt/usb && rpm -ivh /mnt/usb/goi.rpm', desc: 'Cài gói .rpm từ USB trong Live Mode (KTHP De 3.2).', run: 'lsblk -f' },
      { cmd: 'umount /THI1_HK', desc: 'Hủy gắn kết (phải rời khỏi thư mục trước để tránh target is busy).', run: 'df -h' },
    ],
  },
  {
    id: 'netproc',
    title: '5. Mạng, Tiến trình & Job Control',
    items: [
      { cmd: 'ifconfig -a ; ip -br address ; ip route ; hostname -I', desc: 'Xem card mạng, IP, netmask, broadcast, MTU và bảng định tuyến.', run: 'ip -br address && hostname -I' },
      { cmd: 'ifconfig ens33 192.168.0.100 netmask 255.255.255.0 up', desc: 'Đặt IP tĩnh và netmask cho card mạng.', run: 'ifconfig ens33' },
      { cmd: 'ifconfig ens33 mtu 1492', desc: 'Thay đổi MTU của giao diện mạng.', run: 'ifconfig ens33' },
      { cmd: 'ping -c 4 192.168.0.1', desc: 'Kiểm tra thông mạng LAN với đúng 4 gói tin.', run: 'ping -c 4 192.168.0.1' },
      { cmd: 'ps aux ; top -b -n 1', desc: 'Danh sách đầy đủ tiến trình / chụp nhanh không treo.', run: 'ps aux' },
      { cmd: 'sleep 300 & ; jobs ; kill -SIGSTOP <PID> ; renice -n 10 -p <PID> ; kill -SIGKILL <PID>', desc: 'Tạo tiến trình nền, tạm dừng, đổi ưu tiên, buộc kết thúc theo PID.', run: 'sleep 300 & ; jobs' },
      { cmd: 'pkill nano', desc: 'Kết thúc tiến trình theo tên (không dùng kill nano).', run: 'ps aux | grep nano' },
      { cmd: 'df -h ; du -sh /KMA ; history ; !! ; !1005', desc: 'Xem dung lượng đĩa, thư mục và lệnh lịch sử.', run: 'df -h && free -h' },
    ],
  },
];
