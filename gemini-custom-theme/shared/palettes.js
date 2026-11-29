(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  /**
   * 19 curated presets (16 required + 3 complementary) so that together with
   * the Custom Color tile they form a clean 5x4 (4-column) Material grid.
   */
  const PRESET_DEFS = [
    {
      id: 'blue',
      name: 'Blue',
      viName: 'Xanh dương',
      seedHex: '#1a73e8',
      swatchTop: '#d3e3fd',
      swatchLeft: '#0b57d0',
      swatchRight: '#a8c7fa'
    },
    {
      id: 'slate',
      name: 'Slate',
      viName: 'Xám xanh',
      seedHex: '#5f6368',
      swatchTop: '#e3e5e8',
      swatchLeft: '#444746',
      swatchRight: '#b8bcc2'
    },
    {
      id: 'periwinkle',
      name: 'Periwinkle',
      viName: 'Xanh dừa cạn',
      seedHex: '#4f73b8',
      swatchTop: '#d6e3ff',
      swatchLeft: '#305496',
      swatchRight: '#9cbcf5'
    },
    {
      id: 'lavender-blue',
      name: 'Lavender Blue',
      viName: 'Oải hương xanh',
      seedHex: '#5c6b8f',
      swatchTop: '#dce2f5',
      swatchLeft: '#435170',
      swatchRight: '#aeb8d4'
    },
    {
      id: 'mint',
      name: 'Mint',
      viName: 'Bạc hà',
      seedHex: '#2f8f83',
      swatchTop: '#d1ede8',
      swatchLeft: '#355f5b',
      swatchRight: '#98c2bc'
    },
    {
      id: 'teal',
      name: 'Teal',
      viName: 'Xanh ngọc',
      seedHex: '#00897b',
      swatchTop: '#a8f0e6',
      swatchLeft: '#00675b',
      swatchRight: '#62cfc2'
    },
    {
      id: 'sage',
      name: 'Sage',
      viName: 'Xanh xô thơm',
      seedHex: '#5b8a42',
      swatchTop: '#c4e8b4',
      swatchLeft: '#376124',
      swatchRight: '#90c27a'
    },
    {
      id: 'green',
      name: 'Green',
      viName: 'Xanh lá',
      seedHex: '#4a7c59',
      swatchTop: '#d4e2cc',
      swatchLeft: '#465d41',
      swatchRight: '#a6ba9f'
    },
    {
      id: 'yellow',
      name: 'Yellow',
      viName: 'Vàng nắng',
      seedHex: '#b69214',
      swatchTop: '#f5e27a',
      swatchLeft: '#6a5300',
      swatchRight: '#d6bc4d'
    },
    {
      id: 'amber',
      name: 'Amber',
      viName: 'Hổ phách',
      seedHex: '#c97828',
      swatchTop: '#fbd7b8',
      swatchLeft: '#874300',
      swatchRight: '#f5a96b'
    },
    {
      id: 'peach',
      name: 'Peach',
      viName: 'Đào nhạt',
      seedHex: '#a37054',
      swatchTop: '#f2dacb',
      swatchLeft: '#63493a',
      swatchRight: '#cfb1a0'
    },
    {
      id: 'coral',
      name: 'Coral',
      viName: 'San hô',
      seedHex: '#d45d79',
      swatchTop: '#fdd7df',
      swatchLeft: '#8f394e',
      swatchRight: '#f49bad'
    },
    {
      id: 'rose',
      name: 'Rose',
      viName: 'Hồng phấn',
      seedHex: '#a9626b',
      swatchTop: '#f4d9dd',
      swatchLeft: '#6d4b50',
      swatchRight: '#d3afb4'
    },
    {
      id: 'pink',
      name: 'Pink',
      viName: 'Hồng tươi',
      seedHex: '#b84da0',
      swatchTop: '#fcd9f5',
      swatchLeft: '#823872',
      swatchRight: '#ef9ce0'
    },
    {
      id: 'purple',
      name: 'Purple',
      viName: 'Tím Huế',
      seedHex: '#7d56c2',
      swatchTop: '#eadcff',
      swatchLeft: '#5f3b99',
      swatchRight: '#c9a9f9'
    },
    {
      id: 'violet',
      name: 'Violet',
      viName: 'Tím thanh',
      seedHex: '#6247aa',
      swatchTop: '#e3d7ff',
      swatchLeft: '#483087',
      swatchRight: '#b69df8'
    },
    {
      id: 'ocean',
      name: 'Ocean',
      viName: 'Đại dương',
      seedHex: '#0284c7',
      swatchTop: '#cfeefc',
      swatchLeft: '#075985',
      swatchRight: '#7dd3fc'
    },
    {
      id: 'mocha',
      name: 'Mocha',
      viName: 'Cà phê sữa',
      seedHex: '#8b5e3c',
      swatchTop: '#efe0d4',
      swatchLeft: '#5c3c24',
      swatchRight: '#cbb09c'
    },
    {
      id: 'graphite',
      name: 'Graphite',
      viName: 'Than chì',
      seedHex: '#3f4956',
      swatchTop: '#dce2ea',
      swatchLeft: '#262d36',
      swatchRight: '#9aa5b4'
    }
  ];

  const PRESET_MAP = Object.create(null);
  PRESET_DEFS.forEach((p) => {
    PRESET_MAP[p.id] = p;
  });

  function clamp(num, min, max) {
    return Math.min(max, Math.max(min, num));
  }

  function parseHex(input) {
    if (typeof input !== 'string') return null;
    let hex = input.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(hex)) {
      hex = hex
        .split('')
        .map((c) => c + c)
        .join('');
    }
    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return null;
    return '#' + hex.toLowerCase();
  }

  function hexToRgb(hex) {
    const clean = parseHex(hex) || '#1a73e8';
    return {
      r: parseInt(clean.slice(1, 3), 16),
      g: parseInt(clean.slice(3, 5), 16),
      b: parseInt(clean.slice(5, 7), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function rgbToHsl(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case rn:
          h = (gn - bn) / d + (gn < bn ? 6 : 0);
          break;
        case gn:
          h = (bn - rn) / d + 2;
          break;
        default:
          h = (rn - gn) / d + 4;
          break;
      }
      h /= 6;
    }
    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100)
    };
  }

  function hslToRgb(h, s, l) {
    const hn = (((h % 360) + 360) % 360) / 360;
    const sn = clamp(s, 0, 100) / 100;
    const ln = clamp(l, 0, 100) / 100;

    if (sn === 0) {
      const v = Math.round(ln * 255);
      return { r: v, g: v, b: v };
    }

    const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
    const p = 2 * ln - q;
    const hue2rgb = (t) => {
      let tn = t;
      if (tn < 0) tn += 1;
      if (tn > 1) tn -= 1;
      if (tn < 1 / 6) return p + (q - p) * 6 * tn;
      if (tn < 1 / 2) return q;
      if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
      return p;
    };

    return {
      r: Math.round(hue2rgb(hn + 1 / 3) * 255),
      g: Math.round(hue2rgb(hn) * 255),
      b: Math.round(hue2rgb(hn - 1 / 3) * 255)
    };
  }

  function hslToHex(h, s, l) {
    const { r, g, b } = hslToRgb(h, s, l);
    return rgbToHex(r, g, b);
  }

  function getRelativeLuminance(hex) {
    const { r, g, b } = hexToRgb(hex);
    const linearize = (v) => {
      const srgb = v / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
  }

  function getContrastRatio(hexA, hexB) {
    const lumA = getRelativeLuminance(hexA);
    const lumB = getRelativeLuminance(hexB);
    const lighter = Math.max(lumA, lumB);
    const darker = Math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  function pickReadableText(bgHex, darkInk = '#11161f', lightInk = '#f8fafc') {
    const cDark = getContrastRatio(bgHex, darkInk);
    const cLight = getContrastRatio(bgHex, lightInk);
    return cDark >= cLight ? darkInk : lightInk;
  }

  function ensureContrast(fgHex, bgHex, minRatio, isDarkBg) {
    const rgb = hexToRgb(fgHex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    let best = fgHex;
    if (getContrastRatio(best, bgHex) >= minRatio) return best;

    for (let step = 2; step <= 60; step += 2) {
      const nextL = isDarkBg ? clamp(hsl.l + step, 10, 96) : clamp(hsl.l - step, 8, 92);
      const candidate = hslToHex(hsl.h, clamp(hsl.s, 0, 82), nextL);
      best = candidate;
      if (getContrastRatio(candidate, bgHex) >= minRatio) {
        return candidate;
      }
    }
    return isDarkBg ? '#f1f5f9' : '#111827';
  }

  function toRgbTriplet(hex) {
    const { r, g, b } = hexToRgb(hex);
    return `${r}, ${g}, ${b}`;
  }

  /**
   * Generates a complete semantic palette with restrained saturation for backgrounds
   * and WCAG-verified contrast for text and primary buttons in both Light and Dark modes.
   */
  function generateSemanticPalette(seedHex, effectiveMode, presetSwatches) {
    const validSeed = parseHex(seedHex) || '#1a73e8';
    const seedRgb = hexToRgb(validSeed);
    const seedHsl = rgbToHsl(seedRgb.r, seedRgb.g, seedRgb.b);
    const isDark = effectiveMode === 'dark';

    const h = seedHsl.h;
    const isNeutral = seedHsl.s < 12;
    const bgSat = isNeutral ? clamp(seedHsl.s, 0, 8) : clamp(Math.round(seedHsl.s * 0.42), 10, 32);
    const accentSat = isNeutral ? clamp(seedHsl.s, 4, 18) : clamp(seedHsl.s, 36, 78);

    if (!isDark) {
      const bg = hslToHex(h, bgSat, 97);
      const surface = hslToHex(h, clamp(bgSat + 4, 6, 36), 94);
      const surfaceElevated = '#ffffff';
      const surfaceContainer = hslToHex(h, clamp(bgSat + 6, 8, 40), 91);

      const rawPrimary = hslToHex(h, accentSat, clamp(seedHsl.l, 32, 46));
      const primary = ensureContrast(rawPrimary, bg, 4.5, false);
      const primaryRgb = hexToRgb(primary);
      const primaryHsl = rgbToHsl(primaryRgb.r, primaryRgb.g, primaryRgb.b);
      const primaryHover = hslToHex(primaryHsl.h, primaryHsl.s, clamp(primaryHsl.l - 7, 16, 42));

      const primaryContainer = hslToHex(h, clamp(accentSat, 18, 72), 90);
      const onPrimaryContainer = ensureContrast(
        hslToHex(h, clamp(accentSat, 18, 72), 24),
        primaryContainer,
        7.0,
        false
      );
      const secondary = ensureContrast(
        hslToHex((h + 24) % 360, clamp(Math.round(accentSat * 0.72), 10, 60), 42),
        bg,
        4.5,
        false
      );

      const textPrimary = ensureContrast(hslToHex(h, clamp(bgSat, 4, 18), 13), surface, 10.0, false);
      const textSecondary = ensureContrast(hslToHex(h, clamp(bgSat, 4, 16), 34), surface, 4.6, false);
      const border = hslToHex(h, clamp(bgSat, 6, 26), 83);
      const borderStrong = hslToHex(h, clamp(bgSat, 8, 30), 71);
      const inputBg = hslToHex(h, clamp(bgSat - 2, 4, 24), 99);
      const userMsgBg = hslToHex(h, clamp(Math.round(accentSat * 0.55), 10, 56), 91);
      const modelMsgBg = hslToHex(h, clamp(bgSat, 4, 26), 98);
      const btnBg = primary;
      const btnText = pickReadableText(btnBg);
      const codeBg = 'rgba(242, 245, 250, 0.92)';
      const codeHeaderBg = 'rgba(228, 234, 243, 0.95)';
      const codeText = '#161d29';
      const inlineCodeBg = 'rgba(15, 23, 42, 0.08)';

      return {
        mode: 'light',
        seedHex: validSeed,
        bg,
        surface,
        surfaceElevated,
        surfaceContainer,
        primary,
        primaryHover,
        primaryContainer,
        onPrimaryContainer,
        secondary,
        textPrimary,
        textSecondary,
        border,
        borderStrong,
        inputBg,
        userMsgBg,
        modelMsgBg,
        btnBg,
        btnText,
        codeBg,
        codeHeaderBg,
        codeText,
        inlineCodeBg,
        wpScrim:
          'linear-gradient(180deg, rgba(255, 255, 255, 0.06) 0%, rgba(255, 255, 255, 0.14) 60%, rgba(255, 255, 255, 0.22) 100%)',
        textShadow: '0 1px 2px rgba(255, 255, 255, 0.82), 0 0 8px rgba(255, 255, 255, 0.45)',
        primaryRgb: toRgbTriplet(primary),
        borderRgb: toRgbTriplet(borderStrong),
        userMsgRgb: toRgbTriplet(userMsgBg),
        popupRgb: '255, 255, 255',
        glassSurfaceRgb: toRgbTriplet(surfaceElevated),
        glassInputRgb: toRgbTriplet(inputBg),
        glassSidebarRgb: toRgbTriplet(surface),
        swatchTop: (presetSwatches && presetSwatches.swatchTop) || hslToHex(h, clamp(accentSat, 20, 82), 88),
        swatchLeft: (presetSwatches && presetSwatches.swatchLeft) || hslToHex(h, clamp(accentSat, 20, 78), 38),
        swatchRight: (presetSwatches && presetSwatches.swatchRight) || hslToHex(h, clamp(accentSat, 20, 78), 72)
      };
    }

    // Dark Mode — calm, high-legibility dark surfaces with muted tint
    const bg = hslToHex(h, clamp(bgSat, 6, 24), 9);
    const surface = hslToHex(h, clamp(bgSat + 2, 6, 26), 13);
    const surfaceElevated = hslToHex(h, clamp(bgSat + 4, 8, 28), 18);
    const surfaceContainer = hslToHex(h, clamp(bgSat + 4, 8, 28), 16);

    const rawPrimary = hslToHex(h, clamp(accentSat, 18, 76), 69);
    const primary = ensureContrast(rawPrimary, surface, 4.5, true);
    const primaryRgb = hexToRgb(primary);
    const primaryHsl = rgbToHsl(primaryRgb.r, primaryRgb.g, primaryRgb.b);
    const primaryHover = hslToHex(primaryHsl.h, primaryHsl.s, clamp(primaryHsl.l + 7, 55, 86));

    const primaryContainer = hslToHex(h, clamp(Math.round(accentSat * 0.65), 14, 52), 25);
    const onPrimaryContainer = ensureContrast(
      hslToHex(h, clamp(accentSat, 16, 70), 88),
      primaryContainer,
      7.0,
      true
    );
    const secondary = ensureContrast(
      hslToHex((h + 24) % 360, clamp(Math.round(accentSat * 0.7), 12, 62), 70),
      surface,
      4.5,
      true
    );

    const textPrimary = ensureContrast(hslToHex(h, clamp(bgSat, 4, 18), 92), surfaceElevated, 10.0, true);
    const textSecondary = ensureContrast(hslToHex(h, clamp(bgSat, 4, 18), 72), surfaceElevated, 4.6, true);
    const border = hslToHex(h, clamp(bgSat, 6, 24), 24);
    const borderStrong = hslToHex(h, clamp(bgSat, 8, 28), 35);
    const inputBg = hslToHex(h, clamp(bgSat + 3, 6, 26), 15);
    const userMsgBg = hslToHex(h, clamp(Math.round(accentSat * 0.45), 10, 44), 22);
    const modelMsgBg = hslToHex(h, clamp(bgSat + 2, 6, 24), 13);
    const btnBg = primary;
    const btnText = pickReadableText(btnBg);
    const codeBg = 'rgba(15, 20, 30, 0.88)';
    const codeHeaderBg = 'rgba(25, 32, 46, 0.94)';
    const codeText = '#e2e8f0';
    const inlineCodeBg = 'rgba(248, 250, 252, 0.12)';

    return {
      mode: 'dark',
      seedHex: validSeed,
      bg,
      surface,
      surfaceElevated,
      surfaceContainer,
      primary,
      primaryHover,
      primaryContainer,
      onPrimaryContainer,
      secondary,
      textPrimary,
      textSecondary,
      border,
      borderStrong,
      inputBg,
      userMsgBg,
      modelMsgBg,
      btnBg,
      btnText,
      codeBg,
      codeHeaderBg,
      codeText,
      inlineCodeBg,
      wpScrim:
        'linear-gradient(180deg, rgba(8, 11, 18, 0.14) 0%, rgba(8, 11, 18, 0.26) 60%, rgba(8, 11, 18, 0.38) 100%)',
      textShadow: '0 1px 3px rgba(0, 0, 0, 0.85), 0 0 10px rgba(0, 0, 0, 0.52)',
      primaryRgb: toRgbTriplet(primary),
      borderRgb: toRgbTriplet(borderStrong),
      userMsgRgb: toRgbTriplet(userMsgBg),
      popupRgb: '20, 25, 36',
      glassSurfaceRgb: toRgbTriplet(surface),
      glassInputRgb: toRgbTriplet(inputBg),
      glassSidebarRgb: toRgbTriplet(bg),
      swatchTop: (presetSwatches && presetSwatches.swatchTop) || hslToHex(h, clamp(accentSat, 20, 82), 88),
      swatchLeft: (presetSwatches && presetSwatches.swatchLeft) || hslToHex(h, clamp(accentSat, 20, 78), 38),
      swatchRight: (presetSwatches && presetSwatches.swatchRight) || hslToHex(h, clamp(accentSat, 20, 78), 72)
    };
  }

  function resolvePalette(settings, effectiveMode, systemAccentHex) {
    const safeSettings = settings || GCT.DEFAULT_SETTINGS;

    if (safeSettings.systemColorEnabled) {
      if (systemAccentHex && parseHex(systemAccentHex)) {
        const palette = generateSemanticPalette(systemAccentHex, effectiveMode, null);
        return {
          palette,
          source: 'system-accent',
          label: 'Màu nhấn thiết bị'
        };
      }
      const fallbackPreset = PRESET_MAP.blue;
      return {
        palette: generateSemanticPalette(fallbackPreset.seedHex, effectiveMode, fallbackPreset),
        source: 'system-fallback',
        label: `${fallbackPreset.name} (mặc định theo thiết bị)`
      };
    }

    if (safeSettings.paletteId === 'custom') {
      const hex = parseHex(safeSettings.customColor) || '#1a73e8';
      return {
        palette: generateSemanticPalette(hex, effectiveMode, null),
        source: 'custom',
        label: `Tùy chỉnh (${hex.toUpperCase()})`
      };
    }

    const preset = PRESET_MAP[safeSettings.paletteId] || PRESET_MAP.blue;
    return {
      palette: generateSemanticPalette(preset.seedHex, effectiveMode, preset),
      source: 'preset',
      label: preset.name,
      preset
    };
  }

  GCT.PALETTES = PRESET_DEFS;
  GCT.PALETTE_MAP = PRESET_MAP;
  GCT.colorUtils = {
    clamp,
    parseHex,
    hexToRgb,
    rgbToHex,
    rgbToHsl,
    hslToRgb,
    hslToHex,
    getRelativeLuminance,
    getContrastRatio,
    pickReadableText
  };
  GCT.generateSemanticPalette = generateSemanticPalette;
  GCT.resolvePalette = resolvePalette;
})(globalThis);
