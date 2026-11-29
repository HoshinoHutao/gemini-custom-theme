# Gemini Custom Theme — Tùy Biến Hình Nền & Giao Diện Cho Google Gemini

**Gemini Custom Theme** là tiện ích mở rộng (Chrome Extension Manifest V3) giúp bạn thay đổi **hình nền**, **bảng màu**, chế độ **Sáng / Tối / Theo thiết bị** và **hiệu ứng kính mờ** trực tiếp trên trang web `https://gemini.google.com/`.

Tiện ích hoạt động **100% nội bộ trên máy tính của bạn**, không cần máy chủ, không gửi ảnh hay nội dung trò chuyện ra bên ngoài.

---

## 1. Tính năng nổi bật

- **Hình nền tùy chỉnh ổn định (Wallpaper Engine)**:
  - Hỗ trợ ảnh **PNG, JPG/JPEG, WebP** (kéo thả hoặc chọn từ máy).
  - Tự động kiểm tra và tối ưu ảnh kích thước lớn (giảm kích thước về tối đa `2560px` nếu quá lớn và lưu bằng **IndexedDB** để không bị giới hạn dung lượng, mở lại Chrome vẫn còn nguyên).
  - Đặt lớp hình nền ở tầng nền phía sau giao diện Gemini (`pointer-events: none`, `z-index: -1`), **không che chữ, không cản click, không làm hỏng ô nhập prompt, nút gửi, thanh bên hay cuộn trang**.
  - Điều chỉnh **Độ rõ (Opacity 0–100%)**, **Làm mờ (Blur 0–30px)**, **Độ sáng (Brightness 25–150%)**, **Vị trí ảnh (9 góc)**, **Kích thước (Cover / Contain / Rộng 100% / Gốc)** và nút **Đặt lại hình nền**.
- **Chế độ Sáng / Tối / Thiết bị**:
  - **Sáng**: Nền sáng dịu, chữ tối rõ nét.
  - **Tối**: Nền tối dễ chịu, chữ sáng đồng bộ.
  - **Thiết bị**: Tự động đổi theo chế độ Sáng/Tối của Windows/macOS/Chrome.
- **19 bảng màu thiết kế sẵn + Custom Color**:
  - Gồm đầy đủ 16+ tông màu: *Blue, Slate, Periwinkle, Lavender Blue, Mint, Teal, Sage, Green, Yellow, Amber, Peach, Coral, Rose, Pink, Purple, Violet* cùng *Ocean, Mocha, Graphite*.
  - Tự động tính toàn bộ màu ngữ nghĩa (nền, khung chat, ô nhập, tin nhắn người dùng, phản hồi Gemini, nút gửi, viền, chữ chính/phụ) đảm bảo độ tương phản dễ đọc.
  - **Custom Color**: Chọn màu bằng bảng chọn màu, nhập **HEX** (`#RRGGBB`) hoặc **RGB** (`R, G, B`).
- **Giao diện trong suốt liền mạch (Transparent Anime Glass UI)**:
  - Nội dung hội thoại hiển thị trực tiếp trên hình nền (mặc định **100% trong suốt**), không còn khung trắng lớn hay viền thừa.
  - Khung nhập prompt thiết kế theo phong cách **Minimal Floating Glass Input** gọn nhẹ, giữ nguyên nút đính kèm, chọn model, micro và nút gửi.
  - Thanh bên (Sidebar) và menu nổi dùng nền bán trong suốt có làm mờ kính (`backdrop-filter`) dịu mắt.
  - Bảo toàn nền riêng dễ đọc cho **Code Block**, **Bảng dữ liệu (Table)** và hình ảnh.
  - Có nút chỉnh độc lập **Độ trong suốt hội thoại**, **Thanh bên**, **Khung nhập**, **Độ mờ kính (0–24px)**, **Tăng cường độ rõ chữ** và nút **Đặt lại UI**.
- **Xem trước trực tiếp (Live Preview) & Lưu tự động**:
  - Kéo thanh trượt hoặc chọn màu là giao diện Gemini cập nhật ngay lập tức, không cần bấm Lưu hay tải lại trang.

---

## 2. Quyền riêng tư & Bảo mật

- Chỉ chạy duy nhất trên `https://gemini.google.com/*`.
- Chỉ sử dụng 2 quyền tối thiểu của Chrome: `storage` (lưu cấu hình) và `sidePanel` (hiển thị bảng cài đặt).
- **Không** đọc/ghi/can thiệp nội dung hội thoại AI hay API của Gemini.
- **Không** theo dõi, không analytics, không kết nối máy chủ bên ngoài.

---

## 3. Cấu trúc thư mục

```text
gemini-custom-theme/
├── manifest.json                 # Khai báo Chrome Extension Manifest V3
├── background/
│   └── service-worker.js         # Điều phối Side Panel, IndexedDB và đồng bộ Live Preview
├── content/
│   ├── content.js                # Khởi chạy trên Gemini và lắng nghe thay đổi cài đặt
│   ├── theme-engine.js           # Áp dụng biến CSS màu sắc & chế độ Sáng/Tối
│   ├── wallpaper.js              # Quản lý lớp hình nền phía sau giao diện Gemini
│   └── dom-observer.js           # Theo dõi DOM động của Gemini để giữ hình nền ổn định
├── sidepanel/
│   ├── sidepanel.html            # Giao diện bảng cài đặt tiếng Việt
│   ├── sidepanel.css             # Giao diện Material Design hỗ trợ Sáng/Tối
│   └── sidepanel.js              # Xử lý tương tác, tối ưu ảnh, lưu tự động
├── styles/
│   ├── wallpaper.css             # Định kiểu lớp nền & blur không viền mờ
│   ├── themes.css                # Ánh xạ bảng màu lên hệ thống biến của Gemini
│   └── glass.css                 # Hiệu ứng kính mờ có kiểm soát
├── storage/
│   ├── settings-storage.js       # Lưu & nâng cấp phiên bản cài đặt (chrome.storage.local)
│   └── wallpaper-storage.js      # Lưu ảnh nền & ảnh thu nhỏ (IndexedDB)
├── assets/icons/                 # Biểu tượng extension (16, 32, 48, 128px)
└── README.md                     # Tài liệu hướng dẫn tiếng Việt
```

---

## 4. Hướng dẫn cài đặt vào Chrome (Load unpacked)

Bạn không cần biết lập trình, chỉ cần làm theo 5 bước sau:

1. Mở trình duyệt **Google Chrome**.
2. Gõ vào thanh địa chỉ dòng sau rồi nhấn **Enter**:
   `chrome://extensions/`
3. Nhìn lên góc trên bên phải, bật công tắc **Chế độ dành cho nhà phát triển** (*Developer mode*).
4. Nhấn nút **Tải tiện ích đã giải nén** (*Load unpacked*) ở góc trên bên trái.
5. Chọn đúng thư mục **`gemini-custom-theme`** (thư mục chứa tệp `manifest.json`) rồi nhấn **Select Folder**.
6. Nhấn biểu tượng mảnh ghép (Extensions) ở góc trên bên phải thanh công cụ Chrome → bấm biểu tượng chiếc ghim bên cạnh **Gemini Custom Theme**.
7. Mở trang **https://gemini.google.com/** và bấm vào biểu tượng **Gemini Custom Theme** trên thanh công cụ để mở bảng cài đặt **Giao diện** ở cạnh phải trình duyệt.

---

## 5. Hướng dẫn sử dụng chi tiết

1. **Tải và quản lý hình nền**:
   - Kéo ảnh từ máy tính thả vào khung **"Chưa có hình nền"** hoặc nhấn nút **Tải ảnh lên** (hoặc biểu tượng mũi tên tải lên ở góc phải).
   - Sau khi tải, ảnh xuất hiện ngay trên Gemini cùng ảnh thu nhỏ trong bảng cài đặt.
   - Bạn có thể nhấn **Thay đổi ảnh** để đổi ảnh khác, hoặc **Xóa ảnh** để quay về nền màu thuần.
2. **Thay đổi chủ đề nhanh**:
   - Nhấn nút lớn **Thay đổi chủ đề** để chọn nhanh các bộ phối màu hoàn chỉnh đã kết hợp sẵn Sáng/Tối, màu sắc và hiệu ứng kính.
3. **Chuyển chế độ Sáng / Tối / Thiết bị**:
   - Chọn **Sáng**, **Tối**, hoặc **Thiết bị** ở thanh nút bo tròn 3 lựa chọn.
4. **Chọn bảng màu hoặc Custom Color**:
   - Nhấn vào bất kỳ ô tròn màu nào trong lưới 4 cột để đổi toàn bộ tông màu Gemini.
   - Nhấn ô biểu tượng **bút nhỏ màu** (ô cuối cùng bên dưới bên phải) để mở **Custom Color**: dùng bảng chọn màu hoặc nhập mã **HEX** / **RGB**.
5. **Áp dụng theo màu sắc của thiết bị**:
   - Khi bật, tiện ích sẽ theo dõi chế độ Sáng/Tối của hệ điều hành và kiểm tra xem trình duyệt có cung cấp màu nhấn hệ thống (*System Accent Color*) hay không. Nếu Chrome không cung cấp API này cho trang, tiện ích sẽ thông báo rõ và dùng chế độ Thiết bị + bảng màu mặc định (`Blue`) thay vì giả lập.
6. **Tùy chỉnh hình nền**:
   - Bật/tắt **Hiển thị hình nền trên Gemini**.
   - Kéo các thanh trượt **Độ rõ hình nền**, **Làm mờ**, **Độ sáng**.
   - Chọn **Vị trí ảnh** (lưới 9 điểm) và **Kích thước ảnh** (`Phủ kín`, `Vừa khung`, `Rộng 100%`, `Kích thước gốc`).
   - Nhấn **Đặt lại hình nền** để đưa các thông số hình nền về mặc định (`Cover`, `Chính giữa`, `85%` độ rõ, `0 px` mờ, `100%` sáng).
7. **Giao diện trong suốt & Kính mờ**:
   - **Độ trong suốt hội thoại (0–100%)**: Mặc định `100%` để chữ hiển thị trực tiếp trên hình nền; kéo nhỏ lại nếu bạn muốn hiện thẻ nền mờ phía sau câu trả lời.
   - **Độ trong suốt thanh bên (Sidebar)** & **Khung nhập (Prompt)**: Tùy chỉnh riêng độ xuyên thấu của thanh bên trái và ô nhập câu hỏi.
   - **Hiệu ứng kính mờ (Glass Blur)**: Bật/tắt và chỉnh độ mờ kính (`0–24 px`) cho thanh bên, khung nhập và menu nổi.
   - **Tăng cường độ rõ chữ**: Thêm bóng chữ nhẹ và lớp chuyển sắc siêu mỏng giúp chữ dễ đọc trên mọi vùng ảnh nền.
   - Nhấn **Đặt lại UI** để đưa các thông số trong suốt về mặc định mà không làm mất ảnh nền hay bảng màu đang dùng.
8. **Khôi phục mặc định**:
   - Nhấn **Khôi phục mặc định** ở cuối bảng để xóa hình nền và đưa toàn bộ cài đặt về trạng thái ban đầu.

---

## 6. Báo cáo kiểm thử

### Kiểm thử tự động (đã chạy và xác minh)

1. **Kiểm tra tĩnh & bảo mật (`tests/verify_extension.py`) — ĐẠT**:
   - Hợp lệ `manifest.json` Manifest V3, chỉ dùng quyền `storage` và `sidePanel`, chỉ gắn vào `https://gemini.google.com/*`.
   - Đủ 4 biểu tượng PNG đúng kích thước `16x16`, `32x32`, `48x48`, `128x128`.
   - Đủ 19 bảng màu (bao gồm 16 bảng màu yêu cầu).
   - Không có `eval()`, `new Function()`, script từ xa hay tracker/analytics.
2. **Kiểm thử tự động trên trình duyệt Chromium thực tế (`tests/run_browser_tests.py`) — ĐẠT 7/7, 0 lỗi trang**:
   - **Test 1**: Khởi tạo schema `v2`, nâng cấp dữ liệu từ `v1 -> v2` giữ nguyên hình nền/bảng màu, và kiểm tra `resetUiAppearance()`.
   - **Test 2**: Kiểm tra toàn bộ 19 bảng màu ở cả 2 chế độ Sáng & Tối đạt chuẩn tương phản đọc chữ WCAG (`>= 7.0` chữ chính, `>= 4.5` chữ phụ và nút bấm).
   - **Test 3**: Từ chối tệp sai định dạng, tự động thu nhỏ ảnh lớn `2800×1600` về `<= 2560px`, lưu & đọc lại qua IndexedDB.
   - **Test 4**: Xác minh vùng nội dung chính và `model-response` trong suốt hoàn toàn (`alpha = 0`), không còn hộp viền đôi ở tin nhắn người dùng và ô nhập prompt, xóa lớp gradient che đáy, và tự làm trong suốt các vỏ bọc sâu trung gian.
   - **Test 5**: Xác minh Sidebar bán trong suốt, menu popup nổi bán trong suốt dễ đọc, `code-block` và `table` giữ nền riêng dễ đọc không lệch góc, và bóng chữ bảo vệ độ rõ hoạt động đúng.
   - **Test 6**: Kiểm tra các thanh trượt trong suốt độc lập, chuyển Light/Dark mode, cuộn trang và click trực tiếp (`elementFromPoint`) lên ô nhập, nút gửi, nút copy code và chọn model.
   - **Test 7**: Kiểm tra `MutationObserver` tự khôi phục lớp hình nền khi DOM thay đổi động và tắt hình nền sạch sẽ.
   - **Kiểm tra UI Side Panel**: Hiển thị đầy đủ tiêu đề `"Giao diện"`, bộ điều khiển trong suốt độc lập, `20` ô bảng màu, `3` nút Sáng/Tối/Thiết bị, `9` nút vị trí, `4` tùy chọn kích thước.

### Kiểm thử thủ công khuyến nghị trên `https://gemini.google.com/`

Do môi trường kiểm thử tự động chạy offline không đăng nhập tài khoản Google của bạn, bạn hãy thử nhanh các thao tác sau khi cài vào Chrome:
- Mở `https://gemini.google.com/`, đăng nhập và mở Side Panel **Gemini Custom Theme**.
- Tải 1 ảnh nền bất kỳ, thử gửi 1 câu hỏi, mở/đóng thanh bên trái, mở menu cài đặt của Gemini, cuộn trang lên xuống và nhấn `F5` (hoặc tắt mở lại Chrome) để kiểm tra ảnh nền và màu sắc vẫn được giữ nguyên.

---

## 7. Giới hạn hiện tại & Cách xử lý sự cố

- **Màu nhấn của thiết bị (System Accent Color)**: Trên một số cấu hình Windows/Chrome, trình duyệt có thể không trả về màu nhấn hệ điều hành qua CSS `AccentColor` vì lý do riêng tư. Khi đó tiện ích sẽ thông báo rõ trong Side Panel và tự động dùng chế độ Sáng/Tối theo hệ thống cùng bảng màu `Blue` mặc định.
- **Khi Google Gemini cập nhật giao diện lớn**: Nếu một vùng mới của Gemini có nền đặc che mất hình nền, tiện ích đã có `MutationObserver` tự động phát hiện vỏ ngoài mới. Nếu vẫn gặp vùng che khuất sau bản cập nhật lớn của Google, bạn có thể tạm tắt **Hiển thị hình nền trên Gemini** trong khi chờ cập nhật bộ selector.
- **Kích thước ảnh tối đa**: Giới hạn đầu vào là `25 MB` để tránh làm chậm trình duyệt; ảnh lớn hơn `2560px` sẽ tự được tối ưu kích thước trước khi lưu.
