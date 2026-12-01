/**
 * PixelImage (.pxi) Studio - UI Event Handlers
 * @file ui-handlers.js
 * @author BjornEriksson (https://github.com)
 * @version 0.4.2-beta
 */
function setupUIHandlers(app) {
  // Build contextual options inside #extra-tools-slot (Brush Size + Gradient Start + Text + Selection)

  // Prevent dropdown menus from losing focus & closing before button onclick fires
  document.querySelectorAll('.menu-dropdown button').forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
  });
  
  const extraSlot = document.getElementById('extra-tools-slot');
  if (extraSlot) {
    extraSlot.innerHTML = `
      <div id="brush-options" style="display:none; margin-top:8px; padding-top:6px; border-top:1px solid #808080; text-align:center;">
        <div class="panel-label" style="font-size:9px; margin-bottom:4px;">Brush Size</div>
        <select id="brush-size-select" style="width:100%; padding:2px;">
          <option value="2">2×2 px</option>
          <option value="3" selected>3×3 px</option>
          <option value="5">5×5 px</option>
        </select>
      </div>
      <div id="gradient-options" style="display:none; margin-top:8px; padding-top:6px; border-top:1px solid #808080; text-align:center;">
        <div class="panel-label" style="font-size:9px; margin-bottom:4px;">Grad Start</div>
        <input type="color" id="grad-start-picker" value="#FFFFFF" title="Gradient Start Color (End = Active Color)" style="width:100%; height:24px; cursor:pointer; border:1px solid #404040;">
      </div>
      ${typeof TextTool !== 'undefined' ? TextTool.getPanelHTML() : ''}
      ${typeof SelectionTool !== 'undefined' ? SelectionTool.getPanelHTML() : ''}
    `;

    if (typeof TextTool !== 'undefined') {
      TextTool.bindEvents(app);
    }
    if (typeof SelectionTool !== 'undefined') {
      SelectionTool.bindEvents(app);
    }

    const brushSel = document.getElementById('brush-size-select');
    if (brushSel) {
      brushSel.onchange = (e) => {
        app.brushSize = Number(e.target.value) || 3;
      };
    }

    const gradPicker = document.getElementById('grad-start-picker');
    if (gradPicker && typeof GradientTool !== 'undefined') {
      gradPicker.oninput = () => {
        const raw24 = parseInt(gradPicker.value.slice(1), 16);
        GradientTool.startColor24 = ColorEngine.quantize24(raw24, app.paletteMode);
        gradPicker.value = ColorEngine.toHex(GradientTool.startColor24);
      };
    }
  }

  // Tool buttons (skip toolbar-undo-btn which is an action button, not a drawing tool)
  document.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
    btn.onclick = () => {
      if (typeof SelectionTool !== 'undefined' && btn.dataset.tool !== 'select') {
        SelectionTool.commit(app);
      }

      document.querySelectorAll('.tool-btn[data-tool]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      app.currentTool = btn.dataset.tool;
      document.getElementById('status-tool').textContent = `Tool: ${app.currentTool}`;

      if (app.canvas && app.currentTool !== 'select') {
        app.canvas.style.cursor = (app.currentTool === 'zoom') ? 'zoom-in' : 'crosshair';
      }

      const brushBox = document.getElementById('brush-options');
      if (brushBox) brushBox.style.display = (app.currentTool === 'brush') ? 'block' : 'none';

      if (typeof GradientTool !== 'undefined') {
        GradientTool.toggleUI(app.currentTool === 'gradient', app);
      }
      if (typeof TextTool !== 'undefined') {
        TextTool.toggleUI(app.currentTool === 'text', app);
      }
      if (typeof SelectionTool !== 'undefined') {
        SelectionTool.toggleUI(app.currentTool === 'select', app);
      }
    };
  });


  // Palette Mode Selector (8-bit VGA to 24-bit True Color, 9-bit default)
  const palModeSel = document.getElementById('palette-mode-select');
  if (palModeSel) {
    palModeSel.onchange = (e) => app.setPaletteMode(Number(e.target.value));
  }

  // RGB Sliders
  ['r', 'g', 'b'].forEach((ch) => {
    document.getElementById(`slider-${ch}`).oninput = () => {
      const r = Number(document.getElementById('slider-r').value);
      const g = Number(document.getElementById('slider-g').value);
      const b = Number(document.getElementById('slider-b').value);
      app.activeColor24 = ColorEngine.fromChannelSliders(r, g, b, app.paletteMode);
      app.updateColorUI();
    };
  });

  // Raster & Scale Controls
  const scaleSel = document.getElementById('pixel-scale-select');
  if (scaleSel) {
    scaleSel.onchange = (e) => {
      app.pixelScale = Math.max(1, Math.min(16, Number(e.target.value) || 1));
      app.updateThicknessOptions();
      syncFilterMenuState();
      app.render();
      app.triggerAutosave();
    };
  }

  document.getElementById('raster-style').onchange = (e) => {
    app.rasterStyle = Number(e.target.value);
    app.render();
    app.triggerAutosave();
  };

  document.getElementById('raster-thickness').onchange = (e) => {
    app.rasterThickness = Number(e.target.value);
    app.render();
    app.triggerAutosave();
  };

  document.getElementById('set-raster-color-btn').onclick = () => {
    app.rasterColor24 = app.activeColor24;
    app.updateRasterUI();
    app.render();
    app.triggerAutosave();
  };

  // Creator signature input
  document.getElementById('creator-signature').onchange = () => {
    app.triggerAutosave();
  };

  // Edit Menu & Toolbar Quick Undo
  const undoBtn = document.getElementById('menu-undo');
  if (undoBtn) undoBtn.onclick = () => app.undo();

  const toolbarUndoBtn = document.getElementById('toolbar-undo-btn');
  if (toolbarUndoBtn) toolbarUndoBtn.onclick = () => app.undo();

  const redoBtn = document.getElementById('menu-redo');
  if (redoBtn) redoBtn.onclick = () => app.redo();

  const rotateCwBtn = document.getElementById('menu-rotate-cw');
  if (rotateCwBtn) rotateCwBtn.onclick = () => app.rotateCanvas(true);

  const rotateCcwBtn = document.getElementById('menu-rotate-ccw');
  if (rotateCcwBtn) rotateCcwBtn.onclick = () => app.rotateCanvas(false);

  const cutBtn = document.getElementById('menu-cut');
  if (cutBtn && typeof SelectionTool !== 'undefined') cutBtn.onclick = () => SelectionTool.cut(app);

  const copyBtn = document.getElementById('menu-copy');
  if (copyBtn && typeof SelectionTool !== 'undefined') copyBtn.onclick = () => SelectionTool.copy(app);

  const pasteBtn = document.getElementById('menu-paste');
  if (pasteBtn && typeof SelectionTool !== 'undefined') pasteBtn.onclick = () => SelectionTool.paste(app);

  const selectAllBtn = document.getElementById('menu-select-all');
  if (selectAllBtn && typeof SelectionTool !== 'undefined') selectAllBtn.onclick = () => SelectionTool.selectAll(app);

  const deselectBtn = document.getElementById('menu-deselect');
  if (deselectBtn && typeof SelectionTool !== 'undefined') deselectBtn.onclick = () => SelectionTool.commit(app);

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      e.preventDefault();
      if (e.shiftKey) {
        app.redo();
      } else {
        app.undo();
      }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      if (document.activeElement && ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
      e.preventDefault();
      app.redo();
    }

    // Copy, Cut, Paste, Select All & Deselect shortcuts
    const tag = document.activeElement ? document.activeElement.tagName : '';
    const isTyping = (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT');

    if (!isTyping && (e.ctrlKey || e.metaKey) && typeof SelectionTool !== 'undefined') {
      const k = e.key.toLowerCase();
      if (k === 'c' && SelectionTool.sel) { e.preventDefault(); SelectionTool.copy(app); return; }
      if (k === 'x' && SelectionTool.sel) { e.preventDefault(); SelectionTool.cut(app); return; }
      if (k === 'v' && SelectionTool.clipboard) { e.preventDefault(); SelectionTool.paste(app); return; }
      if (k === 'a') { e.preventDefault(); SelectionTool.selectAll(app); return; }
    }

    if (!isTyping && (e.key === 'Escape' || e.key === 'Enter') && typeof SelectionTool !== 'undefined' && SelectionTool.sel) {
      e.preventDefault();
      SelectionTool.commit(app);
      return;
    }

    // Arrow keys nudge active selection first, otherwise nudge entire canvas
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      if (isTyping) return;
      e.preventDefault();
      const dx = e.key === 'ArrowLeft' ? -1 : (e.key === 'ArrowRight' ? 1 : 0);
      const dy = e.key === 'ArrowUp' ? -1 : (e.key === 'ArrowDown' ? 1 : 0);

      if (typeof SelectionTool !== 'undefined' && SelectionTool.nudge(app, dx, dy)) return;
      app.shiftCanvas(dx, dy, e.shiftKey);
    }
  });
  
  const flipHBtn = document.getElementById('menu-flip-h');
  if (flipHBtn) {
    flipHBtn.onclick = () => {
      if (typeof SelectionTool !== 'undefined' && SelectionTool.flipActive(app, true)) return;
      const before = new Uint32Array(app.pixels);
      DrawingTools.flipHorizontal(app.pixels, app.gridWidth, app.gridHeight);
      if (app.hasPixelsChanged(before, app.pixels)) {
        app.render();
        app.commitChange(before, 'Flipped horizontally');
      }
    };
  }

  const flipVBtn = document.getElementById('menu-flip-v');
  if (flipVBtn) {
    flipVBtn.onclick = () => {
      if (typeof SelectionTool !== 'undefined' && SelectionTool.flipActive(app, false)) return;
      const before = new Uint32Array(app.pixels);
      DrawingTools.flipVertical(app.pixels, app.gridWidth, app.gridHeight);
      if (app.hasPixelsChanged(before, app.pixels)) {
        app.render();
        app.commitChange(before, 'Flipped vertically');
      }
    };
  }

  document.getElementById('menu-clear-white').onclick = () => {
    const before = new Uint32Array(app.pixels);
    app.pixels.fill(ColorEngine.WHITE_24);
    if (app.hasPixelsChanged(before, app.pixels)) {
      app.render();
      app.commitChange(before, 'Cleared to white');
    }
  };

  document.getElementById('menu-fill-current').onclick = () => {
    const before = new Uint32Array(app.pixels);
    app.pixels.fill(app.activeColor24);
    if (app.hasPixelsChanged(before, app.pixels)) {
      app.render();
      app.commitChange(before, 'Filled with active color');
    }
  };

  // Sync Filter menu state (disable Burn Raster Overlay when inner-gap raster is active)
  const burnRasterMenuBtn = document.getElementById('menu-filter-burn-raster');
  function syncFilterMenuState() {
    if (!burnRasterMenuBtn) return;
    const hasInnerRaster = (app.rasterStyle !== 0 && app.rasterThickness > 0);
    burnRasterMenuBtn.disabled = hasInnerRaster;
    burnRasterMenuBtn.title = hasInnerRaster
      ? 'Disabled while inner-gap Raster Style is active'
      : 'Paint raster lines directly onto pixels';
  }

  syncFilterMenuState();
  document.getElementById('raster-style').addEventListener('change', syncFilterMenuState);
  document.getElementById('raster-thickness').addEventListener('change', syncFilterMenuState);

  // Confirm before overwriting unsaved artwork
  const confirmDiscardUnsaved = () => {
    if (!app.hasUnsavedChanges) return true;
    return window.confirm('You have unsaved changes that will be lost. Continue?');
  };

  // Presets Menu
  document.querySelectorAll('#preset-menu-list button[data-preset-key]').forEach((btn) => {
    btn.onclick = () => {
      const preset = StudioConfig.PRESETS[btn.dataset.presetKey];
      if (!preset) return;
      if (!confirmDiscardUnsaved()) return;
      app.rasterStyle = preset.rasterStyle;
      app.rasterThickness = preset.rasterThickness;
      app.syncPresetDropdowns();
      app.resetDoc(preset.gridWidth, preset.gridHeight, preset.pixelScale);
      syncFilterMenuState();
      document.getElementById('status-msg').textContent = `Preset: ${preset.label}`;
    };
  });

  // New Image Modal with live "Image size: W × H px"
  const modal = document.getElementById('new-image-modal');
  const newW = document.getElementById('new-width');
  const newH = document.getElementById('new-height');
  const newS = document.getElementById('new-scale');
  const newR = document.getElementById('new-raster');
  const visibleLabel = document.getElementById('new-visible-size');
  const maxGrid = (typeof StudioConfig !== 'undefined') ? StudioConfig.LIMITS.MAX_GRID : 65535;

  const updateVisiblePreview = () => {
    const w = Math.max(1, Math.min(maxGrid, Number(newW.value) || 1));
    const h = Math.max(1, Math.min(maxGrid, Number(newH.value) || 1));
    const s = Math.max(1, Math.min(16, Number(newS.value) || 1));
    const r = Math.max(0, Math.min(s, Number(newR.value) || 0));
    const visW = (w * s) + ((w - 1) * r);
    const visH = (h * s) + ((h - 1) * r);
    visibleLabel.textContent = `Image size: ${visW} × ${visH} px`;
  };

  [newW, newH, newS, newR].forEach((inp) => {
    if (inp) inp.oninput = updateVisiblePreview;
  });

  document.getElementById('menu-new').onclick = () => {
    if (!confirmDiscardUnsaved()) return;
    newW.value = app.gridWidth;
    newH.value = app.gridHeight;
    newS.value = app.pixelScale;
    newR.value = app.rasterStyle === 0 ? 0 : app.rasterThickness;
    updateVisiblePreview();
    modal.classList.remove('hidden');
  };

  document.getElementById('modal-cancel-btn').onclick = () => modal.classList.add('hidden');
  document.getElementById('modal-create-btn').onclick = () => {
    const w = Math.max(1, Math.min(maxGrid, Number(newW.value) || 60));
    const h = Math.max(1, Math.min(maxGrid, Number(newH.value) || 50));
    const s = Math.max(1, Math.min(16, Number(newS.value) || 5));
    const r = Math.max(0, Math.min(s, Number(newR.value) || 0));

    app.rasterThickness = r;
    if (r === 0) {
      app.rasterStyle = 0;
    } else if (app.rasterStyle === 0) {
      app.rasterStyle = 1;
    }
    app.syncPresetDropdowns();
    app.resetDoc(w, h, s);
    syncFilterMenuState();
    modal.classList.add('hidden');
  };

  // File Save, Open & Restore Autosave
  document.getElementById('menu-save-pxi').onclick = () => app.saveFile();
  const restoreBtn = document.getElementById('menu-restore-tmp');
  if (restoreBtn) restoreBtn.onclick = () => app.restoreAutosave();

  const fileInput = document.getElementById('file-input-pxi');
  document.getElementById('menu-open').onclick = () => fileInput.click();
  fileInput.onchange = (e) => {
    if (e.target.files.length > 0) {
      app.loadFile(e.target.files.item(0)).then(() => syncFilterMenuState());
    }
    e.target.value = '';
  };

  // Adaptive Palette Modal
  const palModal = document.getElementById('palette-modal');
  document.getElementById('active-color-swatch').onclick = () => PaletteModal.open(app);
  document.getElementById('palette-close-btn').onclick = () => palModal.classList.add('hidden');
  palModal.onclick = (e) => { if (e.target === palModal) palModal.classList.add('hidden'); };

  // Pixelate / Downsample Modal
  const pixModal = document.getElementById('filter-pixelate-modal');
  const pixBlock = document.getElementById('filter-pix-block');
  const pixMethod = document.getElementById('filter-pix-method');
  const pixPreview = document.getElementById('filter-pix-preview');

  const updatePixPreview = () => {
    const b = Number(pixBlock.value) || 2;
    const nw = Math.max(1, Math.floor(app.gridWidth / b));
    const nh = Math.max(1, Math.floor(app.gridHeight / b));
    pixPreview.textContent = `New grid: ${nw} × ${nh} px`;
  };

  if (pixBlock) pixBlock.oninput = updatePixPreview;

  const openPixBtn = document.getElementById('menu-filter-pixelate');
  if (openPixBtn && pixModal) {
    openPixBtn.onclick = () => {
      updatePixPreview();
      pixModal.classList.remove('hidden');
    };
  }

  const cancelPixBtn = document.getElementById('filter-pix-cancel');
  if (cancelPixBtn && pixModal) {
    cancelPixBtn.onclick = () => pixModal.classList.add('hidden');
  }

  const applyPixBtn = document.getElementById('filter-pix-apply');
  if (applyPixBtn) {
    applyPixBtn.onclick = () => {
      if (typeof StudioFilters === 'undefined') return;
      const b = Number(pixBlock.value) || 2;
      const method = pixMethod.value || 'average';
      const beforeSnap = app.createDocSnapshot();
      const res = StudioFilters.downsample(app.pixels, app.gridWidth, app.gridHeight, b, method, app.paletteMode);

      app.gridWidth = res.gridWidth;
      app.gridHeight = res.gridHeight;
      app.pixels = res.pixels;
      app.pixelScale = Math.min(16, app.pixelScale * b);
      app.updateThicknessOptions();
      app.render();
      app.commitChange(beforeSnap, `Pixelated (${b}×${b}, ${method})`);
      pixModal.classList.add('hidden');
    };
  }

  // Burn Raster Overlay Modal
  const rastModal = document.getElementById('filter-raster-modal');
  if (burnRasterMenuBtn && rastModal) {
    burnRasterMenuBtn.onclick = () => {
      if (burnRasterMenuBtn.disabled) return;
      rastModal.classList.remove('hidden');
    };
  }

  const cancelRastBtn = document.getElementById('filter-rast-cancel');
  if (cancelRastBtn) cancelRastBtn.onclick = () => rastModal.classList.add('hidden');

  const applyRastBtn = document.getElementById('filter-rast-apply');
  if (applyRastBtn) {
    applyRastBtn.onclick = () => {
      if (typeof StudioFilters === 'undefined') return;
      const pattern = document.getElementById('filter-rast-style').value;
      const step = Number(document.getElementById('filter-rast-step').value) || 4;
      const colorSrc = document.getElementById('filter-rast-color').value;
      const lineCol = (colorSrc === 'raster') ? app.rasterColor24 : app.activeColor24;

      const before = new Uint32Array(app.pixels);
      StudioFilters.burnRasterOverlay(app.pixels, app.gridWidth, app.gridHeight, pattern, step, lineCol);
      if (app.hasPixelsChanged(before, app.pixels)) {
        app.render();
        app.commitChange(before, 'Burned raster overlay');
      }
      rastModal.classList.add('hidden');
    };
  }

  // Drag & Drop (.pxi files anywhere on window, preserving Undo stack)
  let dragDepth = 0;

  const isFileDrag = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');

  const setDropHighlight = (active) => {
    if (!app.viewport) return;
    app.viewport.style.outline = active ? '2px dashed #8d7ba8' : '';
    app.viewport.style.outlineOffset = active ? '-4px' : '';
  };

  window.addEventListener('dragenter', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragDepth++;
    setDropHighlight(true);
  });

  window.addEventListener('dragover', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });

  window.addEventListener('dragleave', (e) => {
    if (!isFileDrag(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) setDropHighlight(false);
  });

  window.addEventListener('drop', (e) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    dragDepth = 0;
    setDropHighlight(false);

    const files = Array.from(e.dataTransfer.files || []);
    const pxiFile = files.find((f) => f.name.toLowerCase().endsWith('.pxi')) || files.at(0);
    if (!pxiFile) return;

    app.loadFile(pxiFile, true).then(() => syncFilterMenuState());
  });

  if (typeof ResizeTool !== 'undefined') {
    ResizeTool.initUI(app);
  }

  // Status bar zoom reset & keyboard zoom shortcuts (+ / - / 0)
  const statusZoomEl = document.getElementById('status-zoom');
  if (statusZoomEl) {
    statusZoomEl.onclick = () => app.setZoom(1);
  }

  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;

    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      app.stepZoom(1);
    } else if (e.key === '-') {
      e.preventDefault();
      app.stepZoom(-1);
    } else if (e.key === '0') {
      e.preventDefault();
      app.setZoom(1);
    }
  });
}
