/**
 * PixelImage (.pxi) Studio - Smart Image & Canvas Resizer
 * @file resize-tool.js
 * @author BjornEriksson (https://github.com)
 * @version 0.1.0-beta
 */
const ResizeTool = {
  aspectRatio: 1,

  resample(srcPixels, srcW, srcH, dstW, dstH, method, paletteMode) {
    if (srcW === dstW && srcH === dstH) {
      return new Uint32Array(srcPixels);
    }

    if (method === 'smooth') {
      return this.resampleSmooth(srcPixels, srcW, srcH, dstW, dstH, paletteMode);
    }
    if (method === 'majority') {
      return this.resampleMajority(srcPixels, srcW, srcH, dstW, dstH);
    }
    return this.resampleNearest(srcPixels, srcW, srcH, dstW, dstH);
  },

  resampleNearest(src, srcW, srcH, dstW, dstH) {
    const out = new Uint32Array(dstW * dstH);
    for (let y = 0; y < dstH; y++) {
      const sy = Math.min(srcH - 1, Math.floor(((y + 0.5) * srcH) / dstH));
      for (let x = 0; x < dstW; x++) {
        const sx = Math.min(srcW - 1, Math.floor(((x + 0.5) * srcW) / dstW));
        out[y * dstW + x] = src[sy * srcW + sx];
      }
    }
    return out;
  },

  resampleSmooth(src, srcW, srcH, dstW, dstH, paletteMode) {
    const out = new Uint32Array(dstW * dstH);
    const scaleX = srcW / dstW;
    const scaleY = srcH / dstH;

    for (let y = 0; y < dstH; y++) {
      for (let x = 0; x < dstW; x++) {
        // Area averaging when downscaling, bilinear interpolation when upscaling
        if (scaleX > 1 || scaleY > 1) {
          const x0 = Math.floor(x * scaleX);
          const x1 = Math.min(srcW, Math.max(x0 + 1, Math.ceil((x + 1) * scaleX)));
          const y0 = Math.floor(y * scaleY);
          const y1 = Math.min(srcH, Math.max(y0 + 1, Math.ceil((y + 1) * scaleY)));

          let rSum = 0, gSum = 0, bSum = 0, count = 0;
          for (let sy = y0; sy < y1; sy++) {
            for (let sx = x0; sx < x1; sx++) {
              const c = src[sy * srcW + sx];
              rSum += (c >> 16) & 0xFF;
              gSum += (c >> 8) & 0xFF;
              bSum += c & 0xFF;
              count++;
            }
          }
          const rgb = ColorEngine.pack24(Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count));
          out[y * dstW + x] = ColorEngine.quantize24(rgb, paletteMode);
        } else {
          const gx = Math.max(0, Math.min(srcW - 1, (x + 0.5) * scaleX - 0.5));
          const gy = Math.max(0, Math.min(srcH - 1, (y + 0.5) * scaleY - 0.5));
          const x0 = Math.floor(gx), x1 = Math.min(srcW - 1, x0 + 1);
          const y0 = Math.floor(gy), y1 = Math.min(srcH - 1, y0 + 1);
          const tx = gx - x0, ty = gy - y0;

          const c00 = src[y0 * srcW + x0], c10 = src[y0 * srcW + x1];
          const c01 = src[y1 * srcW + x0], c11 = src[y1 * srcW + x1];

          const mix = (shift) => {
            const top = ((c00 >> shift) & 0xFF) * (1 - tx) + ((c10 >> shift) & 0xFF) * tx;
            const bot = ((c01 >> shift) & 0xFF) * (1 - tx) + ((c11 >> shift) & 0xFF) * tx;
            return Math.round(top * (1 - ty) + bot * ty);
          };

          const rgb = ColorEngine.pack24(mix(16), mix(8), mix(0));
          out[y * dstW + x] = ColorEngine.quantize24(rgb, paletteMode);
        }
      }
    }
    return out;
  },
  resampleMajority(src, srcW, srcH, dstW, dstH) {
    const out = new Uint32Array(dstW * dstH);
    const scaleX = srcW / dstW;
    const scaleY = srcH / dstH;

    for (let y = 0; y < dstH; y++) {
      for (let x = 0; x < dstW; x++) {
        // When downscaling: pick most frequent color in source block
        if (scaleX > 1 || scaleY > 1) {
          const x0 = Math.floor(x * scaleX);
          const x1 = Math.min(srcW, Math.max(x0 + 1, Math.ceil((x + 1) * scaleX)));
          const y0 = Math.floor(y * scaleY);
          const y1 = Math.min(srcH, Math.max(y0 + 1, Math.ceil((y + 1) * scaleY)));

          const counts = new Map();
          let bestCol = src[y0 * srcW + x0];
          let bestCount = 0;
          for (let sy = y0; sy < y1; sy++) {
            for (let sx = x0; sx < x1; sx++) {
              const c = src[sy * srcW + sx];
              const next = (counts.get(c) || 0) + 1;
              counts.set(c, next);
              if (next > bestCount) {
                bestCount = next;
                bestCol = c;
              }
            }
          }
          out[y * dstW + x] = bestCol;
        } else {
          // When upscaling: weighted vote among 3x3 neighborhood (smooths diagonal pixel edges)
          const gx = (x + 0.5) * scaleX - 0.5;
          const gy = (y + 0.5) * scaleY - 0.5;
          const cx = Math.max(0, Math.min(srcW - 1, Math.round(gx)));
          const cy = Math.max(0, Math.min(srcH - 1, Math.round(gy)));

          const weights = new Map();
          let bestCol = src[cy * srcW + cx];
          let bestW = -1;

          for (let dy = -1; dy <= 1; dy++) {
            const ny = cy + dy;
            if (ny < 0 || ny >= srcH) continue;
            for (let dx = -1; dx <= 1; dx++) {
              const nx = cx + dx;
              if (nx < 0 || nx >= srcW) continue;
              const dist = Math.hypot(nx - gx, ny - gy);
              const w = Math.max(0.05, 1.5 - dist);
              const col = src[ny * srcW + nx];
              const total = (weights.get(col) || 0) + w;
              weights.set(col, total);
              if (total > bestW) {
                bestW = total;
                bestCol = col;
              }
            }
          }
          out[y * dstW + x] = bestCol;
        }
      }
    }
    return out;
  },

  initUI(app) {
    const modal = document.getElementById('resize-image-modal');
    const openBtn = document.getElementById('menu-resize');
    if (!modal || !openBtn) return;

    const presetSel = document.getElementById('resize-preset-select');
    const wInp = document.getElementById('resize-width');
    const hInp = document.getElementById('resize-height');
    const lockChk = document.getElementById('resize-lock-aspect');
    const sInp = document.getElementById('resize-scale');
    const methodSel = document.getElementById('resize-method');
    const previewLbl = document.getElementById('resize-visible-size');
    const maxGrid = (typeof StudioConfig !== 'undefined') ? StudioConfig.LIMITS.MAX_GRID : 65535;

    // Populate preset dropdown once from StudioConfig.PRESETS
    if (presetSel && typeof StudioConfig !== 'undefined' && presetSel.options.length <= 1) {
      Object.entries(StudioConfig.PRESETS).forEach(([key, p]) => {
        const opt = document.createElement('option');
        opt.value = key;
        opt.textContent = p.label;
        presetSel.appendChild(opt);
      });
    }

    const updatePreview = () => {
      const w = Math.max(1, Math.min(maxGrid, Math.round(Number(wInp.value)) || 1));
      const h = Math.max(1, Math.min(maxGrid, Math.round(Number(hInp.value)) || 1));
      const s = Math.max(1, Math.min(16, Math.round(Number(sInp.value)) || 1));
      const t = (app.rasterStyle !== 0) ? Math.min(s, app.rasterThickness) : 0;
      const gapX = (app.rasterStyle === 1 || app.rasterStyle === 3) ? t : 0;
      const gapY = (app.rasterStyle === 1 || app.rasterStyle === 2) ? t : 0;
      const visW = (w * s) + ((w - 1) * gapX);
      const visH = (h * s) + ((h - 1) * gapY);
      previewLbl.textContent = `New image size: ${visW} × ${visH} px`;
    };

    if (presetSel) {
      presetSel.onchange = () => {
        const preset = StudioConfig.PRESETS[presetSel.value];
        if (!preset) return;
        wInp.value = preset.gridWidth;
        hInp.value = preset.gridHeight;
        sInp.value = preset.pixelScale;
        this.aspectRatio = preset.gridWidth / Math.max(1, preset.gridHeight);
        updatePreview();
      };
    }

    wInp.oninput = () => {
      if (presetSel) presetSel.value = '';
      const w = Math.max(1, Math.min(maxGrid, Math.round(Number(wInp.value)) || 1));
      if (lockChk && lockChk.checked) {
        hInp.value = String(Math.max(1, Math.min(maxGrid, Math.round(w / this.aspectRatio))));
      }
      updatePreview();
    };

    hInp.oninput = () => {
      if (presetSel) presetSel.value = '';
      const h = Math.max(1, Math.min(maxGrid, Math.round(Number(hInp.value)) || 1));
      if (lockChk && lockChk.checked) {
        wInp.value = String(Math.max(1, Math.min(maxGrid, Math.round(h * this.aspectRatio))));
      }
      updatePreview();
    };

    sInp.oninput = () => {
      if (presetSel) presetSel.value = '';
      updatePreview();
    };

    if (lockChk) {
      lockChk.onchange = () => {
        if (lockChk.checked) {
          const w = Math.max(1, Number(wInp.value) || 1);
          const h = Math.max(1, Number(hInp.value) || 1);
          this.aspectRatio = w / h;
        }
      };
    }

    openBtn.onclick = () => {
      if (typeof SelectionTool !== 'undefined') SelectionTool.commit(app);
      if (presetSel) presetSel.value = '';
      wInp.value = app.gridWidth;
      hInp.value = app.gridHeight;
      sInp.value = app.pixelScale;
      this.aspectRatio = app.gridWidth / Math.max(1, app.gridHeight);
      updatePreview();
      modal.classList.remove('hidden');
    };

    document.getElementById('resize-cancel-btn').onclick = () => modal.classList.add('hidden');

    document.getElementById('resize-apply-btn').onclick = () => {
      const dstW = Math.max(1, Math.min(maxGrid, Math.round(Number(wInp.value)) || app.gridWidth));
      const dstH = Math.max(1, Math.min(maxGrid, Math.round(Number(hInp.value)) || app.gridHeight));
      const dstS = Math.max(1, Math.min(16, Math.round(Number(sInp.value)) || app.pixelScale));
      const method = methodSel ? methodSel.value : 'nearest';

      const beforeSnap = app.createDocSnapshot();
      const resizedPixels = this.resample(app.pixels, app.gridWidth, app.gridHeight, dstW, dstH, method, app.paletteMode);

      app.gridWidth = dstW;
      app.gridHeight = dstH;
      app.pixelScale = dstS;
      app.pixels = resizedPixels;
      app.updateThicknessOptions();
      app.render();
      app.commitChange(beforeSnap, `Resized to ${dstW}×${dstH} @ ${dstS}x (${method})`);
      modal.classList.add('hidden');
    };
  }
};
