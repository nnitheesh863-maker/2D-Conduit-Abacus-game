/**
 * Conduit Abacus — 2D Strategy Puzzle Game
 * Modular vanilla JavaScript architecture (zero external dependencies).
 */

(() => {
  'use strict';

  /* =========================================================================
   * 1. CONSTANTS & LEVEL DEFINITIONS
   * ========================================================================= */
  const BEAD_STYLES = {
    add: {
      pos: { top: '#fb923c', bot: '#c2410c', border: '#fdba74', text: '#fff7ed' },
      gold: { top: '#fde047', bot: '#d97706', border: '#fef08a', text: '#1e1b4b' },
      neg: { top: '#f87171', bot: '#b91c1c', border: '#fca5a5', text: '#fef2f2' }
    },
    mul: { top: '#818cf8', bot: '#4338ca', border: '#a5b4fc', text: '#eef2ff' },
    route: { top: '#38bdf8', bot: '#0369a1', border: '#7dd3fc', text: '#f0f9ff' },
    split: { top: '#2dd4bf', bot: '#0f766e', border: '#5eead4', text: '#f0fdfa' }
  };

  const LEVELS = [
    {
      id: 1,
      name: 'First Spark',
      hint: 'Drag beads vertically along rods to bridge gaps and match target sums.',
      rows: 4,
      cols: 4,
      par: 2,
      sources: [{ row: 1, value: 2 }],
      sinks: [{ row: 1, target: 4 }],
      gaps: [[1, 1], [1, 2]],
      beads: [
        { id: 'b1', col: 1, row: 0, type: 'add', value: 1, label: '+1' },
        { id: 'b2', col: 2, row: 3, type: 'add', value: 1, label: '+1' }
      ]
    },
    {
      id: 2,
      name: 'Abacus Stack',
      hint: 'Beads on the same rod push each other and cannot pass through.',
      rows: 4,
      cols: 4,
      par: 2,
      sources: [
        { row: 1, value: 1 },
        { row: 2, value: 2 }
      ],
      sinks: [
        { row: 1, target: 3 },
        { row: 2, target: 4 }
      ],
      gaps: [[1, 1], [2, 2]],
      beads: [
        { id: 'b1', col: 1, row: 0, type: 'add', value: 2, label: '+2' },
        { id: 'b2', col: 1, row: 1, type: 'add', value: 1, label: '+1' },
        { id: 'b3', col: 2, row: 0, type: 'add', value: 1, label: '+1' }
      ]
    },
    {
      id: 3,
      name: 'Voltage Doubler',
      hint: 'Order matters: add before multiplying to reach 6.',
      rows: 4,
      cols: 4,
      par: 2,
      sources: [{ row: 1, value: 2 }],
      sinks: [{ row: 1, target: 6 }],
      gaps: [[1, 1], [1, 2]],
      beads: [
        { id: 'b1', col: 1, row: 0, type: 'add', value: 2, label: '+2' },
        { id: 'b2', col: 1, row: 3, type: 'add', value: 1, label: '+1' },
        { id: 'b3', col: 2, row: 3, type: 'mul', value: 2, label: '×2' }
      ]
    },
    {
      id: 4,
      name: 'Cross-Bus Router',
      hint: 'Router beads (▼ / ▲) deflect signals one row down or up.',
      rows: 4,
      cols: 5,
      par: 3,
      sources: [{ row: 0, value: 3 }],
      sinks: [{ row: 2, target: 5 }],
      gaps: [[0, 1], [2, 3]],
      beads: [
        { id: 'b1', col: 1, row: 2, type: 'route', value: 1, label: '▼' },
        { id: 'b2', col: 2, row: 3, type: 'route', value: 1, label: '▼' },
        { id: 'b3', col: 3, row: 0, type: 'add', value: 2, label: '+2' }
      ]
    },
    {
      id: 5,
      name: 'Precision Damper',
      hint: 'Use the crimson −1 damper to trim an amplified signal.',
      rows: 4,
      cols: 5,
      par: 3,
      sources: [
        { row: 1, value: 3 },
        { row: 2, value: 2 }
      ],
      sinks: [
        { row: 1, target: 5 },
        { row: 2, target: 3 }
      ],
      gaps: [[1, 1], [2, 2], [1, 3]],
      beads: [
        { id: 'b1', col: 1, row: 3, type: 'mul', value: 2, label: '×2' },
        { id: 'b2', col: 2, row: 0, type: 'add', value: 1, label: '+1' },
        { id: 'b3', col: 3, row: 0, type: 'add', value: -1, label: '−1' }
      ]
    },
    {
      id: 6,
      name: 'Signal Merge',
      hint: 'Signals entering the same cell from different rows add together.',
      rows: 5,
      cols: 5,
      par: 3,
      sources: [
        { row: 1, value: 2 },
        { row: 3, value: 3 }
      ],
      sinks: [{ row: 2, target: 7 }],
      gaps: [[1, 1], [3, 1], [2, 3]],
      beads: [
        { id: 'b1', col: 1, row: 0, type: 'route', value: 1, label: '▼' },
        { id: 'b2', col: 1, row: 4, type: 'route', value: -1, label: '▲' },
        { id: 'b3', col: 3, row: 0, type: 'add', value: 2, label: '+2' }
      ]
    },
    {
      id: 7,
      name: 'Twin Channels',
      hint: 'Balance two independent channels without crossing wires.',
      rows: 5,
      cols: 5,
      par: 3,
      sources: [
        { row: 1, value: 1 },
        { row: 3, value: 4 }
      ],
      sinks: [
        { row: 1, target: 4 },
        { row: 3, target: 6 }
      ],
      gaps: [[1, 1], [3, 2], [1, 3]],
      beads: [
        { id: 'b1', col: 1, row: 2, type: 'add', value: 1, label: '+1' },
        { id: 'b2', col: 2, row: 0, type: 'add', value: 2, label: '+2' },
        { id: 'b3', col: 3, row: 4, type: 'mul', value: 2, label: '×2' }
      ]
    },
    {
      id: 8,
      name: 'Triple Bus',
      hint: 'Coordinate three rows simultaneously across stacked rods.',
      rows: 5,
      cols: 5,
      par: 3,
      sources: [
        { row: 0, value: 2 },
        { row: 2, value: 1 },
        { row: 4, value: 3 }
      ],
      sinks: [
        { row: 0, target: 4 },
        { row: 2, target: 4 },
        { row: 4, target: 3 }
      ],
      gaps: [[0, 1], [2, 2], [4, 2], [4, 3]],
      beads: [
        { id: 'b1', col: 1, row: 2, type: 'add', value: 2, label: '+2' },
        { id: 'b2', col: 2, row: 3, type: 'add', value: 3, label: '+3' },
        { id: 'b3', col: 2, row: 4, type: 'add', value: 1, label: '+1' },
        { id: 'b4', col: 3, row: 1, type: 'add', value: -1, label: '−1' }
      ]
    },
    {
      id: 9,
      name: 'The Prism',
      hint: 'Splitter beads (⑂) duplicate a signal both one row up and one row down.',
      rows: 5,
      cols: 6,
      par: 4,
      sources: [{ row: 2, value: 2 }],
      sinks: [
        { row: 1, target: 6 },
        { row: 3, target: 3 }
      ],
      gaps: [[2, 1], [2, 2], [1, 3], [3, 3]],
      beads: [
        { id: 'b1', col: 1, row: 0, type: 'mul', value: 2, label: '×2' },
        { id: 'b2', col: 2, row: 4, type: 'split', value: 0, label: '⑂' },
        { id: 'b3', col: 3, row: 0, type: 'add', value: 2, label: '+2' },
        { id: 'b4', col: 3, row: 4, type: 'add', value: -1, label: '−1' }
      ]
    },
    {
      id: 10,
      name: 'Grand Abacus',
      hint: 'Route, merge, amplify, and fine-tune to stabilize the master circuit.',
      rows: 5,
      cols: 6,
      par: 6,
      sources: [
        { row: 0, value: 1 },
        { row: 2, value: 3 },
        { row: 4, value: 2 }
      ],
      sinks: [
        { row: 1, target: 8 },
        { row: 3, target: 6 }
      ],
      gaps: [[0, 1], [1, 2], [2, 3], [1, 4], [3, 4]],
      beads: [
        { id: 'b1', col: 1, row: 2, type: 'route', value: 1, label: '▼' },
        { id: 'b2', col: 1, row: 3, type: 'route', value: -1, label: '▲' },
        { id: 'b3', col: 2, row: 4, type: 'add', value: 3, label: '+3' },
        { id: 'b4', col: 3, row: 0, type: 'route', value: 1, label: '▼' },
        { id: 'b5', col: 4, row: 2, type: 'mul', value: 2, label: '×2' },
        { id: 'b6', col: 4, row: 4, type: 'add', value: 1, label: '+1' }
      ]
    }
  ];

  /* =========================================================================
   * 2. AUDIO ENGINE (Procedural Web Audio API)
   * ========================================================================= */
  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    _ensureCtx() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playClack(pitch = 320) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    }

    playLock() {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.06);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    playVictory() {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const now = ctx.currentTime + idx * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.36);
      });
    }
  }

  /* =========================================================================
   * 3. SIMULATION ENGINE (Deterministic Conduit-Abacus Solver)
   * ========================================================================= */
  class SimulationEngine {
    static evaluate(level, beads) {
      const { rows, cols, sources, sinks, gaps } = level;

      // Build lookup maps
      const gapSet = new Set(gaps.map(([r, c]) => `${r},${c}`));
      const beadMap = new Map();
      for (const b of beads) {
        beadMap.set(`${b.row},${b.col}`, b);
      }

      // incoming[r][c] accumulates signal values arriving at cell (r, c)
      const incoming = Array.from({ length: rows }, () => Array(cols).fill(null));
      for (const src of sources) {
        if (src.row >= 0 && src.row < rows) {
          incoming[src.row][0] = (incoming[src.row][0] ?? 0) + src.value;
        }
      }

      const outgoing = Array.from({ length: rows }, () => Array(cols).fill(null));
      const segments = []; // { fromCol, fromRow, toCol, toRow, value }

      // Record source entry segments
      for (const src of sources) {
        segments.push({
          fromCol: -0.65,
          fromRow: src.row,
          toCol: 0,
          toRow: src.row,
          value: src.value
        });
      }

      // Propagate strictly left-to-right
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const inVal = incoming[r][c];
          if (inVal === null) continue;

          const key = `${r},${c}`;
          const isGap = gapSet.has(key);
          const bead = beadMap.get(key);

          // A gap blocks signal unless bridged by a bead
          if (isGap && !bead) {
            continue;
          }

          let outVal = inVal;
          let targetRows = [r];

          if (bead) {
            if (bead.type === 'add') {
              outVal = inVal + bead.value;
            } else if (bead.type === 'mul') {
              outVal = inVal * bead.value;
            } else if (bead.type === 'route') {
              targetRows = [r + bead.value];
            } else if (bead.type === 'split') {
              targetRows = [r - 1, r + 1];
            }
          }

          outgoing[r][c] = outVal;

          for (const tr of targetRows) {
            if (tr < 0 || tr >= rows) continue;
            if (c + 1 < cols) {
              incoming[tr][c + 1] = (incoming[tr][c + 1] ?? 0) + outVal;
              segments.push({
                fromCol: c,
                fromRow: r,
                toCol: c + 1,
                toRow: tr,
                value: outVal
              });
            } else {
              // Exiting right edge into potential sink
              segments.push({
                fromCol: c,
                fromRow: r,
                toCol: cols - 0.35,
                toRow: tr,
                value: outVal,
                isExit: true,
                exitRow: tr
              });
            }
          }
        }
      }

      // Evaluate sink outputs (signals exiting col = cols - 1 at tr === sink.row)
      const exitTotals = Array(rows).fill(null);
      for (const seg of segments) {
        if (seg.isExit) {
          exitTotals[seg.exitRow] = (exitTotals[seg.exitRow] ?? 0) + seg.value;
        }
      }

      const sinkResults = sinks.map((s) => {
        const current = exitTotals[s.row];
        const matched = current !== null && current === s.target;
        return {
          row: s.row,
          target: s.target,
          current,
          matched,
          overloaded: current !== null && current > s.target
        };
      });

      const allSolved = sinkResults.length > 0 && sinkResults.every((s) => s.matched);

      return {
        incoming,
        outgoing,
        segments,
        sinkResults,
        allSolved
      };
    }
  }

  /* =========================================================================
   * 4. GAME STATE
   * ========================================================================= */
  class GameState {
    constructor() {
      this.levelIndex = 0;
      this.beads = [];
      this.moves = 0;
      this.undoStack = [];
      this.selectedBeadId = null;
      this.phase = 'PLAYING'; // PLAYING | LEVEL_COMPLETE
      this.sim = null;
      this.progress = this._loadProgress();
    }

    _loadProgress() {
      try {
        const raw = localStorage.getItem('conduit_abacus_progress');
        return raw ? JSON.parse(raw) : {};
      } catch {
        return {};
      }
    }

    _saveProgress() {
      try {
        localStorage.setItem('conduit_abacus_progress', JSON.stringify(this.progress));
      } catch {
        // Ignore storage errors
      }
    }

    get level() {
      return LEVELS[this.levelIndex];
    }

    loadLevel(index) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      const lvl = this.level;
      this.beads = lvl.beads.map((b) => ({
        ...b,
        visualRow: b.row // Smoothly animated row position
      }));
      this.moves = 0;
      this.undoStack = [];
      this.selectedBeadId = this.beads[0]?.id ?? null;
      this.phase = 'PLAYING';
      this.recompute();
    }

    recompute() {
      this.sim = SimulationEngine.evaluate(this.level, this.beads);
      if (this.sim.allSolved && this.phase === 'PLAYING') {
        this.phase = 'LEVEL_COMPLETE';
        const stars = this.computeStars();
        const prev = this.progress[this.level.id] || 0;
        if (stars > prev) {
          this.progress[this.level.id] = stars;
          this._saveProgress();
        }
      }
    }

    computeStars() {
      const par = this.level.par;
      if (this.moves <= par) return 3;
      if (this.moves <= par + 2) return 2;
      return 1;
    }

    snapshotRows() {
      return this.beads.map((b) => ({ id: b.id, row: b.row }));
    }

    commitMove(prevSnapshot) {
      const changed = prevSnapshot.some((snap) => {
        const cur = this.beads.find((b) => b.id === snap.id);
        return cur && cur.row !== snap.row;
      });
      if (!changed) return false;
      this.undoStack.push(prevSnapshot);
      this.moves += 1;
      this.recompute();
      return true;
    }

    undo() {
      if (this.undoStack.length === 0 || this.phase !== 'PLAYING') return false;
      const prev = this.undoStack.pop();
      for (const snap of prev) {
        const bead = this.beads.find((b) => b.id === snap.id);
        if (bead) bead.row = snap.row;
      }
      this.moves = Math.max(0, this.moves - 1);
      this.recompute();
      return true;
    }

    /**
     * Computes valid row bounds and pushed positions for moving `beadId` to `desiredRow`
     * on its vertical rod, respecting abacus non-passing constraints.
     */
    moveBeadWithPush(beadId, desiredRow, baseRowsMap = null) {
      const target = this.beads.find((b) => b.id === beadId);
      if (!target) return false;

      const rodBeads = this.beads
        .filter((b) => b.col === target.col)
        .sort((a, b) => {
          const ra = baseRowsMap ? baseRowsMap.get(a.id) : a.row;
          const rb = baseRowsMap ? baseRowsMap.get(b.id) : b.row;
          return ra - rb;
        });

      const idx = rodBeads.findIndex((b) => b.id === beadId);
      const minRow = idx;
      const maxRow = this.level.rows - 1 - (rodBeads.length - 1 - idx);
      const clampedRow = Math.max(minRow, Math.min(maxRow, desiredRow));

      // Reset to base positions if provided (used during live drag)
      if (baseRowsMap) {
        for (const b of rodBeads) {
          b.row = baseRowsMap.get(b.id);
        }
      }

      target.row = clampedRow;

      // Push beads above upward if overlapping
      for (let i = idx - 1; i >= 0; i--) {
        if (rodBeads[i].row >= rodBeads[i + 1].row) {
          rodBeads[i].row = rodBeads[i + 1].row - 1;
        }
      }

      // Push beads below downward if overlapping
      for (let i = idx + 1; i < rodBeads.length; i++) {
        if (rodBeads[i].row <= rodBeads[i - 1].row) {
          rodBeads[i].row = rodBeads[i - 1].row + 1;
        }
      }

      return true;
    }
  }

  /* =========================================================================
   * 5. INPUT MANAGER (Pointer Drag + Keyboard Navigation)
   * ========================================================================= */
  class InputManager {
    constructor(canvas, engine) {
      this.canvas = canvas;
      this.engine = engine;
      this.dragging = null; // { beadId, startY, baseRowsMap }
      this.hoverBeadId = null;

      this._bindEvents();
    }

    _getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      };
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', (e) => this._onPointerUp(e));
      window.addEventListener('pointercancel', (e) => this._onPointerUp(e));
      window.addEventListener('keydown', (e) => this._onKeyDown(e));
    }

    _onPointerDown(e) {
      if (this.engine.state.phase !== 'PLAYING') return;
      const pt = this._getCanvasPoint(e);
      const hit = this.engine.renderer.hitTestBead(pt.x, pt.y, this.engine.state);
      if (!hit) return;

      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.classList.add('dragging');
      this.engine.state.selectedBeadId = hit.id;

      const baseRowsMap = new Map();
      const prevSnapshot = this.engine.state.snapshotRows();
      for (const b of this.engine.state.beads) {
        baseRowsMap.set(b.id, b.row);
      }

      this.dragging = {
        beadId: hit.id,
        lastRow: hit.row,
        baseRowsMap,
        prevSnapshot
      };
      this.engine.audio.playClack(380);
    }

    _onPointerMove(e) {
      const pt = this._getCanvasPoint(e);
      if (!this.dragging) {
        const hit = this.engine.renderer.hitTestBead(pt.x, pt.y, this.engine.state);
        this.hoverBeadId = hit ? hit.id : null;
        this.canvas.style.cursor = hit ? 'grab' : 'default';
        return;
      }

      const desiredRow = this.engine.renderer.yToRow(pt.y, this.engine.state.level);
      const bead = this.engine.state.beads.find((b) => b.id === this.dragging.beadId);
      if (!bead) return;

      this.engine.state.moveBeadWithPush(
        this.dragging.beadId,
        desiredRow,
        this.dragging.baseRowsMap
      );

      if (bead.row !== this.dragging.lastRow) {
        this.dragging.lastRow = bead.row;
        this.engine.audio.playClack(290 + bead.row * 25);
        this.engine.state.recompute();
      }
    }

    _onPointerUp() {
      if (!this.dragging) return;
      this.canvas.classList.remove('dragging');
      const { prevSnapshot } = this.dragging;
      this.dragging = null;

      const committed = this.engine.state.commitMove(prevSnapshot);
      if (committed) {
        this.engine.onStateChanged();
      }
    }

    _onKeyDown(e) {
      if (this.engine.state.phase !== 'PLAYING') return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      const key = e.key.toLowerCase();
      if (key === 'z') {
        e.preventDefault();
        if (this.engine.state.undo()) {
          this.engine.audio.playClack(240);
          this.engine.onStateChanged();
        }
        return;
      }
      if (key === 'r') {
        e.preventDefault();
        this.engine.resetLevel();
        return;
      }
      if (key === 'tab') {
        e.preventDefault();
        const beads = this.engine.state.beads;
        if (beads.length === 0) return;
        const idx = beads.findIndex((b) => b.id === this.engine.state.selectedBeadId);
        const nextIdx = (idx + (e.shiftKey ? -1 : 1) + beads.length) % beads.length;
        this.engine.state.selectedBeadId = beads[nextIdx].id;
        this.engine.audio.playClack(420);
        return;
      }

      const delta = key === 'arrowup' || key === 'w' ? -1 : key === 'arrowdown' || key === 's' ? 1 : 0;
      if (delta !== 0 && this.engine.state.selectedBeadId) {
        e.preventDefault();
        const bead = this.engine.state.beads.find((b) => b.id === this.engine.state.selectedBeadId);
        if (!bead) return;
        const prevSnapshot = this.engine.state.snapshotRows();
        this.engine.state.moveBeadWithPush(bead.id, bead.row + delta);
        if (this.engine.state.commitMove(prevSnapshot)) {
          this.engine.audio.playClack(310);
          this.engine.onStateChanged();
        }
      }
    }
  }

  /* =========================================================================
   * 6. RENDERER (HTML5 Canvas 2D)
   * ========================================================================= */
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.width = 800;
      this.height = 500;
      this.layout = null;
      this.time = 0;
      this.particles = [];
    }

    resize() {
      const parent = this.canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.width = Math.max(320, rect.width);
      this.height = Math.max(320, rect.height);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    computeLayout(level) {
      const padX = Math.min(115, this.width * 0.16);
      const padY = 44;
      const boardW = this.width - padX * 2;
      const boardH = this.height - padY * 2;
      const cellW = boardW / level.cols;
      const cellH = boardH / level.rows;

      this.layout = { padX, padY, boardW, boardH, cellW, cellH };
      return this.layout;
    }

    cellCenter(col, row) {
      const { padX, padY, cellW, cellH } = this.layout;
      return {
        x: padX + (col + 0.5) * cellW,
        y: padY + (row + 0.5) * cellH
      };
    }

    yToRow(y, level) {
      if (!this.layout) return 0;
      const { padY, cellH } = this.layout;
      const raw = Math.floor((y - padY) / cellH);
      return Math.max(0, Math.min(level.rows - 1, raw));
    }

    hitTestBead(x, y, state) {
      if (!this.layout) return null;
      const rx = Math.min(34, this.layout.cellW * 0.36);
      const ry = Math.min(22, this.layout.cellH * 0.34);

      for (const bead of state.beads) {
        const { x: bx, y: by } = this.cellCenter(bead.col, bead.visualRow);
        const dx = (x - bx) / (rx + 6);
        const dy = (y - by) / (ry + 6);
        if (dx * dx + dy * dy <= 1) {
          return bead;
        }
      }
      return null;
    }

    spawnCelebration() {
      const colors = ['#38bdf8', '#fbbf24', '#10b981', '#a78bfa'];
      for (let i = 0; i < 48; i++) {
        const angle = (Math.PI * 2 * i) / 48 + Math.random() * 0.2;
        const speed = 90 + Math.random() * 190;
        this.particles.push({
          x: this.width / 2,
          y: this.height / 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 1.0,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 4
        });
      }
    }

    update(dt, state) {
      this.time += dt;

      // Smoothly interpolate bead visualRow toward logical row
      const lerpFactor = Math.min(1, dt * 18);
      for (const bead of state.beads) {
        bead.visualRow += (bead.row - bead.visualRow) * lerpFactor;
      }

      // Update celebration particles
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        p.life -= dt * 0.9;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    render(state, hoverBeadId) {
      const ctx = this.ctx;
      const level = state.level;
      this.computeLayout(level);

      ctx.clearRect(0, 0, this.width, this.height);
      this._drawBoardFrame(level);
      this._drawTracksAndGaps(level);
      this._drawAbacusRods(level);
      this._drawSignalFlows(state);
      this._drawSourcesAndSinks(state);
      this._drawBeads(state, hoverBeadId);
      this._drawParticles();
    }

    _drawBoardFrame(level) {
      const ctx = this.ctx;
      const { padX, padY, boardW, boardH, cellW, cellH } = this.layout;

      // Subtle inner grid plate
      ctx.save();
      ctx.fillStyle = 'rgba(10, 15, 25, 0.72)';
      ctx.strokeStyle = 'rgba(217, 164, 65, 0.22)';
      ctx.lineWidth = 2;
      this._roundRect(ctx, padX - 10, padY - 10, boardW + 20, boardH + 20, 14);
      ctx.fill();
      ctx.stroke();

      // Subtle cell dots
      ctx.fillStyle = 'rgba(148, 163, 184, 0.12)';
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const x = padX + (c + 0.5) * cellW;
          const y = padY + (r + 0.5) * cellH;
          ctx.beginPath();
          ctx.arc(x, y, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawTracksAndGaps(level) {
      const ctx = this.ctx;
      const { padX, cellW } = this.layout;
      const gapSet = new Set(level.gaps.map(([r, c]) => `${r},${c}`));

      ctx.save();
      for (let r = 0; r < level.rows; r++) {
        const y = this.cellCenter(0, r).y;
        // Base horizontal conduit bus
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(padX - 24, y);
        ctx.lineTo(padX + level.cols * cellW + 24, y);
        ctx.stroke();

        // Draw gap sockets
        for (let c = 0; c < level.cols; c++) {
          if (!gapSet.has(`${r},${c}`)) continue;
          const cx = this.cellCenter(c, r).x;
          const w = Math.min(44, cellW * 0.52);
          const h = 20;

          ctx.fillStyle = '#090d16';
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([4, 3]);
          this._roundRect(ctx, cx - w / 2, y - h / 2, w, h, 6);
          ctx.fill();
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();
    }

    _drawAbacusRods(level) {
      const ctx = this.ctx;
      const { padY, boardH } = this.layout;

      ctx.save();
      for (let c = 0; c < level.cols; c++) {
        const x = this.cellCenter(c, 0).x;
        const grad = ctx.createLinearGradient(x - 4, 0, x + 4, 0);
        grad.addColorStop(0, '#78552b');
        grad.addColorStop(0.5, '#eab308');
        grad.addColorStop(1, '#713f12');

        ctx.fillStyle = grad;
        ctx.fillRect(x - 3, padY - 6, 6, boardH + 12);
      }
      ctx.restore();
    }

    _drawSignalFlows(state) {
      const ctx = this.ctx;
      const { segments } = state.sim;

      ctx.save();
      for (const seg of segments) {
        const p1 = this.cellCenter(seg.fromCol, seg.fromRow);
        const p2 = this.cellCenter(seg.toCol, seg.toRow);

        // Glowing energized wire
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.78)';
        ctx.lineWidth = 4.5;
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        if (seg.fromRow !== seg.toRow) {
          const midX = (p1.x + p2.x) / 2;
          ctx.bezierCurveTo(midX, p1.y, midX, p2.y, p2.x, p2.y);
        } else {
          ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Animated pulse dot traveling along segment
        const t = (this.time * 1.35) % 1;
        let px, py;
        if (seg.fromRow !== seg.toRow) {
          const midX = (p1.x + p2.x) / 2;
          px = this._cubicBezier(p1.x, midX, midX, p2.x, t);
          py = this._cubicBezier(p1.y, p1.y, p2.y, p2.y, t);
        } else {
          px = p1.x + (p2.x - p1.x) * t;
          py = p1.y + (p2.y - p1.y) * t;
        }
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Midpoint value badge on internal segments
        if (!seg.isExit && seg.fromCol >= 0) {
          const mx = (p1.x + p2.x) / 2;
          const my = (p1.y + p2.y) / 2 - 12;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = 1;
          this._roundRect(ctx, mx - 12, my - 9, 24, 18, 5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#7dd3fc';
          ctx.font = '700 11px Inter, system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(seg.value), mx, my);
        }
      }
      ctx.restore();
    }

    _drawSourcesAndSinks(state) {
      const ctx = this.ctx;
      const { padX, boardW } = this.layout;
      const { sources } = state.level;
      const { sinkResults } = state.sim;

      ctx.save();
      // Left Sources
      for (const src of sources) {
        const y = this.cellCenter(0, src.row).y;
        const x = padX - 54;
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        this._roundRect(ctx, x - 24, y - 18, 48, 36, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#bae6fd';
        ctx.font = '800 14px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`+${src.value}`, x, y);
      }

      // Right Target Sinks
      for (const sink of sinkResults) {
        const y = this.cellCenter(0, sink.row).y;
        const x = padX + boardW + 54;
        const stroke = sink.matched
          ? '#10b981'
          : sink.overloaded
            ? '#ef4444'
            : '#f59e0b';

        ctx.fillStyle = sink.matched ? 'rgba(16, 185, 129, 0.16)' : '#0f172a';
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2.2;
        if (sink.matched) {
          ctx.shadowColor = '#10b981';
          ctx.shadowBlur = 12;
        }
        this._roundRect(ctx, x - 30, y - 20, 60, 40, 10);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        const curText = sink.current === null ? '—' : String(sink.current);
        ctx.fillStyle = sink.matched ? '#6ee7b7' : '#f8fafc';
        ctx.font = '800 13px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${curText}/${sink.target}`, x, y);
      }
      ctx.restore();
    }

    _drawBeads(state, hoverBeadId) {
      const ctx = this.ctx;
      const rx = Math.min(34, this.layout.cellW * 0.36);
      const ry = Math.min(22, this.layout.cellH * 0.34);

      ctx.save();
      for (const bead of state.beads) {
        const { x, y } = this.cellCenter(bead.col, bead.visualRow);
        const isSelected = bead.id === state.selectedBeadId;
        const isHovered = bead.id === hoverBeadId;

        let palette;
        if (bead.type === 'add') {
          if (bead.value < 0) palette = BEAD_STYLES.add.neg;
          else if (bead.value >= 2) palette = BEAD_STYLES.add.gold;
          else palette = BEAD_STYLES.add.pos;
        } else {
          palette = BEAD_STYLES[bead.type];
        }

        // Selection / hover halo
        if (isSelected || isHovered) {
          ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(255,255,255,0.45)';
          ctx.lineWidth = isSelected ? 2.5 : 1.5;
          this._roundRect(ctx, x - rx - 4, y - ry - 4, (rx + 4) * 2, (ry + 4) * 2, ry + 4);
          ctx.stroke();
        }

        // 3D Bead body
        const grad = ctx.createLinearGradient(x, y - ry, x, y + ry);
        grad.addColorStop(0, palette.top);
        grad.addColorStop(1, palette.bot);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 4;
        ctx.fillStyle = grad;
        ctx.strokeStyle = palette.border;
        ctx.lineWidth = 1.6;

        this._roundRect(ctx, x - rx, y - ry, rx * 2, ry * 2, ry);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.stroke();

        // Top specular highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
        this._roundRect(ctx, x - rx * 0.65, y - ry + 3, rx * 1.3, 5, 3);
        ctx.fill();

        // Label
        ctx.fillStyle = palette.text;
        ctx.font = '800 14px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bead.label, x, y + 1);
      }
      ctx.restore();
    }

    _drawParticles() {
      const ctx = this.ctx;
      ctx.save();
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }

    _cubicBezier(p0, p1, p2, p3, t) {
      const u = 1 - t;
      return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    }
  }

  /* =========================================================================
   * 7. GAME ENGINE & UI CONTROLLER
   * ========================================================================= */
  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.state = new GameState();
      this.audio = new AudioEngine();
      this.renderer = new Renderer(this.canvas);
      this.input = new InputManager(this.canvas, this);

      this.lastTime = performance.now();
      this.prevMatchedCount = 0;

      this._bindUI();
      this.renderer.resize();
      window.addEventListener('resize', () => this.renderer.resize());

      this.loadLevel(0);
      requestAnimationFrame((ts) => this._loop(ts));
    }

    _bindUI() {
      this.elLevel = document.getElementById('hud-level');
      this.elMoves = document.getElementById('hud-moves');
      this.elPar = document.getElementById('hud-par');
      this.elTitle = document.getElementById('level-title');
      this.elHint = document.getElementById('level-hint');

      this.btnUndo = document.getElementById('btn-undo');
      this.btnReset = document.getElementById('btn-reset');
      this.btnLevels = document.getElementById('btn-levels');
      this.btnHelp = document.getElementById('btn-help');
      this.btnMute = document.getElementById('btn-mute');

      this.modalComplete = document.getElementById('modal-complete');
      this.modalLevels = document.getElementById('modal-levels');
      this.modalHelp = document.getElementById('modal-help');

      this.btnUndo.addEventListener('click', () => {
        if (this.state.undo()) {
          this.audio.playClack(240);
          this.onStateChanged();
        }
      });

      this.btnReset.addEventListener('click', () => this.resetLevel());

      this.btnMute.addEventListener('click', () => {
        this.audio.muted = !this.audio.muted;
        this.btnMute.textContent = this.audio.muted ? '🔇' : '🔊';
      });

      this.btnLevels.addEventListener('click', () => this.openLevelsModal());
      document.getElementById('btn-close-levels').addEventListener('click', () => {
        this.modalLevels.classList.add('hidden');
      });

      this.btnHelp.addEventListener('click', () => {
        this.modalHelp.classList.remove('hidden');
      });
      document.getElementById('btn-close-help').addEventListener('click', () => {
        this.modalHelp.classList.add('hidden');
      });
      document.getElementById('btn-start-play').addEventListener('click', () => {
        this.modalHelp.classList.add('hidden');
      });

      document.getElementById('btn-replay').addEventListener('click', () => {
        this.modalComplete.classList.add('hidden');
        this.resetLevel();
      });

      document.getElementById('btn-next').addEventListener('click', () => {
        this.modalComplete.classList.add('hidden');
        const nextIdx = (this.state.levelIndex + 1) % LEVELS.length;
        this.loadLevel(nextIdx);
      });
    }

    loadLevel(index) {
      this.modalComplete.classList.add('hidden');
      this.state.loadLevel(index);
      this.prevMatchedCount = this.state.sim.sinkResults.filter((s) => s.matched).length;
      this.syncHUD();
    }

    resetLevel() {
      this.audio.playClack(200);
      this.loadLevel(this.state.levelIndex);
    }

    onStateChanged() {
      const matchedCount = this.state.sim.sinkResults.filter((s) => s.matched).length;
      if (matchedCount > this.prevMatchedCount && this.state.phase === 'PLAYING') {
        this.audio.playLock();
      }
      this.prevMatchedCount = matchedCount;

      this.syncHUD();

      if (this.state.phase === 'LEVEL_COMPLETE') {
        this.audio.playVictory();
        this.renderer.spawnCelebration();
        this._showCompleteModal();
      }
    }

    syncHUD() {
      const lvl = this.state.level;
      this.elLevel.textContent = `${lvl.id} / ${LEVELS.length}`;
      this.elMoves.textContent = String(this.state.moves);
      this.elPar.textContent = String(lvl.par);
      this.elTitle.textContent = `${String(lvl.id).padStart(2, '0')} · ${lvl.name}`;
      this.elHint.textContent = lvl.hint;
      this.btnUndo.disabled = this.state.undoStack.length === 0 || this.state.phase !== 'PLAYING';
    }

    _showCompleteModal() {
      const stars = this.state.computeStars();
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      document.getElementById('complete-stars').textContent = starStr;
      document.getElementById('complete-stats').textContent =
        `Solved in ${this.state.moves} move${this.state.moves === 1 ? '' : 's'} (Par ${this.state.level.par})`;

      const btnNext = document.getElementById('btn-next');
      btnNext.textContent =
        this.state.levelIndex === LEVELS.length - 1 ? 'Play Again from 01 →' : 'Next Level →';

      setTimeout(() => {
        if (this.state.phase === 'LEVEL_COMPLETE') {
          this.modalComplete.classList.remove('hidden');
        }
      }, 420);
    }

    openLevelsModal() {
      const grid = document.getElementById('levels-grid');
      grid.innerHTML = '';
      LEVELS.forEach((lvl, idx) => {
        const stars = this.state.progress[lvl.id] || 0;
        const tile = document.createElement('button');
        tile.className = 'level-tile' + (idx === this.state.levelIndex ? ' active' : '');
        tile.innerHTML = `
          <div class="level-tile-num">LEVEL ${String(lvl.id).padStart(2, '0')}</div>
          <div class="level-tile-name">${lvl.name}</div>
          <div class="level-tile-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        `;
        tile.addEventListener('click', () => {
          this.modalLevels.classList.add('hidden');
          this.loadLevel(idx);
        });
        grid.appendChild(tile);
      });
      this.modalLevels.classList.remove('hidden');
    }

    _loop(ts) {
      const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
      this.lastTime = ts;

      this.renderer.update(dt, this.state);
      this.renderer.render(this.state, this.input.hoverBeadId);

      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new GameEngine();
  });
})();
