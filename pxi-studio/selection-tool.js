const SelectionTool = {
  sel: null,
  clipboard: null,
  transparentWhite: false,
  mode: null,
  dragStart: null,
  moveOffset: { x: 0, y: 0 },

  getPanelHTML() {
    return `
      <div id="select-options" style="display:none; margin-top:8px; padding-top:6px; border-top:1px solid #808080; text-align:left;">
        <div class="panel-label" style="font-size:9px; margin-bottom:4px; text-align:center;">Selection</div>
        <label style="display:flex; align-items:center; gap:4px; font-size:10px; cursor:pointer; margin-bottom:6px;">
          <input type="checkbox" id="select-transparent-white" ${this.transparentWhite ? 'checked' : ''}>
          <span>Transparent White</span>
        </label>
        <div style="display:flex; gap:3px;">
          <button type="button" id="select-copy-btn" class="mini-btn" style="flex:1; padding:2px;">Copy</button>
          <button type="button" id="select-paste-btn" class="mini-btn" style="flex:1; padding:2px;">Paste</button>
        </div>
      </div>`;
  },

  bindEvents(app) {
    const chk = document.getElementById('select-transparent-white');
    if (chk) chk.onchange = (e) => { this.transparentWhite = e.target.checked; app.render(); };
    const copyBtn = document.getElementById('select-copy-btn');
    if (copyBtn) copyBtn.onclick = () => this.copy(app);
    const pasteBtn = document.getElementById('select-paste-btn');
    if (pasteBtn) pasteBtn.onclick = () => this.paste(app);
  },

  toggleUI(visible, app) {
    const box = document.getElementById('select-options');
    if (box) box.style.display = visible ? 'block' : 'none';
    this.syncMenuState();
    if (app) app.render();
  },

  syncMenuState() {
    const hasSel = Boolean(this.sel && this.sel.w > 0 && this.sel.h > 0);
    const hasClip = Boolean(this.clipboard && this.clipboard.pixels);
    ['menu-cut', 'menu-copy', 'menu-deselect', 'select-copy-btn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = !hasSel;
    });
    ['menu-paste', 'select-paste-btn'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.disabled = !hasClip;
    });
  },

  isPointInside(x, y) {
    return this.sel && x >= this.sel.x && x < this.sel.x + this.sel.w && y >= this.sel.y && y < this.sel.y + this.sel.h;
  },

  extractRegion(app, x, y, w, h) {
    const buf = new Uint32Array(w * h).fill(ColorEngine.WHITE_24);
    for (let dy = 0; dy < h; dy++) {
      const sy = y + dy;
      if (sy < 0 || sy >= app.gridHeight) continue;
      for (let dx = 0; dx < w; dx++) {
        const sx = x + dx;
        if (sx >= 0 && sx < app.gridWidth) buf[dy * w + dx] = app.pixels[sy * app.gridWidth + sx];
      }
    }
    return buf;
  },

  liftToFloating(app) {
    if (!this.sel || this.sel.isFloating) return;
    const { x, y, w, h } = this.sel;
    this.sel.beforeSnapshot = new Uint32Array(app.pixels);
    this.sel.pixels = this.extractRegion(app, x, y, w, h);
    for (let dy = 0; dy < h; dy++) {
      const sy = y + dy;
      if (sy < 0 || sy >= app.gridHeight) continue;
      for (let dx = 0; dx < w; dx++) {
        const sx = x + dx;
        if (sx >= 0 && sx < app.gridWidth) app.pixels[sy * app.gridWidth + sx] = ColorEngine.WHITE_24;
      }
    }
    this.sel.isFloating = true;
  },
  commit(app, statusText = 'Selection placed') {
    if (!this.sel) return;
    if (this.sel.isFloating && this.sel.pixels) {
      const { x, y, w, h, pixels, beforeSnapshot } = this.sel;
      for (let dy = 0; dy < h; dy++) {
        const ty = y + dy;
        if (ty < 0 || ty >= app.gridHeight) continue;
        for (let dx = 0; dx < w; dx++) {
          const tx = x + dx;
          if (tx < 0 || tx >= app.gridWidth) continue;
          const col = pixels[dy * w + dx];
          if (this.transparentWhite && col === ColorEngine.WHITE_24) continue;
          app.pixels[ty * app.gridWidth + tx] = col;
        }
      }
      const snap = beforeSnapshot || new Uint32Array(app.pixels);
      this.sel = null;
      this.mode = null;
      this.syncMenuState();
      app.render();
      if (app.hasPixelsChanged(snap, app.pixels)) app.commitChange(snap, statusText);
      return;
    }
    this.sel = null;
    this.mode = null;
    this.syncMenuState();
    app.render();
  },

  clearWithoutCommit(app) {
    this.sel = null;
    this.mode = null;
    this.syncMenuState();
    if (app) app.render();
  },

  selectAll(app) {
    this.commit(app);
    this.activateSelectTool(app);
    this.sel = { x: 0, y: 0, w: app.gridWidth, h: app.gridHeight, pixels: null, isFloating: false, beforeSnapshot: null };
    this.syncMenuState();
    app.render();
    document.getElementById('status-msg').textContent = `Selected all (${app.gridWidth}×${app.gridHeight})`;
  },

  copy(app) {
    if (!this.sel) return;
    const { x, y, w, h, isFloating, pixels } = this.sel;
    const copied = isFloating && pixels ? new Uint32Array(pixels) : this.extractRegion(app, x, y, w, h);
    this.clipboard = { w, h, pixels: copied };
    this.syncMenuState();
    document.getElementById('status-msg').textContent = `Copied ${w}×${h} px`;
  },

  cut(app) {
    if (!this.sel) return;
    this.copy(app);
    if (this.sel.isFloating) {
      const snap = this.sel.beforeSnapshot;
      this.sel = null;
      this.mode = null;
      this.syncMenuState();
      app.render();
      if (snap && app.hasPixelsChanged(snap, app.pixels)) app.commitChange(snap, 'Cut selection');
      return;
    }
    const { x, y, w, h } = this.sel;
    const before = new Uint32Array(app.pixels);
    for (let dy = 0; dy < h; dy++) {
      const sy = y + dy;
      if (sy < 0 || sy >= app.gridHeight) continue;
      for (let dx = 0; dx < w; dx++) {
        const sx = x + dx;
        if (sx >= 0 && sx < app.gridWidth) app.pixels[sy * app.gridWidth + sx] = ColorEngine.WHITE_24;
      }
    }
    this.sel = null;
    this.mode = null;
    this.syncMenuState();
    app.render();
    if (app.hasPixelsChanged(before, app.pixels)) app.commitChange(before, `Cut ${w}×${h} px`);
  },
  paste(app) {
    if (!this.clipboard || !this.clipboard.pixels) return;
    if (this.sel) this.commit(app);
    this.activateSelectTool(app);

    const { w, h } = this.clipboard;
    const pasted = new Uint32Array(this.clipboard.pixels);
    for (let i = 0; i < pasted.length; i++) {
      pasted[i] = ColorEngine.quantize24(pasted[i], app.paletteMode);
    }

    this.sel = {
      x: Math.max(0, Math.floor((app.gridWidth - w) / 2)),
      y: Math.max(0, Math.floor((app.gridHeight - h) / 2)),
      w,
      h,
      pixels: pasted,
      isFloating: true,
      beforeSnapshot: new Uint32Array(app.pixels)
    };
    this.syncMenuState();
    app.render();
    document.getElementById('status-msg').textContent = `Pasted ${w}×${h} px (drag or arrows to move)`;
  },

  activateSelectTool(app) {
    if (app.currentTool === 'select') return;
    const btn = document.querySelector('.tool-btn[data-tool="select"]');
    if (btn) btn.click();
  },

  nudge(app, dx, dy) {
    if (!this.sel) return false;
    if (!this.sel.isFloating) this.liftToFloating(app);
    this.sel.x += dx;
    this.sel.y += dy;
    app.render();
    document.getElementById('status-msg').textContent = `Selection pos: ${this.sel.x}, ${this.sel.y}`;
    return true;
  },

  flipActive(app, horizontal = true) {
    if (!this.sel) return false;
    if (!this.sel.isFloating) this.liftToFloating(app);
    if (horizontal) DrawingTools.flipHorizontal(this.sel.pixels, this.sel.w, this.sel.h);
    else DrawingTools.flipVertical(this.sel.pixels, this.sel.w, this.sel.h);
    app.render();
    document.getElementById('status-msg').textContent = horizontal ? 'Flipped selection H' : 'Flipped selection V';
    return true;
  },

  quantizeFloating(paletteMode) {
    if (this.sel && this.sel.isFloating && this.sel.pixels) {
      for (let i = 0; i < this.sel.pixels.length; i++) {
        this.sel.pixels[i] = ColorEngine.quantize24(this.sel.pixels[i], paletteMode);
      }
    }
    if (this.clipboard && this.clipboard.pixels) {
      for (let i = 0; i < this.clipboard.pixels.length; i++) {
        this.clipboard.pixels[i] = ColorEngine.quantize24(this.clipboard.pixels[i], paletteMode);
      }
    }
  },

  onDown(app, pos) {
    if (this.sel && this.isPointInside(pos.x, pos.y)) {
      if (!this.sel.isFloating) this.liftToFloating(app);
      this.mode = 'moving';
      this.moveOffset = { x: pos.x - this.sel.x, y: pos.y - this.sel.y };
      app.render();
      return;
    }
    if (this.sel) this.commit(app);

    const cx = Math.max(0, Math.min(app.gridWidth - 1, pos.x));
    const cy = Math.max(0, Math.min(app.gridHeight - 1, pos.y));
    this.mode = 'selecting';
    this.dragStart = { x: cx, y: cy };
    this.sel = { x: cx, y: cy, w: 1, h: 1, pixels: null, isFloating: false, beforeSnapshot: null };
    this.syncMenuState();
    app.render();
  },

  onMove(app, pos) {
    if (app.canvas && app.currentTool === 'select') {
      app.canvas.style.cursor = this.isPointInside(pos.x, pos.y) ? 'move' : 'crosshair';
    }
    if (!this.mode) return;

    if (this.mode === 'moving' && this.sel) {
      this.sel.x = pos.x - this.moveOffset.x;
      this.sel.y = pos.y - this.moveOffset.y;
      app.render();
      document.getElementById('status-msg').textContent = `Moving: ${this.sel.x}, ${this.sel.y}`;
      return;
    }

    if (this.mode === 'selecting' && this.dragStart && this.sel) {
      const cx = Math.max(0, Math.min(app.gridWidth - 1, pos.x));
      const cy = Math.max(0, Math.min(app.gridHeight - 1, pos.y));
      const minX = Math.min(this.dragStart.x, cx);
      const minY = Math.min(this.dragStart.y, cy);
      this.sel.x = minX;
      this.sel.y = minY;
      this.sel.w = Math.max(this.dragStart.x, cx) - minX + 1;
      this.sel.h = Math.max(this.dragStart.y, cy) - minY + 1;
      app.render();
      document.getElementById('status-msg').textContent = `Select: ${this.sel.w}×${this.sel.h} px`;
    }
  },

  onUp(app) {
    if (!this.mode) return;
    this.mode = null;
    this.dragStart = null;
    this.syncMenuState();
    app.render();
  },

  drawOverlay(ctx, stepX, stepY, pixelScale, gridW, gridH) {
    if (!this.sel) return;
    const { x, y, w, h, pixels, isFloating } = this.sel;
    ctx.save();

    if (isFloating && pixels) {
      for (let dy = 0; dy < h; dy++) {
        const ty = y + dy;
        if (ty < 0 || ty >= gridH) continue;
        for (let dx = 0; dx < w; dx++) {
          const tx = x + dx;
          if (tx < 0 || tx >= gridW) continue;
          const col = pixels[dy * w + dx];
          if (this.transparentWhite && col === ColorEngine.WHITE_24) continue;
          ctx.fillStyle = ColorEngine.toCss(col);
          ctx.fillRect(tx * stepX, ty * stepY, pixelScale, pixelScale);
        }
      }
    }

    const rx = x * stepX + 0.5;
    const ry = y * stepY + 0.5;
    const rw = Math.max(1, w * stepX - (stepX - pixelScale) - 1);
    const rh = Math.max(1, h * stepY - (stepY - pixelScale) - 1);

    ctx.lineWidth = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([]);
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.strokeStyle = '#111827';
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(rx, ry, rw, rh);
    ctx.restore();
  }
};
