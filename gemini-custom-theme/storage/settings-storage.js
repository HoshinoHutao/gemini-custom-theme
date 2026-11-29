(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  const VALID_POSITIONS = new Set(GCT.WALLPAPER_POSITIONS.map((p) => p.value));
  const VALID_SIZES = new Set(GCT.WALLPAPER_SIZES.map((s) => s.value));

  function clampInt(val, min, max, fallback) {
    const num = Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num)));
  }

  function sanitizeWallpaperMeta(meta) {
    if (!meta || typeof meta !== 'object') return null;
    return {
      name: typeof meta.name === 'string' ? meta.name.slice(0, 180) : 'wallpaper',
      type: typeof meta.type === 'string' ? meta.type : 'image/webp',
      size: clampInt(meta.size, 0, 100 * 1024 * 1024, 0),
      originalSize: clampInt(meta.originalSize, 0, 100 * 1024 * 1024, 0),
      width: clampInt(meta.width, 0, 20000, 0),
      height: clampInt(meta.height, 0, 20000, 0),
      updatedAt: clampInt(meta.updatedAt, 0, Number.MAX_SAFE_INTEGER, Date.now())
    };
  }

  /**
   * Migrates stored settings from older schema versions while preserving
   * user preferences and wallpaper state.
   */
  function migrateSettings(raw) {
    if (!raw || typeof raw !== 'object') {
      return Object.assign({}, GCT.DEFAULT_SETTINGS);
    }

    const migrated = Object.assign({}, GCT.DEFAULT_SETTINGS, raw);
    const oldVersion = Number(raw.version) || 0;

    if (oldVersion < 1) {
      if (typeof raw.themeMode === 'string' && !raw.mode) {
        migrated.mode = raw.themeMode;
      }
      if (typeof raw.accentColor === 'string' && !raw.customColor) {
        migrated.customColor = raw.accentColor;
      }
    }

    if (oldVersion < 2) {
      const uiDef = GCT.DEFAULT_UI_APPEARANCE;
      if (typeof raw.conversationTransparency !== 'number') {
        migrated.conversationTransparency = uiDef.conversationTransparency;
      }
      if (typeof raw.sidebarTransparency !== 'number') {
        migrated.sidebarTransparency = uiDef.sidebarTransparency;
      }
      if (typeof raw.promptTransparency !== 'number') {
        migrated.promptTransparency = uiDef.promptTransparency;
      }
      if (typeof raw.glassBlur !== 'number') {
        migrated.glassBlur = uiDef.glassBlur;
      }
      if (typeof raw.textContrastEnabled !== 'boolean') {
        migrated.textContrastEnabled = uiDef.textContrastEnabled;
      }
      // Enable targeted glass effect by default on upgrade to Transparent Anime Glass UI
      migrated.glassEnabled = uiDef.glassEnabled;
    }

    migrated.version = GCT.SETTINGS_VERSION;
    return migrated;
  }

  function sanitizeSettings(raw) {
    const migrated = migrateSettings(raw);
    const def = GCT.DEFAULT_SETTINGS;

    const mode = GCT.MODES.includes(migrated.mode) ? migrated.mode : def.mode;
    const isCustom = migrated.paletteId === 'custom';
    const paletteId =
      isCustom || (GCT.PALETTE_MAP && GCT.PALETTE_MAP[migrated.paletteId])
        ? migrated.paletteId
        : def.paletteId;

    const parsedCustom =
      GCT.colorUtils && GCT.colorUtils.parseHex(migrated.customColor)
        ? GCT.colorUtils.parseHex(migrated.customColor)
        : def.customColor;

    const wallpaperPosition = VALID_POSITIONS.has(migrated.wallpaperPosition)
      ? migrated.wallpaperPosition
      : def.wallpaperPosition;

    const wallpaperSize = VALID_SIZES.has(migrated.wallpaperSize)
      ? migrated.wallpaperSize
      : def.wallpaperSize;

    return {
      version: GCT.SETTINGS_VERSION,
      mode,
      paletteId,
      customColor: parsedCustom,
      wallpaperEnabled: Boolean(migrated.wallpaperEnabled),
      wallpaperOpacity: clampInt(migrated.wallpaperOpacity, 0, 100, def.wallpaperOpacity),
      wallpaperBlur: clampInt(migrated.wallpaperBlur, 0, 30, def.wallpaperBlur),
      wallpaperBrightness: clampInt(migrated.wallpaperBrightness, 25, 150, def.wallpaperBrightness),
      wallpaperPosition,
      wallpaperSize,
      wallpaperRevision: clampInt(migrated.wallpaperRevision, 0, Number.MAX_SAFE_INTEGER, 0),
      wallpaperMeta: sanitizeWallpaperMeta(migrated.wallpaperMeta),
      conversationTransparency: clampInt(
        migrated.conversationTransparency,
        0,
        100,
        def.conversationTransparency
      ),
      sidebarTransparency: clampInt(migrated.sidebarTransparency, 0, 100, def.sidebarTransparency),
      promptTransparency: clampInt(migrated.promptTransparency, 0, 100, def.promptTransparency),
      glassEnabled: Boolean(migrated.glassEnabled),
      glassBlur: clampInt(migrated.glassBlur, 0, 24, def.glassBlur),
      textContrastEnabled:
        typeof migrated.textContrastEnabled === 'boolean'
          ? migrated.textContrastEnabled
          : def.textContrastEnabled,
      systemColorEnabled: Boolean(migrated.systemColorEnabled)
    };
  }

  function hasChromeStorage() {
    return (
      typeof chrome !== 'undefined' &&
      chrome.storage &&
      chrome.storage.local &&
      typeof chrome.storage.local.get === 'function'
    );
  }

  async function getSettings() {
    if (!hasChromeStorage()) {
      return Object.assign({}, GCT.DEFAULT_SETTINGS);
    }
    const result = await chrome.storage.local.get(GCT.STORAGE_KEY);
    const raw = result ? result[GCT.STORAGE_KEY] : null;
    const sanitized = sanitizeSettings(raw);

    // Persist automatic schema migration without touching unrelated fields
    if (raw && Number(raw.version) !== GCT.SETTINGS_VERSION) {
      await chrome.storage.local.set({ [GCT.STORAGE_KEY]: sanitized });
    }
    return sanitized;
  }

  async function saveSettings(partial) {
    const current = await getSettings();
    const merged = sanitizeSettings(Object.assign({}, current, partial || {}));
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [GCT.STORAGE_KEY]: merged });
    }
    return merged;
  }

  async function ensureInitialized() {
    if (!hasChromeStorage()) {
      return Object.assign({}, GCT.DEFAULT_SETTINGS);
    }
    const result = await chrome.storage.local.get(GCT.STORAGE_KEY);
    const raw = result ? result[GCT.STORAGE_KEY] : null;
    const sanitized = sanitizeSettings(raw);
    if (!raw || Number(raw.version) !== GCT.SETTINGS_VERSION) {
      await chrome.storage.local.set({ [GCT.STORAGE_KEY]: sanitized });
    }
    return sanitized;
  }

  async function resetSettings(preserveWallpaper) {
    const current = await getSettings();
    const next = Object.assign({}, GCT.DEFAULT_SETTINGS);
    if (preserveWallpaper && current.wallpaperMeta) {
      next.wallpaperEnabled = current.wallpaperEnabled;
      next.wallpaperRevision = current.wallpaperRevision;
      next.wallpaperMeta = current.wallpaperMeta;
    }
    if (hasChromeStorage()) {
      await chrome.storage.local.set({ [GCT.STORAGE_KEY]: next });
    }
    return next;
  }

  async function resetUiAppearance() {
    return saveSettings(Object.assign({}, GCT.DEFAULT_UI_APPEARANCE));
  }

  function onSettingsChanged(callback) {
    if (
      typeof chrome === 'undefined' ||
      !chrome.storage ||
      !chrome.storage.onChanged
    ) {
      return function () {};
    }
    const listener = (changes, areaName) => {
      if (areaName !== 'local' || !changes[GCT.STORAGE_KEY]) return;
      const next = sanitizeSettings(changes[GCT.STORAGE_KEY].newValue);
      callback(next);
    };
    chrome.storage.onChanged.addListener(listener);
    return function unsubscribe() {
      chrome.storage.onChanged.removeListener(listener);
    };
  }

  GCT.settingsStorage = {
    migrateSettings,
    sanitizeSettings,
    getSettings,
    saveSettings,
    ensureInitialized,
    resetSettings,
    resetUiAppearance,
    onSettingsChanged
  };
})(globalThis);
