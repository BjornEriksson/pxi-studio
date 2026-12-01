/**
 * PixelImage (.pxi) Studio - Destructive Image Filters
 * Provides Pixelate/Downsample (Average, Nearest, Dominant) and fixed-size Burn Raster Overlay.
 *
 * @file filters.js
 * @author BjornEriksson (https://github.com)
 * @version 0.1.0-beta
 */
const StudioFilters = {
  /**
   * Downsample a pixel buffer by an integer blockSize using 'average', 'nearest', or 'dominant'.
   */
  downsample(pixels, srcW, srcH, blockSize, method, paletteMode) {
    const block = Math.max(2, Math.min(32, Math.round(Number(blockSize)) || 2));
    const newW = Math.max(1, Math.floor(srcW / block));
    const newH = Math.max(1, Math.floor(srcH / block));
    const out = new Uint32Array(newW * newH);

    for (let gy = 0; gy < newH; gy++) {
      const y0 = gy * block;
      for (let gx = 0; gx < newW; gx++) {
        const x0 = gx * block;

        if (method === 'nearest') {
          const cx = Math.min(srcW - 1, x0 + Math.floor(block / 2));
          const cy = Math.min(srcH - 1, y0 + Math.floor(block / 2));
          out[gy * newW + gx] = pixels[cy * srcW + cx];
        } else if (method === 'dominant') {
          const counts = new Map();
          let bestColor = pixels[y0 * srcW + x0];
          let bestCount = 0;
          for (let dy = 0; dy < block; dy++) {
            const row = (y0 + dy) * srcW;
            for (let dx = 0; dx < block; dx++) {
              const c = pixels[row + x0 + dx];
              const next = (counts.get(c) || 0) + 1;
              counts.set(c, next);
              if (next > bestCount) {
                bestCount = next;
                bestColor = c;
              }
            }
          }
          out[gy * newW + gx] = bestColor;
        } else {
          // Default: 'average' (Mean RGB quantized to active paletteMode)
          let rSum = 0;
          let gSum = 0;
          let bSum = 0;
          const total = block * block;
          for (let dy = 0; dy < block; dy++) {
            const row = (y0 + dy) * srcW;
            for (let dx = 0; dx < block; dx++) {
              const c = pixels[row + x0 + dx];
              rSum += (c >> 16) & 0xFF;
              gSum += (c >> 8) & 0xFF;
              bSum += c & 0xFF;
            }
          }
          const rgb24 = ColorEngine.pack24(
            Math.round(rSum / total),
            Math.round(gSum / total),
            Math.round(bSum / total)
          );
          out[gy * newW + gx] = ColorEngine.quantize24(rgb24, paletteMode);
        }
      }
    }

    return { gridWidth: newW, gridHeight: newH, pixels: out };
  },

  /**
   * Paint a destructive raster grid/scanline overlay directly onto existing pixels
   * without altering gridWidth, gridHeight, or file header raster settings.
   */
  burnRasterOverlay(pixels, w, h, pattern, step, lineColor24) {
    const stride = Math.max(2, Math.min(64, Math.round(Number(step)) || 4));
    const drawH = (pattern === 'grid' || pattern === 'horizontal');
    const drawV = (pattern === 'grid' || pattern === 'vertical');

    for (let y = 0; y < h; y++) {
      const isRowLine = drawH && (y > 0) && (y % stride === stride - 1);
      for (let x = 0; x < w; x++) {
        const isColLine = drawV && (x > 0) && (x % stride === stride - 1);
        if (isRowLine || isColLine) {
          pixels[y * w + x] = lineColor24;
        }
      }
    }
  }
};
