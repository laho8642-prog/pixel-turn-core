# HIẾN PHÁP DỰ ÁN — `pixel-turn-core`

- **GitHub:** `https://github.com/laho8642-prog/pixel-turn-core`
- **Live URL:** `https://laho8642-prog.github.io/pixel-turn-core/` (nhánh `main`, root `/`)
- **Thiết bị ưu tiên:** Điện thoại màn ngang (`POCO M7 Pro 5G`), tối ưu kèm PC.

## 1. Kiến trúc & Quy chuẩn kỹ thuật
- **Công nghệ:** Zero-build HTML5 + CSS + JS ES Modules, **Canvas 2D thuần** (không Three.js, không thư viện nặng).
- **Lưới gốc:** `480x270` (16:9), phóng sắc nét (`imageSmoothingEnabled = false` + `image-rendering: pixelated`).
- **Quy ước đặt tên:** Tên repo `kebab-case`; thư mục và file code/asset 100% chữ thường, không dấu, không khoảng trắng, dùng `snake_case`.
- **Giới hạn file:** Mỗi file chỉ làm 1 việc, mục tiêu dưới 250–300 dòng. Cấm gộp đơn khối, cấm vá đè kiểu sidecar.
- **Bắt lỗi trực tiếp:** Gắn hộp báo lỗi nổi ngay trên màn hình khi dev (không để màn đen đoán mò).
- **Cấm `sw.js`:** Tuyệt đối không thêm Service Worker cho tới khi xong Tầng 5.

## 2. Cấu trúc thư mục chuẩn
```
index.html
style.css
HIEN_PHAP.md
src/
  main.js
  core/        (config.js, game_loop.js, event_bus.js, error_overlay.js)
  data/        (units.js, skills.js, statuses.js)
  battle/      (battle_engine.js, turn_queue.js, break_system.js)
  ui/          (hud_layout.js, input_handler.js)
  render/      (bg_layer.js, trail_buffer.js, actor_layer.js, fx_overlay.js)
assets/        (CHỈ dùng từ Tầng 4 — PNG nền trong suốt, 0 watermark, 0 ảnh JPG)
```
## 3. Luật chiến đấu bất di bất dịch (Học thuyết lõi)
- **Đội hình:** 1 con Chính đứng sân góc sau vai (chết = thua ngay) + 3 con SP thuần hỗ trợ ngoài sân (Hồi máu, Khiên, Làm mù, Khống chế, Tăng dame/tốc, Sát thương).
- **Nút con Chính (3 nút kiểu HSR):** Đánh thường (hồi Điểm chiến kỹ + nạp SP) / Chiến kỹ (đốt Điểm tạo đột biến) / Nộ (full cut-scene pixel).
- **Cơ chế 3 con SP:** Nạp độc lập từng con (tốc độ bơm nhanh hơn khi con Chính hành động). Sáng là bấm được, bấm nhiều con cùng lúc xếp hàng **Interrupt Queue `1 -> 2 -> 3`**.
  - Không cắt ngang giữa đòn đang chạy; chen vào ngay sau khi hành động vừa dứt.
  - Nếu mục tiêu chết bởi con SP đứng trước, con đứng sau **được bảo lưu trạng thái sáng**.
- **Break tinh gọn:** Boss/Tinh anh có **3–5 vạch giáp điểm yếu**. Đánh đúng hệ vỡ giáp để đẩy lượt/mở lỗ hổng; có cơ chế chống khóa cứng Boss vĩnh viễn.
- **Trạng thái độc lập:** Khiên, Mù, Tăng dame, Tăng tốc, Khống chế lưu thành thẻ trạng thái chung để mở rộng combo về sau.

## 4. Quy mô đóng băng tới hết Tầng 4
- Chỉ **1 con Chính + 3 con SP + 1 Boss có Break**. Cấm mở rộng danh sách quái, cốt truyện, gacha hoặc âm thanh trước khi 1 trận duy nhất hoàn chỉnh.
- Vì repo `Public`: cấm đẩy tên, logo hoặc sprite Pokémon gốc của Nintendo.

## 5. Lộ trình cổng kiểm soát (Gate)
- [X] **Tầng Móng:** Repo `pixel-turn-core`, Pages nhánh `main`, file `HIEN_PHAP.md`.
- [X] **Tầng 0:** Khung `index.html` + `style.css` + `src/main.js` + hộp báo lỗi màn hình đỏ (test thực trên POCO M7 Pro 5G).
- [X] **Tầng 1:** `config.js` + `game_loop.js` (trần `dt`) + `data/` thuần dữ liệu.
- [X] **Tầng 2:** Battle Engine "mù" + Event Bus + Reset sạch — test 10 trận hộp xám không kẹt lượt.
- [X] **Tầng 3:** Giao diện màn ngang 2 ngón cái (tay trái 3 SP có số `1-2-3`, tay phải 3 nút Chính, mép trên thanh lượt/HP/Break).
- [X] **Tầng 4:** Mockup 1 màn `480x270` -> Render 4 lớp (gồm `trail_buffer` dùng `destination-out`) -> Cut-scene pixel & mini cut-in -> hậu kỳ Bayer 4x4/Verlet.
- [ ] **Tầng 5:** Thế giới, nhân bản nội dung qua `data/`, âm thanh, lưu game có `save_version`, cuối cùng mới gắn `sw.js`.

## 6. Quy tắc làm việc cùng AI
- Mỗi lần đổi chat/AI: gửi kèm `HIEN_PHAP.md` + đúng 1–2 file cần sửa.
- Xong mỗi Gate phải tạo 1 commit Git riêng để có đường lùi sạch.
- Chưa đạt Gate hiện tại thì AI **cấm** tự ý viết trước tính năng của tầng trên.
