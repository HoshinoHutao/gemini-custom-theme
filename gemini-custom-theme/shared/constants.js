(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  GCT.SETTINGS_VERSION = 2;
  GCT.STORAGE_KEY = 'gct_settings';
  GCT.DB_NAME = 'GeminiCustomThemeDB';
  GCT.DB_VERSION = 1;
  GCT.DB_STORE = 'wallpapers';
  GCT.WALLPAPER_KEY = 'active';

  GCT.MODES = ['light', 'dark', 'system'];

  GCT.WALLPAPER_POSITIONS = [
    { value: 'top left', label: 'Trên trái' },
    { value: 'top', label: 'Trên giữa' },
    { value: 'top right', label: 'Trên phải' },
    { value: 'left', label: 'Giữa trái' },
    { value: 'center', label: 'Chính giữa' },
    { value: 'right', label: 'Giữa phải' },
    { value: 'bottom left', label: 'Dưới trái' },
    { value: 'bottom', label: 'Dưới giữa' },
    { value: 'bottom right', label: 'Dưới phải' }
  ];

  GCT.WALLPAPER_SIZES = [
    { value: 'cover', label: 'Phủ kín (Cover)' },
    { value: 'contain', label: 'Vừa khung (Contain)' },
    { value: '100% auto', label: 'Rộng 100%' },
    { value: 'auto', label: 'Kích thước gốc' }
  ];

  GCT.ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
  GCT.ALLOWED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];
  GCT.MAX_IMAGE_FILE_BYTES = 25 * 1024 * 1024; // 25 MB input guard
  GCT.MAX_IMAGE_DIMENSION = 2560; // Downscale larger images for smooth memory usage
  GCT.THUMB_MAX_DIMENSION = 320;

  GCT.DEFAULT_WALLPAPER_ADJUSTMENTS = Object.freeze({
    wallpaperOpacity: 85,
    wallpaperBlur: 0,
    wallpaperBrightness: 100,
    wallpaperPosition: 'center',
    wallpaperSize: 'cover'
  });

  GCT.DEFAULT_UI_APPEARANCE = Object.freeze({
    conversationTransparency: 100,
    sidebarTransparency: 58,
    promptTransparency: 48,
    glassEnabled: true,
    glassBlur: 10,
    textContrastEnabled: true
  });

  GCT.DEFAULT_SETTINGS = Object.freeze({
    version: GCT.SETTINGS_VERSION,
    mode: 'system',
    paletteId: 'blue',
    customColor: '#1a73e8',
    wallpaperEnabled: false,
    wallpaperOpacity: 85,
    wallpaperBlur: 0,
    wallpaperBrightness: 100,
    wallpaperPosition: 'center',
    wallpaperSize: 'cover',
    wallpaperRevision: 0,
    wallpaperMeta: null,
    conversationTransparency: GCT.DEFAULT_UI_APPEARANCE.conversationTransparency,
    sidebarTransparency: GCT.DEFAULT_UI_APPEARANCE.sidebarTransparency,
    promptTransparency: GCT.DEFAULT_UI_APPEARANCE.promptTransparency,
    glassEnabled: GCT.DEFAULT_UI_APPEARANCE.glassEnabled,
    glassBlur: GCT.DEFAULT_UI_APPEARANCE.glassBlur,
    textContrastEnabled: GCT.DEFAULT_UI_APPEARANCE.textContrastEnabled,
    systemColorEnabled: false
  });

  GCT.MSG = Object.freeze({
    PORT_GEMINI_TAB: 'gct-gemini-tab',
    GET_WALLPAPER: 'GCT_GET_WALLPAPER',
    LIVE_PREVIEW: 'GCT_LIVE_PREVIEW',
    WALLPAPER_UPDATED: 'GCT_WALLPAPER_UPDATED',
    PING: 'GCT_PING'
  });

  GCT.QUICK_THEMES = [
    {
      id: 'qt-daylight-blue',
      title: 'Xanh Thanh Lịch',
      subtitle: 'Chế độ Sáng • Blue • Trong suốt thoáng nhẹ',
      settings: {
        mode: 'light',
        paletteId: 'blue',
        glassEnabled: true,
        glassBlur: 10,
        conversationTransparency: 100,
        sidebarTransparency: 58,
        promptTransparency: 48,
        systemColorEnabled: false
      }
    },
    {
      id: 'qt-midnight-violet',
      title: 'Đêm Tím Mơ',
      subtitle: 'Chế độ Tối • Violet • Kính mờ Anime',
      settings: {
        mode: 'dark',
        paletteId: 'violet',
        glassEnabled: true,
        glassBlur: 12,
        conversationTransparency: 100,
        sidebarTransparency: 60,
        promptTransparency: 50,
        systemColorEnabled: false
      }
    },
    {
      id: 'qt-mint-breeze',
      title: 'Bạc Hà Mát Mẻ',
      subtitle: 'Chế độ Sáng • Mint • Kính mờ dịu mắt',
      settings: {
        mode: 'light',
        paletteId: 'mint',
        glassEnabled: true,
        glassBlur: 10,
        conversationTransparency: 100,
        sidebarTransparency: 55,
        promptTransparency: 45,
        systemColorEnabled: false
      }
    },
    {
      id: 'qt-emerald-night',
      title: 'Rừng Đêm Sâu',
      subtitle: 'Chế độ Tối • Teal • Tập trung cao',
      settings: {
        mode: 'dark',
        paletteId: 'teal',
        glassEnabled: true,
        glassBlur: 8,
        conversationTransparency: 90,
        sidebarTransparency: 45,
        promptTransparency: 38,
        systemColorEnabled: false
      }
    },
    {
      id: 'qt-warm-peach',
      title: 'Hoàng Hôn Ấm Áp',
      subtitle: 'Chế độ Sáng • Peach • Liền mạch nhẹ',
      settings: {
        mode: 'light',
        paletteId: 'peach',
        glassEnabled: true,
        glassBlur: 10,
        conversationTransparency: 100,
        sidebarTransparency: 56,
        promptTransparency: 46,
        systemColorEnabled: false
      }
    },
    {
      id: 'qt-rose-glass',
      title: 'Hồng Kính Mờ',
      subtitle: 'Theo thiết bị • Rose • Kính mờ 12px',
      settings: {
        mode: 'system',
        paletteId: 'rose',
        glassEnabled: true,
        glassBlur: 12,
        conversationTransparency: 100,
        sidebarTransparency: 62,
        promptTransparency: 52,
        systemColorEnabled: false
      }
    }
  ];
})(globalThis);
