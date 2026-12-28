> **Handoff cho Claude:** đọc [CLAUDE_HANDOFF.md](CLAUDE_HANDOFF.md). Bản GPU beta là ứng viên chưa triển khai/kiểm chứng GPU thật. Full bundle bao gồm runtime, tài nguyên và mã nguồn bên thứ ba; bản source tree có thể cần tải full bundle từ Releases.

# APKJet

Ứng dụng web tĩnh. Dùng Chrome mới nhất và HTTPS hoặc localhost để có Worker, WebAssembly, Web Crypto và IndexedDB. Chạy thư mục dist bằng máy chủ HTTP tĩnh, không mở bằng file://. Ví dụ chạy cục bộ trên máy phát triển bằng lệnh sau.

    python3 -m http.server 8000 --bind 127.0.0.1 --directory dist

Chọn một APK đầy đủ, tối đa 512 MiB, từ nguồn tin cậy. Tệp mở trực tiếp trong trình duyệt. Chỉ lưu tệp trong IndexedDB nếu người dùng bấm đánh dấu. Không ghi tiến trình chơi. Các bản chơi mẫu cũng là tệp APK. Hai trò có tài nguyên web. Mèo Sao là trò chơi Android Canvas. Phiên bản ARM64 bắt buộc gọi phương thức JNI trong libstarseed.so để tạo bàn chơi.

## APKJet V3 – tương thích màn hình đăng nhập APK lớn

Bộ đọc nhận diện Unity IL2CPP/Mono, thống kê thư viện ARM64 và cấp ngân sách RAM riêng cho guest tới 2 GiB khi cần. Máy thật cần nhiều RAM hơn cho trình duyệt. Bộ chạy ARM64 vẫn offline; việc nhận diện/giai đoạn khởi động không chứng minh game chơi được.

Bản vá Window/Activity được tích hợp dưới dạng lớp phủ JAR cho đúng phiên bản Shiraz 0.385.0, giữ nguyên ảnh EROFS và APK. Mã nguồn bản vá, công cụ tạo lớp phủ và hướng dẫn tái lập nằm trong runtime-patches. Kiểm tra thực tế trên Chrome: mẫu ARM64 chạy được; APK Slayer Legend SO-2.0.0-20057 mở màn hình đăng nhập và đổi ngôn ngữ được. Chưa xác nhận đăng nhập online, Unity gameplay hoặc hiệu năng trên điện thoại. Dùng node check-apk.mjs /path/to/game.apk để kiểm tra cả bộ đọc JavaScript lẫn Shiraz WASM mà không khởi chạy ứng dụng.

## Chạy và kiểm thử

Chạy node check.mjs với Node 22+. Các tệp JS, CSS và HTML không cần biên dịch. Để xây dựng lại APK mẫu, dùng Android SDK Platform 35 và Build Tools 35.0.0 với các thư mục android-35 và android-15. Cài Java 21, Eclipse ECJ 3.39, zip và Zig 0.13. Đặt biến SDK_DIR, ECJ_JAR, ZIG, SIGN_STORE và SIGN_PASS cho máy phát triển, dùng chứng chỉ thử riêng. Chạy bash games/pack.sh neon kiem cat orbit. Không có khóa ký nào trong dự án.

Thử trên Chrome bằng cách tải APK, chọn lại tệp, kiểm tra tăng điểm, chơi lại và chuyển sang game khác. Kiểm tra APK rỗng, tệp sai định dạng, gói vượt giới hạn, ARM64 thiếu JSPI hoặc thiếu bộ nhớ. Với thiết bị yếu nên dùng mẫu WebView. APKJet không phải phần mềm kiểm tra mã độc và không xác minh danh tính nhà phát hành APK. Không dùng tệp không rõ nguồn gốc.

## Thành phần và giấy phép

Mã tích hợp APKJet và ví dụ theo GPL-3.0-only. Mỗi thành phần bên thứ ba giữ giấy phép gốc. Mã nguồn tích hợp và game có trong code.zip, không bao gồm các bản nhị phân đã tạo, bộ chạy, hình ảnh và phông chữ. Dùng các đường dẫn tương ứng trong thư mục dist của trang để lấy tài nguyên. Tham khảo notices.zip.

* WineDroid của Soham Bharambe, GPL-3.0-only, bản web 05-12-2026, upstream commit 21196d6dab8a35b59f0e5f3a306e58d9a0c9c93c. Bản gốc từ https://winedroid.soham.sh/demo/runtime/winedroid.js và https://winedroid-images.soham.sh/random-assets/wasm-demo/05-dec-2026/winedroid_web.wasm. Mã nguồn và hướng dẫn xây dựng trong licenses/WineDroid-source.tar.gz.
* Shiraz của spectre-oss 0.385.0, GPL-3.0-only. Source ở licenses/Shiraz-source.tar.gz. Điều chỉnh đường dẫn thư viện và Worker trong arm/apk-inspector.js và arm/unkernel-runner.js để chạy không cần Vite. Trình kiểm tra và ảnh hệ thống lấy từ bản phát hành https://shiraz.foo/release.json. Ảnh EROFS giữ nguyên byte, chia thành 7 phần để phục vụ qua HTTPS. Chỉ tải khi dùng bộ chạy ARM64. SHA-256 đối chiếu trước khi khởi động. Các tiến trình chạy không nối mạng.
* unkernel của Pooya Parsa, npm 0.3.0-261211-8c60aa6. SDK MIT và kernel riêng GPL-2.0. Xem https://github.com/pithings/unkernel/tree/8c60aa6 và licenses/unkernel-third-party.txt về mã nguồn, các bản vá và hướng dẫn build.
* fflate 0.8.4, Lucide, Be Vietnam Pro và Space Grotesk. Các thông báo giấy phép trong licenses.

## Tối ưu đồ họa (bản thử)
Cài đặt ARM64: Cân bằng 360×640 hoặc Ưu tiên mượt 288×512 (ít hơn 36%
pixel). Chọn trước khi mở APK. Chuỗi thao tác chạm giữ nguyên thứ tự
nhấn/nhả; gộp các cập nhật con trỏ liền nhau trong cùng chu kỳ vẽ.
Thanh trạng thái đo số khung hình mới thực sự vẽ mỗi giây, không phải Hz
màn hình hoặc FPS nội bộ Unity; màn hình tĩnh sẽ có số thấp. Bộ chạy
hiện vẫn render phần mềm, chưa có Mesa DRI; không cam kết 60/120 FPS.

## GPU beta
Tùy chọn GPU beta chỉ khả dụng nếu kiểm tra WebGL2 tăng tốc trên trình duyệt
thành công. Bộ máy ảo riêng ~227 MiB, mặc định tắt. Nguồn, giấy phép và quy
trình ghép driver: runtime-patches/README-gpu.md. Bộ máy ảo đã khởi động
mẫu ARM64 ở chế độ CPU; chưa kiểm chứng khung GPU vì trình duyệt QA không
có WebGL2. Nếu lỗi, tắt GPU beta và thử lại. Không cam kết 60 FPS.
