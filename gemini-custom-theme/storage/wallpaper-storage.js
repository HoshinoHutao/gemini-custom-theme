(function (root) {
  'use strict';

  const GCT = (root.GCT = root.GCT || {});

  function openDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('Trình duyệt không hỗ trợ IndexedDB.'));
        return;
      }
      const req = indexedDB.open(GCT.DB_NAME, GCT.DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(GCT.DB_STORE)) {
          db.createObjectStore(GCT.DB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('Không thể mở kho lưu trữ ảnh.'));
    });
  }

  async function saveWallpaperRecord(payload) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(GCT.DB_STORE, 'readwrite');
      const store = tx.objectStore(GCT.DB_STORE);
      const record = {
        id: GCT.WALLPAPER_KEY,
        blob: payload.blob,
        thumbBlob: payload.thumbBlob || null,
        meta: payload.meta
      };
      const req = store.put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error || new Error('Không thể lưu ảnh nền vào IndexedDB.'));
      tx.oncomplete = () => db.close();
      tx.onerror = () => {
        db.close();
      };
    });
  }

  async function getWallpaperRecord() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(GCT.DB_STORE, 'readonly');
      const store = tx.objectStore(GCT.DB_STORE);
      const req = store.get(GCT.WALLPAPER_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error || new Error('Không thể đọc ảnh nền từ IndexedDB.'));
      tx.oncomplete = () => db.close();
    });
  }

  async function deleteWallpaperRecord() {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(GCT.DB_STORE, 'readwrite');
      const store = tx.objectStore(GCT.DB_STORE);
      const req = store.delete(GCT.WALLPAPER_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error || new Error('Không thể xóa ảnh nền khỏi IndexedDB.'));
      tx.oncomplete = () => db.close();
    });
  }

  async function hasWallpaper() {
    const rec = await getWallpaperRecord();
    return Boolean(rec && rec.blob);
  }

  function validateImageFile(file) {
    if (!file) {
      return { valid: false, error: 'Chưa chọn tệp ảnh nào.' };
    }
    const name = (file.name || '').toLowerCase();
    const type = (file.type || '').toLowerCase();
    const extAllowed = GCT.ALLOWED_IMAGE_EXTENSIONS.some((ext) => name.endsWith(ext));
    const typeAllowed = GCT.ALLOWED_IMAGE_TYPES.includes(type);

    if (!typeAllowed && !(type === '' && extAllowed)) {
      return {
        valid: false,
        error: 'Định dạng ảnh không được hỗ trợ. Vui lòng chọn ảnh PNG, JPG/JPEG hoặc WebP.'
      };
    }
    if (type && !typeAllowed) {
      return {
        valid: false,
        error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ PNG, JPG/JPEG hoặc WebP.'
      };
    }
    if (!file.size || file.size <= 0) {
      return { valid: false, error: 'Tệp ảnh bị rỗng hoặc hỏng.' };
    }
    if (file.size > GCT.MAX_IMAGE_FILE_BYTES) {
      return {
        valid: false,
        error: 'Ảnh vượt quá 25 MB. Vui lòng chọn ảnh nhỏ hơn để tránh tốn bộ nhớ.'
      };
    }
    return { valid: true };
  }

  function canvasToBlob(canvas, type, quality) {
    return new Promise((resolve) => {
      let settled = false;
      const fallback = () => {
        if (settled) return;
        settled = true;
        try {
          const dataUrl = canvas.toDataURL(type, quality);
          const commaIdx = dataUrl.indexOf(',');
          if (commaIdx > 0) {
            const header = dataUrl.slice(0, commaIdx);
            const mimeMatch = /^data:([^;]+)/.exec(header);
            const actualType = mimeMatch ? mimeMatch[1] : type;
            resolve(base64ToBlob(dataUrl.slice(commaIdx + 1), actualType));
            return;
          }
        } catch (_) {}
        resolve(null);
      };

      const timer = setTimeout(fallback, 1200);
      try {
        canvas.toBlob(
          (blob) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (blob) {
              resolve(blob);
            } else {
              // Retry synchronously via toDataURL if toBlob returned null
              settled = false;
              fallback();
            }
          },
          type,
          quality
        );
      } catch (_) {
        clearTimeout(timer);
        fallback();
      }
    });
  }

  async function decodeImageSource(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await Promise.race([
          createImageBitmap(file),
          new Promise((_, reject) => setTimeout(() => reject(new Error('bitmap timeout')), 1200))
        ]);
        return {
          width: bitmap.width,
          height: bitmap.height,
          drawTo: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
          cleanup: () => bitmap.close()
        };
      } catch (_) {
        // Fall through to HTMLImageElement decoding
      }
    }

    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve({
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          drawTo: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
          cleanup: () => URL.revokeObjectURL(url)
        });
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Không thể đọc dữ liệu ảnh. Tệp có thể bị hỏng hoặc sai định dạng.'));
      };
      img.src = url;
    });
  }

  /**
   * Validates, decodes, downscales oversized wallpapers (>2560px), and generates
   * a lightweight thumbnail for instant Side Panel preview.
   */
  async function optimizeImageFile(file) {
    const check = validateImageFile(file);
    if (!check.valid) {
      throw new Error(check.error);
    }

    const decoded = await decodeImageSource(file);
    try {
      const origW = decoded.width;
      const origH = decoded.height;
      if (!origW || !origH) {
        throw new Error('Không xác định được kích thước ảnh.');
      }

      const maxDim = GCT.MAX_IMAGE_DIMENSION;
      const scale = Math.min(1, maxDim / Math.max(origW, origH));
      const targetW = Math.max(1, Math.round(origW * scale));
      const targetH = Math.max(1, Math.round(origH * scale));

      let finalBlob = file;
      let finalType = file.type || 'image/png';
      const needsResize = scale < 1 || file.size > 3.5 * 1024 * 1024;

      if (needsResize && typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d', { alpha: true });
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          decoded.drawTo(ctx, targetW, targetH);

          let encoded = await canvasToBlob(canvas, 'image/webp', 0.88);
          if (!encoded || encoded.type !== 'image/webp') {
            const fallbackType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
            encoded = await canvasToBlob(canvas, fallbackType, 0.88);
          }
          if (encoded && (scale < 1 || encoded.size < file.size)) {
            finalBlob = encoded;
            finalType = encoded.type;
          }
        }
      }

      // Generate compact 320px thumbnail for the Side Panel preview card
      let thumbBlob = null;
      if (typeof document !== 'undefined') {
        const thumbScale = Math.min(1, GCT.THUMB_MAX_DIMENSION / Math.max(origW, origH));
        const tw = Math.max(1, Math.round(origW * thumbScale));
        const th = Math.max(1, Math.round(origH * thumbScale));
        const thumbCanvas = document.createElement('canvas');
        thumbCanvas.width = tw;
        thumbCanvas.height = th;
        const tctx = thumbCanvas.getContext('2d', { alpha: true });
        if (tctx) {
          tctx.imageSmoothingEnabled = true;
          tctx.imageSmoothingQuality = 'medium';
          decoded.drawTo(tctx, tw, th);
          thumbBlob =
            (await canvasToBlob(thumbCanvas, 'image/webp', 0.82)) ||
            (await canvasToBlob(thumbCanvas, 'image/jpeg', 0.82));
        }
      }

      return {
        blob: finalBlob,
        thumbBlob: thumbBlob || finalBlob,
        meta: {
          name: file.name || 'wallpaper',
          type: finalType,
          size: finalBlob.size,
          originalSize: file.size,
          width: targetW,
          height: targetH,
          updatedAt: Date.now()
        }
      };
    } finally {
      if (decoded && typeof decoded.cleanup === 'function') {
        decoded.cleanup();
      }
    }
  }

  /**
   * Chunked ArrayBuffer -> Base64 encoder safe in MV3 Service Workers (no FileReader needed).
   */
  async function blobToBase64(blob) {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const chunkSize = 0x8000;
    const chunks = [];
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      chunks.push(String.fromCharCode.apply(null, slice));
    }
    return btoa(chunks.join(''));
  }

  /**
   * Base64 -> Blob decoder without fetch(), avoiding page connect-src CSP issues.
   */
  function base64ToBlob(base64, mimeType) {
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new Blob([bytes], { type: mimeType || 'image/webp' });
  }

  GCT.wallpaperStorage = {
    openDb,
    saveWallpaperRecord,
    getWallpaperRecord,
    deleteWallpaperRecord,
    hasWallpaper,
    validateImageFile,
    optimizeImageFile,
    blobToBase64,
    base64ToBlob
  };
})(globalThis);
