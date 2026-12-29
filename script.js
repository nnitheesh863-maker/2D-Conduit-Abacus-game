/**
 * Conduit Abacus — 2D Strategy Puzzle Game
 * Modular vanilla JavaScript architecture (zero external dependencies).
 * Includes:
 *  - Animated futuristic background canvas (BackgroundRenderer)
 *  - Deterministic left-to-right conduit solver (SimulationEngine)
 *  - Game state with undo stack & localStorage persistence (GameState)
 *  - Pointer/Touch drag + Keyboard controls (InputManager)
 *  - Reusable HiDPI Canvas 2D drawing primitives for rods, beads,
 *    conduit channels, connection nodes, and destination points (Renderer)
 */

(() => {
  'use strict';

  /* =========================================================================
   * 1. CONSTANTS & LEVEL DEFINITIONS
   * ========================================================================= */
  const BEAD_STYLES = {
    add: {
      pos: { top: '#fb923c', mid: '#ea580c', bot: '#9a3412', border: '#fdba74', glow: '#fb923c', text: '#fff7ed' },
      gold: { top: '#fef08a', mid: '#eab308', bot: '#a16207', border: '#fef9c3', glow: '#facc15', text: '#1e1b4b' },
      neg: { top: '#fb7185', mid: '#e11d48', bot: '#881337', border: '#fda4af', glow: '#f43f5e', text: '#fff1f2' }
    },
    mul: { top: '#a5b4fc', mid: '#6366f1', bot: '#312e81', border: '#c7d2fe', glow: '#818cf8', text: '#eef2ff' },
    div: { top: '#f0abfc', mid: '#a21caf', bot: '#581c87', border: '#f5d0fe', glow: '#d946ef', text: '#fdf4ff' },
    route: { top: '#7dd3fc', mid: '#0284c7', bot: '#0c4a6e', border: '#bae6fd', glow: '#38bdf8', text: '#f0f9ff' },
    split: { top: '#5eead4', mid: '#0d9488', bot: '#134e4a', border: '#99f6e4', glow: '#2dd4bf', text: '#f0fdfa' }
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
    },
    {
      id: 11,
      name: 'Quantum Citadel',
      hint: 'Amplify, split, clear the ≥8 gate, and balance both sinks using ×2, ⑂, +2, and ÷2.',
      rows: 5,
      cols: 6,
      par: 5,
      sources: [{ row: 2, value: 4 }],
      sinks: [
        { row: 1, target: 10 },
        { row: 3, target: 4 }
      ],
      gaps: [[2, 1], [2, 2], [1, 3], [3, 3]],
      blockedNodes: [[0, 4], [4, 4]],
      gates: [{ row: 1, col: 4, min: 8 }],
      beads: [
        { id: 'b1', col: 1, row: 0, type: 'mul', value: 2, label: '×2' },
        { id: 'b2', col: 2, row: 4, type: 'split', value: 0, label: '⑂' },
        { id: 'b3', col: 3, row: 0, type: 'add', value: 2, label: '+2' },
        { id: 'b4', col: 3, row: 4, type: 'div', value: 2, label: '÷2' }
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
        if (AudioCtx) this.ctx = new AudioCtx();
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
   * 3. ANIMATED BACKGROUND RENDERER (#bg-canvas)
   * ========================================================================= */
  class BackgroundRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.time = 0;
      this.enabled = true;
      this.motes = [];

      if (this.canvas) {
        this.resize();
        this._initMotes();
        window.addEventListener('resize', () => this.resize());
      }
    }

    resize() {
      if (!this.canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _initMotes() {
      this.motes = Array.from({ length: 34 }, () => ({
        x: Math.random() * this.width,
        y: Math.random() * this.height,
        r: 1.2 + Math.random() * 2.2,
        vx: (Math.random() - 0.5) * 14,
        vy: -8 - Math.random() * 14,
        color: Math.random() > 0.35 ? 'rgba(56, 189, 248, 0.32)' : 'rgba(251, 191, 36, 0.25)'
      }));
    }

    update(dt) {
      if (!this.ctx || !this.enabled) return;
      this.time += dt;
      for (const m of this.motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y < -10) {
          m.y = this.height + 10;
          m.x = Math.random() * this.width;
        }
        if (m.x < -10) m.x = this.width + 10;
        if (m.x > this.width + 10) m.x = -10;
      }
    }

    render() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      // Subtle deep gradient backdrop
      const grad = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.25, 40,
        this.width * 0.5, this.height * 0.5, Math.max(this.width, this.height) * 0.78
      );
      grad.addColorStop(0, '#0f1b33');
      grad.addColorStop(0.55, '#070c18');
      grad.addColorStop(1, '#03050a');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      if (!this.enabled) return;

      // Drifting subtle circuit grid
      const spacing = 56;
      const offsetY = (this.time * 12) % spacing;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.055)';
      ctx.lineWidth = 1;
      for (let x = 0; x < this.width; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, this.height);
        ctx.stroke();
      }
      for (let y = offsetY - spacing; y < this.height; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(this.width, y);
        ctx.stroke();
      }

      // Floating energy motes
      for (const m of this.motes) {
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /* =========================================================================
   * 4. NUMERICAL ENGINE & SIMULATION ENGINE
   * ========================================================================= */
  class NumericalEngine {
    static applyOperation(current, bead) {
      if (!bead) return current;
      if (bead.type === 'add') return current + bead.value;
      if (bead.type === 'sub') return current - bead.value;
      if (bead.type === 'mul') return current * bead.value;
      if (bead.type === 'div') {
        if (!bead.value) return current;
        const result = current / bead.value;
        return Number.isInteger(result) ? result : Math.round(result * 100) / 100;
      }
      return current;
    }

    static checkTarget(current, target) {
      if (current === null || current === undefined) {
        return { matched: false, delta: -target, overloaded: false, underloaded: true, status: 'empty' };
      }
      const delta = current - target;
      const matched = Math.abs(delta) < 1e-9;
      return {
        matched,
        delta,
        overloaded: delta > 0,
        underloaded: delta < 0,
        status: matched ? 'matched' : delta > 0 ? 'overloaded' : 'underloaded'
      };
    }

    static evaluateRod(beads, col, incoming) {
      const onRod = beads
        .filter((b) => b.col === col)
        .sort((a, b) => a.row - b.row);

      let addSum = 0;
      for (const b of onRod) {
        if (b.type === 'add') addSum += b.value;
        else if (b.type === 'sub') addSum -= b.value;
      }
      const activeCount = onRod.filter((b) => incoming[b.row][col] !== null).length;
      return { col, count: onRod.length, addSum, activeCount, beads: onRod };
    }
  }

  class SimulationEngine {
    static evaluate(level, beads, customRoutes = null) {
      const { rows, cols, sources, sinks, gaps } = level;

      const gapSet = new Set(gaps.map(([r, c]) => `${r},${c}`));
      const blockedNodeSet = new Set((level.blockedNodes || []).map(([r, c]) => `${r},${c}`));
      const gateMap = new Map((level.gates || []).map((g) => [`${g.row},${g.col}`, g]));
      const beadMap = new Map();
      for (const b of beads) {
        beadMap.set(`${b.row},${b.col}`, b);
      }

      const incoming = Array.from({ length: rows }, () => Array(cols).fill(null));
      for (const src of sources) {
        if (src.row >= 0 && src.row < rows) {
          incoming[src.row][0] = (incoming[src.row][0] ?? 0) + src.value;
        }
      }

      const outgoing = Array.from({ length: rows }, () => Array(cols).fill(null));
      const segments = [];

      for (const src of sources) {
        segments.push({
          fromCol: -0.7,
          fromRow: src.row,
          toCol: 0,
          toRow: src.row,
          value: src.value,
          isEntry: true
        });
      }

      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const inVal = incoming[r][c];
          if (inVal === null) continue;

          const key = `${r},${c}`;
          const isGap = gapSet.has(key);
          const bead = beadMap.get(key);

          if (isGap && !bead) continue;
          if (blockedNodeSet.has(key)) continue;
          const gate = gateMap.get(key);
          if (gate && inVal < gate.min) continue;

          let outVal = inVal;
          let targetRows = [r];

          if (bead) {
            if (bead.type === 'route') {
              targetRows = [r + bead.value];
            } else if (bead.type === 'split') {
              targetRows = [r - 1, r + 1];
            } else {
              outVal = NumericalEngine.applyOperation(inVal, bead);
            }
          } else if (customRoutes && customRoutes.has(key)) {
            targetRows = [customRoutes.get(key)];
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
              segments.push({
                fromCol: c,
                fromRow: r,
                toCol: cols - 0.3,
                toRow: tr,
                value: outVal,
                isExit: true,
                exitRow: tr
              });
            }
          }
        }
      }

      const exitTotals = Array(rows).fill(null);
      for (const seg of segments) {
        if (seg.isExit) {
          exitTotals[seg.exitRow] = (exitTotals[seg.exitRow] ?? 0) + seg.value;
        }
      }

      const sinkResults = sinks.map((s) => {
        const current = exitTotals[s.row];
        const check = NumericalEngine.checkTarget(current, s.target);
        return {
          row: s.row,
          target: s.target,
          current,
          ...check
        };
      });

      // Validate every gap connection and endpoint before accepting the route
      const blockedGaps = [];
      for (const [r, c] of gaps) {
        if (incoming[r][c] !== null && !beadMap.has(`${r},${c}`)) {
          blockedGaps.push(`${r},${c}`);
        }
      }
      const blockedSet = new Set(blockedGaps);
      const hasOverload = sinkResults.some((s) => s.overloaded);
      const allSolved =
        sinkResults.length > 0 &&
        sinkResults.every((s) => s.matched) &&
        !hasOverload;

      // Dynamically calculate per-rod bead counts and numeric sums
      const rodValues = Array.from({ length: cols }, (_, c) =>
        NumericalEngine.evaluateRod(beads, c, incoming)
      );

      return {
        incoming,
        outgoing,
        segments,
        sinkResults,
        allSolved,
        rodValues,
        blockedSet,
        blockedNodeSet,
        gateMap
      };
    }
  }

  /* =========================================================================
   * 5. GAME STATE & SETTINGS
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
      this.progress = this._loadJSON('conduit_abacus_progress', {});
      this.bestMoves = this._loadJSON('conduit_abacus_best_moves', {});
      this.settings = Object.assign(
        { sound: true, bgAnim: true, showValues: true, pulseSpeed: 1.35 },
        this._loadJSON('conduit_abacus_settings', {})
      );
    }

    _loadJSON(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch {
        return fallback;
      }
    }

    _saveJSON(key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch {
        // Ignore storage errors
      }
    }

    saveSettings() {
      this._saveJSON('conduit_abacus_settings', this.settings);
    }

    clearProgress() {
      this.progress = {};
      this.bestMoves = {};
      this._saveJSON('conduit_abacus_progress', this.progress);
      this._saveJSON('conduit_abacus_best_moves', this.bestMoves);
    }

    isLevelUnlocked(index) {
      if (index === 0) return true;
      const prevLvl = LEVELS[index - 1];
      return Boolean(prevLvl && (this.progress[prevLvl.id] || 0) > 0);
    }

    totalStars() {
      return Object.values(this.progress).reduce((sum, s) => sum + (Number(s) || 0), 0);
    }

    get level() {
      return LEVELS[this.levelIndex];
    }

    loadLevel(index) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      const lvl = this.level;
      this.beads = lvl.beads.map((b) => ({ ...b, visualRow: b.row }));
      this.moves = 0;
      this.undoStack = [];
      this.customRoutes = new Map(); // "r,c" -> targetRow in col+1
      this.levelStartTime = performance.now();
      this.lastElapsedSec = 0;
      this.selectedBeadId = this.beads[0]?.id ?? null;
      this.phase = 'PLAYING';
      this.recompute();
    }

    recompute() {
      this.sim = SimulationEngine.evaluate(this.level, this.beads, this.customRoutes);
      if (this.sim.allSolved && this.phase === 'PLAYING') {
        this.phase = 'LEVEL_COMPLETE';
        this.lastElapsedSec = Math.max(1, Math.round((performance.now() - this.levelStartTime) / 1000));
        const stars = this.computeStars();
        const prev = this.progress[this.level.id] || 0;
        if (stars > prev) {
          this.progress[this.level.id] = stars;
          this._saveJSON('conduit_abacus_progress', this.progress);
        }
        const prevBest = this.bestMoves[this.level.id];
        if (prevBest === undefined || this.moves < prevBest) {
          this.bestMoves[this.level.id] = this.moves;
          this._saveJSON('conduit_abacus_best_moves', this.bestMoves);
        }
      } else if (this.phase === 'PLAYING' && this.moves >= this.level.par + 4) {
        this.phase = 'GAME_OVER';
      }
    }

    computeStars() {
      const par = this.level.par;
      if (this.moves <= par) return 3;
      if (this.moves <= par + 2) return 2;
      return 1;
    }

    computeScore() {
      const par = this.level.par;
      const base = 1000;
      const moveBonus = Math.max(0, (par - this.moves + 2) * 150);
      const speedBonus = Math.max(0, 300 - this.lastElapsedSec * 5);
      const total = base + moveBonus + speedBonus;
      const rating =
        this.moves <= par && this.lastElapsedSec <= 30
          ? 'S+'
          : this.moves <= par
            ? 'S'
            : this.moves <= par + 2
              ? 'A'
              : 'B';
      const badge =
        this.moves <= par && this.lastElapsedSec <= 25
          ? '⚡ Speedster'
          : this.moves <= par
            ? '🎯 Precision Master'
            : '🏆 Circuit Architect';
      return { total, timeSec: this.lastElapsedSec, moveBonus, speedBonus, rating, badge };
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

      if (baseRowsMap) {
        for (const b of rodBeads) b.row = baseRowsMap.get(b.id);
      }

      target.row = clampedRow;

      for (let i = idx - 1; i >= 0; i--) {
        if (rodBeads[i].row >= rodBeads[i + 1].row) {
          rodBeads[i].row = rodBeads[i + 1].row - 1;
        }
      }
      for (let i = idx + 1; i < rodBeads.length; i++) {
        if (rodBeads[i].row <= rodBeads[i - 1].row) {
          rodBeads[i].row = rodBeads[i - 1].row + 1;
        }
      }
      return true;
    }
  }

  /* =========================================================================
   * 6. INPUT MANAGER (Pointer Drag + Keyboard Navigation)
   * ========================================================================= */
  class InputManager {
    constructor(canvas, engine) {
      this.canvas = canvas;
      this.engine = engine;
      this.dragging = null;
      this.routeDrag = null; // { fromCol, fromRow, curX, curY, validTarget }
      this.routeFlash = null; // { fromCol, fromRow, toX, toY, ok, until }
      this.hoverBeadId = null;
      this._bindEvents();
    }

    _getCanvasPoint(e) {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    _bindEvents() {
      this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
      this.canvas.addEventListener('contextmenu', (e) => this._onContextMenu(e));
      window.addEventListener('pointermove', (e) => this._onPointerMove(e));
      window.addEventListener('pointerup', () => this._onPointerUp());
      window.addEventListener('pointercancel', () => this._onPointerUp());
      window.addEventListener('keydown', (e) => this._onKeyDown(e));
    }

    _onContextMenu(e) {
      e.preventDefault();
      if (!this.engine.isPlayingScreen() || this.engine.state.phase !== 'PLAYING') return;
      const pt = this._getCanvasPoint(e);
      const node = this.engine.renderer.hitTestNode(pt.x, pt.y, this.engine.state.level);
      if (!node) return;
      const key = `${node.row},${node.col}`;
      if (this.engine.state.customRoutes.has(key)) {
        this.engine.state.customRoutes.delete(key);
        this.engine.state.recompute();
        this.engine.audio.playClack(200);
        this.engine.onStateChanged();
      }
    }

    _onPointerDown(e) {
      if (!this.engine.isPlayingScreen() || this.engine.state.phase !== 'PLAYING') return;
      const pt = this._getCanvasPoint(e);
      const hit = this.engine.renderer.hitTestBead(pt.x, pt.y, this.engine.state);
      if (!hit) {
        // Start mouse-based conduit routing from an empty board node
        if (e.button === 0) {
          const node = this.engine.renderer.hitTestNode(pt.x, pt.y, this.engine.state.level);
          const blockedNodes = this.engine.state.sim.blockedNodeSet;
          if (
            node &&
            node.col < this.engine.state.level.cols - 1 &&
            !(blockedNodes && blockedNodes.has(`${node.row},${node.col}`))
          ) {
            this.canvas.setPointerCapture(e.pointerId);
            this.routeDrag = {
              fromCol: node.col,
              fromRow: node.row,
              curX: pt.x,
              curY: pt.y,
              validTarget: null
            };
            this.engine.audio.playClack(460);
          }
        }
        return;
      }

      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.classList.add('dragging');
      this.engine.state.selectedBeadId = hit.id;

      const baseRowsMap = new Map();
      const prevSnapshot = this.engine.state.snapshotRows();
      for (const b of this.engine.state.beads) baseRowsMap.set(b.id, b.row);

      this.dragging = { beadId: hit.id, lastRow: hit.row, baseRowsMap, prevSnapshot };
      this.engine.audio.playClack(380);
    }

    _onPointerMove(e) {
      const pt = this._getCanvasPoint(e);
      if (this.routeDrag) {
        this.routeDrag.curX = pt.x;
        this.routeDrag.curY = pt.y;
        const target = this.engine.renderer.hitTestNode(pt.x, pt.y, this.engine.state.level);
        const blockedNodes = this.engine.state.sim.blockedNodeSet;
        if (
          target &&
          target.col === this.routeDrag.fromCol + 1 &&
          target.row >= 0 &&
          target.row < this.engine.state.level.rows &&
          !(blockedNodes && blockedNodes.has(`${target.row},${target.col}`))
        ) {
          this.routeDrag.validTarget = target;
        } else {
          this.routeDrag.validTarget = null;
        }
        return;
      }
      if (!this.dragging) {
        if (!this.engine.isPlayingScreen()) {
          this.hoverBeadId = null;
          return;
        }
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
      if (this.routeDrag) {
        const rd = this.routeDrag;
        this.routeDrag = null;
        if (rd.validTarget) {
          const key = `${rd.fromRow},${rd.fromCol}`;
          // Replace any existing route from this node cleanly (no invalid overlaps)
          this.engine.state.customRoutes.set(key, rd.validTarget.row);
          this.engine.state.recompute();
          this.engine.audio.playLock();
          this.engine.onStateChanged();
          this.routeFlash = {
            fromCol: rd.fromCol,
            fromRow: rd.fromRow,
            toCol: rd.validTarget.col,
            toRow: rd.validTarget.row,
            ok: true,
            until: performance.now() + 450
          };
        } else {
          this.engine.audio.playClack(150);
          this.routeFlash = {
            fromCol: rd.fromCol,
            fromRow: rd.fromRow,
            toX: rd.curX,
            toY: rd.curY,
            ok: false,
            until: performance.now() + 350
          };
        }
        return;
      }
      if (!this.dragging) return;
      this.canvas.classList.remove('dragging');
      const { prevSnapshot } = this.dragging;
      this.dragging = null;

      if (this.engine.state.commitMove(prevSnapshot)) {
        this.engine.onStateChanged();
      }
    }

    _onKeyDown(e) {
      if (!this.engine.isPlayingScreen() || this.engine.state.phase !== 'PLAYING') return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

      const key = e.key.toLowerCase();
      if (key === 'escape' && this.routeDrag) {
        this.routeDrag = null;
        this.engine.audio.playClack(160);
        return;
      }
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
   * 7. REUSABLE CANVAS 2D RENDERER
   *    Modular drawing helpers for: board frame, conduit channels,
   *    connection nodes, abacus rods, numerical beads, and destination points.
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
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.width = Math.max(300, rect.width);
      this.height = Math.max(300, rect.height);
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    computeLayout(level) {
      const padX = Math.max(76, Math.min(130, this.width * 0.16));
      const padY = Math.max(36, Math.min(54, this.height * 0.1));
      const boardW = Math.max(160, this.width - padX * 2);
      const boardH = Math.max(160, this.height - padY * 2);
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
      return Math.max(0, Math.min(level.rows - 1, Math.floor((y - padY) / cellH)));
    }

    getBeadRadii() {
      return {
        rx: Math.max(20, Math.min(36, this.layout.cellW * 0.36)),
        ry: Math.max(14, Math.min(24, this.layout.cellH * 0.34))
      };
    }

    hitTestBead(x, y, state) {
      if (!this.layout) return null;
      const { rx, ry } = this.getBeadRadii();
      for (const bead of state.beads) {
        const { x: bx, y: by } = this.cellCenter(bead.col, bead.visualRow);
        const dx = (x - bx) / (rx + 8);
        const dy = (y - by) / (ry + 8);
        if (dx * dx + dy * dy <= 1) return bead;
      }
      return null;
    }

    hitTestNode(x, y, level) {
      if (!this.layout) return null;
      const radius = Math.max(18, Math.min(28, Math.min(this.layout.cellW, this.layout.cellH) * 0.32));
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const center = this.cellCenter(c, r);
          const dx = x - center.x;
          const dy = y - center.y;
          if (dx * dx + dy * dy <= radius * radius) {
            return { col: c, row: r };
          }
        }
      }
      return null;
    }

    spawnCelebration() {
      const colors = ['#38bdf8', '#fbbf24', '#10b981', '#a78bfa', '#2dd4bf'];
      for (let i = 0; i < 56; i++) {
        const angle = (Math.PI * 2 * i) / 56 + Math.random() * 0.2;
        const speed = 90 + Math.random() * 210;
        this.particles.push({
          x: this.width / 2,
          y: this.height / 2,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 50,
          life: 1.0,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 4.5
        });
      }
    }

    update(dt, state) {
      this.time += dt;
      const lerpFactor = Math.min(1, dt * 18);
      for (const bead of state.beads) {
        bead.visualRow += (bead.row - bead.visualRow) * lerpFactor;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 220 * dt;
        p.life -= dt * 0.9;
        if (p.life <= 0) this.particles.splice(i, 1);
      }
    }

    render(state, hoverBeadId, routeDrag = null, routeFlash = null) {
      const ctx = this.ctx;
      const level = state.level;
      this.computeLayout(level);
      ctx.clearRect(0, 0, this.width, this.height);

      // 1. Interactive Board Frame & Boundary
      this.drawBoardFrame(ctx, level);

      // 2. Horizontal Conduit Channels (inactive tracks)
      for (let r = 0; r < level.rows; r++) {
        this.drawConduitChannel(ctx, r, level.cols);
      }

      // 3. Connection Nodes (regular junctions, gap sockets, blocked nodes & numerical gates)
      const gapSet = new Set(level.gaps.map(([r, c]) => `${r},${c}`));
      const blockedSet = state.sim.blockedSet || new Set();
      const blockedNodeSet = state.sim.blockedNodeSet || new Set();
      const gateMap = state.sim.gateMap || new Map();
      for (let r = 0; r < level.rows; r++) {
        for (let c = 0; c < level.cols; c++) {
          const key = `${r},${c}`;
          const isGap = gapSet.has(key);
          const active = state.sim.incoming[r][c] !== null;
          const isBlocked = blockedSet.has(key);
          this.drawConnectionNode(ctx, c, r, isGap, active, isBlocked);
          if (blockedNodeSet.has(key)) {
            this.drawBlockedNode(ctx, c, r);
          } else if (gateMap.has(key)) {
            this.drawGateNode(ctx, c, r, gateMap.get(key), state.sim.incoming[r][c]);
          }
        }
      }

      // 4. Vertical Metallic Abacus Rods + Dynamic Rod Value Readouts
      for (let c = 0; c < level.cols; c++) {
        this.drawAbacusRod(ctx, c);
        if (state.sim.rodValues && state.sim.rodValues[c]) {
          this.drawRodReadout(ctx, state.sim.rodValues[c]);
        }
      }

      // 5. Energized Conduit Segments & Pulse Particles
      for (const seg of state.sim.segments) {
        this.drawActiveConduit(ctx, seg, state.settings);
      }

      // 6. Left Emitter Sources & Right Destination Points
      for (const src of level.sources) {
        this.drawSourceEmitter(ctx, src);
      }
      for (const sink of state.sim.sinkResults) {
        this.drawDestinationPoint(ctx, sink);
      }

      // 7. Numerical Beads (with hover/selected interactive boundaries)
      for (const bead of state.beads) {
        const isSelected = bead.id === state.selectedBeadId;
        const isHovered = bead.id === hoverBeadId;
        this.drawNumericalBead(ctx, bead, isSelected, isHovered);
      }

      // 8. Custom Route Drag Preview & Validation Flash
      if (routeDrag || routeFlash) {
        this.drawRouteFeedback(ctx, routeDrag, routeFlash);
      }

      // 9. Celebration Particles
      this.drawParticles(ctx);
    }

    drawRouteFeedback(ctx, routeDrag, routeFlash) {
      ctx.save();
      if (routeDrag) {
        const p1 = this.cellCenter(routeDrag.fromCol, routeDrag.fromRow);
        const p2 = routeDrag.validTarget
          ? this.cellCenter(routeDrag.validTarget.col, routeDrag.validTarget.row)
          : { x: routeDrag.curX, y: routeDrag.curY };
        const isOk = Boolean(routeDrag.validTarget);
        ctx.strokeStyle = isOk ? '#10b981' : '#f43f5e';
        ctx.lineWidth = 4;
        ctx.setLineDash(isOk ? [] : [7, 5]);
        ctx.shadowColor = isOk ? '#10b981' : '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        const midX = (p1.x + p2.x) / 2;
        ctx.bezierCurveTo(midX, p1.y, midX, p2.y, p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      if (routeFlash && performance.now() < routeFlash.until) {
        const p1 = this.cellCenter(routeFlash.fromCol, routeFlash.fromRow);
        const p2 =
          routeFlash.toCol !== undefined
            ? this.cellCenter(routeFlash.toCol, routeFlash.toRow)
            : { x: routeFlash.toX, y: routeFlash.toY };
        ctx.strokeStyle = routeFlash.ok ? 'rgba(16, 185, 129, 0.85)' : 'rgba(244, 63, 94, 0.85)';
        ctx.lineWidth = 5;
        ctx.shadowColor = routeFlash.ok ? '#10b981' : '#f43f5e';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawBoardFrame(ctx, level) {
      const { padX, padY, boardW, boardH } = this.layout;
      ctx.save();
      ctx.fillStyle = 'rgba(7, 12, 22, 0.78)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 18;
      this.roundRect(ctx, padX - 12, padY - 12, boardW + 24, boardH + 24, 16);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.stroke();

      // Subtle inner brass rail along top and bottom
      const railGrad = ctx.createLinearGradient(padX, 0, padX + boardW, 0);
      railGrad.addColorStop(0, '#78350f');
      railGrad.addColorStop(0.5, '#f59e0b');
      railGrad.addColorStop(1, '#78350f');
      ctx.fillStyle = railGrad;
      this.roundRect(ctx, padX - 6, padY - 12, boardW + 12, 5, 2.5);
      ctx.fill();
      this.roundRect(ctx, padX - 6, padY + boardH + 7, boardW + 12, 5, 2.5);
      ctx.fill();

      // Subtle row index labels on far inner margin
      ctx.fillStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.font = '700 10px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      for (let r = 0; r < level.rows; r++) {
        const y = this.cellCenter(0, r).y;
        ctx.fillText(`R${r + 1}`, padX - 2, y - this.layout.cellH * 0.34);
      }
      ctx.restore();
    }

    drawConduitChannel(ctx, row, cols) {
      const { padX, cellW } = this.layout;
      const y = this.cellCenter(0, row).y;
      ctx.save();
      ctx.strokeStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(padX - 26, y);
      ctx.lineTo(padX + cols * cellW + 26, y);
      ctx.stroke();

      // Inner dark channel groove
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(padX - 26, y);
      ctx.lineTo(padX + cols * cellW + 26, y);
      ctx.stroke();
      ctx.restore();
    }

    drawConnectionNode(ctx, col, row, isGap, isActive, isBlocked = false) {
      const { x, y } = this.cellCenter(col, row);
      ctx.save();
      if (isGap) {
        const w = Math.min(48, this.layout.cellW * 0.54);
        const h = Math.min(24, this.layout.cellH * 0.36);
        ctx.fillStyle = isBlocked ? 'rgba(244, 63, 94, 0.14)' : '#050811';
        ctx.strokeStyle = isBlocked
          ? '#f43f5e'
          : isActive
            ? '#fbbf24'
            : 'rgba(245, 158, 11, 0.72)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 3]);
        if (isBlocked) {
          ctx.shadowColor = '#f43f5e';
          ctx.shadowBlur = 12;
        } else if (isActive) {
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 10;
        }
        this.roundRect(ctx, x - w / 2, y - h / 2, w, h, 7);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);

        if (isBlocked) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#fda4af';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x - 5, y - 5);
          ctx.lineTo(x + 5, y + 5);
          ctx.moveTo(x + 5, y - 5);
          ctx.lineTo(x - 5, y + 5);
          ctx.stroke();
        }
      } else {
        // Expanding pulse ring on active connection nodes
        if (isActive) {
          const pulse = (this.time * 1.6 + col * 0.25 + row * 0.15) % 1;
          ctx.strokeStyle = `rgba(56, 189, 248, ${(1 - pulse) * 0.65})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 5 + pulse * 10, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = isActive ? 'rgba(56, 189, 248, 0.92)' : 'rgba(100, 116, 139, 0.45)';
        ctx.strokeStyle = isActive ? '#bae6fd' : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = 1.4;
        if (isActive) {
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
        }
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    drawAbacusRod(ctx, col) {
      const { padY, boardH } = this.layout;
      const x = this.cellCenter(col, 0).x;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;

      const grad = ctx.createLinearGradient(x - 4, 0, x + 4, 0);
      grad.addColorStop(0, '#451a03');
      grad.addColorStop(0.32, '#d97706');
      grad.addColorStop(0.55, '#fef08a');
      grad.addColorStop(0.8, '#b45309');
      grad.addColorStop(1, '#451a03');

      ctx.fillStyle = grad;
      ctx.fillRect(x - 3.5, padY - 8, 7, boardH + 16);

      // Metallic end caps
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.fillStyle = '#fde68a';
      this.roundRect(ctx, x - 6, padY - 11, 12, 6, 3);
      ctx.fill();
      this.roundRect(ctx, x - 6, padY + boardH + 5, 12, 6, 3);
      ctx.fill();
      ctx.restore();
    }

    drawBlockedNode(ctx, col, row) {
      const { x, y } = this.cellCenter(col, row);
      ctx.save();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.16)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      this.roundRect(ctx, x - 16, y - 14, 32, 28, 7);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fda4af';
      ctx.font = '800 14px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⊘', x, y + 0.5);
      ctx.restore();
    }

    drawGateNode(ctx, col, row, gate, inVal) {
      const { x, y } = this.cellCenter(col, row);
      const passed = inVal !== null && inVal >= gate.min;
      const color = passed ? '#10b981' : '#fbbf24';
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      this.roundRect(ctx, x - 19, y - 12, 38, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = color;
      ctx.font = '800 11px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`≥${gate.min}`, x, y + 0.5);
      ctx.restore();
    }

    drawRodReadout(ctx, info) {
      const { padY, boardH } = this.layout;
      const x = this.cellCenter(info.col, 0).x;
      const y = padY + boardH + 22;
      const sumText = info.addSum > 0 ? `+${info.addSum}` : String(info.addSum);
      const isLit = info.activeCount > 0;

      ctx.save();
      ctx.fillStyle = isLit ? 'rgba(56, 189, 248, 0.16)' : 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = isLit ? 'rgba(56, 189, 248, 0.55)' : 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, x - 24, y - 9, 48, 18, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = isLit ? '#7dd3fc' : '#94a3b8';
      ctx.font = '700 10.5px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`Σ ${sumText}`, x, y + 0.5);
      ctx.restore();
    }

    drawActiveConduit(ctx, seg, settings) {
      const p1 = this.cellCenter(seg.fromCol, seg.fromRow);
      const p2 = this.cellCenter(seg.toCol, seg.toRow);
      const speed = Number(settings.pulseSpeed) || 1.35;

      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      if (seg.fromRow !== seg.toRow) {
        const midX = (p1.x + p2.x) / 2;
        ctx.bezierCurveTo(midX, p1.y, midX, p2.y, p2.x, p2.y);
      } else {
        ctx.lineTo(p2.x, p2.y);
      }
      ctx.stroke();

      // Core highlight filament
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Staggered animated energy particles travelling along the conduit
      const isCurved = seg.fromRow !== seg.toRow;
      const midX = (p1.x + p2.x) / 2;
      const samplePoint = (t) =>
        isCurved
          ? {
              x: this.cubicBezier(p1.x, midX, midX, p2.x, t),
              y: this.cubicBezier(p1.y, p1.y, p2.y, p2.y, t)
            }
          : {
              x: p1.x + (p2.x - p1.x) * t,
              y: p1.y + (p2.y - p1.y) * t
            };

      for (let i = 0; i < 3; i++) {
        const t = (this.time * speed * 0.75 + i / 3) % 1;
        const pt = samplePoint(t);
        ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(125, 211, 252, 0.9)';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = i === 0 ? 10 : 6;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, i === 0 ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // Directional arrow at segment midpoint
      const a0 = samplePoint(0.46);
      const a1 = samplePoint(0.54);
      const angle = Math.atan2(a1.y - a0.y, a1.x - a0.x);
      ctx.save();
      ctx.translate(a1.x, a1.y);
      ctx.rotate(angle);
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath();
      ctx.moveTo(5, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Live charge badge
      if (settings.showValues && !seg.isExit && !seg.isEntry) {
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2 - 14;
        ctx.fillStyle = 'rgba(7, 11, 20, 0.94)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, mx - 13, my - 9, 26, 18, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#7dd3fc';
        ctx.font = '800 11px Rajdhani, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(seg.value), mx, my + 0.5);
      }
      ctx.restore();
    }

    drawSourceEmitter(ctx, src) {
      const { padX } = this.layout;
      const y = this.cellCenter(0, src.row).y;
      const x = padX - 48;
      const w = 48;
      const h = 36;

      ctx.save();
      ctx.shadowColor = 'rgba(56, 189, 248, 0.45)';
      ctx.shadowBlur = 12;
      const grad = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
      grad.addColorStop(0, '#0f2544');
      grad.addColorStop(1, '#081224');
      ctx.fillStyle = grad;
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      this.roundRect(ctx, x - w / 2, y - h / 2, w, h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#bae6fd';
      ctx.font = '800 15px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`+${src.value}`, x, y + 0.5);
      ctx.restore();
    }

    drawDestinationPoint(ctx, sink) {
      const { padX, boardW } = this.layout;
      const y = this.cellCenter(0, sink.row).y;
      const x = padX + boardW + 50;
      const w = 62;
      const h = 40;

      const color = sink.matched ? '#10b981' : sink.overloaded ? '#f43f5e' : '#fbbf24';
      ctx.save();
      ctx.shadowColor = color;
      ctx.shadowBlur = sink.matched ? 18 : 8;
      const grad = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
      grad.addColorStop(0, sink.matched ? 'rgba(16, 185, 129, 0.28)' : 'rgba(15, 23, 42, 0.95)');
      grad.addColorStop(1, sink.matched ? 'rgba(6, 78, 59, 0.45)' : 'rgba(7, 11, 20, 0.98)');
      ctx.fillStyle = grad;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      this.roundRect(ctx, x - w / 2, y - h / 2, w, h, 10);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      const curText = sink.current === null ? '—' : String(sink.current);
      ctx.fillStyle = sink.matched ? '#6ee7b7' : '#f8fafc';
      ctx.font = '800 14px Rajdhani, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${curText}/${sink.target}`, x, y + 0.5);
      ctx.restore();
    }

    drawNumericalBead(ctx, bead, isSelected, isHovered) {
      const { rx, ry } = this.getBeadRadii();
      const { x, y } = this.cellCenter(bead.col, bead.visualRow);

      let palette;
      if (bead.type === 'add') {
        if (bead.value < 0) palette = BEAD_STYLES.add.neg;
        else if (bead.value >= 2) palette = BEAD_STYLES.add.gold;
        else palette = BEAD_STYLES.add.pos;
      } else {
        palette = BEAD_STYLES[bead.type];
      }

      ctx.save();
      // Clearly visible interactive boundary ring
      if (isSelected || isHovered) {
        ctx.strokeStyle = isSelected ? '#38bdf8' : 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = isSelected ? 2.6 : 1.8;
        ctx.shadowColor = isSelected ? '#38bdf8' : '#ffffff';
        ctx.shadowBlur = isSelected ? 12 : 6;
        this.roundRect(ctx, x - rx - 5, y - ry - 5, (rx + 5) * 2, (ry + 5) * 2, ry + 5);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Metallic 3D bead body with drop shadow
      const grad = ctx.createLinearGradient(x, y - ry, x, y + ry);
      grad.addColorStop(0, palette.top);
      grad.addColorStop(0.5, palette.mid);
      grad.addColorStop(1, palette.bot);

      ctx.shadowColor = 'rgba(0, 0, 0, 0.68)';
      ctx.shadowBlur = 10;
      ctx.shadowOffsetY = 5;
      ctx.fillStyle = grad;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.8;
      this.roundRect(ctx, x - rx, y - ry, rx * 2, ry * 2, ry);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.stroke();

      // Top glossy specular highlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      this.roundRect(ctx, x - rx * 0.68, y - ry + 3, rx * 1.36, Math.max(4, ry * 0.24), 4);
      ctx.fill();

      // Label
      ctx.fillStyle = palette.text;
      ctx.font = `800 ${Math.max(13, Math.round(ry * 0.72))}px Rajdhani, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(bead.label, x, y + 1);
      ctx.restore();
    }

    drawParticles(ctx) {
      ctx.save();
      for (const p of this.particles) {
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    roundRect(ctx, x, y, w, h, r) {
      const radius = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + radius, y);
      ctx.arcTo(x + w, y, x + w, y + h, radius);
      ctx.arcTo(x + w, y + h, x, y + h, radius);
      ctx.arcTo(x, y + h, x, y, radius);
      ctx.arcTo(x, y, x + w, y, radius);
      ctx.closePath();
    }

    cubicBezier(p0, p1, p2, p3, t) {
      const u = 1 - t;
      return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
    }
  }

  /* =========================================================================
   * 8. GAME ENGINE & UI CONTROLLER
   * ========================================================================= */
  class GameEngine {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      this.bgRenderer = new BackgroundRenderer(document.getElementById('bg-canvas'));
      this.state = new GameState();
      this.audio = new AudioEngine();
      this.renderer = new Renderer(this.canvas);
      this.input = new InputManager(this.canvas, this);

      this.activeScreen = 'menu'; // menu | game | exit
      this.lastTime = performance.now();
      this.prevMatchedCount = 0;

      this._applySettings();
      this._bindUI();
      this.loadLevel(0);
      this._updateMenuProgress();
      window.addEventListener('resize', () => this.renderer.resize());

      requestAnimationFrame((ts) => this._loop(ts));
    }

    isPlayingScreen() {
      return this.activeScreen === 'game';
    }

    _showScreen(name) {
      this.activeScreen = name;
      this.screenMenu.classList.toggle('hidden', name !== 'menu');
      this.screenExit.classList.toggle('hidden', name !== 'exit');
      this.appShell.classList.toggle('hidden', name !== 'game');

      if (name === 'game') {
        requestAnimationFrame(() => this.renderer.resize());
      } else if (name === 'menu') {
        this._updateMenuProgress();
      }
    }

    _updateMenuProgress() {
      const badge = document.getElementById('menu-progress-badge');
      if (badge) {
        badge.textContent = `${this.state.totalStars()} / ${LEVELS.length * 3} ★ COLLECTED`;
      }
    }

    _applySettings() {
      this.audio.muted = !this.state.settings.sound;
      this.bgRenderer.enabled = Boolean(this.state.settings.bgAnim);
    }

    _bindUI() {
      this.screenMenu = document.getElementById('screen-menu');
      this.screenExit = document.getElementById('screen-exit');
      this.appShell = document.getElementById('app');

      this.elLevel = document.getElementById('hud-level');
      this.elMoves = document.getElementById('hud-moves');
      this.elPar = document.getElementById('hud-par');
      this.elTitle = document.getElementById('level-title');
      this.elHint = document.getElementById('level-hint');

      this.btnUndo = document.getElementById('btn-undo');
      this.btnSound = document.getElementById('btn-sound');
      this.modalComplete = document.getElementById('modal-complete');
      this.modalGameOver = document.getElementById('modal-gameover');
      this.modalPause = document.getElementById('modal-pause');
      this.modalLevels = document.getElementById('modal-levels');
      this.modalSettings = document.getElementById('modal-settings');
      this.modalHelp = document.getElementById('modal-help');

      // Menu buttons
      document.getElementById('menu-play').addEventListener('click', () => {
        this.audio.playClack(440);
        this._showScreen('game');
      });
      document.getElementById('menu-levels').addEventListener('click', () => this.openLevelsModal());
      document.getElementById('menu-settings').addEventListener('click', () => this.openSettingsModal());
      document.getElementById('menu-exit').addEventListener('click', () => {
        this.audio.playClack(200);
        this._showScreen('exit');
      });
      document.getElementById('btn-reenter').addEventListener('click', () => {
        this.audio.playClack(420);
        this._showScreen('menu');
      });

      // HUD buttons
      this.btnUndo.addEventListener('click', () => {
        if (this.state.undo()) {
          this.audio.playClack(240);
          this.onStateChanged();
        }
      });
      document.getElementById('btn-reset').addEventListener('click', () => this.resetLevel());
      document.getElementById('btn-hint').addEventListener('click', () => {
        this.audio.playClack(460);
        const blocked = this.state.sim.blockedSet;
        if (blocked && blocked.size > 0) {
          const [r, c] = [...blocked][0].split(',').map(Number);
          this.elHint.textContent = `Hint: Bridge the active gap at Row ${r + 1}, Rod ${c + 1} with a bead!`;
        } else {
          this.elHint.textContent = `Hint: ${this.state.level.hint}`;
        }
      });
      document.getElementById('btn-pause').addEventListener('click', () => {
        this.modalPause.classList.remove('hidden');
      });
      document.getElementById('btn-resume').addEventListener('click', () => {
        this.modalPause.classList.add('hidden');
      });
      document.getElementById('btn-pause-restart').addEventListener('click', () => {
        this.modalPause.classList.add('hidden');
        this.resetLevel();
      });
      document.getElementById('btn-pause-menu').addEventListener('click', () => {
        this.modalPause.classList.add('hidden');
        this._showScreen('menu');
      });
      if (this.btnSound) {
        this.btnSound.textContent = this.state.settings.sound ? '🔊' : '🔇';
        this.btnSound.addEventListener('click', () => {
          this.state.settings.sound = !this.state.settings.sound;
          this.state.saveSettings();
          this._applySettings();
          this.btnSound.textContent = this.state.settings.sound ? '🔊' : '🔇';
        });
      }
      document.getElementById('btn-levels').addEventListener('click', () => this.openLevelsModal());
      document.getElementById('btn-settings').addEventListener('click', () => this.openSettingsModal());
      document.getElementById('btn-help').addEventListener('click', () => {
        this.modalHelp.classList.remove('hidden');
      });
      document.getElementById('btn-exit').addEventListener('click', () => {
        this.audio.playClack(220);
        this._showScreen('menu');
      });

      // Modal close buttons
      document.getElementById('btn-close-levels').addEventListener('click', () => {
        this.modalLevels.classList.add('hidden');
      });
      document.getElementById('btn-close-settings').addEventListener('click', () => {
        this.modalSettings.classList.add('hidden');
      });
      document.getElementById('btn-save-settings').addEventListener('click', () => {
        this.modalSettings.classList.add('hidden');
      });
      document.getElementById('btn-close-help').addEventListener('click', () => {
        this.modalHelp.classList.add('hidden');
      });
      document.getElementById('btn-start-play').addEventListener('click', () => {
        this.modalHelp.classList.add('hidden');
      });

      // Level complete actions
      document.getElementById('btn-replay').addEventListener('click', () => {
        this.modalComplete.classList.add('hidden');
        this.resetLevel();
      });
      document.getElementById('btn-gameover-retry').addEventListener('click', () => {
        this.modalGameOver.classList.add('hidden');
        this.resetLevel();
      });
      document.getElementById('btn-gameover-menu').addEventListener('click', () => {
        this.modalGameOver.classList.add('hidden');
        this._showScreen('menu');
      });
      document.getElementById('btn-next').addEventListener('click', () => {
        this.modalComplete.classList.add('hidden');
        const nextIdx = (this.state.levelIndex + 1) % LEVELS.length;
        this.loadLevel(nextIdx);
      });

      // Settings controls
      const chkSound = document.getElementById('set-sound');
      const chkBg = document.getElementById('set-bg-anim');
      const chkVals = document.getElementById('set-show-values');
      const selSpeed = document.getElementById('set-pulse-speed');

      chkSound.addEventListener('change', () => {
        this.state.settings.sound = chkSound.checked;
        this.state.saveSettings();
        this._applySettings();
      });
      chkBg.addEventListener('change', () => {
        this.state.settings.bgAnim = chkBg.checked;
        this.state.saveSettings();
        this._applySettings();
      });
      chkVals.addEventListener('change', () => {
        this.state.settings.showValues = chkVals.checked;
        this.state.saveSettings();
      });
      selSpeed.addEventListener('change', () => {
        this.state.settings.pulseSpeed = parseFloat(selSpeed.value);
        this.state.saveSettings();
      });
      document.getElementById('btn-clear-progress').addEventListener('click', () => {
        this.state.clearProgress();
        this._updateMenuProgress();
        this.audio.playClack(180);
      });
    }

    openSettingsModal() {
      document.getElementById('set-sound').checked = Boolean(this.state.settings.sound);
      document.getElementById('set-bg-anim').checked = Boolean(this.state.settings.bgAnim);
      document.getElementById('set-show-values').checked = Boolean(this.state.settings.showValues);
      document.getElementById('set-pulse-speed').value = String(this.state.settings.pulseSpeed);
      this.modalSettings.classList.remove('hidden');
    }

    openLevelsModal() {
      const grid = document.getElementById('levels-grid');
      grid.innerHTML = '';
      LEVELS.forEach((lvl, idx) => {
        const stars = this.state.progress[lvl.id] || 0;
        const best = this.state.bestMoves[lvl.id];
        const unlocked = this.state.isLevelUnlocked(idx);
        const diff =
          lvl.id === 1 ? 'TUTORIAL' : lvl.id <= 4 ? 'EASY' : lvl.id <= 7 ? 'MEDIUM' : lvl.id <= 10 ? 'HARD' : 'EXPERT';

        const tile = document.createElement('button');
        tile.className =
          'level-tile' +
          (idx === this.state.levelIndex ? ' active' : '') +
          (!unlocked ? ' locked' : '');
        tile.disabled = !unlocked;
        tile.innerHTML = `
          <div class="level-tile-num">NODE ${String(lvl.id).padStart(2, '0')} · ${diff}</div>
          <div class="level-tile-name">${unlocked ? lvl.name : '🔒 Locked'}</div>
          <div class="level-tile-stars">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
          ${best !== undefined ? `<div class="level-tile-num">Best: ${best} moves</div>` : ''}
        `;
        if (unlocked) {
          tile.addEventListener('click', () => {
            this.modalLevels.classList.add('hidden');
            this.loadLevel(idx);
            this._showScreen('game');
          });
        }
        grid.appendChild(tile);
      });
      this.modalLevels.classList.remove('hidden');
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
      } else if (this.state.phase === 'GAME_OVER') {
        this.audio.playClack(140);
        document.getElementById('gameover-stats').textContent =
          `Used ${this.state.moves} / ${this.state.level.par + 4} allowed moves (Par ${this.state.level.par}).`;
        this.modalGameOver.classList.remove('hidden');
      }
    }

    syncHUD() {
      const lvl = this.state.level;
      this.elLevel.textContent = `${lvl.id} / ${LEVELS.length}`;
      this.elMoves.textContent = String(this.state.moves);
      this.elPar.textContent = String(lvl.par);
      this.elTitle.textContent = `${String(lvl.id).padStart(2, '0')} · ${lvl.name}`;
      if (this.state.levelIndex === 0 && !this.state.sim.allSolved) {
        const b1 = this.state.beads.find((b) => b.id === 'b1');
        const b2 = this.state.beads.find((b) => b.id === 'b2');
        if (b1 && b1.row !== 1) {
          this.elHint.textContent = 'Tutorial Step 1/2: Drag the orange +1 bead on Rod 2 down to the glowing gap in Row 2.';
        } else if (b2 && b2.row !== 1) {
          this.elHint.textContent = 'Tutorial Step 2/2: Great! Now drag the orange +1 bead on Rod 3 up to Row 2 to reach 4.';
        } else {
          this.elHint.textContent = lvl.hint;
        }
      } else {
        this.elHint.textContent = lvl.hint;
      }
      this.btnUndo.disabled = this.state.undoStack.length === 0 || this.state.phase !== 'PLAYING';

      // Populate live Objective Strip
      const elSources = document.getElementById('obj-sources');
      const elTargets = document.getElementById('obj-targets');
      const elRestrict = document.getElementById('obj-restriction');
      const elStatus = document.getElementById('obj-status');

      if (elSources) {
        elSources.textContent = lvl.sources.map((s) => `R${s.row + 1}: +${s.value}`).join(' · ');
      }
      if (elTargets) {
        elTargets.textContent = lvl.sinks.map((s) => `R${s.row + 1} → ${s.target}`).join(' · ');
      }
      if (elRestrict) {
        const gapCount = lvl.gaps.length;
        elRestrict.textContent = `Par ≤ ${lvl.par} · ${gapCount} gap${gapCount === 1 ? '' : 's'}`;
      }
      if (elStatus) {
        const matched = this.state.sim.sinkResults.filter((s) => s.matched).length;
        const total = this.state.sim.sinkResults.length;
        const blocked = this.state.sim.blockedSet ? this.state.sim.blockedSet.size : 0;
        if (this.state.sim.allSolved) {
          elStatus.textContent = `✓ All ${total} Matched`;
          elStatus.className = 'obj-val obj-done';
        } else if (blocked > 0) {
          elStatus.textContent = `${matched}/${total} · ${blocked} blocked`;
          elStatus.className = 'obj-val obj-pending';
        } else {
          elStatus.textContent = `${matched} / ${total} Matched`;
          elStatus.className = 'obj-val obj-pending';
        }
      }
    }

    _showCompleteModal() {
      const stars = this.state.computeStars();
      const score = this.state.computeScore();
      document.getElementById('complete-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      const statsEl = document.getElementById('complete-stats');
      statsEl.innerHTML =
        `<div><strong>Score: <span id="anim-score">0</span> pts</strong> · Rank <strong>${score.rating}</strong> · ${score.badge}</div>` +
        `<div style="margin-top:6px;font-size:0.84rem;">${this.state.moves} move${this.state.moves === 1 ? '' : 's'} (Par ${this.state.level.par}) · ${score.timeSec}s · Efficiency +${score.moveBonus} · Speed +${score.speedBonus}</div>`;
      document.getElementById('btn-next').textContent =
        this.state.levelIndex === LEVELS.length - 1 ? 'Play Again from 01 →' : 'Next Level →';

      setTimeout(() => {
        if (this.state.phase === 'LEVEL_COMPLETE') {
          this.modalComplete.classList.remove('hidden');
          // Animate score counter smoothly
          const scoreEl = document.getElementById('anim-score');
          if (scoreEl) {
            const start = performance.now();
            const dur = 650;
            const tick = (now) => {
              const p = Math.min(1, (now - start) / dur);
              scoreEl.textContent = String(Math.round(score.total * p));
              if (p < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }
        }
      }, 420);
    }

    _loop(ts) {
      const dt = Math.min(0.05, (ts - this.lastTime) / 1000);
      this.lastTime = ts;

      this.bgRenderer.update(dt);
      this.bgRenderer.render();

      if (this.activeScreen === 'game') {
        this.renderer.update(dt, this.state);
        this.renderer.render(
          this.state,
          this.input.hoverBeadId,
          this.input.routeDrag,
          this.input.routeFlash
        );
      }

      requestAnimationFrame((nextTs) => this._loop(nextTs));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new GameEngine();
  });
})();
