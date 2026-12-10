# DUTUNA BITCOIN LAB V1.1 — Vercel Genesis Watch

Bản V1.1 bổ sung theo dõi giao dịch mới của địa chỉ Genesis Block, chạy trên Vercel (không dùng Cloudflare).

## Chức năng
- Dashboard V1: Satoshi Explorer, Address Analyzer, KeyHunt/BitCrack research simulator.
- Genesis Watch: kiểm tra TXID mới tại địa chỉ `1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa`.
- Vercel Cron: tự động kiểm tra hằng ngày theo `vercel.json`.
- Upstash Redis: lưu mốc TXID và 100 sự kiện gần nhất để so sánh giữa các lần chạy.
- Telegram Bot API: gửi thông báo khi có TXID mới (tùy chọn).
- Nút “Kiểm tra ngay” trong tab Satoshi Explorer.

## Cấu trúc
- `index.html`: giao diện web.
- `api/genesis-watch.js`: GET trạng thái, POST kiểm tra thủ công.
- `api/cron/genesis-watch.js`: endpoint dành riêng cho Vercel Cron.
- `lib/genesis-watch.js`: logic so sánh TXID, lưu Redis và gửi Telegram.
- `vercel.json`: lịch chạy hằng ngày.

## Triển khai trên Vercel
1. Đưa toàn bộ nội dung thư mục này lên repository GitHub (giữ nguyên cấu trúc thư mục).
2. Import repository vào Vercel. Project không cần framework; để Build Command trống và Output Directory trống hoặc mặc định theo hướng dẫn Vercel cho static + Functions.
3. Tạo một database Redis tại Upstash. Lấy REST URL và REST Token trong phần REST API.
4. Vercel → Project → Settings → Environment Variables, thêm các biến:

| Biến | Bắt buộc | Giá trị |
|---|---|---|
| `UPSTASH_REDIS_REST_URL` | Có | REST URL của Upstash Redis |
| `UPSTASH_REDIS_REST_TOKEN` | Có | REST Token của Upstash Redis |
| `CRON_SECRET` | Có | Chuỗi bí mật ngẫu nhiên dài, tối thiểu 32 ký tự |
| `TELEGRAM_BOT_TOKEN` | Không | Token bot Telegram do BotFather cấp |
| `TELEGRAM_CHAT_ID` | Không | Chat ID nhận thông báo |

5. Chọn Production (và Preview nếu muốn), lưu biến môi trường rồi redeploy.
6. Mở trang web → Satoshi Explorer → “Kiểm tra ngay”. Lần chạy đầu tiên chỉ tạo baseline, không báo các giao dịch cũ.
7. Mở Vercel → Project → Settings/Cron Jobs hoặc tab Cron Jobs để xác nhận lịch `/api/cron/genesis-watch` đã được đăng ký sau production deployment.

## Cấu hình Telegram (tùy chọn, không mất phí từ ứng dụng)
1. Mở Telegram, chat với `@BotFather`, tạo bot và lấy token.
2. Mở cuộc trò chuyện với bot mới, nhấn Start.
3. Lấy chat ID bằng cách gọi `https://api.telegram.org/bot<TOKEN>/getUpdates` sau khi gửi một tin nhắn cho bot. Không chia sẻ token công khai.
4. Đặt `TELEGRAM_BOT_TOKEN` và `TELEGRAM_CHAT_ID` trong Vercel Environment Variables rồi redeploy.

Nếu chưa cấu hình Telegram, sự kiện vẫn được lưu trong Redis và hiển thị trong Dashboard, nhưng không có thông báo đẩy ra ngoài.

## Lịch chạy
`0 0 * * *` = 00:00 UTC, tương đương 07:00 giờ Việt Nam. Trên Vercel Hobby, cron chạy tối đa một lần/ngày và có thể được kích hoạt trong giờ đã lên lịch, không đảm bảo đúng chính xác phút 00. Cron chỉ chạy trên Production deployment.

## Kiểm tra endpoint
- `GET /api/genesis-watch`: trả trạng thái và sự kiện gần đây.
- `POST /api/genesis-watch`: chạy kiểm tra thủ công.
- `GET /api/cron/genesis-watch`: endpoint cron; yêu cầu `Authorization: Bearer <CRON_SECRET>`.

## Chi phí và giới hạn
- Không cần API key cho mempool.space.
- Telegram Bot API không yêu cầu trả phí để gửi tin nhắn bot thông thường.
- Upstash có gói miễn phí nhưng quota/điều kiện có thể thay đổi; hãy chọn gói Free và đặt giới hạn phù hợp. Ứng dụng không tự nâng cấp hoặc tự mua gói.
- Vercel Hobby có giới hạn lịch chạy; kiểm tra trang Limits hiện hành trước khi phụ thuộc vào lịch tự động.
- Không có retry queue: nếu Telegram lỗi ở thời điểm gửi, trạng thái sự kiện vẫn ghi nhận lỗi gửi để người dùng biết; bản sau có thể bổ sung retry.

## Lưu ý dữ liệu
- Lần chạy đầu tiên tạo baseline và không gửi thông báo cho lịch sử giao dịch cũ.
- V1.1 so sánh danh sách TXID mới nhất mà mempool.space trả về; đây là theo dõi địa chỉ công khai, không phải giám sát toàn bộ blockchain bằng full node.
- Địa chỉ Genesis thường được liên hệ với Satoshi; không suy diễn danh tính chủ sở hữu các địa chỉ khác nếu không có chứng cứ.
- Không nhập private key, seed phrase hoặc tệp wallet vào ứng dụng.
