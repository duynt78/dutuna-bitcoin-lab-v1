# DUTUNA BITCOIN LAB V1.2 — Vercel

Bản nâng cấp giữ một trang HTML tĩnh, bổ sung API Routes Vercel và theo dõi nhiều địa chỉ BTC công khai theo yêu cầu thủ công.

## Cấu trúc
- `index.html`: giao diện responsive cho iPhone/Safari.
- `api/address-watch.js`: GET trạng thái theo địa chỉ; POST kiểm tra giao dịch.
- `api/cron/address-watch.js`: Cron có xác thực `CRON_SECRET`.
- `lib/address-watch.js`: Upstash Redis, mempool.space, Telegram và tách dữ liệu theo địa chỉ.
- `vercel.json`: Cron hằng ngày 00:00 UTC (07:00 Việt Nam).
- `package.json`: cấu hình Node ESM.

## Triển khai
1. Giải nén ZIP và tải toàn bộ nội dung bên trong lên repository GitHub, giữ nguyên thư mục `api` và `lib`.
2. Vercel Project → Settings → General: Framework Preset chọn Other; Build Command để trống; Output Directory để trống; Root Directory là thư mục chứa `index.html`.
3. Tạo Upstash Redis (chọn Free nếu phù hợp hạn mức) và thêm Environment Variables trong Vercel:
   - `UPSTASH_REDIS_REST_URL` — bắt buộc
   - `UPSTASH_REDIS_REST_TOKEN` — bắt buộc
   - `CRON_SECRET` — bắt buộc cho Cron, chuỗi ngẫu nhiên dài tối thiểu 32 ký tự
   - `DEFAULT_WATCH_ADDRESS` — tùy chọn nhưng cần nếu muốn Cron tự theo dõi một địa chỉ cố định
   - `TELEGRAM_BOT_TOKEN` — tùy chọn
   - `TELEGRAM_CHAT_ID` — tùy chọn
4. Chọn Production, Save rồi Redeploy.
5. Mở `/` và vào tab “Theo dõi địa chỉ”, nhập địa chỉ BTC công khai rồi bấm “Bắt đầu / kiểm tra”.
6. Kiểm tra GET endpoint: `/api/address-watch?address=YOUR_BTC_ADDRESS`.
7. Cron chạy cho `DEFAULT_WATCH_ADDRESS` mỗi ngày. Vercel Cron không tự động theo dõi mọi địa chỉ từng nhập trong giao diện.

## Cách hoạt động
- Lần kiểm tra đầu tiên tạo baseline, không gửi thông báo các giao dịch cũ.
- Mỗi địa chỉ có Redis key riêng; lịch sử lưu tối đa 100 sự kiện gần nhất.
- Nút kiểm tra thủ công giới hạn 3 lần/phút/địa chỉ.
- Telegram chỉ gửi khi cấu hình đủ token và chat ID.
- Cron chỉ chạy trên Production; lịch `0 0 * * *` tương ứng 07:00 Việt Nam. Tùy gói Vercel, thời điểm chạy có thể không chính xác từng phút.
- Dữ liệu on-chain đọc từ mempool.space public API; có thể chịu giới hạn hoặc gián đoạn.

## Lưu ý quan trọng
- Không nhập private key, seed phrase, file wallet hoặc thông tin đăng nhập ví.
- Đây là công cụ đọc dữ liệu công khai, không phải công cụ phục hồi hoặc dò khóa.
- Upstash có thể có quota miễn phí nhưng hạn mức/chính sách có thể thay đổi. Kiểm tra bảng giá và giới hạn trước khi dùng; không bật gói trả phí hoặc tự động nâng cấp nếu không chủ động đồng ý.
- Telegram và Vercel có điều kiện/giới hạn riêng. ZIP chưa được deploy vào tài khoản của bạn và chưa được kiểm thử với Redis/Telegram thật.
- Cron hiện chỉ quét một địa chỉ mặc định `DEFAULT_WATCH_ADDRESS`. Các địa chỉ khác vẫn có thể kiểm tra thủ công từ giao diện.
