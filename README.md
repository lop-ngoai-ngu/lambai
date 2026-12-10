# Làm bài · Bản thử L01

Trang GitHub Pages cho lớp `thu`, với một câu đọc D1 và một câu nghe D7. Trang lấy đề và bài làm đã lưu từ API thử. Học viên tải đoạn nghe, phát bằng trình phát trên trang, lưu từng lựa chọn rồi nộp bài. Sau hạn nộp, trang có nút xem đáp án và giải thích.

## Đưa lên GitHub Pages

1. Điền địa chỉ `https://script.google.com/macros/s/…/exec` của ứng dụng web thử vào `thu.api` trong `config.js`.
2. Đặt sáu tệp `index.html`, `app.js`, `style.css`, `config.js`, `ngon_ngu/zh.js` và `README.md` ở gốc nhánh `main` của kho `lop-ngoai-ngu/lambai`. Giữ thư mục `ngon_ngu`.
3. Dùng mẫu `https://lop-ngoai-ngu.github.io/lambai/?l=thu&k=<mã>`. Điền mã riêng khi mở liên kết thử.

Kho công khai dùng sáu tệp trên. Giữ mã học viên, thông tin cá nhân, ID bảng tính, đề, đáp án và mã máy chủ trong môi trường thử riêng.

## Cấu hình

- `config.js` ánh xạ mã lớp sang API và hồ sơ ngôn ngữ.
- `ngon_ngu/zh.js` định nghĩa ngôn ngữ nội dung phương án và tên dạng câu. Phần điều khiển dùng tiếng Việt.
- Dữ liệu đề, lựa chọn đã lưu và đáp án theo hạn đến từ API.
