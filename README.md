# Demo thu học phí bằng QR – Đại học Cần Thơ

Bản demo HTML tĩnh, không cần backend. Dữ liệu lưu trong `localStorage` của trình duyệt và dùng chung cho 2 module.

## Chạy trên localhost
```bash
./start.sh          # hoặc: npm start
./start.sh 3000     # đổi cổng
```
Mở http://localhost:8000 (script tự mở trình duyệt). Cần python3 (có sẵn trên macOS) hoặc Node.js.

Cần Internet để tải font và icon (Google Fonts). Thư viện QR và biểu đồ đã nằm sẵn trong `assets/vendor/`.

## Cấu trúc
- `index.html`: chọn vai trò
- `admin/`: module Nhà trường (tổng quan, danh sách SV/HV, hồ sơ từng người, học kỳ & QR, giao dịch, hoá đơn) và `invoice.html` (hoá đơn in A4)
- `gmail/`: module sinh viên, hộp thư giao diện Gmail
- `assets/js/store.js`: dữ liệu mẫu và nghiệp vụ (sinh phiếu thu, gộp nợ cũ, thanh toán, xuất hoá đơn, gửi email)
- `assets/js/vietqr.js`: sinh payload VietQR chuẩn EMVCo/NAPAS (có CRC16), quét được bằng app ngân hàng thật

## Kịch bản demo
1. Mở Nhà trường và Gmail ở 2 tab cạnh nhau.
2. Nhà trường → Học kỳ & mã QR → Mở HK2 2026–2027: sinh 28 mã QR và gửi 28 email.
3. Gmail → bấm avatar để chọn sinh viên → mở email học phí → Thanh toán → mô phỏng quét QR.
4. Tab Nhà trường tự hiện thông báo; công nợ giảm, giao dịch (chứng từ) và hoá đơn đã có.
5. Hoá đơn mở được từ email biên nhận (file đính kèm) hoặc trang hồ sơ sinh viên.

"Đặt lại dữ liệu demo" ở thanh bên trái của trang Nhà trường để chạy lại từ đầu.

Toàn bộ sinh viên, số tài khoản, đơn giá học phí đều là dữ liệu giả.
