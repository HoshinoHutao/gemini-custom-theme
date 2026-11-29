(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  const ROOT_ID = 'gct-wallpaper-root';
  const IMAGE_ID = 'gct-wallpaper-image';
  const SCRIM_ID = 'gct-wallpaper-scrim';

  let currentObjectUrl = null;
  let hasActiveImage = false;
  let lastAppliedRevision = -1;

  function ensureWallpaperElements() {
    const html = document.documentElement;
    if (!html) return null;

    let rootEl = document.getElementById(ROOT_ID);
    let imageEl = document.getElementById(IMAGE_ID);
    let scrimEl = document.getElementById(SCRIM_ID);

    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = ROOT_ID;
      rootEl.setAttribute('aria-hidden', 'true');
      rootEl.setAttribute('data-gct-internal', '1');
    }

    if (!imageEl) {
      imageEl = document.createElement('div');
      imageEl.id = IMAGE_ID;
      imageEl.setAttribute('data-gct-internal', '1');
      rootEl.appendChild(imageEl);
    }

    if (!scrimEl) {
      scrimEl = document.createElement('div');
      scrimEl.id = SCRIM_ID;
      scrimEl.setAttribute('data-gct-internal', '1');
      rootEl.appendChild(scrimEl);
    }

    if (rootEl.parentElement !== html) {
      html.insertBefore(rootEl, html.firstChild);
    }

    return { rootEl, imageEl, scrimEl };
  }

  function applyWallpaperSettings(settings) {
    const html = document.documentElement;
    if (!html) return;
    const safe =
      GCT.settingsStorage && typeof GCT.settingsStorage.sanitizeSettings === 'function'
        ? GCT.settingsStorage.sanitizeSettings(settings)
        : Object.assign({}, GCT.DEFAULT_SETTINGS, settings || {});

    const els = ensureWallpaperElements();
    if (!els) return;

    const shouldShow = Boolean(safe.wallpaperEnabled && safe.wallpaperMeta && hasActiveImage);
    html.setAttribute('data-gct-wallpaper', shouldShow ? 'on' : 'off');

    const opacity = (safe.wallpaperOpacity / 100).toFixed(2);
    const blur = `${safe.wallpaperBlur}px`;
    const brightness = (safe.wallpaperBrightness / 100).toFixed(2);

    html.style.setProperty('--gct-wp-opacity', opacity);
    html.style.setProperty('--gct-wp-blur', blur);
    html.style.setProperty('--gct-wp-brightness', brightness);
    html.style.setProperty('--gct-wp-position', safe.wallpaperPosition || 'center');
    html.style.setProperty('--gct-wp-size', safe.wallpaperSize || 'cover');
  }

  function revokeCurrentUrl() {
    if (currentObjectUrl) {
      try {
        URL.revokeObjectURL(currentObjectUrl);
      } catch (_) {}
      currentObjectUrl = null;
    }
  }

  function testImageLoad(url) {
    return new Promise((resolve) => {
      let done = false;
      const timer = setTimeout(() => {
        if (!done) {
          done = true;
          resolve(false);
        }
      }, 1500);
      const img = new Image();
      img.onload = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(true);
        }
      };
      img.onerror = () => {
        if (!done) {
          done = true;
          clearTimeout(timer);
          resolve(false);
        }
      };
      img.src = url;
    });
  }

  async function setWallpaperFromBase64(base64, mimeType, revision) {
    if (!base64) {
      clearWallpaper();
      return false;
    }

    const els = ensureWallpaperElements();
    if (!els) return false;

    const blob = GCT.wallpaperStorage
      ? GCT.wallpaperStorage.base64ToBlob(base64, mimeType)
      : null;

    let nextUrl = null;
    let isObjectUrl = false;

    if (blob) {
      nextUrl = URL.createObjectURL(blob);
      isObjectUrl = true;
      const blobOk = await testImageLoad(nextUrl);
      if (!blobOk) {
        URL.revokeObjectURL(nextUrl);
        nextUrl = `data:${mimeType || 'image/webp'};base64,${base64}`;
        isObjectUrl = false;
      }
    } else {
      nextUrl = `data:${mimeType || 'image/webp'};base64,${base64}`;
    }

    revokeCurrentUrl();
    if (isObjectUrl) {
      currentObjectUrl = nextUrl;
    }

    els.imageEl.style.backgroundImage = `url("${nextUrl}")`;
    hasActiveImage = true;
    if (typeof revision === 'number') {
      lastAppliedRevision = revision;
    }
    return true;
  }

  async function setWallpaperFromBlob(blob, revision) {
    if (!blob) {
      clearWallpaper();
      return false;
    }
    const els = ensureWallpaperElements();
    if (!els) return false;

    const nextUrl = URL.createObjectURL(blob);
    revokeCurrentUrl();
    currentObjectUrl = nextUrl;
    els.imageEl.style.backgroundImage = `url("${nextUrl}")`;
    hasActiveImage = true;
    if (typeof revision === 'number') {
      lastAppliedRevision = revision;
    }
    return true;
  }

  function clearWallpaper() {
    revokeCurrentUrl();
    hasActiveImage = false;
    lastAppliedRevision = -1;
    const imageEl = document.getElementById(IMAGE_ID);
    if (imageEl) {
      imageEl.style.backgroundImage = 'none';
    }
    if (document.documentElement) {
      document.documentElement.setAttribute('data-gct-wallpaper', 'off');
    }
  }

  function getStatus() {
    return {
      hasActiveImage,
      lastAppliedRevision,
      rootMounted: Boolean(document.getElementById(ROOT_ID))
    };
  }

  GCT.wallpaperEngine = {
    ROOT_ID,
    IMAGE_ID,
    SCRIM_ID,
    ensureWallpaperElements,
    applyWallpaperSettings,
    setWallpaperFromBase64,
    setWallpaperFromBlob,
    clearWallpaper,
    getStatus
  };
})(globalThis);
