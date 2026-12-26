# Linux KMA — Hệ thống Ôn thi 6 Ngày & Terminal Ubuntu

Ứng dụng web tĩnh tối giản phục vụ ôn thi kết thúc học phần **Linux & Phần mềm mã nguồn mở (KMA)** bám sát 8 đề thi cuối kỳ (K16) và bộ tài liệu lộ trình 6 ngày (đã hợp nhất các đính chính kiểm định A01–A14).

## Tính năng chính
- **Học theo 6 Ngày (`Ngày 1` → `Ngày 6`)** theo luồng khép kín: **Lý thuyết & Flashcards → Vấn đáp (tự đánh giá) → Thực hành trực tiếp trên Terminal Ubuntu (Split-pane) → Checklist**.
- **Terminal Ubuntu 22.04 giả lập (JS thuần):** hỗ trợ hệ thống tệp ảo POSIX (inode, quyền `rwx`, Sticky bit, `umask`), `sudo -i` / `su`, `useradd`/`chpasswd`/`usermod`/`gpasswd`, `mkfs.ext4`/`ext2`, `mount -o ro`/`umount` (che/lộ tệp & `target is busy`), CD-ROM `/dev/sr0`, `rsync`/`md5sum`, `ifconfig`/`ip`/`ping`/`MTU`, `ps`/`jobs`/`fg`/`bg`/`kill`/`pkill`/`renice`, trình soạn thảo `vi` / `nano` / `cat >` (`Ctrl+D`), Script Editor (`.sh`) và **19 bài Lab chấm tự động**.
- **Kho 8 Đề Cuối kỳ K16:** kèm ảnh đề gốc, đồng hồ bấm giờ 40 phút, đáp án đã hiệu chỉnh và Terminal thực hành ngay bên cạnh.
- **Cây thư mục FHS (19 mục)**, **Tra cứu lệnh + Máy tính `chmod`/`umask`**, **36 câu trắc nghiệm + hàng đợi ôn câu yếu**.

## Chạy cục bộ
```bash
python -m http.server 8080
```
Mở `http://localhost:8080` (hoặc chạy `start.bat` trên Windows).
