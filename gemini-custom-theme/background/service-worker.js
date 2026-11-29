'use strict';

importScripts(
  '../shared/constants.js',
  '../shared/palettes.js',
  '../storage/settings-storage.js',
  '../storage/wallpaper-storage.js'
);

const GCT = globalThis.GCT;
const geminiTabPorts = new Set();

function configureSidePanel() {
  if (chrome.sidePanel && typeof chrome.sidePanel.setPanelBehavior === 'function') {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  configureSidePanel();
  try {
    await GCT.settingsStorage.ensureInitialized();
  } catch (_) {
    // Non-fatal: content script / side panel will fall back cleanly
  }
});

chrome.runtime.onStartup.addListener(() => {
  configureSidePanel();
});

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== GCT.MSG.PORT_GEMINI_TAB) return;
  geminiTabPorts.add(port);
  port.onDisconnect.addListener(() => {
    geminiTabPorts.delete(port);
  });
});

function broadcastToGeminiTabs(message) {
  for (const port of geminiTabPorts) {
    try {
      port.postMessage(message);
    } catch (_) {
      geminiTabPorts.delete(port);
    }
  }
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message.type !== 'string') return false;

  if (message.type === GCT.MSG.PING) {
    sendResponse({ ok: true, connectedTabs: geminiTabPorts.size });
    return false;
  }

  if (message.type === GCT.MSG.LIVE_PREVIEW) {
    broadcastToGeminiTabs({
      type: GCT.MSG.LIVE_PREVIEW,
      settings: message.settings
    });
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === GCT.MSG.WALLPAPER_UPDATED) {
    broadcastToGeminiTabs({
      type: GCT.MSG.WALLPAPER_UPDATED,
      revision: message.revision || 0
    });
    sendResponse({ ok: true });
    return false;
  }

  if (message.type === GCT.MSG.GET_WALLPAPER) {
    (async () => {
      try {
        const record = await GCT.wallpaperStorage.getWallpaperRecord();
        if (!record || !record.blob) {
          sendResponse({ ok: true, empty: true });
          return;
        }
        const base64 = await GCT.wallpaperStorage.blobToBase64(record.blob);
        sendResponse({
          ok: true,
          empty: false,
          base64,
          mimeType: record.blob.type || (record.meta && record.meta.type) || 'image/webp',
          meta: record.meta || null
        });
      } catch (err) {
        sendResponse({
          ok: false,
          error: err && err.message ? err.message : 'Lỗi đọc ảnh nền từ IndexedDB.'
        });
      }
    })();
    return true;
  }

  return false;
});
