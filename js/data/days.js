// Nội dung 6 ngày ôn tập (bám sát 8 đề thi K16 & đề cương, đã hợp nhất đính chính A01–A14)

export const EXAM_FREQUENCIES = [
  { topic: 'Live, root, CLI & lưu script', exams: 'Đề 1–8', freq: '8/8', day: 1 },
  { topic: 'Thao tác tệp, thư mục', exams: 'Đề 1–8', freq: '8/8', day: 2 },
  { topic: 'Quản lý tài khoản & nhóm', exams: 'Đề 1, 2, 4, 5, 7', freq: '5/8', day: 2 },
  { topic: 'Lý thuyết OSS & Giấy phép', exams: 'Đề 1–5', freq: '5/8', day: 1 },
  { topic: 'Phân quyền (thực hành)', exams: 'Đề 2, 4, 5, 7 (+8)', freq: '4/8 (5/8)', day: 3 },
  { topic: 'Nén file / thư mục', exams: 'Đề 5, 6, 7, 8', freq: '4/8', day: 3 },
  { topic: 'Mount filesystem / CD-ROM', exams: 'Đề 1, 2, 3, 8', freq: '4/8', day: 4 },
  { topic: 'Mạng (IP, netmask, MTU, ping)', exams: 'Đề 3, 4, 6', freq: '3/8', day: 5 },
  { topic: 'Cây thư mục FHS (lý thuyết)', exams: 'Đề 3, 4, 8', freq: '3/8', day: 2 },
  { topic: 'Cấu hình / RAM / Đĩa', exams: 'Đề 2, 6, 8', freq: '3/8', day: 4 },
  { topic: 'Tiến trình (ps, kill, renice)', exams: 'Đề 5, 8', freq: '2/8', day: 5 },
  { topic: 'Định dạng ext4 / ext2', exams: 'Đề 1, 2', freq: '2/8', day: 4 },
  { topic: 'Số phân vùng (lý thuyết)', exams: 'Đề 2, 6', freq: '2/8', day: 4 },
  { topic: 'chmod (lý thuyết)', exams: 'Đề 7, 8', freq: '2/8', day: 3 },
  { topic: 'Sao lưu rsync / App Windows', exams: 'Đề 1 / Đề 7', freq: '1/8', day: 4 },
];

export const DAYS = [
  {
    id: 1,
    shortTitle: 'Ngày 1',
    title: 'PMMNM, Giấy phép & Lệnh cơ bản',
    load: 'NHẸ',
    loadColor: 'green',
    duration: '1.5–2h',
    examRefs: ['Đề 1–7 (C1)', 'KTHP De 1.0–3.2 (OSI, NukeViet)'],
    theoryHtml: `
      <div class="card">
        <h2>1. Copyright vs Copyleft (Đề 1 – C1)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tiêu chí</th><th>Copyright (©)</th><th>Copyleft (🄯)</th></tr></thead>
            <tbody>
              <tr><td><strong>Bản chất</strong></td><td>Quyền tác giả đối với tác phẩm (áp dụng cho <strong>cả nguồn đóng và nguồn mở</strong>). Tác giả đặt điều kiện dùng/sửa/phân phối qua giấy phép.</td><td>Cách dùng chính luật bản quyền (Copyright) để bảo đảm người nhận và bản phái sinh khi phân phối tiếp tục giữ quyền tự do tương ứng.</td></tr>
              <tr><td><strong>Ví dụ & Lưu ý</strong></td><td>Phần mềm độc quyền hạn chế sao chép, chỉnh sửa.</td><td><strong>GNU GPL</strong>. Có thể sửa và dùng nội bộ không phải công bố; <strong>khi phân phối</strong> bản sửa đổi mới phải kèm mã nguồn và tuân thủ GPL. Vẫn được phép bán bản sao.</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>2. Phân loại phần mềm (Đề 4 – C1; Đề cương P1)</h2>
        <ul class="clean-list">
          <li><strong>OSS (Open Source Software):</strong> Công khai mã nguồn; cho phép dùng, nghiên cứu, sửa đổi và phân phối lại theo giấy phép mở.</li>
          <li><strong>FOSS (Free &amp; Open Source):</strong> Nhấn mạnh 4 quyền tự do (<em>Free</em> = tự do, không đồng nhất với miễn phí).</li>
          <li><strong>Freeware:</strong> Dùng miễn phí, thường không kèm mã nguồn; quyền sửa/phân phối tùy điều khoản tác giả.</li>
          <li><strong>Shareware:</strong> Dùng thử miễn phí có giới hạn thời gian/tính năng, trả phí để mở khóa đầy đủ.</li>
          <li><strong>Charityware (Careware):</strong> Dùng miễn phí, khuyến khích đóng góp từ thiện.</li>
          <li><strong>Public Domain:</strong> Không còn bảo hộ bản quyền (tác giả từ bỏ hoặc hết thời hạn bảo hộ), tự do sử dụng không ràng buộc giấy phép.</li>
          <li><strong>Proprietary (Độc quyền):</strong> Mã nguồn đóng, có thể thu phí hoặc miễn phí; quyền sử dụng bị giới hạn bởi nhà cung cấp.</li>
        </ul>
      </div>

      <div class="card">
        <h2>3. Tổ chức OSI, NukeViet 3.0 &amp; So sánh Giấy phép (Đề 2, 3, 5; KTHP De 1.1, 2, 3.0)</h2>
        <ul class="clean-list">
          <li><strong>Mục đích tổ chức OSI (Open Source Initiative — KTHP De 1.1, 2, 3.0):</strong> Duy trì 10 tiêu chí định nghĩa nguồn mở (OSD), thẩm định &amp; phê duyệt giấy phép mã nguồn mở, thúc đẩy cộng đồng và chuẩn hóa sử dụng PMMNM.</li>
          <li><strong>Tiêu chí Free Redistribution (Đề 2-C1, KTHP De 3.1):</strong> Không hạn chế việc bán hay cho tặng phần mềm (kể cả đóng gói chung phần mềm khác) và không đòi tiền bản quyền (royalty) khi phân phối lại.</li>
          <li><strong>NukeViet 3.0 (Đề 3-C1, KTHP De 1.0, 3.2):</strong> Phát hành theo giấy phép <strong>GNU GPL</strong>.</li>
        </ul>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Giấy phép</th><th>Nhóm</th><th>Nghĩa vụ khi phân phối</th><th>Đóng mã bản phái sinh?</th></tr></thead>
            <tbody>
              <tr><td><strong>GNU GPL</strong></td><td>Copyleft mạnh</td><td>Phân phối bản sửa đổi phải phát hành theo GPL và cung cấp mã nguồn tương ứng. Được phép bán bản sao.</td><td>Không</td></tr>
              <tr><td><strong>BSD</strong></td><td>Permissive</td><td>Giữ thông báo bản quyền gốc và miễn trừ trách nhiệm.</td><td>Có</td></tr>
              <tr><td><strong>MIT / X11</strong></td><td>Permissive</td><td>Giữ thông báo bản quyền &amp; nội dung giấy phép MIT.</td><td>Có</td></tr>
              <tr><td><strong>Apache 2.0</strong></td><td>Permissive</td><td>Kèm bản giấy phép, giữ thông báo bản quyền/<code>NOTICE</code>, đánh dấu tệp đã sửa, có điều khoản bằng sáng chế, không tự cấp quyền nhãn hiệu.</td><td>Có</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <h2>4. Phần mềm chạy ứng dụng Windows trên Ubuntu (Đề 7 – C1)</h2>
        <ul class="clean-list">
          <li><strong>Chắc chắn đúng (mã nguồn mở, miễn phí):</strong> <strong>Wine</strong>, <strong>PlayOnLinux</strong>.</li>
          <li><strong>CrossOver:</strong> Chạy được ứng dụng Windows (dựa trên Wine) nhưng là <strong>sản phẩm thương mại có bản dùng thử</strong> — tách rõ khi đề hỏi "mã nguồn mở miễn phí".</li>
          <li><em>Wine-Door / Cedega:</em> Tài liệu cũ còn mâu thuẫn; khi vấn đáp cần nêu rõ 3 tiêu chí: tính năng, giấy phép và giá.</li>
        </ul>
      </div>

      <div class="card">
        <h2>5. Lệnh cơ bản, Tìm kiếm &amp; Đọc file (Đề 5 – C2; Đề 6 – C2)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lệnh</th><th>Ý nghĩa chính xác</th></tr></thead>
            <tbody>
              <tr><td><code>ls -alt</code></td><td>Liệt kê tất cả (<code>-a</code> cả file ẩn), chi tiết (<code>-l</code>), sắp theo thời gian sửa mới nhất trước (<code>-t</code>).</td></tr>
              <tr><td><code>ls *.doc</code></td><td>Liệt kê file/thư mục khớp đuôi <code>.doc</code> (nếu khớp thư mục sẽ liệt kê nội dung bên trong trừ khi thêm <code>-d</code>).</td></tr>
              <tr><td><code>ls -d .*</code></td><td>Chỉ liệt kê tên file/thư mục ẩn (bắt đầu bằng <code>.</code>), không bung nội dung thư mục con.</td></tr>
              <tr><td><code>./</code> · <code>../</code> · <code>~/</code></td><td>Thư mục hiện tại (phụ thuộc <code>pwd</code>) · thư mục cha · thư mục chủ của user hiện tại.</td></tr>
              <tr><td><code>cat</code> · <code>more</code> · <code>less</code></td><td><code>cat</code>: in toàn bộ; <code>more</code>: xem theo trang; <code>less</code>: cuộn hai chiều, tìm kiếm (hợp file dài).</td></tr>
              <tr><td><code>head -10 oss1.txt</code></td><td>Xem <strong>10 dòng đầu</strong> (không phải 10 ký tự).</td></tr>
              <tr><td><code>tail -20 oss2.txt</code> / <code>tail -f oss3.txt</code></td><td>Xem <strong>20 dòng cuối</strong> / theo dõi liên tục các dòng mới ghi thêm theo thời gian thực.</td></tr>
              <tr><td><code>locate "*.xls"</code></td><td>Tìm nhanh theo <strong>CSDL chỉ mục</strong> (cập nhật bằng <code>updatedb</code>). <em>Ảnh đề 5 dùng <code>*.xls</code>, bản text chép nhầm <code>%.xls</code>.</em></td></tr>
              <tr><td><code>locate "/usr/oss/*linux*"</code></td><td>Tìm đường dẫn chứa <code>/usr/oss/</code> và có chuỗi <code>linux</code>.</td></tr>
              <tr><td><code>find . -name "*.pdf"</code></td><td>Quét trực tiếp cây thư mục từ <code>.</code> khớp tên <code>*.pdf</code> (chỉ lọc file thêm <code>-type f</code>).</td></tr>
              <tr><td><code>grep -v httt *.txt</code></td><td>In các dòng <strong>không chứa</strong> <code>httt</code> trong <code>*.txt</code>.</td></tr>
              <tr><td><code>grep -ri cntt .</code></td><td>Tìm <code>cntt</code> đệ quy (<code>-r</code>), không phân biệt hoa thường (<code>-i</code>) từ <code>.</code>.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="note"><strong>Thực hành trên Ubuntu Live:</strong> Lên root bằng <code>sudo -i</code> · Chạy script: <code>#!/bin/bash</code> + <code>chmod +x file.sh</code> + <code>./file.sh</code>.</div>
      </div>
    `,
    flashcards: [
      { front: 'Copyright vs Copyleft?', back: 'Copyright là quyền tác giả (dùng cho cả nguồn mở & đóng). Copyleft dùng chính luật bản quyền để đảm bảo bản phái sinh khi phân phối phải giữ quyền tự do (vd: GNU GPL).' },
      { front: 'GPL có bắt buộc công khai khi sửa dùng nội bộ không? Có được bán không?', back: 'KHÔNG bắt buộc công khai khi chỉ sửa dùng riêng/nội bộ. Chỉ bắt buộc kèm mã nguồn khi phân phối. GPL cho phép bán bản sao.' },
      { front: 'NukeViet 3.0 dùng giấy phép nào?', back: 'GNU GPL (General Public License).' },
      { front: 'Mục đích hoạt động của tổ chức OSI? (KTHP De 1.1, 2, 3.0)', back: 'Duy trì 10 tiêu chí định nghĩa nguồn mở (OSD), thẩm định/phê duyệt giấy phép nguồn mở, bảo vệ và thúc đẩy cộng đồng PMMNM.' },
      { front: 'Tiêu chí OSI "Free Redistribution"?', back: 'Không hạn chế ai bán hoặc cho tặng phần mềm (kể cả gộp với phần mềm khác), không đòi royalty/phí phân phối lại.' },
      { front: 'Đề 7-C1: Phần mềm mở miễn phí chạy app Windows trên Ubuntu?', back: 'Wine và PlayOnLinux (CrossOver là bản thương mại có dùng thử).' },
      { front: 'head -10 / tail -20 / tail -f?', back: '10 dòng đầu / 20 dòng cuối / theo dõi ghi mới theo thời gian thực (KHÔNG phải ký tự).' },
      { front: 'locate khác gì find?', back: 'locate tra nhanh trong CSDL chỉ mục (cần updatedb); find quét trực tiếp cây thư mục nên luôn cập nhật và lọc linh hoạt hơn (-type f).' },
      { front: 'grep -v và grep -ri?', back: '-v đảo ngược (dòng KHÔNG khớp); -r đệ quy thư mục con; -i không phân biệt hoa/thường.' },
    ],
    qa: [
      { id: 'd1-q1', q: 'Copyleft khác Copyright ở điểm nào? GPL có cấm thương mại hóa không?', a: 'Copyright áp dụng cho cả nguồn mở và đóng. Copyleft dùng chính Copyright để buộc bản phái sinh khi phân phối tiếp tục mở theo cùng giấy phép (vd GPL). GPL không cấm bán bản sao hay thu phí dịch vụ; chỉ buộc cung cấp mã nguồn tương ứng khi phân phối.' },
      { id: 'd1-q2', q: 'Vì sao doanh nghiệp hay chọn BSD / MIT / Apache 2.0 khi tích hợp vào sản phẩm nguồn đóng?', a: 'Vì là giấy phép permissive, cho phép kết hợp vào phần mềm đóng khi giữ thông báo bản quyền gốc. Riêng Apache 2.0 yêu cầu thêm bản giấy phép, NOTICE (nếu có), đánh dấu tệp đã sửa và điều khoản bằng sáng chế.' },
      { id: 'd1-q3', q: 'Tại sao tạo file .sh xong phải chmod +x trước khi chạy ./file.sh?', a: 'File mới tạo mặc định không có quyền thực thi (x) do umask trên 666. Dòng #!/bin/bash báo kernel dùng Bash thông dịch; hoặc chạy qua bash file.sh không cần bit x.' },
      { id: 'd1-q4', q: 'find và locate khác nhau thế nào? Khi nào locate không thấy file vừa tạo?', a: 'locate tra từ cơ sở dữ liệu chỉ mục nên rất nhanh nhưng sẽ không thấy file vừa tạo nếu chưa chạy updatedb. find duyệt trực tiếp cây thư mục nên chậm hơn nhưng luôn phản ánh trạng thái hiện tại.' },
      { id: 'd1-q5', q: 'Khác nhau giữa > và >>? tail -f dùng khi nào?', a: '> tạo mới hoặc ghi đè toàn bộ file; >> tạo mới hoặc nối thêm vào cuối file. tail -f dùng theo dõi file log đang được dịch vụ ghi mới liên tục.' },
    ],
    checklist: [
      'Nêu đúng Copyright vs Copyleft & điều kiện phân phối của GPL (A01)',
      'Phân biệt OSS, FOSS, Freeware, Shareware, Careware, Public Domain, Proprietary',
      'Nhớ NukeViet 3.0 (GNU GPL), OSI Free Redistribution, Wine & PlayOnLinux (A02)',
      'Giải thích đúng head -10, tail -20, tail -f, ls -alt, ls -d .*, grep -v/-ri, find, locate',
      'Pass cả 2 Lab Thực hành Ngày 1 trên Terminal Ubuntu',
    ],
    labIds: ['lab-1-1', 'lab-1-2'],
  },
  {
    id: 2,
    shortTitle: 'Ngày 2',
    title: 'User, Group, File & Cây thư mục FHS',
    load: 'NẶNG',
    loadColor: 'red',
    duration: '3–4h',
    examRefs: ['Đề 1–8 (User/FHS)', 'KTHP De 1.1/3.0 (/boot, /etc, /lib)', 'Đề 30p #1, #2, #6'],
    theoryHtml: `
      <div class="card">
        <h2>1. 9 thư mục FHS thi trực tiếp (K16 + KTHP 2025–2026)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Thư mục nóng (Ưu tiên)</th><th>Chức năng chính xác</th></tr></thead>
            <tbody>
              <tr><td><code>/bin/</code></td><td>File thực thi nhị phân cơ bản cho mọi user (<code>ls</code>, <code>cp</code>, <code>mv</code>, <code>cat</code>, <code>bash</code>).</td></tr>
              <tr><td><code>/sbin/</code></td><td>Lệnh quản trị hệ thống, thường chỉ dành cho <code>root</code> (<code>fdisk</code>, <code>mkfs</code>, <code>ifconfig</code>).</td></tr>
              <tr><td><code>/dev/</code></td><td>File thiết bị đại diện phần cứng (<code>/dev/sda1</code>, <code>/dev/sr0</code>, <code>/dev/null</code>).</td></tr>
              <tr><td><code>/home/</code></td><td>Thư mục cá nhân của từng user thường (<code>/home/U1</code>). <em>(Không phải file cấu hình!)</em></td></tr>
              <tr><td><code>/tmp/</code></td><td>Tệp tạm dùng chung (quyền <code>1777</code> có Sticky bit), có thể bị dọn khi khởi động lại.</td></tr>
              <tr><td><code>/var/</code></td><td>Dữ liệu biến đổi khi hệ thống chạy: log (<code>/var/log</code>), mail, cache, spool, web.</td></tr>
              <tr><td><code>/boot/</code></td><td><strong>(KTHP De 1.1, 3.0)</strong> Chứa file khởi động hệ điều hành: kernel (<code>vmlinuz</code>), <code>initrd</code>/<code>initramfs</code>, cấu hình GRUB.</td></tr>
              <tr><td><code>/etc/</code></td><td><strong>(KTHP De 1.1, 3.0)</strong> Chứa các file cấu hình hệ thống &amp; dịch vụ (<code>passwd</code>, <code>shadow</code>, <code>fstab</code>, <code>inittab</code>).</td></tr>
              <tr><td><code>/lib/</code></td><td><strong>(KTHP De 1.1, 3.0)</strong> Thư viện chia sẻ (<code>*.so</code>) cho lệnh trong <code>/bin</code>, <code>/sbin</code> và kernel modules (<code>/lib/modules</code>).</td></tr>
            </tbody>
          </table>
        </div>
        <p style="margin:6px 0 0"><strong>Nhóm bổ sung:</strong> <code>/root</code> (home của root) · <code>/usr</code> (chương trình &amp; tài liệu user) · <code>/opt</code> (phần mềm bên thứ ba) · <code>/mnt</code> (mount tạm thủ công) · <code>/media</code> (mount tự động USB/CD) · <code>/proc</code> (giao diện filesystem ảo của kernel về tiến trình/hệ thống) · <code>/sys</code> (giao diện ảo thiết bị/driver kernel) · <code>/srv</code> (dữ liệu dịch vụ) · <code>/lost+found</code> (file khôi phục bởi <code>fsck</code>). <a href="#/fhs" style="color:var(--accent)">Mở Cây FHS →</a></p>
      </div>

      <div class="card">
        <h2>2. Tệp tài khoản: /etc/passwd, /etc/shadow, /etc/group, /etc/gshadow (Đề 1 – C2)</h2>
        <ul class="clean-list">
          <li><strong><code>/etc/shadow</code>:</strong> Lưu <strong>mật khẩu đã băm (hash)</strong> hoặc dấu khóa/trạng thái cùng chính sách tuổi mật khẩu (lần đổi gần nhất, min/max ngày, cảnh báo, hết hạn). Trên Ubuntu thường chỉ <code>root</code> và nhóm <code>shadow</code> đọc được.</li>
          <li><strong><code>/etc/passwd</code> (7 trường):</strong> <code>username:x:UID:GID:comment:home_dir:shell</code> (dấu <code>x</code> báo mật khẩu lưu ở <code>/etc/shadow</code>; GID ở trường 4 là <strong>nhóm chính</strong>).</li>
          <li><strong><code>/etc/group</code> (4 trường):</strong> <code>group_name:x:GID:member_list</code> (liệt kê thành viên nhóm phụ).</li>
          <li><strong><code>/etc/gshadow</code>:</strong> Thông tin bảo mật của nhóm (mật khẩu/trạng thái nhóm, quản trị viên, thành viên).</li>
        </ul>
      </div>

      <div class="card">
        <h2>3. Lệnh quản trị User/Group chuẩn (không lỗi)</h2>
        <pre><code>useradd -m -s /bin/bash U1 &amp;&amp; echo "U1:sv123456" | chpasswd   # Tránh -p text trần!
groupadd group1
usermod -aG group1 U1          # Thêm nhóm phụ (quên -a sẽ mất nhóm phụ cũ!)
usermod -g group1 U1           # Đổi nhóm chính (primary group)
usermod -l ten_moi ten_cu      # Đổi tên login (home &amp; group không tự đổi tên)
usermod -d /KMA/u1 -m u1       # Đổi home &amp; di chuyển dữ liệu (cần /KMA tồn tại trước)
usermod -L u1 / usermod -U u1  # Khóa / mở xác thực mật khẩu
gpasswd -a u1 g1 / -d u1 g1    # Thêm / bỏ thành viên nhóm phụ
groupmod -n moi cu ; groupdel g1 ; userdel -r u1 ; who ; w
su - U1 -c "mkdir -p ~/KMA_U1" # Chạy lệnh với quyền U1 trong script</code></pre>
        <div class="note note-warn"><strong>Bẫy Đề 2-C3:</strong> Thành viên nhóm <code>root</code> khác <code>UID 0</code>; <code>/</code> có quyền <code>755</code> (<code>root:root</code>) nên nhóm <code>root</code> thiếu quyền <code>w</code> để xóa <code>/KMA2</code>.<br><strong>Bẫy Đề 4-C3 (A03):</strong> Ảnh đề yêu cầu mật khẩu <strong><code>abc@123</code></strong>.<br><strong>Bẫy Đề 30p (#1, #2, #6):</strong> Đổi home sang <code>/KMA/U1</code> và xóa home cũ dùng <code>mkdir -p /KMA &amp;&amp; usermod -d /KMA/U1 -m U1</code>; trước khi <code>su - U1</code> tạo thư mục con trong <code>/KMA</code> phải cấp quyền (<code>chown U1:G1 /KMA</code>).</div>
      </div>
    `,
    flashcards: [
      { front: '6 thư mục FHS hay thi nhất?', back: '/bin (lệnh cơ bản), /sbin (lệnh quản trị root), /dev (file thiết bị), /home (thư mục cá nhân user), /tmp (file tạm), /var (dữ liệu biến động: log, mail, cache).' },
      { front: '/etc/shadow chứa gì? Ai đọc được?', back: 'Mật khẩu đã băm (hoặc dấu khóa) và chính sách mật khẩu (tuổi, hết hạn, khóa). Chỉ root (và nhóm shadow) đọc được.' },
      { front: '7 trường trong /etc/passwd?', back: 'username : x : UID : GID(nhóm chính) : comment : home_dir : login_shell' },
      { front: 'Vì sao U3 thuộc nhóm root vẫn không xóa được /KMA2?', back: 'Xóa file/thư mục cần quyền w+x trên thư mục cha (/). Thư mục / thuộc root:root với quyền 755 (group root chỉ có r-x). Thành viên nhóm root không có đặc quyền UID 0.' },
      { front: 'usermod -g khác gì usermod -aG?', back: '-g đổi nhóm chính; -aG thêm vào nhóm phụ giữ nguyên nhóm cũ. Nếu dùng -G thiếu -a sẽ ghi đè mất các nhóm phụ cũ.' },
      { front: 'Vì sao F1.txt và f1.txt cùng tồn tại trong /home/U1?', back: 'Filesystem Linux mặc định phân biệt hoa/thường (case-sensitive), hai tệp tạo riêng có 2 mục tên và inode riêng biệt.' },
      { front: 'Mật khẩu Đề 4 Câu 3 là gì?', back: 'abc@123 (KHÔNG phải abc2123 như bản chép text lỗi).' },
      { front: 'Chức năng gpasswd -a/-d và usermod -L/-U?', back: 'gpasswd -a/-d thêm/gỡ thành viên nhóm phụ; usermod -L/-U khóa/mở xác thực bằng mật khẩu.' },
    ],
    qa: [
      { id: 'd2-q1', q: '/etc/shadow chứa gì? Vì sao không lưu mật khẩu trong /etc/passwd?', a: '/etc/shadow lưu chuỗi mật khẩu đã băm (hoặc dấu khóa) và thông tin tuổi/hết hạn mật khẩu. /etc/passwd phải mở quyền đọc cho mọi tiến trình ánh xạ UID↔tên nên tách mật khẩu sang /etc/shadow chỉ root/nhóm shadow đọc.' },
      { id: 'd2-q2', q: 'Khác nhau giữa useradd và adduser? Vì sao useradd -m -p sv123456 là sai?', a: 'useradd chạy không tương tác, hợp viết script (cần thêm -m -s /bin/bash); adduser trên Ubuntu hỏi tương tác. Cờ -p đòi chuỗi mật khẩu đã băm hash — truyền text trần sẽ không đăng nhập được, phải dùng echo "U1:pass" | chpasswd.' },
      { id: 'd2-q3', q: 'Giải thích lý do U3 (thuộc nhóm root) không xóa được /KMA2 ở Đề 2-C3?', a: 'Quyền xóa đối tượng phụ thuộc quyền w+x trên thư mục cha là /. Thư mục / có quyền drwxr-xr-x (root:root), nên nhóm root chỉ có r-x (thiếu w), còn thành viên nhóm root không có đặc quyền UID 0 như tài khoản root.' },
      { id: 'd2-q4', q: 'su - U1 -c "mkdir ~/KMA_U1" khác gì root tự chạy mkdir /home/U1/KMA_U1?', a: 'Chạy bằng su - U1 -c giúp thư mục KMA_U1 mang chủ sở hữu U1:U1. Nếu root tự tạo trực tiếp, chủ sở hữu là root:root khiến U1 không thể ghi/xóa bên trong.' },
      { id: 'd2-q5', q: 'Giải thích từng cột của dòng ls -la: -rw-r--r-- 1 user1 user1 15 Dec 26 08:30 file1.txt', a: '(1) loại tệp "-" (thư mục là "d") & quyền u=rw-, g=r--, o=r--; (2) số hard link = 1; (3) owner = user1; (4) group = user1; (5) kích thước 15 byte; (6) thời gian sửa gần nhất; (7) tên file.' },
    ],
    checklist: [
      'Thuộc 6 thư mục nóng (/bin, /sbin, /dev, /home, /tmp, /var) + nhớ phần bổ sung & /srv',
      'Đọc chuẩn 7 trường /etc/passwd, chức năng /etc/shadow, /etc/group, /etc/gshadow',
      'Pass Lab 2.1 (Đề 1-C3), Lab 2.2 (Đề 2-C3), Lab 2.3 (Đề 4-C3 pass abc@123), Lab 2.4 (Đề 5/7-C3)',
      'Giải thích rõ lý do U3 không xóa được /KMA2 và F1.txt tồn tại song song f1.txt',
      'Nhớ reset máy ảo sạch trước khi chạy lại đề trùng tên U1/user1',
    ],
    labIds: ['lab-2-1', 'lab-2-2', 'lab-2-3', 'lab-2-4'],
  },
  {
    id: 3,
    shortTitle: 'Ngày 3',
    title: 'Phân quyền, Editor (vi/nano), umask & Nén',
    load: 'NHẸ',
    loadColor: 'green',
    duration: '2–2.5h',
    examRefs: ['Đề 4–8 (Quyền/Nén)', 'KTHP De 2/3.1 (/etc/inittab)', 'Đề 30p #2, #3'],
    theoryHtml: `
      <div class="card">
        <h2>1. Quyền r / w / x trên File vs Thư mục &amp; chmod (Đề 7, 8 – C2)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Quyền</th><th>Số</th><th>Đối với File</th><th>Đối với Thư mục</th></tr></thead>
            <tbody>
              <tr><td><code>r</code></td><td>4</td><td>Đọc nội dung (<code>cat</code>, <code>less</code>)</td><td>Liệt kê tên đối tượng bên trong (<code>ls</code>)</td></tr>
              <tr><td><code>w</code></td><td>2</td><td>Sửa/ghi nội dung file</td><td>Tạo, <strong>xóa, đổi tên</strong> file/thư mục con (kèm <code>x</code>)</td></tr>
              <tr><td><code>x</code></td><td>1</td><td>Thực thi chương trình/script</td><td>Đi vào (<code>cd</code>) và đi qua đường dẫn</td></tr>
            </tbody>
          </table>
        </div>
        <ul class="clean-list">
          <li><code>chmod go+r oss1.txt</code>: Thêm quyền đọc (<code>r</code>) cho group (<code>g</code>) và other (<code>o</code>); quyền khác giữ nguyên.</li>
          <li><code>chmod u-w oss2.txt</code>: Gỡ quyền ghi (<code>w</code>) của owner (<code>u</code>).</li>
          <li><code>chmod a-x oss3.txt</code>: Gỡ quyền thực thi (<code>x</code>) của tất cả (<code>u</code>, <code>g</code>, <code>o</code>).</li>
          <li><strong>Sticky bit (<code>chmod +t</code>, số <code>1777</code> ở <code>/tmp</code>):</strong> Trong thư mục dùng chung, chỉ <strong>chủ tệp</strong>, <strong>chủ thư mục</strong> hoặc <strong>root</strong> mới xóa/đổi tên được (vẫn cần quyền truy cập thư mục).</li>
        </ul>
      </div>

      <div class="card">
        <h2>2. Học bù: umask &amp; Editor vi / nano / cat &gt; (Bắt buộc Đề 6-C3)</h2>
        <ul class="clean-list">
          <li><strong><code>umask</code>:</strong> Mặt nạ loại bỏ quyền khi <strong>tạo mới</strong> (không đổi file đã có). Quyền kết quả = quyền yêu cầu (file <code>666</code>, thư mục <code>777</code>) <strong>AND phần bù</strong> của mask: <code>umask 022</code> → file <code>644</code>, dir <code>755</code>; <code>umask 077</code> → file <code>600</code>, dir <code>700</code>.</li>
          <li><strong><code>vi</code>:</strong> <code>i</code> (Insert) → gõ nội dung → <code>Esc</code> (Normal) → <code>:wq</code> (lưu &amp; thoát) hoặc <code>:q!</code> (thoát hủy thay đổi). Normal mode: <code>x</code> xóa ký tự, <code>dd</code> xóa dòng, <code>G</code> xuống cuối, <code>o</code> mở dòng mới.</li>
          <li><strong><code>nano</code>:</strong> <code>Ctrl+O</code> rồi Enter (lưu), <code>Ctrl+X</code> (thoát).</li>
          <li><strong><code>cat &gt; file</code>:</strong> Gõ nội dung, ở dòng trống nhấn <strong><code>Ctrl+D</code></strong> (EOF) để kết thúc. <em>(<code>Ctrl+Z</code> chỉ tạm dừng job, KHÔNG kết thúc!)</em></li>
        </ul>
      </div>

      <div class="card">
        <h2>3. Nén &amp; Giải nén (Đề 5, 6, 7, 8)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Yêu cầu</th><th>Lệnh chuẩn</th><th>Ghi chú</th></tr></thead>
            <tbody>
              <tr><td>Nén 1 file <code>.gz</code> (xóa gốc)</td><td><code>gzip test.txt</code></td><td>Tạo <code>test.txt.gz</code></td></tr>
              <tr><td>Nén 1 file <code>.gz</code> (giữ gốc)</td><td><code>gzip -k test.txt</code> hoặc <code>gzip -c f &gt; ten.gz</code></td><td>Đề 5-C4 &amp; Đề 6-C4</td></tr>
              <tr><td>Giải nén <code>.gz</code></td><td><code>gunzip f.gz</code> hoặc <code>gzip -d f.gz</code></td><td>—</td></tr>
              <tr><td>Nén thư mục bằng gzip</td><td><code>tar -czvf ten.tar.gz /KMA</code></td><td>Đề 7: <code>tar -czvf /root/baitap.gz /baitap</code></td></tr>
              <tr><td>Nén thư mục bằng bzip2</td><td><code>tar -cjvf ten.tar.bz2 /KMA</code></td><td><code>-j</code> bzip2; <code>-cvf</code> chỉ đóng gói chưa nén</td></tr>
              <tr><td>Xem / Giải nén tar</td><td><code>tar -tvf a.tar.gz</code> / <code>tar -xvf a.tar.gz</code></td><td>Đề 6 ghi <code>kma...gz2</code>: nêu rõ giả định <code>-z</code> hay <code>-j</code></td></tr>
            </tbody>
          </table>
        </div>
        <div class="note note-warn"><strong>Bẫy đề mới KTHP &amp; 30p:</strong><br>
        • <strong>Đề 30p #2 (Khóa quyền chính chủ):</strong> Muốn <code>U2</code> <em>không</em> truy cập được file do chính <code>U2</code> tạo, chỉ <code>chmod 000</code> là <strong>chưa đủ</strong> (vì owner tự <code>chmod 600</code> mở lại được) → phải <code>chown root:root file &amp;&amp; chmod 700 file</code>.<br>
        • <strong>Đề 30p #3 (<code>vi</code> trên file <code>555</code>):</strong> Sau <code>chmod 555</code> (bỏ <code>w</code>), tài khoản <code>root</code> vẫn ép lưu trong <code>vi</code> bằng <strong><code>:wq!</code></strong> (quên <code>!</code> báo <code>E45: 'readonly' option is set</code>).<br>
        • <strong>KTHP De 2 &amp; De 3.1:</strong> Đổi pass <code>root</code> (<code>echo "root:87654321" | chpasswd</code>), copy <code>/etc/inittab</code> vào <code>/KMA_MM</code>, sửa bằng <code>vi</code> thêm dòng cuối <code>"abcd"</code> (<code>G</code> → <code>o</code> → <code>abcd</code> → <code>Esc</code> → <code>:wq</code>) rồi sao lưu <code>tar -czvf /KMA_MM_backup.tar.gz /KMA_MM</code>. <em>(Ubuntu dùng <code>systemd</code> có thể chưa có sẵn <code>/etc/inittab</code> → kiểm tra trước.)</em><br>
        • <strong>Đề 5-C4 (A13):</strong> Dùng <strong><code>ps aux</code> đầy đủ</strong> (không cắt <code>head -20</code>).</div>
      </div>
    `,
    flashcards: [
      { front: 'chmod go+r / u-w / a-x nghĩa là gì?', back: 'go+r: thêm đọc cho group & other; u-w: bỏ ghi của owner; a-x: bỏ thực thi của tất cả.' },
      { front: 'Để U25 đổi tên /KMA/Baitap/vanban2.txt cần quyền w ở đâu?', back: 'Cần quyền w+x trên THƯ MỤC CHA (/KMA/Baitap). Sửa nội dung file thì cần quyền w trên file và x trên các thư mục đường dẫn.' },
      { front: 'Sticky bit cho phép ai xóa file trong /tmp?', back: 'Chỉ chủ tệp, chủ thư mục hoặc root (vẫn cần thỏa quyền truy cập thư mục).' },
      { front: 'umask 022 và umask 077 cho quyền tạo mới bao nhiêu?', back: '022 → file 644, dir 755. 077 → file 600, dir 700. umask KHÔNG đổi quyền file đã tồn tại.' },
      { front: 'Phím lưu & thoát trong vi, nano và cat >?', back: 'vi: Esc rồi :wq (:q! hủy). nano: Ctrl+O lưu, Ctrl+X thoát. cat >: Ctrl+D kết thúc (Ctrl+Z chỉ tạm dừng job).' },
      { front: 'Muốn khóa KHÔNG cho owner U2 truy cập file của chính U2 thì chỉ chmod 000 có đủ không? (Đề 30p #2)', back: 'KHÔNG đủ — vì owner vẫn có quyền chạy chmod 600 mở lại! Phải đổi chủ sở hữu: chown root:root file && chmod 700 file.' },
      { front: 'File đã chmod 555 (không có w), root sửa và lưu bằng vi thế nào? (Đề 30p #3)', back: 'Dùng :wq! để ép ghi đè bằng quyền root (nếu gõ :wq thiếu dấu ! sẽ báo lỗi readonly E45).' },
      { front: 'gzip -k và tar -czvf khác gì tar -cvf?', back: 'gzip -k nén 1 file giữ gốc; tar -czvf đóng gói + nén gzip cả thư mục; tar -cvf chỉ đóng gói chưa nén.' },
    ],
    qa: [
      { id: 'd3-q1', q: 'Để U25 vừa sửa nội dung vừa đổi tên /KMA/Baitap/vanban2.txt, cần cấp quyền gì và tại sao không nên chmod 777?', a: 'Sửa nội dung cần w trên file + x trên thư mục cha; đổi tên cần w+x trên thư mục cha /KMA/Baitap. Không nên chmod 777 vì mọi user khác đều xóa/sửa được; nên dùng chown :U25 + chmod 775 thư mục và 664 file.' },
      { id: 'd3-q2', q: 'Sticky bit là gì? Khác gì với quyền w thông thường trên thư mục?', a: 'Bit dính (+t, vd 1777 ở /tmp) hạn chế việc xóa/đổi tên trong thư mục dùng chung: chỉ chủ tệp, chủ thư mục hoặc root mới xóa được, dù other có quyền w.' },
      { id: 'd3-q3', q: 'umask 077 có làm file cũ 644 đổi thành 600 không? Vì sao file mới không tự có x?', a: 'Không — umask chỉ áp dụng khi tạo mới (đổi file cũ dùng chmod). File mới yêu cầu quyền gốc 666 nên mask không thể thêm bit x.' },
      { id: 'd3-q4', q: 'Trong vi dùng :q! mất gì? Vì sao Ctrl+Z không kết thúc cat > file?', a: ':q! hủy các thay đổi chưa lưu của phiên hiện tại. Ctrl+Z gửi tín hiệu tạm dừng job đưa về shell, còn Ctrl+D gửi EOF mới kết thúc nhập chuẩn.' },
      { id: 'd3-q5', q: 'Tại sao không dùng gzip trực tiếp cho thư mục /KMA? Khác nhau giữa -z và -j của tar?', a: 'gzip chỉ nén từng file đơn lẻ, muốn nén thư mục phải đóng gói bằng tar trước. -z nén bằng gzip (.tar.gz), -j nén bằng bzip2 (.tar.bz2).' },
      { id: 'd3-q6', q: 'Tại sao chỉ chmod 000 chưa chặn được hoàn toàn chủ sở hữu U2 mở lại file? (Đề 30p #2)', a: 'Vì quyền sở hữu cho phép owner tự chạy chmod 600/700 để khôi phục quyền truy cập. Để chặn tuyệt đối U2, root phải đổi owner (chown root:root file) kết hợp chmod 700.' },
    ],
    checklist: [
      'Nhẩm ngay quyền số: 755, 744, 770, 664, 550, 600, 1777 + giải thích go+r / u-w / a-x',
      'Pass Lab 3.1 (Đề 4-C4: U25), Lab 3.2 (Đề 5-C4: User123/G123 + full ps aux)',
      'Pass Lab 3.3 (Đề 6-C3: editor + >> + kma...gz2), Lab 3.4 (Đề 7-C4: user456 → 789user)',
      'Pass Lab 3.5 (vi, cat >, umask 022/077) & Lab 3.6 (KTHP De 2/3.1: pass root, /etc/inittab, backup /KMA_MM)',
    ],
    labIds: ['lab-3-1', 'lab-3-2', 'lab-3-3', 'lab-3-4', 'lab-3-5', 'lab-3-6'],
  },
  {
    id: 4,
    shortTitle: 'Ngày 4',
    title: 'Ổ đĩa, Phân vùng, Mount/Umount & Rsync',
    load: 'NẶNG',
    loadColor: 'red',
    duration: '3–4h',
    examRefs: ['Đề 1, 2, 3, 6, 8', 'KTHP De 1.1 & 3.2 (7 lệnh đĩa, USB .rpm)'],
    theoryHtml: `
      <div class="card">
        <h2>1. Phân vùng khi cài Linux &amp; Primary / Extended / Logical (Đề 2-C2; Đề 6-C1 — A08)</h2>
        <ul class="clean-list">
          <li><strong>Theo slide bài giảng (Linux-03 tr.12):</strong> Mô hình gồm 3 vùng <code>/boot</code> (khởi động/kernel), <code>swap</code> (vùng hoán đổi bộ nhớ, <em>không phải thư mục lưu file</em>), và <code>/</code> (gốc cây thư mục, <em>khác với <code>/root</code></em>).</li>
          <li><strong>Về mặt kỹ thuật thực tế:</strong> Không có một con số duy nhất cho mọi cách cài — tối thiểu <code>/</code> có thể đủ (dùng swapfile), thực tế hay tạo 2 vùng (<code>/</code> + <code>swap</code>), còn máy UEFI thường thêm phân vùng ESP.</li>
          <li><strong>Chuẩn MBR:</strong> Tối đa 4 <strong>Primary</strong>; tối đa 1 <strong>Extended</strong> (chiếm 1 slot Primary, chỉ là khung chứa <strong>không format/mount trực tiếp</strong>); nhiều <strong>Logical</strong> nằm bên trong Extended. <strong>Cả Primary (<code>/dev/sdb1</code>) và Logical (<code>/dev/sdb5</code>) đều định dạng và mount được.</strong></li>
        </ul>
      </div>

      <div class="card">
        <h2>2. Cơ chế mount / umount &amp; Hệ thống tệp (A09, A11)</h2>
        <ul class="clean-list">
          <li><strong><code>mount</code>:</strong> Gắn filesystem của thiết bị vào một thư mục (mount point) trong cây <code>/</code>. <strong>Thư mục không bắt buộc rỗng</strong> — nếu vốn có tệp, các tệp cũ sẽ tạm bị che trong lúc mount và <strong>lộ lại</strong> sau khi <code>umount</code>.</li>
          <li><strong><code>umount</code>:</strong> Hủy gắn kết và đồng bộ dữ liệu đệm xuống đĩa. <strong>Không tự đóng tệp đang mở</strong> — nếu còn tiến trình mở tệp hoặc shell đang đứng (<code>cwd</code>) trong mount point sẽ báo <code>target is busy</code>. Tệp đã ghi vào thiết bị vẫn nằm trên thiết bị đó.</li>
          <li><strong><code>mount -o ro</code>:</strong> Gắn chỉ đọc ở mức filesystem — ngay cả <strong><code>root</code></strong> cũng bị báo <code>Read-only file system</code> khi ghi/xóa.</li>
          <li><strong><code>rsync</code>:</strong> Bỏ qua tệp chưa đổi theo kích thước/thời gian sửa (<code>mtime</code>); <code>-a</code> giữ thuộc tính &amp; đệ quy. Hai đường dẫn local mặc định dùng <strong>whole-file</strong>; muốn giữ phần truyền dở cần tùy chọn như <code>--partial</code>.</li>
          <li><strong>Filesystem:</strong> Linux dùng <code>ext2/3/4</code> (<code>ext3/4</code> có journaling), <code>XFS</code>, <code>JFS</code>; Windows dùng <code>FAT</code>, <code>NTFS</code>, <code>exFAT</code>, <code>ReFS</code>; CD-ROM dùng <code>iso9660</code>. Phân vùng GPT dùng <code>gdisk</code>/<code>parted</code>.</li>
        </ul>
        <div class="note note-danger"><strong>An toàn phòng thi (A10):</strong> Kiểm tra <code>lsblk -f</code>, <code>findmnt</code> trước khi <code>mkfs</code>. Luôn dừng nếu <code>mkfs</code>/<code>mount</code> lỗi (<code>|| exit 1</code>). Trong Terminal có sẵn đĩa phụ <code>/dev/sdb1</code> (Primary), <code>/dev/sdb5</code> (Logical) và CD-ROM <code>/dev/sr0</code>.</div>
      </div>

      <div class="card">
        <h2>3. Bổ sung KTHP 2025–2026: 7 lệnh đĩa &amp; Cài .rpm từ USB (De 1.1, De 3.2)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Lệnh</th><th>Chức năng phân biệt nhanh (KTHP De 1.1 &amp; 3.2)</th></tr></thead>
            <tbody>
              <tr><td><code>cfdisk</code></td><td>Phân vùng đĩa giao diện bán đồ họa (<em>đề gốc hay in nhầm <code>#cdisk</code></em>).</td></tr>
              <tr><td><code>parted</code></td><td>Quản lý/tạo/thay đổi kích thước phân vùng hỗ trợ cả MBR và GPT (&gt;2TB).</td></tr>
              <tr><td><code>df</code></td><td>Xem dung lượng đã dùng/còn trống của các filesystem <strong>đã mount</strong>.</td></tr>
              <tr><td><code>pydf</code></td><td>Phiên bản <code>df</code> viết bằng Python có thanh màu trực quan (cần cài thêm).</td></tr>
              <tr><td><code>lsblk</code></td><td>Liệt kê cây toàn bộ thiết bị khối &amp; phân vùng (kể cả <strong>chưa mount</strong>).</td></tr>
              <tr><td><code>blkid</code></td><td>Hiển thị <code>UUID</code>, <code>LABEL</code> và loại hệ thống tệp (<code>TYPE</code>) của phân vùng.</td></tr>
              <tr><td><code>hwinfo</code></td><td>Kiểm tra chi tiết thông tin phần cứng toàn máy (<code>hwinfo --disk --short</code>).</td></tr>
            </tbody>
          </table>
        </div>
        <div class="note"><strong>Cài gói <code>.rpm</code> từ USB trên Live Mode (KTHP De 3.2):</strong> Kết nối USB vào VMware → <code>lsblk</code> tìm phân vùng USB (vd <code>/dev/sdb1</code>) → <code>mkdir -p /mnt/usb &amp;&amp; mount /dev/sdb1 /mnt/usb</code> → <code>rpm -ivh /mnt/usb/ten_goi.rpm</code> (hoặc <code>rpm -Uvh</code> / <code>dnf localinstall</code>).</div>
      </div>
    `,
    flashcards: [
      { front: 'Mô hình phân vùng theo slide Linux-03 vs thực tế (A08)?', back: 'Slide nêu /boot, swap và /. Thực tế phụ thuộc firmware/cách cài (UEFI có ESP, có thể dùng swapfile). Phân biệt / (gốc) với /root (home của root).' },
      { front: 'Logical partition (/dev/sdb5) có format và mount được không?', back: 'CÓ. Cả Primary và Logical đều định dạng/mount được; chỉ Extended partition mới không format trực tiếp.' },
      { front: 'Thư mục mount point có dữ liệu sẵn thì sao khi mount và umount (A09)?', back: 'Dữ liệu cũ tạm bị che trong thời gian mount và sẽ lộ lại nguyên vẹn khi umount thành công.' },
      { front: 'Khi nào umount báo target is busy?', back: 'Khi còn tiến trình mở tệp hoặc terminal đang đứng (cd) bên trong thư mục mount point. Phải cd / và đóng tệp trước.' },
      { front: 'Vì sao mount -o ro mạnh hơn chmod?', back: 'Khóa chỉ đọc ở mức filesystem: ngay cả tài khoản root cũng không ghi/xóa được.' },
      { front: 'Phân biệt nhanh 7 lệnh: cfdisk, parted, df, pydf, lsblk, blkid, hwinfo? (KTHP De 1.1, 3.2)', back: 'cfdisk/parted: phân vùng (parted hỗ trợ GPT); df/pydf: dung lượng filesystem đã mount (pydf có màu); lsblk: cây thiết bị khối kể cả chưa mount; blkid: UUID & TYPE; hwinfo: chi tiết phần cứng.' },
      { front: 'Các bước cài gói .rpm từ USB trên Live Mode? (KTHP De 3.2)', back: 'Connect USB trên VMware → lsblk tìm /dev/sdb1 → mkdir -p /mnt/usb && mount /dev/sdb1 /mnt/usb → rpm -ivh /mnt/usb/goi.rpm (hoặc dnf localinstall).' },
      { front: 'rsync local mặc định dùng delta hay whole-file (A11)?', back: 'Bỏ qua file không đổi theo size/mtime; khi cần cập nhật giữa 2 đường dẫn local mặc định dùng whole-file. Muốn giữ phần truyền dở cần --partial.' },
    ],
    qa: [
      { id: 'd4-q1', q: 'Sau khi umount /THI1_HK, file vừa copy vào biến đi đâu? Nếu trước khi mount /THI1_HK đã có file cũ thì sao?', a: 'File vừa copy vẫn nằm trên phân vùng /dev/sdb1 (mount lại là thấy). Còn các file vốn có trong /THI1_HK trước khi mount chỉ bị che lúc đang mount và sẽ lộ lại sau khi umount.' },
      { id: 'd4-q2', q: 'Tại sao phải umount trước khi tháo thiết bị? Khi nào umount thất bại?', a: 'Để đồng bộ dữ liệu đệm (write cache) xuống đĩa, tránh hỏng filesystem. umount thất bại báo "target is busy" khi còn tệp mở hoặc shell đang có cwd bên trong mount point.' },
      { id: 'd4-q3', q: 'Tại sao cần kiểm tra mã thoát (|| exit 1 / findmnt) ngay sau mkfs và mount?', a: 'Nếu mkfs hoặc mount thất bại mà script vẫn chạy tiếp, các lệnh tạo/copy file sẽ ghi nhầm xuống phân vùng gốc / thay vì đĩa phụ, làm sai bản chất bài thi.' },
      { id: 'd4-q4', q: 'Tại sao Đề 2-C4 dùng mount -o ro thay vì chmod? Khác nhau thế nào?', a: 'chmod chỉ giới hạn theo quyền user/group và root có thể bỏ qua. mount -o ro khóa ghi/xóa ở tầng filesystem nên kể cả root cũng bị báo Read-only file system.' },
      { id: 'd4-q5', q: 'Phân biệt Primary, Extended, Logical và chức năng Swap?', a: 'Ổ MBR có tối đa 4 Primary; 1 Extended là khung chứa nhiều Logical (không format trực tiếp Extended, nhưng Logical format/mount bình thường). Swap là vùng trao đổi bộ nhớ hỗ trợ RAM, không phải thư mục.' },
    ],
    checklist: [
      'Nêu chuẩn mô hình /boot, swap, / và phân biệt Primary / Extended / Logical (A08)',
      'Giải thích đúng cơ chế che/lộ và lỗi busy của mount/umount (A09), hành vi rsync (A11)',
      'Pass Lab 4.1 (Đề 1-C4: ext4 + mount + rsync + md5sum + umount + kiểm tra lỗi A10)',
      'Pass Lab 4.2 (Đề 2-C4: cấu hình + ext2 + mount -o ro chặn ghi/xóa)',
      'Pass Lab 4.3 (Đề 3-C3: CD-ROM /dev/sr0 → /KMA/Security) & Lab 4.4 (Đề 8-C3 → /KMA/data)',
    ],
    labIds: ['lab-4-1', 'lab-4-2', 'lab-4-3', 'lab-4-4'],
  },
  {
    id: 5,
    shortTitle: 'Ngày 5',
    title: 'Mạng, Tiến trình, Job Control & Lý thuyết mở rộng',
    load: 'TB',
    loadColor: 'amber',
    duration: '2.5–3h',
    examRefs: ['Đề 3, 4, 5, 6, 8', 'KTHP De 1.0 (/28) & De 2 (ps/top/htop)', 'Đề 30p #5, #6'],
    theoryHtml: `
      <div class="card">
        <h2>1. Mạng IPv4, MTU &amp; Bẫy Đề 3-C4 (A04, A05)</h2>
        <ul class="clean-list">
          <li><strong>Phân lớp IPv4:</strong> Lớp A (<code>1–126</code>, <code>/8</code>) · Lớp B (<code>128–191</code>, <code>/16</code>) · Lớp C (<code>192–223</code>, <code>/24</code>) · Loopback <code>127.0.0.1</code> (card <code>lo</code>).</li>
          <li><strong>MTU:</strong> Kích thước tối đa của gói dữ liệu tầng mạng (payload) truyền qua giao diện không phân mảnh (Ethernet thường <code>1500</code>, không cộng header/trailer Ethernet; PPPoE thường <code>1492</code>).</li>
          <li><strong>Kiểm tra thông mạng (A04):</strong> <code>ping -c 4 127.0.0.1</code> chỉ kiểm tra loopback; để chứng minh thông LAN/máy vật lý phải <code>ip -br address</code>, <code>ip route</code> và <code>ping -c 4 &lt;IP_LAN&gt;</code>.</li>
          <li><strong>Lưu ý subnet (A05 &amp; KTHP De 1.0):</strong> Đề K16 ghi <code>192.168.1.200/30</code> (<code>255.255.255.252</code> — <code>.200</code> là địa chỉ mạng, <code>.201–.202</code> host, <code>.203</code> broadcast; Linux ≥5.14 vẫn cho gán nhưng cần chú thích). KTHP <code>De 1.0</code> đổi sang <code>/28</code> (<code>255.255.255.240</code>).</li>
          <li><strong>Kích hoạt / tạm ngắt mạng (Đề 30p #5, #6):</strong> Xem nhanh IP cục bộ: <code>hostname -I</code>. Bật/tắt dịch vụ mạng: <code>/etc/init.d/network start|stop|restart</code> (hệ cũ) hoặc <code>systemctl restart NetworkManager</code>, tạm ngắt card: <code>ifconfig ens33 down</code>.</li>
        </ul>
      </div>

      <div class="card">
        <h2>2. Tiến trình, Job Control, Pipe, Tài nguyên &amp; Cron</h2>
        <ul class="clean-list">
          <li><strong><code>ps aux</code> vs <code>top</code> vs <code>htop</code>:</strong> <code>ps</code> chụp ảnh tĩnh; <code>top</code> thời gian thực (thoát <code>q</code>, script dùng <code>top -b -n 1</code>); <code>htop</code> trực quan hơn.</li>
          <li><strong>Tín hiệu:</strong> <code>SIGTERM (15)</code> yêu cầu kết thúc (chương trình có thể xử lý hoặc bỏ qua, <em>không đảm bảo lưu dữ liệu</em>); <code>SIGKILL (9)</code> kết thúc ngay không dọn dẹp; <code>SIGSTOP (19)</code> tạm dừng; <code>SIGCONT (18)</code> chạy tiếp; <code>SIGHUP (1)</code>.</li>
          <li><strong><code>kill</code> vs <code>pkill</code>/<code>killall</code>:</strong> <code>kill</code> nhận <strong>PID</strong>; theo tên dùng <code>pkill</code>/<code>killall</code>.</li>
          <li><strong><code>renice</code>:</strong> Giá trị <code>-20</code> (ưu tiên cao nhất) đến <code>+19</code> (thấp nhất); ảnh hưởng ưu tiên lập lịch, chỉ <code>root</code> được đặt số âm.</li>
          <li><strong>Job Control &amp; Pipe:</strong> Chạy nền <code>sleep 60 &amp;</code> · xem <code>jobs</code> · đưa lên foreground <code>fg</code> · tạm dừng <code>Ctrl+Z</code> · chạy nền tiếp <code>bg</code> · nối luồng <code>|</code>.</li>
          <li><strong>Tài nguyên &amp; Lịch sử:</strong> <code>df -h</code> (filesystem đã mount; thiết bị chưa mount xem bằng <code>lsblk</code>) · <code>du -h</code> / <code>du -sh</code> (thư mục) · <code>history</code> / <code>!!</code> / <code>!1005</code>.</li>
          <li><strong>Log &amp; Cron:</strong> <code>/var/log</code>, <code>journalctl</code>, <code>logger</code> · Cron gồm 5 trường thời gian: <code>phút giờ ngày tháng thứ lệnh</code> (vd <code>0 2 * * 1 /backup.sh</code> = 02:00 sáng thứ Hai).</li>
        </ul>
      </div>

      <div class="card">
        <h2>3. Vấn đáp mở rộng (Kernel, 32/64-bit, Distro, Gói phần mềm — A12)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Chủ đề</th><th>Ý cốt lõi chính xác</th></tr></thead>
            <tbody>
              <tr><td><strong>Kernel Linux</strong></td><td>Nhân monolithic (giấy phép <code>GPL-2.0-only</code>; bản phân phối gồm nhiều giấy phép khác nhau). Chức năng: quản lý CPU/tiến trình, RAM, thiết bị/driver, filesystem, mạng.</td></tr>
              <tr><td><strong>32-bit vs 64-bit (A12)</strong></td><td>Đặc điểm độ rộng thanh ghi &amp; không gian địa chỉ (không suy ra nhanh gấp đôi). 32-bit: không gian địa chỉ lý thuyết 4 GiB (RAM vật lý có thể lớn hơn nhờ PAE); 64-bit: lý thuyết 16 EiB (thực tế giới hạn bởi CPU/kernel).</td></tr>
              <tr><td><strong>Ubuntu</strong></td><td>Triết lý Nam Phi "nhân ái". Đánh số <code>YY.MM</code> (vd <code>24.04</code>); bản LTS hỗ trợ dài hạn (chu kỳ chuẩn 5 năm, ra 2 năm/lần tháng 04 năm chẵn), Standard 9 tháng (tùy phạm vi gói/biến thể).</td></tr>
              <tr><td><strong>Linux vs BSD</strong></td><td>Linux là kernel (GPL-2.0) kết hợp GNU thành các distro; BSD (giấy phép permissive) phát triển đồng bộ cả kernel + userland từ Berkeley Unix.</td></tr>
              <tr><td><strong>Ubuntu vs Fedora &amp; Gói (Đề 30p #5)</strong></td><td>Ubuntu (Debian): gói <code>.deb</code>, local <code>dpkg</code>, kho online <code>apt</code>/<code>apt-get</code>. Fedora (RPM): gói <code>.rpm</code>, local <code>rpm</code>, kho online <code>dnf</code> (thay <code>yum</code> từ Fedora 22–23, nhanh &amp; giải quyết dependency tốt hơn).</td></tr>
              <tr><td><strong>Giám sát &amp; Dịch vụ (QuangMV)</strong></td><td>Giám sát: <code>iostat</code>, <code>vmstat</code>, <code>lsof -i -P -n</code>, <code>iotop</code>. Dịch vụ mạng cơ bản: <code>httpd</code> (Apache), <code>smtpd</code> (Mail), <code>bind</code> (DNS), <code>smb</code> (Samba). Tra cứu tại phòng thi: <code>man &lt;lệnh&gt;</code>, <code>--help</code>.</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `,
    flashcards: [
      { front: 'Phân lớp IPv4 A / B / C và loopback?', back: 'A: 1–126 (/8), B: 128–191 (/16), C: 192–223 (/24), Loopback lo: 127.0.0.1.' },
      { front: 'Điểm bất thường của 192.168.1.200/30 ở Đề 3-C4 (A05)?', back: '.200 là địa chỉ mạng, .203 broadcast, host thông thường .201–.202. Linux >=5.14 có thể cho gán .200 nhưng cần chú thích khi vấn đáp.' },
      { front: 'SIGTERM (15) khác SIGKILL (9) thế nào?', back: 'SIGTERM là yêu cầu kết thúc chương trình có thể bắt/xử lý hoặc bỏ qua (không đảm bảo lưu dữ liệu). SIGKILL ép kernel diệt ngay không dọn dẹp.' },
      { front: 'renice -n 10 tăng hay giảm ưu tiên?', back: 'Giảm ưu tiên (nice từ -20 cao nhất đến +19 thấp nhất; chỉ root đặt số âm).' },
      { front: 'df -h khác du -sh và lsblk thế nào?', back: 'df -h xem dung lượng filesystem ĐÃ mount; du -sh xem tổng dung lượng thư mục; lsblk liệt kê cả thiết bị/phân vùng chưa mount.' },
      { front: '32-bit vs 64-bit (A12)?', back: 'Độ rộng thanh ghi/địa chỉ: 32-bit lý thuyết 4 GiB (PAE mở rộng RAM vật lý), 64-bit lý thuyết 16 EiB. Không suy ra xử lý gấp đôi mỗi chu kỳ.' },
      { front: 'dpkg vs apt? Tương ứng bên Fedora?', back: 'dpkg cài file .deb local không tự tải phụ thuộc; apt tải từ kho và tự xử lý dependencies. Bên Fedora (.rpm): rpm và dnf/yum.' },
      { front: '5 trường thời gian của cron?', back: 'phút (0–59) · giờ (0–23) · ngày trong tháng (1–31) · tháng (1–12) · thứ trong tuần (0–7).' },
    ],
    qa: [
      { id: 'd5-q1', q: 'Vì sao ping 127.0.0.1 thành công chưa đủ chứng minh thông mạng LAN ở Đề 3-C4?', a: '127.0.0.1 chỉ là giao diện loopback cục bộ. Cần xem ip -br address, ip route và ping -c 4 tới IP máy vật lý/LAN cùng mạng.' },
      { id: 'd5-q2', q: 'Khác nhau giữa kill, pkill, killall và giữa SIGTERM với SIGKILL?', a: 'kill nhận PID; pkill/killall nhận tên tiến trình. SIGTERM (15) gửi yêu cầu kết thúc cho phép tiến trình tự xử lý; SIGKILL (9) buộc kernel kết thúc ngay lập tức.' },
      { id: 'd5-q3', q: 'Job ID của shell khác gì PID? Các lệnh jobs, fg, bg, Ctrl+Z hoạt động thế nào?', a: 'PID là định danh tiến trình của kernel toàn hệ thống; Job ID ([1], [2]) chỉ do shell hiện tại quản lý. Ctrl+Z tạm dừng job đang chạy ở foreground, bg đẩy chạy tiếp ở nền, fg kéo lại foreground.' },
      { id: 'd5-q4', q: 'Phân biệt dpkg/apt trên Ubuntu với rpm/dnf(yum) trên Fedora?', a: 'Ubuntu dùng gói .deb: dpkg cài trực tiếp tệp cục bộ (không tự giải quyết dependencies), apt tự tải từ kho và cài đủ dependencies. Fedora dùng .rpm: tương ứng là rpm và dnf/yum.' },
      { id: 'd5-q5', q: 'MTU là gì? Giải thích sự khác nhau giữa df -h và du -sh?', a: 'MTU là kích thước gói tầng mạng lớn nhất truyền qua giao diện không bị phân mảnh (Ethernet mặc định 1500 byte). df -h báo cáo dung lượng các filesystem đã mount; du -sh báo tổng dung lượng thư mục/tệp cụ thể.' },
    ],
    checklist: [
      'Nắm chắc lớp IP A/B/C, MTU, phân tích subnet 192.168.1.200/30 (A05) & ping LAN (A04)',
      'Thuộc SIGTERM/SIGKILL/SIGSTOP, renice, jobs/fg/bg/Ctrl+Z, pipe, cron 5 trường',
      'Trả lời gọn 5 chủ đề mở rộng: Kernel, 32/64-bit PAE (A12), Ubuntu, Linux vs BSD, dpkg/apt vs rpm/dnf',
      'Pass Lab 5.1 (Đề 3-C4), Lab 5.2 (Đề 6-C4), Lab 5.3 (Đề 8-C4 full ps aux), Lab 5.4 (Job Control & Pipe)',
    ],
    labIds: ['lab-5-1', 'lab-5-2', 'lab-5-3', 'lab-5-4'],
  },
  {
    id: 6,
    shortTitle: 'Ngày 6',
    title: 'Tổng duyệt, 12 Bẫy phòng thi & Thi thử 40p',
    load: 'TỔNG DUYỆT',
    loadColor: 'amber',
    duration: '2–3h',
    examRefs: ['Đề 1', 'Đề 2', 'Đề 3', 'Đề 4', 'Đề 5', 'Đề 6', 'Đề 7', 'Đề 8'],
    theoryHtml: `
      <div class="card">
        <h2>1. 12 Bẫy phòng thi kinh điển (Đọc 2 phút trước giờ thi)</h2>
        <ol class="clean-list">
          <li>Quên <code>#!/bin/bash</code> và <code>chmod +x</code> trước khi chạy <code>./MSSV_bai3</code> (hoặc chạy bằng <code>bash MSSV_bai3</code>).</li>
          <li>Dùng <code>useradd -m -p text</code> (sai vì <code>-p</code> đòi hash) → dùng <code>useradd -m -s /bin/bash u1 &amp;&amp; echo "u1:pass" | chpasswd</code>.</li>
          <li>Quên <code>-a</code> trong <code>usermod -aG</code> làm mất các nhóm phụ cũ.</li>
          <li>Gõ dấu <code>\\</code> kiểu Windows khi ảnh đề in nhầm <code>\\KMA\\Baitap</code> → Linux luôn dùng <code>/KMA/Baitap</code>.</li>
          <li>Viết nhầm <code>mkfs.etx4</code>/<code>etx2</code> (đúng: <code>ext4</code>/<code>ext2</code>) hoặc quên kiểm tra <code>lsblk -f</code> làm xóa nhầm <code>/</code>.</li>
          <li>Gõ <code>ping</code> thiếu <code>-c 4</code> hoặc <code>top</code> thiếu <code>-b -n 1</code> trong script không tương tác gây treo. <em>(Riêng <code>vi</code>/<code>nano</code> Đề 6-C3 là tương tác có chủ đích.)</em></li>
          <li>Gõ <code>kill nano</code> (sai vì <code>kill</code> nhận <strong>PID</strong>) → theo tên dùng <code>pkill nano</code> / <code>killall nano</code>.</li>
          <li>Gõ <code>zip -r ten.gz</code> → nén <code>.gz</code> dùng <code>gzip -k/-c</code> hoặc <code>tar -czvf</code>.</li>
          <li>Đổi tên/xóa file chỉ <code>chmod</code> file mà quên cấp <code>w+x</code> trên <strong>thư mục cha</strong>.</li>
          <li>Trả lời nhầm <code>head -10</code> là "10 ký tự" → đúng là <strong>10 dòng đầu</strong>; nhầm <code>Ctrl+Z</code> kết thúc <code>cat &gt;</code> → đúng là <strong><code>Ctrl+D</code></strong>.</li>
          <li>Mật khẩu Đề 4-C3 là <strong><code>abc@123</code></strong> (không phải <code>abc2123</code>); Đề 5/8-C4 dùng <strong><code>ps aux</code> đầy đủ</strong>.</li>
          <li>Chưa test quyền thật bằng đúng tài khoản user (<code>su - U25 -c "..."</code>) và quên bật <em>Connected</em> ổ CD/DVD trên VMware.</li>
          <li><strong>Bẫy KTHP 2025–2026 &amp; Đề 30p:</strong> <code>chmod 000</code> không chặn được owner (phải <code>chown root:root</code> + <code>chmod 700</code>); <code>vi</code> trên file <code>555</code> dùng <code>:wq!</code>; <code>#cdisk</code> là in nhầm của <code>cfdisk</code>; cài <code>.rpm</code> từ USB cần <code>mount</code> trước khi <code>rpm -ivh</code>.</li>
        </ol>
      </div>

      <div class="card">
        <h2>2. Phân bổ 40 phút thi thử chuẩn ảnh đề K16 (A14)</h2>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Giai đoạn</th><th>Thời lượng</th><th>Việc cần làm</th></tr></thead>
            <tbody>
              <tr><td>1. Đọc đề &amp; kiểm tra máy</td><td>5 phút</td><td><code>sudo -i</code>, <code>lsblk -f</code>, <code>ip -br address</code>, xác nhận tên đĩa rảnh &amp; card mạng.</td></tr>
              <tr><td>2. Câu 1 &amp; Câu 2 (Lý thuyết)</td><td>7 phút</td><td>Trả lời ngắn gọn đúng trọng tâm, tránh nhầm lỗi A01–A14.</td></tr>
              <tr><td>3. Câu 3 (Script)</td><td>12 phút</td><td>Gõ từ tệp trống, lưu đúng tên đề yêu cầu, chạy và kiểm chứng đầu ra.</td></tr>
              <tr><td>4. Câu 4 (Script)</td><td>12 phút</td><td>Chèn kiểm tra lỗi <code>|| exit 1</code> với đĩa, test thật bằng đúng tài khoản user.</td></tr>
              <tr><td>5. Soát đầu ra &amp; tệp nộp</td><td>4 phút</td><td>Kiểm tra lại mọi gạch đầu dòng trong ảnh đề.</td></tr>
            </tbody>
          </table>
        </div>
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <a href="#/exams" class="btn btn-primary">Mở Kho 8 Đề Thi (bấm giờ 40p)</a>
          <a href="#/quiz" class="btn">Làm Trắc nghiệm &amp; Ôn câu yếu</a>
          <a href="#/commands" class="btn">Mở Cheat-sheet tách block</a>
        </div>
      </div>
    `,
    flashcards: [
      { front: '3 tiêu chí đạt chuẩn cho mỗi câu thực hành?', back: '(1) Tự gõ từ tệp trống đủ mọi gạch đầu dòng; (2) Có output chứng minh bằng đúng user/thiết bị; (3) Giải thích mục đích + 1 biến thể trong 30–45s.' },
      { front: 'Phân bổ 40 phút thi K16?', back: '5p đọc đề & check thiết bị · 7p lý thuyết C1-C2 · 12p C3 · 12p C4 · 4p soát tệp nộp.' },
      { front: 'Cặp đề thi thử bao phủ rộng nhất?', back: 'Cặp 1 (Đề 1 + Đề 6) hoặc Cặp 2 (Đề 4 + Đề 8), sau đó chốt Đề 5/7.' },
    ],
    qa: [
      { id: 'd6-q1', q: 'Nếu khi thi chạy script bị "Permission denied" thì kiểm tra 2 thứ gì đầu tiên?', a: '(1) Đã lên root (sudo -i) chưa? (2) File script đã chmod +x chưa (hoặc chạy qua bash ten_file)?' },
      { id: 'd6-q2', q: 'Khi chạy liên tiếp 2 đề có cùng tạo U1 hoặc /KMA thì cần chú ý gì?', a: 'Khôi phục máy ảo sạch (snapshot) trước mỗi đề; nếu không useradd sẽ báo "already exists" và tệp cũ ảnh hưởng kết quả kiểm chứng.' },
    ],
    checklist: [
      'Hoàn thành 1 lượt thi thử 40 phút với cặp Đề 1 + Đề 6 không nhìn mẫu',
      'Hoàn thành 1 lượt thi thử 40 phút với cặp Đề 4 + Đề 8 không nhìn mẫu',
      'Đưa toàn bộ Câu hỏi vấn đáp "Cần ôn" về 0',
      'Chạy lại 100% lệnh kiểm chứng Editor (vi/nano/Ctrl+D) & umask',
    ],
    labIds: ['lab-1-1', 'lab-2-2', 'lab-3-1', 'lab-3-6', 'lab-4-1', 'lab-5-1'],
  },
];
