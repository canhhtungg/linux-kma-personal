// 19 thư mục chuẩn FHS (6 nóng trong 8 đề + 11 đề cương + / và /srv)

export const FHS_DIRS = [
  { path: '/', hot: true, group: 'Gốc', desc: 'Thư mục gốc cao nhất của toàn bộ cây thư mục Linux (khác với /root).', exam: 'Đề 2-C2, 6-C1', files: 'Mọi thư mục hệ thống' },
  { path: '/bin', hot: true, group: 'Thi trực tiếp', desc: 'File thực thi nhị phân cơ bản cho mọi người dùng và khởi động hệ thống.', exam: 'Đề 3-C2, Đề 8-C1', files: 'ls, cp, mv, rm, cat, bash' },
  { path: '/sbin', hot: true, group: 'Thi trực tiếp', desc: 'File thực thi quản trị hệ thống, thường chỉ dành cho root.', exam: 'Đề 4-C2', files: 'fdisk, mkfs, ifconfig, reboot' },
  { path: '/dev', hot: true, group: 'Thi trực tiếp', desc: 'File thiết bị đại diện cho phần cứng & thiết bị lưu trữ.', exam: 'Đề 3-C2, Đề 8-C1', files: '/dev/sda1, /dev/sdb1, /dev/sr0, /dev/null' },
  { path: '/home', hot: true, group: 'Thi trực tiếp', desc: 'Thư mục cá nhân của từng người dùng thường (KHÔNG phải file cấu hình).', exam: 'Đề 3-C2', files: '/home/U1, /home/ubuntu' },
  { path: '/tmp', hot: true, group: 'Thi trực tiếp', desc: 'Tệp tin tạm dùng chung (quyền 1777 có Sticky bit), có thể bị xóa khi khởi động lại.', exam: 'Đề 4-C2', files: 'File tạm ứng dụng' },
  { path: '/var', hot: true, group: 'Thi trực tiếp', desc: 'Dữ liệu biến đổi liên tục trong quá trình chạy hệ thống.', exam: 'Đề 4-C2', files: '/var/log, /var/mail, /var/cache, /var/spool' },
  { path: '/etc', hot: true, group: 'Thi trực tiếp', desc: 'Chứa các tệp cấu hình hệ thống và dịch vụ.', exam: 'Đề 1-C2, KTHP De 1.1 & 3.0', files: 'passwd, shadow, group, gshadow, fstab, inittab' },
  { path: '/root', hot: false, group: 'Đề cương', desc: 'Thư mục cá nhân riêng của quản trị viên root (khác với /).', exam: 'Đề cương P2', files: 'Script & cấu hình riêng của root' },
  { path: '/boot', hot: true, group: 'Thi trực tiếp', desc: 'Chứa kernel Linux (vmlinuz), initrd/initramfs và bootloader GRUB.', exam: 'KTHP De 1.1 & 3.0, Linux-03', files: 'vmlinuz, initrd.img, grub/' },
  { path: '/lib', hot: true, group: 'Thi trực tiếp', desc: 'Thư viện chia sẻ cần cho lệnh trong /bin, /sbin và kernel modules.', exam: 'KTHP De 1.1 & 3.0', files: '*.so, /lib/modules' },
  { path: '/usr', hot: false, group: 'Đề cương', desc: 'Chương trình, thư viện, tài liệu cài đặt cho người dùng.', exam: 'Đề cương P2', files: '/usr/bin, /usr/lib, /usr/share, /usr/oss' },
  { path: '/opt', hot: false, group: 'Đề cương', desc: 'Nơi cài các gói phần mềm bổ sung / bên thứ ba.', exam: 'Đề cương P2', files: 'Phần mềm đóng gói ngoài' },
  { path: '/mnt', hot: false, group: 'Đề cương', desc: 'Điểm gắn kết (mount point) tạm thời do quản trị viên gắn thủ công.', exam: 'Đề cương P2', files: 'Phân vùng gắn tạm' },
  { path: '/media', hot: false, group: 'Đề cương', desc: 'Điểm gắn kết tự động cho thiết bị di động (USB, CD/DVD).', exam: 'Đề cương P2', files: 'USB, CD-ROM tự mount' },
  { path: '/proc', hot: false, group: 'Đề cương', desc: 'Giao diện filesystem ảo do kernel cung cấp về tiến trình & phần cứng.', exam: 'Đề cương P2', files: 'cpuinfo, meminfo, <PID>/' },
  { path: '/sys', hot: false, group: 'Đề cương', desc: 'Giao diện ảo tương tác thiết bị, driver và thông số kernel.', exam: 'Đề cương P2', files: 'block/, class/, devices/' },
  { path: '/lost+found', hot: false, group: 'Đề cương', desc: 'Lưu mảnh tệp bị hỏng được fsck khôi phục trên mỗi phân vùng ext2/3/4.', exam: 'Đề cương P2', files: 'File phục hồi sau sự cố' },
  { path: '/srv', hot: false, group: 'Mở rộng FHS', desc: 'Dữ liệu phục vụ các dịch vụ hệ thống (web, FTP...).', exam: 'FHS chuẩn', files: 'Dữ liệu dịch vụ' },
];
