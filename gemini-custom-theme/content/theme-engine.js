(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  function resolveEffectiveMode(settings) {
    const mode = settings && settings.systemColorEnabled ? 'system' : (settings && settings.mode) || 'system';
    if (mode === 'light' || mode === 'dark') return mode;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }

  /**
   * Honestly probes whether the browser exposes an OS/browser AccentColor via CSS.
   * Returns a #rrggbb string only if genuinely supported and non-neutral; otherwise null.
   */
  function detectSystemAccentColor() {
    try {
      if (
        typeof document === 'undefined' ||
        typeof CSS === 'undefined' ||
        typeof CSS.supports !== 'function' ||
        !CSS.supports('color', 'AccentColor')
      ) {
        return null;
      }
      const host = document.body || document.documentElement;
      if (!host) return null;

      const probe = document.createElement('span');
      probe.style.cssText =
        'position:fixed;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;color:rgb(254, 1, 154);';
      probe.style.color = 'AccentColor';
      host.appendChild(probe);

      const computed = getComputedStyle(probe).color;
      probe.remove();

      const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(computed || '');
      if (!match) return null;

      const r = Number(match[1]);
      const g = Number(match[2]);
      const b = Number(match[3]);

      // Reject sentinel or uninitialized black/white fallback
      if ((r === 254 && g === 1 && b === 154) || (r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) {
        return null;
      }
      return GCT.colorUtils.rgbToHex(r, g, b);
    } catch (_) {
      return null;
    }
  }

  function computeConvAlpha(transparencyPct) {
    const pct = GCT.colorUtils.clamp(Number(transparencyPct), 0, 100);
    return (((100 - pct) / 100) * 0.92).toFixed(3);
  }

  function computeSurfaceAlpha(transparencyPct, minAlpha, maxAlpha) {
    const pct = GCT.colorUtils.clamp(Number(transparencyPct), 0, 100);
    const raw = (100 - pct) / 100;
    return GCT.colorUtils.clamp(raw, minAlpha, maxAlpha).toFixed(3);
  }

  function computeGlassBlur(settings) {
    if (!settings || !settings.glassEnabled) return '0px';
    const px = GCT.colorUtils.clamp(Number(settings.glassBlur) || 0, 0, 24);
    return `${px}px`;
  }

  let lastSettings = null;
  let lastSystemAccent = undefined;

  function applyTheme(settings, options) {
    const html = document.documentElement;
    if (!html) return null;

    const safeSettings =
      GCT.settingsStorage && typeof GCT.settingsStorage.sanitizeSettings === 'function'
        ? GCT.settingsStorage.sanitizeSettings(settings)
        : Object.assign({}, GCT.DEFAULT_SETTINGS, settings || {});

    lastSettings = safeSettings;
    const effectiveMode = resolveEffectiveMode(safeSettings);

    if (safeSettings.systemColorEnabled) {
      if (options && Object.prototype.hasOwnProperty.call(options, 'systemAccentHex')) {
        lastSystemAccent = options.systemAccentHex;
      } else if (lastSystemAccent === undefined || (options && options.reprobeAccent)) {
        lastSystemAccent = detectSystemAccentColor();
      }
    } else {
      lastSystemAccent = null;
    }

    const resolved = GCT.resolvePalette(safeSettings, effectiveMode, lastSystemAccent);
    const p = resolved.palette;
    const convAlpha = computeConvAlpha(safeSettings.conversationTransparency);
    const sidebarAlpha = computeSurfaceAlpha(safeSettings.sidebarTransparency, 0.08, 0.96);
    const promptAlpha = computeSurfaceAlpha(safeSettings.promptTransparency, 0.14, 0.96);
    const userBubbleAlpha = GCT.colorUtils
      .clamp(((100 - safeSettings.promptTransparency) / 100) * 0.88, 0.16, 0.88)
      .toFixed(3);
    const popupAlpha = effectiveMode === 'dark' ? '0.86' : '0.84';

    html.setAttribute('data-gct-active', 'true');
    html.setAttribute('data-gct-mode', effectiveMode);
    html.setAttribute('data-gct-glass', safeSettings.glassEnabled ? 'on' : 'off');
    html.setAttribute('data-gct-contrast', safeSettings.textContrastEnabled ? 'on' : 'off');
    html.setAttribute('data-gct-conv-card', safeSettings.conversationTransparency < 98 ? 'on' : 'off');
    html.setAttribute(
      'data-gct-wallpaper',
      safeSettings.wallpaperEnabled && safeSettings.wallpaperMeta ? 'on' : 'off'
    );

    const vars = {
      '--gct-bg': p.bg,
      '--gct-surface': p.surface,
      '--gct-surface-elevated': p.surfaceElevated,
      '--gct-surface-container': p.surfaceContainer,
      '--gct-primary': p.primary,
      '--gct-primary-hover': p.primaryHover,
      '--gct-primary-container': p.primaryContainer,
      '--gct-on-primary-container': p.onPrimaryContainer,
      '--gct-secondary': p.secondary,
      '--gct-text-primary': p.textPrimary,
      '--gct-text-secondary': p.textSecondary,
      '--gct-border': p.border,
      '--gct-border-strong': p.borderStrong,
      '--gct-input-bg': p.inputBg,
      '--gct-user-msg-bg': p.userMsgBg,
      '--gct-model-msg-bg': p.modelMsgBg,
      '--gct-btn-bg': p.btnBg,
      '--gct-btn-text': p.btnText,
      '--gct-code-bg': p.codeBg,
      '--gct-code-header-bg': p.codeHeaderBg,
      '--gct-code-text': p.codeText,
      '--gct-inline-code-bg': p.inlineCodeBg,
      '--gct-wp-scrim': safeSettings.textContrastEnabled ? p.wpScrim : 'transparent',
      '--gct-text-shadow': safeSettings.textContrastEnabled ? p.textShadow : 'none',
      '--gct-primary-rgb': p.primaryRgb,
      '--gct-border-rgb': p.borderRgb,
      '--gct-user-msg-rgb': p.userMsgRgb,
      '--gct-popup-rgb': p.popupRgb,
      '--gct-glass-surface-rgb': p.glassSurfaceRgb,
      '--gct-glass-input-rgb': p.glassInputRgb,
      '--gct-glass-sidebar-rgb': p.glassSidebarRgb,
      '--gct-conv-alpha': convAlpha,
      '--gct-sidebar-alpha': sidebarAlpha,
      '--gct-prompt-alpha': promptAlpha,
      '--gct-user-bubble-alpha': userBubbleAlpha,
      '--gct-popup-alpha': popupAlpha,
      '--gct-glass-blur': computeGlassBlur(safeSettings)
    };

    for (const [key, value] of Object.entries(vars)) {
      html.style.setProperty(key, value);
    }

    return {
      effectiveMode,
      palette: p,
      source: resolved.source,
      label: resolved.label,
      systemAccentHex: lastSystemAccent || null
    };
  }

  function reapplyAttributesIfNeeded() {
    if (!lastSettings) return;
    const html = document.documentElement;
    if (!html) return;
    if (html.getAttribute('data-gct-active') !== 'true') {
      applyTheme(lastSettings);
    }
  }

  function clearTheme() {
    const html = document.documentElement;
    if (!html) return;
    lastSettings = null;
    html.removeAttribute('data-gct-active');
    html.removeAttribute('data-gct-mode');
    html.removeAttribute('data-gct-glass');
    html.removeAttribute('data-gct-contrast');
    html.removeAttribute('data-gct-conv-card');
    html.removeAttribute('data-gct-wallpaper');
  }

  GCT.themeEngine = {
    resolveEffectiveMode,
    detectSystemAccentColor,
    applyTheme,
    reapplyAttributesIfNeeded,
    clearTheme
  };
})(globalThis);
