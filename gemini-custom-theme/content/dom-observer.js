(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  const SKIP_TAGS = new Set([
    'SCRIPT',
    'STYLE',
    'LINK',
    'META',
    'SVG',
    'PATH',
    'INPUT',
    'TEXTAREA',
    'BUTTON',
    'IMG',
    'CANVAS',
    'VIDEO',
    'IFRAME',
    'PRE',
    'CODE',
    'CODE-BLOCK',
    'TABLE',
    'THEAD',
    'TBODY',
    'TR',
    'TD',
    'TH',
    'BARD-SIDENAV',
    'MAT-SIDENAV',
    'INPUT-AREA-V2',
    'RICH-TEXTAREA',
    'USER-QUERY',
    'MODEL-RESPONSE'
  ]);

  let observer = null;
  let reconcileTimer = null;

  function isProtectedElement(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el.hasAttribute('data-gct-internal')) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;

    const cls = typeof el.className === 'string' ? el.className : '';
    if (
      cls.includes('cdk-overlay') ||
      cls.includes('mat-mdc-menu') ||
      cls.includes('mat-mdc-dialog') ||
      cls.includes('mat-mdc-select') ||
      cls.includes('text-input-field') ||
      cls.includes('user-query-bubble') ||
      cls.includes('code-block') ||
      cls.includes('table-container') ||
      cls.includes('send-button')
    ) {
      return true;
    }

    const role = el.getAttribute('role');
    if (role === 'menu' || role === 'dialog' || role === 'listbox' || role === 'tooltip') {
      return true;
    }
    return false;
  }

  function hasVisibleBackground(style) {
    if (!style) return false;
    const bg = style.backgroundColor;
    const hasBgImg = style.backgroundImage && style.backgroundImage !== 'none';
    if (hasBgImg) return true;
    if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
      return false;
    }
    const rgbaMatch = /^rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)$/i.exec(bg);
    if (rgbaMatch && parseFloat(rgbaMatch[1]) === 0) {
      return false;
    }
    return true;
  }

  /**
   * Walks up from live Gemini conversation anchors so deeper intermediate containers
   * (depth 5..14) that paint opaque backgrounds are cleanly made transparent.
   */
  function walkConversationAncestors() {
    const html = document.documentElement;
    if (!html || html.getAttribute('data-gct-wallpaper') !== 'on') return;
    const body = document.body;
    if (!body) return;

    const anchors = document.querySelectorAll(
      'model-response, user-query, message-content, infinite-scroller, chat-window, input-area-v2'
    );
    const limit = Math.min(anchors.length, 10);
    const visited = new Set();

    for (let i = 0; i < limit; i++) {
      let cur = anchors[i].parentElement;
      let steps = 0;
      while (cur && cur !== body && cur !== html && steps < 14) {
        steps++;
        if (visited.has(cur)) break;
        visited.add(cur);

        if (!isProtectedElement(cur) && !cur.hasAttribute('data-gct-transparent-shell')) {
          try {
            const style = getComputedStyle(cur);
            if (hasVisibleBackground(style)) {
              cur.setAttribute('data-gct-transparent-shell', '1');
            }
          } catch (_) {}
        }
        cur = cur.parentElement;
      }
    }
  }

  /**
   * Scans shallow top-level Gemini shell wrappers (bounded depth <= 4) so that
   * newly introduced outer containers don't paint an opaque background over the wallpaper.
   */
  function scanTopLevelShells() {
    const html = document.documentElement;
    if (!html || html.getAttribute('data-gct-wallpaper') !== 'on') return;
    const body = document.body;
    if (!body) return;

    const queue = [];
    for (let i = 0; i < body.children.length; i++) {
      queue.push({ el: body.children[i], depth: 1 });
    }

    let inspected = 0;
    const MAX_INSPECT = 36;

    while (queue.length > 0 && inspected < MAX_INSPECT) {
      const { el, depth } = queue.shift();
      inspected++;

      if (isProtectedElement(el)) continue;

      if (!el.hasAttribute('data-gct-transparent-shell')) {
        try {
          const rect = el.getBoundingClientRect();
          // Only mark full-viewport or near-full-height structural layout shells
          if (rect.width >= window.innerWidth * 0.6 && rect.height >= window.innerHeight * 0.6) {
            const style = getComputedStyle(el);
            if (hasVisibleBackground(style)) {
              el.setAttribute('data-gct-transparent-shell', '1');
            }
          }
        } catch (_) {}
      }

      if (depth < 4 && el.children) {
        for (let j = 0; j < el.children.length; j++) {
          queue.push({ el: el.children[j], depth: depth + 1 });
        }
      }
    }
  }

  function reconcileDom() {
    reconcileTimer = null;
    try {
      if (GCT.themeEngine) {
        GCT.themeEngine.reapplyAttributesIfNeeded();
      }
      if (GCT.wallpaperEngine) {
        const status = GCT.wallpaperEngine.getStatus();
        if (!status.rootMounted) {
          GCT.wallpaperEngine.ensureWallpaperElements();
        }
      }
      scanTopLevelShells();
      walkConversationAncestors();
    } catch (_) {
      // Never throw into Gemini's page lifecycle
    }
  }

  function scheduleReconcile() {
    if (reconcileTimer !== null) return;
    reconcileTimer = setTimeout(reconcileDom, 16);
  }

  function start() {
    if (observer || typeof MutationObserver === 'undefined') return;
    const target = document.documentElement;
    if (!target) return;

    observer = new MutationObserver((mutations) => {
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'attributes' && m.target === document.documentElement) {
          scheduleReconcile();
          return;
        }
        if (m.type === 'childList' && (m.addedNodes.length > 0 || m.removedNodes.length > 0)) {
          scheduleReconcile();
          return;
        }
      }
    });

    observer.observe(target, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-gct-active', 'data-gct-wallpaper']
    });

    scheduleReconcile();
  }

  function stop() {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
  }

  GCT.domObserver = {
    start,
    stop,
    reconcileNow: reconcileDom
  };
})(globalThis);
