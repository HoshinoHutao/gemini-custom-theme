# Gemini Custom Theme — Transparent Anime Glass UI

**Gemini Custom Theme** là tiện ích mở rộng Chrome (**Manifest V3**) giúp tùy biến giao diện [Google Gemini](https://gemini.google.com/) với hình nền cá nhân, bảng màu đồng bộ, chế độ Sáng / Tối / Thiết bị và giao diện kính mờ trong suốt liền mạch.

- **Hoạt động 100% nội bộ trên máy người dùng**: Không máy chủ, không theo dõi, không đọc hay gửi nội dung hội thoại ra ngoài.
- **Tác giả**: `Hoshino_HuTao`
- **Giấy phép**: [MIT License](./LICENSE)

---

## Tính năng chính

- **Wallpaper Engine ổn định**:
  - Hỗ trợ ảnh **PNG, JPG/JPEG, WebP**, tự động tối ưu kích thước ảnh lớn (`> 2560px`) và lưu bền vững bằng **IndexedDB**.
  - Hiển thị phía sau giao diện Gemini (`z-index: -1`, `pointer-events: none`), không che chữ, không cản click hay cuộn trang.
  - Tinh chỉnh **Opacity (0–100%)**, **Blur (0–30px)**, **Brightness (25–150%)**, **9 vị trí**, **4 kiểu kích thước** (`Cover`, `Contain`, `100%`, `Gốc`).
- **Transparent Anime Glass UI**:
  - Khung nội dung hội thoại mặc định **100% trong suốt**, hiển thị trực tiếp trên hình nền, không còn khung trắng lớn hay hộp viền đôi.
  - Ô nhập prompt phong cách **Minimal Floating Glass Input**; thanh bên (Sidebar) và menu popup bán trong suốt; **Code Block** và **Bảng (Table)** giữ nền riêng tương phản cao.
  - Thanh trượt điều chỉnh độc lập: **Độ trong suốt hội thoại**, **Thanh bên**, **Khung nhập**, **Độ mờ kính (0–24px)**, **Tăng cường độ rõ chữ** và nút **Đặt lại UI**.
- **Chế độ Sáng / Tối / Thiết bị & 19+ Bảng màu**:
  - Hỗ trợ **Sáng**, **Tối**, **Thiết bị** (`prefers-color-scheme`), **19 bảng màu** tinh chỉnh sẵn cùng **Custom Color** (chọn màu, nhập **HEX / RGB**).
  - Live Preview tức thì từ bảng điều khiển Side Panel tiếng Việt.

---

## Cách tải và cài đặt (cho người mới, không cần biết lập trình)

1. Ở góc trên bên phải trang GitHub này, nhấn nút màu xanh **Code** → chọn **Download ZIP**.
2. Giải nén tệp `.zip` vừa tải về máy tính.
3. Mở Google Chrome, truy cập địa chỉ: `chrome://extensions/`
4. Bật công tắc **Chế độ dành cho nhà phát triển** (*Developer mode*) ở góc trên bên phải.
5. Nhấn **Tải tiện ích đã giải nén** (*Load unpacked*) ở góc trên bên trái.
6. Chọn đúng thư mục **`gemini-custom-theme`** nằm bên trong thư mục vừa giải nén.
7. Mở `https://gemini.google.com/` và bấm biểu tượng **Gemini Custom Theme** trên thanh công cụ Chrome để mở bảng cài đặt **Giao diện**.

---

## Cấu trúc dự án

```text
.
├── gemini-custom-theme/    # Mã nguồn Chrome Extension (thư mục dùng để Load unpacked)
│   ├── manifest.json       # Cấu hình Manifest V3
│   ├── background/         # Service Worker đồng bộ Side Panel & IndexedDB
│   ├── content/            # Theme Engine, Wallpaper Engine & DOM Observer
│   ├── sidepanel/          # Bảng điều khiển Settings tiếng Việt
│   ├── shared/             # Hằng số & hệ thống 19 bảng màu WCAG
│   ├── storage/            # Lưu cài đặt (chrome.storage.local) & ảnh (IndexedDB)
│   ├── styles/             # CSS nền, chủ đề trong suốt & kính mờ
│   ├── assets/icons/       # Biểu tượng tiện ích (16, 32, 48, 128px)
│   └── README.md           # Hướng dẫn sử dụng chi tiết tiếng Việt
├── tests/                  # Bộ kiểm thử tự động (tĩnh + Chromium headless)
├── LICENSE                 # Giấy phép MIT
└── .gitignore              # Loại trừ tệp tạm của hệ điều hành & trình biên dịch
```

---

## Kiểm thử (dành cho nhà phát triển)

```bash
python tests/verify_extension.py
python tests/run_browser_tests.py
```

---

## Tác giả & Bản quyền

Phát hành bởi **Hoshino_HuTao** theo giấy phép [MIT](./LICENSE).
