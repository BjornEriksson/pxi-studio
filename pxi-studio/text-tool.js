/**
 * PixelImage (.pxi) Studio - Crisp Hard-Edged Text Tool
 * Supports both hand-crafted bitmap fonts and 10 classic font styles
 * rendered with a strict 1-bit binary alpha threshold (zero anti-aliasing).
 * @file text-tool.js
 * @author BjornEriksson (https://github.com)
 * @version 0.5.0-beta
 */
const TextTool = {
  text: 'pxbHub',
  fontId: 'pixel_5x7',
  size: 7,
  letterSpacing: 1,
  hoverPos: null,
  offscreen: null,

  FONT_OPTIONS: [
    { id: 'pixel_5x7', label: '1. Classic Pixel (5×7)', type: 'bitmap', baseHeight: 7 },
    { id: 'pixel_3x5', label: '2. Mini Pixel (3×5)', type: 'bitmap', baseHeight: 5 },
    { id: 'sans',      label: '3. Clean Sans (Arial)', type: 'system', css: 'bold {S}px Arial, Helvetica, sans-serif' },
    { id: 'heavy',     label: '4. Heavy Block (Impact)', type: 'system', css: '{S}px Impact, "Arial Black", sans-serif' },
    { id: 'serif',     label: '5. Classic Serif (Times)', type: 'system', css: 'bold {S}px "Times New Roman", Times, serif' },
    { id: 'georgia',   label: '6. Editorial Serif (Georgia)', type: 'system', css: 'bold {S}px Georgia, serif' },
    { id: 'courier',   label: '7. Typewriter (Courier)', type: 'system', css: 'bold {S}px "Courier New", Courier, monospace' },
    { id: 'mono',      label: '8. Tech Mono (Consolas)', type: 'system', css: 'bold {S}px Consolas, Monaco, monospace' },
    { id: 'verdana',   label: '9. Wide Sans (Verdana)', type: 'system', css: 'bold {S}px Verdana, Geneva, sans-serif' },
    { id: 'comic',     label: '10. Casual Script (Comic)', type: 'system', css: 'bold {S}px "Comic Sans MS", cursive, sans-serif' }
  ],

  BITMAP_FONTS: {
    pixel_3x5: {
      height: 5,
      glyphs: {
        'A': ['010','101','111','101','101'], 'B': ['110','101','110','101','110'],
        'C': ['011','100','100','100','011'], 'D': ['110','101','101','101','110'],
        'E': ['111','100','110','100','111'], 'F': ['111','100','110','100','100'],
        'G': ['011','100','101','101','011'], 'H': ['101','101','111','101','101'],
        'I': ['111','010','010','010','111'], 'J': ['001','001','001','101','010'],
        'K': ['101','101','110','101','101'], 'L': ['100','100','100','100','111'],
        'M': ['101','111','101','101','101'], 'N': ['110','101','101','101','101'],
        'O': ['010','101','101','101','010'], 'P': ['110','101','110','100','100'],
        'Q': ['010','101','101','111','011'], 'R': ['110','101','110','101','101'],
        'S': ['011','100','010','001','110'], 'T': ['111','010','010','010','010'],
        'U': ['101','101','101','101','111'], 'V': ['101','101','101','101','010'],
        'W': ['101','101','101','111','101'], 'X': ['101','101','010','101','101'],
        'Y': ['101','101','010','010','010'], 'Z': ['111','001','010','100','111'],
        '0': ['111','101','101','101','111'], '1': ['010','110','010','010','111'],
        '2': ['110','001','010','100','111'], '3': ['110','001','010','001','110'],
        '4': ['101','101','111','001','001'], '5': ['111','100','110','001','110'],
        '6': ['011','100','110','101','111'], '7': ['111','001','010','010','010'],
        '8': ['111','101','111','101','111'], '9': ['111','101','111','001','110'],
        '.': ['0','0','0','0','1'], ',': ['0','0','0','1','1'],
        ':': ['0','1','0','1','0'], '-': ['00','00','11','00','00'],
        '!': ['1','1','1','0','1'], '?': ['110','001','010','000','010'],
        ' ': ['00','00','00','00','00']
      }
    },
    pixel_5x7: {
      height: 7,
      glyphs: {
        'A': ['01110','10001','10001','11111','10001','10001','10001'],
        'B': ['11110','10001','10001','11110','10001','10001','11110'],
        'C': ['01111','10000','10000','10000','10000','10000','01111'],
        'D': ['11110','10001','10001','10001','10001','10001','11110'],
        'E': ['11111','10000','10000','11110','10000','10000','11111'],
        'F': ['11111','10000','10000','11110','10000','10000','10000'],
        'G': ['01111','10000','10000','10111','10001','10001','01111'],
        'H': ['10001','10001','10001','11111','10001','10001','10001'],
        'I': ['111','010','010','010','010','010','111'],
        'J': ['00111','00010','00010','00010','10010','10010','01100'],
        'K': ['10001','10010','10100','11000','10100','10010','10001'],
        'L': ['10000','10000','10000','10000','10000','10000','11111'],
        'M': ['10001','11011','10101','10101','10001','10001','10001'],
        'N': ['10001','11001','10101','10011','10001','10001','10001'],
        'O': ['01110','10001','10001','10001','10001','10001','01110'],
        'P': ['11110','10001','10001','11110','10000','10000','10000'],
        'Q': ['01110','10001','10001','10001','10101','10010','01101'],
        'R': ['11110','10001','10001','11110','10100','10010','10001'],
        'S': ['01111','10000','10000','01110','00001','00001','11110'],
        'T': ['11111','00100','00100','00100','00100','00100','00100'],
        'U': ['10001','10001','10001','10001','10001','10001','01110'],
        'V': ['10001','10001','10001','10001','10001','01010','00100'],
        'W': ['10001','10001','10001','10101','10101','11011','10001'],
        'X': ['10001','10001','01010','00100','01010','10001','10001'],
        'Y': ['10001','10001','01010','00100','00100','00100','00100'],
        'Z': ['11111','00001','00010','00100','01000','10000','11111'],
        'a': ['00000','00000','01110','00001','01111','10001','01111'],
        'b': ['10000','10000','11110','10001','10001','10001','11110'],
        'c': ['00000','00000','01111','10000','10000','10000','01111'],
        'd': ['00001','00001','01111','10001','10001','10001','01111'],
        'e': ['00000','00000','01110','10001','11111','10000','01111'],
        'f': ['00110','01001','01000','11110','01000','01000','01000'],
        'g': ['00000','01111','10001','10001','01111','00001','01110'],
        'h': ['10000','10000','11110','10001','10001','10001','10001'],
        'i': ['010','000','110','010','010','010','111'],
        'j': ['00010','00000','00110','00010','00010','10010','01100'],
        'k': ['10000','10000','10010','10100','11000','10100','10010'],
        'l': ['110','010','010','010','010','010','111'],
        'm': ['00000','00000','11010','10101','10101','10101','10001'],
        'n': ['00000','00000','11110','10001','10001','10001','10001'],
        'o': ['00000','00000','01110','10001','10001','10001','01110'],
        'p': ['00000','00000','11110','10001','11110','10000','10000'],
        'q': ['00000','00000','01111','10001','01111','00001','00001'],
        'r': ['00000','00000','10110','11001','10000','10000','10000'],
        's': ['00000','00000','01111','10000','01110','00001','11110'],
        't': ['0100','0100','1111','0100','0100','0101','0010'],
        'u': ['00000','00000','10001','10001','10001','10001','01111'],
        'v': ['00000','00000','10001','10001','10001','01010','00100'],
        'w': ['00000','00000','10001','10001','10101','10101','01010'],
        'x': ['00000','00000','10001','01010','00100','01010','10001'],
        'y': ['00000','00000','10001','10001','01111','00001','01110'],
        'z': ['00000','00000','11111','00010','00100','01000','11111'],
        '0': ['01110','10011','10101','10101','11001','10001','01110'],
        '1': ['00100','01100','00100','00100','00100','00100','01110'],
        '2': ['01110','10001','00001','00110','01000','10000','11111'],
        '3': ['11110','00001','00001','01110','00001','00001','11110'],
        '4': ['00010','00110','01010','10010','11111','00010','00010'],
        '5': ['11111','10000','11110','00001','00001','10001','01110'],
        '6': ['01110','10000','10000','11110','10001','10001','01110'],
        '7': ['11111','00001','00010','00100','01000','01000','01000'],
        '8': ['01110','10001','10001','01110','10001','10001','01110'],
        '9': ['01110','10001','10001','01111','00001','00001','01110'],
        '.': ['0','0','0','0','0','0','1'], ',': ['00','00','00','00','00','01','10'],
        ':': ['0','0','1','0','0','1','0'], '-': ['0000','0000','0000','1111','0000','0000','0000'],
        '_': ['00000','00000','00000','00000','00000','00000','11111'],
        '/': ['00001','00010','00010','00100','01000','01000','10000'],
        '!': ['1','1','1','1','1','0','1'], '?': ['01110','10001','00010','00100','00100','00000','00100'],
        ' ': ['000','000','000','000','000','000','000']
      }
    }
  },

  // Build HTML controls inside #extra-tools-slot
  getPanelHTML() {
    const optionsHtml = this.FONT_OPTIONS.map((f) =>
      `<option value="${f.id}" ${f.id === this.fontId ? 'selected' : ''}>${f.label}</option>`
    ).join('');

    return `
      <div id="text-options" style="display:none; margin-top:8px; padding-top:6px; border-top:1px solid #808080; text-align:left;">
        <div class="panel-label" style="font-size:9px; margin-bottom:4px; text-align:center;">Text Tool</div>
        <input type="text" id="text-tool-input" value="${this.text}" placeholder="Type text..." maxlength="64"
          style="width:100%; padding:2px 4px; margin-bottom:4px; border:1px solid #404040; user-select:text;">
        <div class="panel-label" style="font-size:9px; margin-bottom:2px;">Font Style</div>
        <select id="text-font-select" style="width:100%; padding:2px; margin-bottom:4px;">
          ${optionsHtml}
        </select>
        <div class="panel-label" style="font-size:9px; margin-bottom:2px;">Size (px)</div>
        <input type="number" id="text-size-input" min="5" max="128" value="${this.size}"
          style="width:100%; padding:2px 4px; border:1px solid #404040; user-select:text;">
      </div>
    `;
  },

  bindEvents(app) {
    const inp = document.getElementById('text-tool-input');
    const fontSel = document.getElementById('text-font-select');
    const sizeInp = document.getElementById('text-size-input');

    if (inp) {
      inp.oninput = (e) => {
        this.text = e.target.value;
        if (app.currentTool === 'text') app.render();
      };
    }

    if (fontSel) {
      fontSel.onchange = (e) => {
        this.fontId = e.target.value;
        const meta = this.FONT_OPTIONS.find((f) => f.id === this.fontId);
        // Set sensible default size when switching between bitmap and system fonts
        if (meta && sizeInp) {
          if (meta.type === 'bitmap') {
            this.size = meta.baseHeight;
          } else if (this.size < 10) {
            this.size = 14;
          }
          sizeInp.value = String(this.size);
        }
        if (app.currentTool === 'text') app.render();
      };
    }

    if (sizeInp) {
      sizeInp.oninput = (e) => {
        const val = Math.max(5, Math.min(128, Math.round(Number(e.target.value)) || 7));
        this.size = val;
        if (app.currentTool === 'text') app.render();
      };
    }
  },

  toggleUI(visible, app) {
    const box = document.getElementById('text-options');
    if (!box) return;
    box.style.display = visible ? 'block' : 'none';
    if (!visible) {
      this.hoverPos = null;
    } else {
      const inp = document.getElementById('text-tool-input');
      if (inp) inp.focus();
    }
    if (app) app.render();
  },

  // Rasterize crisp 1-bit pixel coordinates anchored at bottom-left (anchorX, anchorY)
  getPixelCoords(anchorX, anchorY) {
    const str = this.text || '';
    if (!str.length) return [];

    const meta = this.FONT_OPTIONS.find((f) => f.id === this.fontId) || this.FONT_OPTIONS[0];
    const targetSize = Math.max(5, Math.min(128, Math.round(Number(this.size)) || 7));

    // 1. Hand-crafted bitmap fonts (integer-scaled with zero anti-aliasing)
    if (meta.type === 'bitmap') {
      const font = this.BITMAP_FONTS[meta.id] || this.BITMAP_FONTS.pixel_5x7;
      const scale = Math.max(1, Math.round(targetSize / font.height));
      const totalHeight = font.height * scale;
      const topY = anchorY - totalHeight + 1;

      const coords = [];
      let cursorX = anchorX;

      for (let i = 0; i < str.length; i++) {
        const rawCh = str[i];
        const glyph = font.glyphs[rawCh] || font.glyphs[rawCh.toUpperCase()] || font.glyphs[' '];
        const glyphW = glyph.length;

        for (let gy = 0; gy < font.height; gy++) {
          for (let gx = 0; gx < glyphW; gx++) {
            if (glyph[gy][gx] === '1') {
              for (let sy = 0; sy < scale; sy++) {
                for (let sx = 0; sx < scale; sx++) {
                  coords.push({
                    x: cursorX + (gx * scale) + sx,
                    y: topY + (gy * scale) + sy
                  });
                }
              }
            }
          }
        }
        cursorX += (glyphW + this.letterSpacing) * scale;
      }
      return coords;
    }

    // 2. System font styles rasterized through a strict 1-bit binary threshold (no anti-aliasing)
    if (!this.offscreen) {
      this.offscreen = document.createElement('canvas');
    }
    const ctx = this.offscreen.getContext('2d', { willReadFrequently: true });
    const fontCss = meta.css.replace('{S}', String(targetSize));
    ctx.font = fontCss;

    const metrics = ctx.measureText(str);
    const w = Math.max(1, Math.ceil(metrics.width) + 4);
    const h = Math.max(1, Math.ceil(targetSize * 1.45));

    this.offscreen.width = w;
    this.offscreen.height = h;

    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.font = fontCss;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#000000';

    const baselineY = Math.round(targetSize * 1.05);
    ctx.fillText(str, 0, baselineY);

    const imgData = ctx.getImageData(0, 0, w, h).data;

    // Find tight bounding box of solid thresholded pixels so bottom-left aligns accurately
    let minX = w, maxX = -1, minY = h, maxY = -1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const alpha = imgData[(y * w + x) * 4 + 3];
        if (alpha >= 128) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) return [];

    const coords = [];
    const offsetX = anchorX - minX;
    const offsetY = anchorY - maxY;

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const alpha = imgData[(y * w + x) * 4 + 3];
        if (alpha >= 128) {
          coords.push({ x: x + offsetX, y: y + offsetY });
        }
      }
    }

    return coords;
  },

  // Stamp text permanently onto the pixel buffer
  apply(pixels, w, h, anchorX, anchorY, color24) {
    const coords = this.getPixelCoords(anchorX, anchorY);
    for (let i = 0; i < coords.length; i++) {
      const { x, y } = coords[i];
      if (x >= 0 && x < w && y >= 0 && y < h) {
        pixels[y * w + x] = color24;
      }
    }
  },

  // Draw translucent live preview on canvas before clicking (supports outside margins)
  drawPreview(ctx, stepX, stepY, pixelScale, gridW, gridH, color24) {
    if (!this.hoverPos) return;
    const coords = this.getPixelCoords(this.hoverPos.x, this.hoverPos.y);
    if (!coords.length) return;

    ctx.save();
    ctx.fillStyle = ColorEngine.toCss(color24);
    ctx.globalAlpha = 0.65;
    for (let i = 0; i < coords.length; i++) {
      const { x, y } = coords[i];
      if (x >= 0 && x < gridW && y >= 0 && y < gridH) {
        ctx.fillRect(x * stepX, y * stepY, pixelScale, pixelScale);
      }
    }

    // Highlight exact bottom-left anchor pixel when pointer is inside the canvas grid
    if (this.hoverPos.inBounds) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#1d4ed8';
      ctx.lineWidth = 1;
      ctx.strokeRect(
        this.hoverPos.x * stepX + 0.5,
        this.hoverPos.y * stepY + 0.5,
        pixelScale - 1,
        pixelScale - 1
      );
    }
    ctx.restore();
  }

};
