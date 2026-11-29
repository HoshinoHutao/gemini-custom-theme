(function () {
  'use strict';

  const GCT = globalThis.GCT;

  let currentSettings = Object.assign({}, GCT.DEFAULT_SETTINGS);
  let currentThumbUrl = null;
  let saveTimer = null;
  let detectedSystemAccent = null;

  // DOM References
  const el = {
    alert: document.getElementById('sp-alert'),
    alertText: document.getElementById('sp-alert-text'),
    alertClose: document.getElementById('sp-alert-close'),
    wpSubtitle: document.getElementById('wp-subtitle'),
    wpFileInput: document.getElementById('wp-file-input'),
    wpEmptyCard: document.getElementById('wp-empty-card'),
    wpPreviewCard: document.getElementById('wp-preview-card'),
    wpThumbImg: document.getElementById('wp-thumb-img'),
    wpFileName: document.getElementById('wp-file-name'),
    wpFileMeta: document.getElementById('wp-file-meta'),
    btnUploadIcon: document.getElementById('btn-upload-icon'),
    btnUploadEmpty: document.getElementById('btn-upload-empty'),
    btnChangeWp: document.getElementById('btn-change-wp'),
    btnDeleteWp: document.getElementById('btn-delete-wp'),
    btnOpenThemes: document.getElementById('btn-open-themes'),
    segButtons: Array.from(document.querySelectorAll('.sp-seg-btn')),
    modeStatus: document.getElementById('sp-mode-status'),
    paletteGrid: document.getElementById('sp-palette-grid'),
    customCard: document.getElementById('sp-custom-card'),
    customColorPicker: document.getElementById('custom-color-picker'),
    customHexInput: document.getElementById('custom-hex-input'),
    customHexBadge: document.getElementById('custom-color-preview-hex'),
    customR: document.getElementById('custom-r-input'),
    customG: document.getElementById('custom-g-input'),
    customB: document.getElementById('custom-b-input'),
    chipPrimary: document.getElementById('chip-primary'),
    chipSecondary: document.getElementById('chip-secondary'),
    chipSurface: document.getElementById('chip-surface'),
    chipBorder: document.getElementById('chip-border'),
    toggleSystemColor: document.getElementById('toggle-system-color'),
    systemColorHint: document.getElementById('system-color-hint'),
    toggleWpEnabled: document.getElementById('toggle-wp-enabled'),
    btnResetWp: document.getElementById('btn-reset-wp'),
    sliderWpOpacity: document.getElementById('slider-wp-opacity'),
    valWpOpacity: document.getElementById('val-wp-opacity'),
    sliderWpBlur: document.getElementById('slider-wp-blur'),
    valWpBlur: document.getElementById('val-wp-blur'),
    sliderWpBrightness: document.getElementById('slider-wp-brightness'),
    valWpBrightness: document.getElementById('val-wp-brightness'),
    wpPosGrid: document.getElementById('wp-pos-grid'),
    wpPosLabel: document.getElementById('wp-pos-label'),
    wpSizeList: document.getElementById('wp-size-list'),
    btnResetUiAppearance: document.getElementById('btn-reset-ui-appearance'),
    sliderConvTransparency: document.getElementById('slider-conv-transparency'),
    valConvTransparency: document.getElementById('val-conv-transparency'),
    sliderSidebarTransparency: document.getElementById('slider-sidebar-transparency'),
    valSidebarTransparency: document.getElementById('val-sidebar-transparency'),
    sliderPromptTransparency: document.getElementById('slider-prompt-transparency'),
    valPromptTransparency: document.getElementById('val-prompt-transparency'),
    toggleGlass: document.getElementById('toggle-glass'),
    glassSliderGroup: document.getElementById('glass-slider-group'),
    sliderGlassBlur: document.getElementById('slider-glass-blur'),
    valGlassBlur: document.getElementById('val-glass-blur'),
    toggleTextContrast: document.getElementById('toggle-text-contrast'),
    btnResetAll: document.getElementById('btn-reset-all'),
    themeModalBackdrop: document.getElementById('theme-modal-backdrop'),
    quickThemeList: document.getElementById('quick-theme-list'),
    btnCloseThemes: document.getElementById('btn-close-themes'),
    btnModalUploadWp: document.getElementById('btn-modal-upload-wp'),
    btnModalDone: document.getElementById('btn-modal-done')
  };

  function showError(msg) {
    el.alertText.textContent = msg;
    el.alert.hidden = false;
  }

  function clearError() {
    el.alert.hidden = true;
    el.alertText.textContent = '';
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 KB';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function resolveEffectiveMode(settings) {
    const mode = settings.systemColorEnabled ? 'system' : settings.mode;
    if (mode === 'light' || mode === 'dark') return mode;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function probeSystemAccentColor() {
    try {
      if (!CSS || !CSS.supports || !CSS.supports('color', 'AccentColor')) return null;
      const probe = document.createElement('span');
      probe.style.cssText = 'position:fixed;left:-9999px;visibility:hidden;color:rgb(254, 1, 154);';
      probe.style.color = 'AccentColor';
      document.body.appendChild(probe);
      const computed = getComputedStyle(probe).color;
      probe.remove();
      const match = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(computed || '');
      if (!match) return null;
      const r = Number(match[1]);
      const g = Number(match[2]);
      const b = Number(match[3]);
      if ((r === 254 && g === 1 && b === 154) || (r === 0 && g === 0 && b === 0) || (r === 255 && g === 255 && b === 255)) {
        return null;
      }
      return GCT.colorUtils.rgbToHex(r, g, b);
    } catch (_) {
      return null;
    }
  }

  function applySelfTheme(settings) {
    const effMode = resolveEffectiveMode(settings);
    if (settings.systemColorEnabled) {
      detectedSystemAccent = probeSystemAccentColor();
    }
    const resolved = GCT.resolvePalette(settings, effMode, detectedSystemAccent);
    const p = resolved.palette;
    const html = document.documentElement;

    html.setAttribute('data-sp-mode', effMode);
    html.style.setProperty('--sp-bg', p.bg);
    html.style.setProperty('--sp-surface', p.surface);
    html.style.setProperty('--sp-surface-container', p.surfaceContainer);
    html.style.setProperty('--sp-surface-elevated', p.surfaceElevated);
    html.style.setProperty('--sp-primary', p.primary);
    html.style.setProperty('--sp-primary-hover', p.primaryHover);
    html.style.setProperty('--sp-primary-container', p.primaryContainer);
    html.style.setProperty('--sp-on-primary-container', p.onPrimaryContainer);
    html.style.setProperty('--sp-btn-text', p.btnText);
    html.style.setProperty('--sp-text-primary', p.textPrimary);
    html.style.setProperty('--sp-text-secondary', p.textSecondary);
    html.style.setProperty('--sp-border', p.border);
  }

  function createSwatchSvg(topColor, leftColor, rightColor) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('class', 'sp-swatch-svg');
    svg.setAttribute('aria-hidden', 'true');

    const topArc = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    topArc.setAttribute('d', 'M 4 24 A 20 20 0 0 1 44 24 L 4 24 Z');
    topArc.setAttribute('fill', topColor);

    const leftQuad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    leftQuad.setAttribute('d', 'M 4 24 L 24 24 L 24 44 A 20 20 0 0 1 4 24 Z');
    leftQuad.setAttribute('fill', leftColor);

    const rightQuad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    rightQuad.setAttribute('d', 'M 24 24 L 44 24 A 20 20 0 0 1 24 44 L 24 24 Z');
    rightQuad.setAttribute('fill', rightColor);

    svg.appendChild(topArc);
    svg.appendChild(leftQuad);
    svg.appendChild(rightQuad);
    return svg;
  }

  function buildPaletteGrid() {
    el.paletteGrid.textContent = '';

    GCT.PALETTES.forEach((preset) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-palette-tile';
      btn.dataset.paletteId = preset.id;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-label', `${preset.name} (${preset.viName})`);
      btn.title = `${preset.name} — ${preset.viName}`;

      btn.appendChild(createSwatchSvg(preset.swatchTop, preset.swatchLeft, preset.swatchRight));

      const check = document.createElement('span');
      check.className = 'sp-palette-check';
      check.textContent = '✓';
      btn.appendChild(check);

      btn.addEventListener('click', () => {
        commitSettings({ paletteId: preset.id, systemColorEnabled: false });
      });

      el.paletteGrid.appendChild(btn);
    });

    // 20th tile: Custom Color eyedropper
    const customBtn = document.createElement('button');
    customBtn.type = 'button';
    customBtn.className = 'sp-palette-tile sp-eyedropper-tile';
    customBtn.dataset.paletteId = 'custom';
    customBtn.setAttribute('role', 'option');
    customBtn.setAttribute('aria-label', 'Custom Color — Tự chọn màu');
    customBtn.title = 'Custom Color — Tự chọn màu';

    customBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M19.5 4.5a2.12 2.12 0 0 1 0 3L16 11l1.5 1.5-1.4 1.4-1.5-1.5-6.6 6.6a2 2 0 0 1-1.1.56l-3.4.5.5-3.4a2 2 0 0 1 .56-1.1l6.6-6.6-1.5-1.5 1.4-1.4L12.5 7.5 16 4a2.12 2.12 0 0 1 3.5.5z"/>' +
      '</svg>' +
      '<span class="sp-custom-dot" id="custom-tile-dot"></span>' +
      '<span class="sp-palette-check">✓</span>';

    customBtn.addEventListener('click', () => {
      commitSettings({ paletteId: 'custom', systemColorEnabled: false });
    });

    el.paletteGrid.appendChild(customBtn);
  }

  function buildPositionAndSizeControls() {
    el.wpPosGrid.textContent = '';
    GCT.WALLPAPER_POSITIONS.forEach((pos) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-pos-btn';
      btn.dataset.position = pos.value;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-label', pos.label);
      btn.title = pos.label;
      btn.addEventListener('click', () => {
        commitSettings({ wallpaperPosition: pos.value });
      });
      el.wpPosGrid.appendChild(btn);
    });

    el.wpSizeList.textContent = '';
    GCT.WALLPAPER_SIZES.forEach((sz) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-size-chip';
      btn.dataset.size = sz.value;
      btn.setAttribute('role', 'radio');
      btn.textContent = sz.label;
      btn.addEventListener('click', () => {
        commitSettings({ wallpaperSize: sz.value });
      });
      el.wpSizeList.appendChild(btn);
    });
  }

  function buildQuickThemesModal() {
    el.quickThemeList.textContent = '';
    GCT.QUICK_THEMES.forEach((qt) => {
      const preset = GCT.PALETTE_MAP[qt.settings.paletteId] || GCT.PALETTE_MAP.blue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sp-quick-theme-item';

      const swatchWrap = document.createElement('span');
      swatchWrap.style.width = '36px';
      swatchWrap.style.height = '36px';
      swatchWrap.style.flexShrink = '0';
      const svg = createSwatchSvg(preset.swatchTop, preset.swatchLeft, preset.swatchRight);
      svg.style.width = '100%';
      svg.style.height = '100%';
      swatchWrap.appendChild(svg);

      const textWrap = document.createElement('span');
      const title = document.createElement('div');
      title.className = 'sp-quick-theme-title';
      title.textContent = qt.title;
      const sub = document.createElement('div');
      sub.className = 'sp-quick-theme-sub';
      sub.textContent = qt.subtitle;
      textWrap.appendChild(title);
      textWrap.appendChild(sub);

      btn.appendChild(swatchWrap);
      btn.appendChild(textWrap);

      btn.addEventListener('click', () => {
        commitSettings(qt.settings);
        closeThemesModal();
      });

      el.quickThemeList.appendChild(btn);
    });
  }

  function openThemesModal() {
    el.themeModalBackdrop.hidden = false;
  }

  function closeThemesModal() {
    el.themeModalBackdrop.hidden = true;
  }

  function broadcastLivePreview(settings) {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime
        .sendMessage({
          type: GCT.MSG.LIVE_PREVIEW,
          settings
        })
        .catch(() => {});
    }
  }

  function commitSettings(partial, options) {
    const immediate = !options || options.immediate !== false;
    currentSettings = GCT.settingsStorage.sanitizeSettings(
      Object.assign({}, currentSettings, partial)
    );
    renderUI(currentSettings);
    broadcastLivePreview(currentSettings);

    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }

    if (immediate) {
      GCT.settingsStorage.saveSettings(currentSettings).catch(() => {
        showError('Không thể lưu cài đặt vào bộ nhớ trình duyệt.');
      });
    } else {
      saveTimer = setTimeout(() => {
        GCT.settingsStorage.saveSettings(currentSettings).catch(() => {
          showError('Không thể lưu cài đặt vào bộ nhớ trình duyệt.');
        });
      }, 120);
    }
  }

  function renderCustomColorSection(settings) {
    const isCustom = settings.paletteId === 'custom' && !settings.systemColorEnabled;
    el.customCard.hidden = !isCustom;

    const hex = GCT.colorUtils.parseHex(settings.customColor) || '#1a73e8';
    const rgb = GCT.colorUtils.hexToRgb(hex);

    if (document.activeElement !== el.customHexInput) {
      el.customHexInput.value = hex;
    }
    el.customColorPicker.value = hex;
    el.customHexBadge.textContent = hex.toUpperCase();
    if (document.activeElement !== el.customR) el.customR.value = rgb.r;
    if (document.activeElement !== el.customG) el.customG.value = rgb.g;
    if (document.activeElement !== el.customB) el.customB.value = rgb.b;

    const tileDot = document.getElementById('custom-tile-dot');
    if (tileDot) {
      tileDot.style.backgroundColor = hex;
    }

    const effMode = resolveEffectiveMode(settings);
    const derived = GCT.generateSemanticPalette(hex, effMode, null);

    el.chipPrimary.style.backgroundColor = derived.primary;
    el.chipPrimary.style.color = derived.btnText;
    el.chipSecondary.style.backgroundColor = derived.primaryContainer;
    el.chipSecondary.style.color = derived.onPrimaryContainer;
    el.chipSurface.style.backgroundColor = derived.surface;
    el.chipSurface.style.color = derived.textPrimary;
    el.chipBorder.style.backgroundColor = derived.border;
    el.chipBorder.style.color = GCT.colorUtils.pickReadableText(derived.border);
  }

  function renderUI(settings) {
    applySelfTheme(settings);

    // Wallpaper card state
    const hasMeta = Boolean(settings.wallpaperMeta);
    el.wpEmptyCard.hidden = hasMeta;
    el.wpPreviewCard.hidden = !hasMeta;
    if (hasMeta) {
      el.wpSubtitle.textContent = settings.wallpaperEnabled
        ? 'Giao diện hiện tại mà bạn đã cài đặt'
        : 'Đã lưu ảnh nền (đang tạm ẩn)';
      el.wpFileName.textContent = settings.wallpaperMeta.name || 'wallpaper';
      const dims =
        settings.wallpaperMeta.width && settings.wallpaperMeta.height
          ? `${settings.wallpaperMeta.width}×${settings.wallpaperMeta.height} • `
          : '';
      el.wpFileMeta.textContent = `${dims}${formatBytes(settings.wallpaperMeta.size)}`;
    } else {
      el.wpSubtitle.textContent = 'Chưa có ảnh nền được chọn';
    }

    // Mode segmented control
    const effMode = resolveEffectiveMode(settings);
    const activeMode = settings.systemColorEnabled ? 'system' : settings.mode;
    el.segButtons.forEach((btn) => {
      const selected = btn.dataset.mode === activeMode;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-checked', selected ? 'true' : 'false');
    });

    if (activeMode === 'light') {
      el.modeStatus.textContent = 'Đang chọn: Sáng';
    } else if (activeMode === 'dark') {
      el.modeStatus.textContent = 'Đang chọn: Tối';
    } else {
      el.modeStatus.textContent = `Đang chọn: Thiết bị (${effMode === 'dark' ? 'Tối' : 'Sáng'})`;
    }

    // Palette tiles
    const tiles = el.paletteGrid.querySelectorAll('.sp-palette-tile');
    const activePaletteId = settings.systemColorEnabled ? 'blue' : settings.paletteId;
    tiles.forEach((tile) => {
      const selected = !settings.systemColorEnabled && tile.dataset.paletteId === activePaletteId;
      tile.classList.toggle('is-selected', selected);
      tile.setAttribute('aria-selected', selected ? 'true' : 'false');
    });

    renderCustomColorSection(settings);

    // System Color Toggle (honest detection message)
    el.toggleSystemColor.setAttribute('aria-checked', settings.systemColorEnabled ? 'true' : 'false');
    if (settings.systemColorEnabled) {
      el.systemColorHint.hidden = false;
      if (detectedSystemAccent) {
        el.systemColorHint.textContent = `Đã nhận diện màu nhấn thiết bị (${detectedSystemAccent.toUpperCase()}) và chế độ ${effMode === 'dark' ? 'Tối' : 'Sáng'} của hệ thống.`;
      } else {
        el.systemColorHint.textContent =
          'Trình duyệt không chia sẻ màu nhấn hệ điều hành (Accent Color). Đã chuyển về chế độ Sáng/Tối theo thiết bị và bảng màu mặc định (Blue).';
      }
    } else {
      el.systemColorHint.hidden = true;
    }

    // Wallpaper Controls
    el.toggleWpEnabled.setAttribute('aria-checked', settings.wallpaperEnabled ? 'true' : 'false');
    el.toggleWpEnabled.disabled = !hasMeta;

    el.sliderWpOpacity.value = settings.wallpaperOpacity;
    el.valWpOpacity.textContent = `${settings.wallpaperOpacity}%`;

    el.sliderWpBlur.value = settings.wallpaperBlur;
    el.valWpBlur.textContent = `${settings.wallpaperBlur} px`;

    el.sliderWpBrightness.value = settings.wallpaperBrightness;
    el.valWpBrightness.textContent = `${settings.wallpaperBrightness}%`;

    const posBtns = el.wpPosGrid.querySelectorAll('.sp-pos-btn');
    posBtns.forEach((btn) => {
      const sel = btn.dataset.position === settings.wallpaperPosition;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-checked', sel ? 'true' : 'false');
    });
    const posDef = GCT.WALLPAPER_POSITIONS.find((p) => p.value === settings.wallpaperPosition);
    el.wpPosLabel.textContent = posDef ? posDef.label : 'Chính giữa';

    const sizeBtns = el.wpSizeList.querySelectorAll('.sp-size-chip');
    sizeBtns.forEach((btn) => {
      const sel = btn.dataset.size === settings.wallpaperSize;
      btn.classList.toggle('is-selected', sel);
      btn.setAttribute('aria-checked', sel ? 'true' : 'false');
    });

    // Transparent UI & Glass Effect Controls
    el.sliderConvTransparency.value = settings.conversationTransparency;
    el.valConvTransparency.textContent = `${settings.conversationTransparency}%`;

    el.sliderSidebarTransparency.value = settings.sidebarTransparency;
    el.valSidebarTransparency.textContent = `${settings.sidebarTransparency}%`;

    el.sliderPromptTransparency.value = settings.promptTransparency;
    el.valPromptTransparency.textContent = `${settings.promptTransparency}%`;

    el.toggleGlass.setAttribute('aria-checked', settings.glassEnabled ? 'true' : 'false');
    el.sliderGlassBlur.value = settings.glassBlur;
    el.valGlassBlur.textContent = `${settings.glassBlur} px`;
    el.glassSliderGroup.classList.toggle('is-disabled', !settings.glassEnabled);

    el.toggleTextContrast.setAttribute('aria-checked', settings.textContrastEnabled ? 'true' : 'false');
  }

  async function refreshThumbnailPreview() {
    if (currentThumbUrl) {
      URL.revokeObjectURL(currentThumbUrl);
      currentThumbUrl = null;
    }
    try {
      const record = await GCT.wallpaperStorage.getWallpaperRecord();
      if (record && (record.thumbBlob || record.blob)) {
        currentThumbUrl = URL.createObjectURL(record.thumbBlob || record.blob);
        el.wpThumbImg.src = currentThumbUrl;
      } else {
        el.wpThumbImg.removeAttribute('src');
      }
    } catch (_) {
      el.wpThumbImg.removeAttribute('src');
    }
  }

  async function handleWallpaperFile(file) {
    clearError();
    if (!file) return;

    try {
      const optimized = await GCT.wallpaperStorage.optimizeImageFile(file);
      await GCT.wallpaperStorage.saveWallpaperRecord(optimized);

      const nextRevision = (Number(currentSettings.wallpaperRevision) || 0) + 1;
      await commitSettings({
        wallpaperEnabled: true,
        wallpaperMeta: optimized.meta,
        wallpaperRevision: nextRevision
      });

      await refreshThumbnailPreview();

      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime
          .sendMessage({
            type: GCT.MSG.WALLPAPER_UPDATED,
            revision: nextRevision
          })
          .catch(() => {});
      }
    } catch (err) {
      showError(err && err.message ? err.message : 'Không thể xử lý ảnh này.');
    } finally {
      el.wpFileInput.value = '';
    }
  }

  async function handleDeleteWallpaper() {
    clearError();
    try {
      await GCT.wallpaperStorage.deleteWallpaperRecord();
      if (currentThumbUrl) {
        URL.revokeObjectURL(currentThumbUrl);
        currentThumbUrl = null;
      }
      el.wpThumbImg.removeAttribute('src');

      const nextRevision = (Number(currentSettings.wallpaperRevision) || 0) + 1;
      await commitSettings({
        wallpaperEnabled: false,
        wallpaperMeta: null,
        wallpaperRevision: nextRevision
      });

      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime
          .sendMessage({
            type: GCT.MSG.WALLPAPER_UPDATED,
            revision: nextRevision
          })
          .catch(() => {});
      }
    } catch (err) {
      showError(err && err.message ? err.message : 'Không thể xóa ảnh nền.');
    }
  }

  function wireEvents() {
    el.alertClose.addEventListener('click', clearError);

    const triggerUpload = () => el.wpFileInput.click();
    el.btnUploadIcon.addEventListener('click', triggerUpload);
    el.btnUploadEmpty.addEventListener('click', triggerUpload);
    el.btnChangeWp.addEventListener('click', triggerUpload);
    el.btnDeleteWp.addEventListener('click', handleDeleteWallpaper);

    el.wpFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (file) handleWallpaperFile(file);
    });

    // Drag & Drop support on wallpaper area
    [el.wpEmptyCard, el.wpPreviewCard].forEach((zone) => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        zone.classList.add('is-dragover');
      });
      zone.addEventListener('dragleave', () => {
        zone.classList.remove('is-dragover');
      });
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('is-dragover');
        const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (file) handleWallpaperFile(file);
      });
    });

    // Quick Theme Dialog
    el.btnOpenThemes.addEventListener('click', openThemesModal);
    el.btnCloseThemes.addEventListener('click', closeThemesModal);
    el.btnModalDone.addEventListener('click', closeThemesModal);
    el.btnModalUploadWp.addEventListener('click', () => {
      closeThemesModal();
      triggerUpload();
    });
    el.themeModalBackdrop.addEventListener('click', (e) => {
      if (e.target === el.themeModalBackdrop) closeThemesModal();
    });

    // Mode Segmented Control
    el.segButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        commitSettings({ mode: btn.dataset.mode, systemColorEnabled: false });
      });
    });

    // Custom Color Sync
    el.customColorPicker.addEventListener('input', (e) => {
      commitSettings({ customColor: e.target.value, paletteId: 'custom', systemColorEnabled: false }, { immediate: false });
    });

    el.customHexInput.addEventListener('input', (e) => {
      const parsed = GCT.colorUtils.parseHex(e.target.value);
      if (parsed) {
        commitSettings({ customColor: parsed, paletteId: 'custom', systemColorEnabled: false }, { immediate: false });
      }
    });

    const onRgbInput = () => {
      const r = GCT.colorUtils.clamp(Number(el.customR.value) || 0, 0, 255);
      const g = GCT.colorUtils.clamp(Number(el.customG.value) || 0, 0, 255);
      const b = GCT.colorUtils.clamp(Number(el.customB.value) || 0, 0, 255);
      const hex = GCT.colorUtils.rgbToHex(r, g, b);
      commitSettings({ customColor: hex, paletteId: 'custom', systemColorEnabled: false }, { immediate: false });
    };
    [el.customR, el.customG, el.customB].forEach((inp) => inp.addEventListener('input', onRgbInput));

    // Toggles
    el.toggleSystemColor.addEventListener('click', () => {
      commitSettings({ systemColorEnabled: !currentSettings.systemColorEnabled });
    });

    el.toggleWpEnabled.addEventListener('click', () => {
      if (!currentSettings.wallpaperMeta) return;
      commitSettings({ wallpaperEnabled: !currentSettings.wallpaperEnabled });
    });

    el.toggleGlass.addEventListener('click', () => {
      commitSettings({ glassEnabled: !currentSettings.glassEnabled });
    });

    el.toggleTextContrast.addEventListener('click', () => {
      commitSettings({ textContrastEnabled: !currentSettings.textContrastEnabled });
    });

    // Sliders (live preview + debounced storage save)
    el.sliderWpOpacity.addEventListener('input', (e) => {
      commitSettings({ wallpaperOpacity: Number(e.target.value) }, { immediate: false });
    });
    el.sliderWpBlur.addEventListener('input', (e) => {
      commitSettings({ wallpaperBlur: Number(e.target.value) }, { immediate: false });
    });
    el.sliderWpBrightness.addEventListener('input', (e) => {
      commitSettings({ wallpaperBrightness: Number(e.target.value) }, { immediate: false });
    });
    el.sliderConvTransparency.addEventListener('input', (e) => {
      commitSettings({ conversationTransparency: Number(e.target.value) }, { immediate: false });
    });
    el.sliderSidebarTransparency.addEventListener('input', (e) => {
      commitSettings({ sidebarTransparency: Number(e.target.value) }, { immediate: false });
    });
    el.sliderPromptTransparency.addEventListener('input', (e) => {
      commitSettings({ promptTransparency: Number(e.target.value) }, { immediate: false });
    });
    el.sliderGlassBlur.addEventListener('input', (e) => {
      commitSettings({ glassBlur: Number(e.target.value) }, { immediate: false });
    });

    // Reset UI Appearance only (keeps wallpaper and palette intact)
    el.btnResetUiAppearance.addEventListener('click', () => {
      commitSettings(GCT.DEFAULT_UI_APPEARANCE);
    });

    // Reset Wallpaper adjustments
    el.btnResetWp.addEventListener('click', () => {
      commitSettings(GCT.DEFAULT_WALLPAPER_ADJUSTMENTS);
    });

    // Reset All
    el.btnResetAll.addEventListener('click', async () => {
      clearError();
      try {
        await GCT.wallpaperStorage.deleteWallpaperRecord();
        if (currentThumbUrl) {
          URL.revokeObjectURL(currentThumbUrl);
          currentThumbUrl = null;
        }
        el.wpThumbImg.removeAttribute('src');
        const next = await GCT.settingsStorage.resetSettings(false);
        currentSettings = next;
        renderUI(currentSettings);
        broadcastLivePreview(currentSettings);
        if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
          chrome.runtime.sendMessage({ type: GCT.MSG.WALLPAPER_UPDATED, revision: 0 }).catch(() => {});
        }
      } catch (err) {
        showError(err && err.message ? err.message : 'Không thể khôi phục mặc định.');
      }
    });

    // System OS light/dark listener
    if (typeof window.matchMedia === 'function') {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const onChange = () => renderUI(currentSettings);
      if (typeof mq.addEventListener === 'function') {
        mq.addEventListener('change', onChange);
      } else if (typeof mq.addListener === 'function') {
        mq.addListener(onChange);
      }
    }
  }

  async function init() {
    buildPaletteGrid();
    buildPositionAndSizeControls();
    buildQuickThemesModal();
    wireEvents();

    try {
      currentSettings = await GCT.settingsStorage.getSettings();
      renderUI(currentSettings);
      if (currentSettings.wallpaperMeta) {
        await refreshThumbnailPreview();
      }
    } catch (err) {
      showError('Không thể tải cài đặt đã lưu. Đang dùng cấu hình mặc định.');
      renderUI(currentSettings);
    }
  }

  init();
})();
