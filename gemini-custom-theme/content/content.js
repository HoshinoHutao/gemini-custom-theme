(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  let activeSettings = Object.assign({}, GCT.DEFAULT_SETTINGS);
  let loadedWallpaperRevision = -1;
  let wallpaperFetchInFlight = false;
  let port = null;
  let reconnectTimer = null;

  async function syncWallpaperIfNeeded(settings, forceFetch) {
    if (!settings.wallpaperEnabled || !settings.wallpaperMeta) {
      GCT.wallpaperEngine.clearWallpaper();
      GCT.wallpaperEngine.applyWallpaperSettings(settings);
      loadedWallpaperRevision = -1;
      return;
    }

    const rev = Number(settings.wallpaperRevision) || 0;
    const status = GCT.wallpaperEngine.getStatus();

    if (!forceFetch && status.hasActiveImage && loadedWallpaperRevision === rev) {
      GCT.wallpaperEngine.applyWallpaperSettings(settings);
      return;
    }

    if (wallpaperFetchInFlight) return;
    wallpaperFetchInFlight = true;

    try {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        const response = await chrome.runtime.sendMessage({ type: GCT.MSG.GET_WALLPAPER });
        if (response && response.ok && !response.empty && response.base64) {
          await GCT.wallpaperEngine.setWallpaperFromBase64(
            response.base64,
            response.mimeType,
            rev
          );
          loadedWallpaperRevision = rev;
        } else {
          GCT.wallpaperEngine.clearWallpaper();
          loadedWallpaperRevision = -1;
        }
      }
    } catch (_) {
      // Fail gracefully without crashing Gemini
    } finally {
      wallpaperFetchInFlight = false;
      GCT.wallpaperEngine.applyWallpaperSettings(activeSettings);
      if (GCT.domObserver) {
        GCT.domObserver.reconcileNow();
      }
    }
  }

  function applyAll(nextSettings, options) {
    try {
      activeSettings = GCT.settingsStorage.sanitizeSettings(nextSettings);
      GCT.themeEngine.applyTheme(activeSettings, options);
      GCT.wallpaperEngine.applyWallpaperSettings(activeSettings);
      syncWallpaperIfNeeded(activeSettings, Boolean(options && options.forceWallpaper));
    } catch (_) {
      // Safe fallback: revert customizations rather than breaking Gemini
      try {
        GCT.wallpaperEngine.clearWallpaper();
        GCT.themeEngine.clearTheme();
      } catch (_) {}
    }
  }

  function connectLivePort() {
    if (typeof chrome === 'undefined' || !chrome.runtime || !chrome.runtime.connect) {
      return;
    }
    try {
      port = chrome.runtime.connect({ name: GCT.MSG.PORT_GEMINI_TAB });
      port.onMessage.addListener((msg) => {
        if (!msg || typeof msg.type !== 'string') return;
        if (msg.type === GCT.MSG.LIVE_PREVIEW && msg.settings) {
          applyAll(msg.settings);
        } else if (msg.type === GCT.MSG.WALLPAPER_UPDATED) {
          syncWallpaperIfNeeded(activeSettings, true);
        }
      });
      port.onDisconnect.addListener(() => {
        port = null;
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          connectLivePort();
        }, 1500);
      });
    } catch (_) {
      port = null;
    }
  }

  async function init() {
    try {
      GCT.wallpaperEngine.ensureWallpaperElements();
      const initial = await GCT.settingsStorage.getSettings();
      applyAll(initial, { reprobeAccent: true });

      if (document.readyState === 'loading') {
        document.addEventListener(
          'DOMContentLoaded',
          () => {
            if (activeSettings.systemColorEnabled) {
              applyAll(activeSettings, { reprobeAccent: true });
            }
            GCT.domObserver.start();
          },
          { once: true }
        );
      } else {
        GCT.domObserver.start();
      }

      GCT.settingsStorage.onSettingsChanged((nextSettings) => {
        const revChanged =
          (Number(nextSettings.wallpaperRevision) || 0) !== loadedWallpaperRevision;
        applyAll(nextSettings, {
          forceWallpaper: revChanged && nextSettings.wallpaperEnabled
        });
      });

      if (typeof window.matchMedia === 'function') {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const onSchemeChange = () => {
          if (activeSettings.mode === 'system' || activeSettings.systemColorEnabled) {
            applyAll(activeSettings, { reprobeAccent: true });
          }
        };
        if (typeof media.addEventListener === 'function') {
          media.addEventListener('change', onSchemeChange);
        } else if (typeof media.addListener === 'function') {
          media.addListener(onSchemeChange);
        }
      }

      connectLivePort();
    } catch (_) {
      // Never break Gemini on initialization failure
    }
  }

  init();
})(globalThis);
