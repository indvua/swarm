// Interactive mini-games for Event 4 (Floor-Roll Mocap) and Event 5 (UE5.9 Snowboarding)

export class MocapGame {
  constructor({ canvas, barEl, textEl, soundFX, onComplete }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.barEl = barEl;
    this.textEl = textEl;
    this.soundFX = soundFX;
    this.onComplete = onComplete;

    this.active = false;
    this.completed = false;
    this.sync = 0;
    this.rolls = 0;
    this.angle = 0;
    this.x = 76;
    this.dir = 1;
    this.raf = null;
    this.frameCount = 0;
    this.lastTapTime = 0;
  }

  start() {
    this.active = true;
    this.completed = false;
    this.sync = 0;
    this.rolls = 0;
    this.angle = 0;
    this.x = 76;
    this.dir = 1;
    this.frameCount = 0;
    this.lastTapTime = performance.now();
    this._updateBar();
    this._loop();
  }

  stop() {
    this.active = false;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  tap() {
    if (!this.active || this.completed) return;
    this.lastTapTime = performance.now();
    this.rolls += 1;
    this.sync = Math.min(100, this.sync + 9);
    this.angle += 1.15;
    this.x += this.dir * 28;
    if (this.x > 315) this.dir = -1;
    if (this.x < 70) this.dir = 1;
    this.soundFX.blip();
    this._updateBar();

    if (this.sync >= 100) {
      this.completed = true;
      this.soundFX.chime();
      this._updateBar();
      window.setTimeout(() => {
        if (this.onComplete) this.onComplete(this.rolls);
      }, 650);
    }
  }

  _updateBar() {
    const pct = Math.round(this.sync);
    this.barEl.style.width = `${pct}%`;
    this.textEl.textContent =
      pct >= 100 ? 'HOLY GAME OF THE YEAR! (100%)' : `CALIBRATION: ${pct}% — KEEP ROLLING!`;
  }

  _loop() {
    if (!this.active) return;
    this.frameCount += 1;

    // Gentle decay only if player pauses for > 1.8s
    if (!this.completed && performance.now() - this.lastTapTime > 1800 && this.sync > 0) {
      this.sync = Math.max(0, this.sync - 0.14);
      this._updateBar();
    }

    this._render();
    this.raf = requestAnimationFrame(() => this._loop());
  }

  _render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    // Grimy 1998 webcam room backdrop
    ctx.fillStyle = '#1b241d';
    ctx.fillRect(0, 0, w, h);

    // Subtle CRT scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    for (let y = 0; y < h; y += 4) {
      ctx.fillRect(0, y, w, 2);
    }

    // Bedroom wall poster
    ctx.fillStyle = '#2d3b2f';
    ctx.fillRect(28, 42, 68, 52);
    ctx.strokeStyle = '#668866';
    ctx.strokeRect(28, 42, 68, 52);
    ctx.fillStyle = '#88aa88';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('BLIZZARD', 38, 66);
    ctx.fillText('DESIGN', 42, 78);

    // Carpet floor
    ctx.fillStyle = '#3c3a2d';
    ctx.fillRect(0, h - 54, w, 54);
    ctx.fillStyle = '#575443';
    ctx.fillRect(0, h - 54, w, 4);

    // REC indicator (blinks)
    if (Math.floor(this.frameCount / 22) % 2 === 0 || this.completed) {
      ctx.fillStyle = this.completed ? '#00ff00' : '#ff2222';
      ctx.beginPath();
      ctx.arc(20, 20, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#d4ffd4';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('REC  QUICKCAM_98  320x240  11FPS', 32, 24);

    // Stick-figure / pixel silhouette rolling on floor
    ctx.save();
    ctx.translate(this.x, h - 40);
    ctx.rotate(this.angle);

    // Shadow glow-free outline box for 1998 mocap tracker feel
    ctx.strokeStyle = '#00ff00';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(-42, -22, 84, 44);
    ctx.setLineDash([]);

    // Torso (stick/pixel silhouette)
    ctx.strokeStyle = '#c8ffc8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(14, 0);
    ctx.stroke();

    // Head
    ctx.fillStyle = '#e8ffe8';
    ctx.beginPath();
    ctx.arc(24, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b241d';
    ctx.fillRect(26, -3, 3, 3);

    // Arms & legs tucked into dodge roll
    ctx.strokeStyle = '#99ff99';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(2, -16);
    ctx.moveTo(8, 0);
    ctx.lineTo(16, 15);
    ctx.moveTo(-22, 0);
    ctx.lineTo(-34, -12);
    ctx.moveTo(-22, 0);
    ctx.lineTo(-32, 13);
    ctx.stroke();

    // Mocap tracker joint dots
    ctx.fillStyle = '#ffff00';
    [
      [24, 0],
      [8, 0],
      [-22, 0],
      [2, -16],
      [-34, -12],
    ].forEach(([jx, jy]) => {
      ctx.fillRect(jx - 2, jy - 2, 4, 4);
    });
    ctx.restore();

    // UE5 preview inset (top right)
    ctx.fillStyle = '#000044';
    ctx.fillRect(w - 118, 10, 108, 82);
    ctx.strokeStyle = '#c0c0c0';
    ctx.lineWidth = 2;
    ctx.strokeRect(w - 118, 10, 108, 82);
    ctx.fillStyle = '#55ffff';
    ctx.font = 'bold 9px monospace';
    ctx.fillText('UE5_DODGE_RIG', w - 108, 24);

    ctx.save();
    ctx.translate(w - 64, 58);
    ctx.rotate(this.angle * 1.35);
    ctx.fillStyle = '#ff6600';
    ctx.fillRect(-10, -10, 20, 20);
    ctx.fillStyle = '#000080';
    ctx.fillRect(-18, -3, 36, 6);
    ctx.restore();

    if (this.completed) {
      ctx.fillStyle = '#000080';
      ctx.fillRect(46, 86, w - 92, 46);
      ctx.strokeStyle = '#ffff00';
      ctx.lineWidth = 2;
      ctx.strokeRect(46, 86, w - 92, 46);
      ctx.fillStyle = '#ffff00';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('HOLY GAME OF THE YEAR!', w / 2, 115);
      ctx.textAlign = 'left';
    }
  }
}

export class SnowboardGame {
  constructor({ canvas, timerEl, gravityEl, fpsBannerEl, soundFX, onSlamReady }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.timerEl = timerEl;
    this.gravityEl = gravityEl;
    this.fpsBannerEl = fpsBannerEl;
    this.soundFX = soundFX;
    this.onSlamReady = onSlamReady;

    this.input = { left: false, right: false };
    this.active = false;
    this.raf = null;
    this.lastFrameAt = 0;
    this.lastRenderAt = 0;
    this.slamTriggered = false;

    this._resetState();
  }

  _resetState() {
    this.x = 270;
    this.y = 104;
    this.vx = 0;
    this.vy = 0;
    this.rot = 0;
    this.elapsed = 0;
    this.gravityDir = 1; // 1 = normal, -1 = inverted bug!
    this.nextFlipAt = 2.1;
    this.nextSpawnAt = 1.6;
    this.crashed = false;
    this.voidMode = false;
    this.crashFlash = '';
    this.boardDetached = false;
    this.board = { x: 270, y: 134, vx: 4.5, vy: -5.5, rot: 0 };
    this.slamTriggered = false;
    this.trees = [
      { x: 145, y: 265, insideSpawn: false },
      { x: 395, y: 345, insideSpawn: false },
      { x: 270, y: 425, insideSpawn: false },
    ];
    this.snowflakes = Array.from({ length: 22 }, (_, i) => ({
      x: (i * 53) % this.canvas.width,
      y: (i * 37) % this.canvas.height,
      speed: 1.5 + (i % 4) * 0.7,
    }));
  }

  start() {
    this._resetState();
    this.active = true;
    this.lastFrameAt = performance.now();
    this.lastRenderAt = 0;
    this.timerEl.textContent = 'Playtest: 0.0s / 8.0s';
    this.gravityEl.textContent = 'GRAVITY: +9.81';
    this.fpsBannerEl.textContent = '12 FPS | SHADER COMPILING';
    this._loop(performance.now());
  }

  stop() {
    this.active = false;
    this.input.left = false;
    this.input.right = false;
    if (this.raf) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
  }

  _triggerCrash(reason = 'TREE COLLISION (HITBOX 110px)') {
    if (this.crashed) return;
    this.crashed = true;
    this.boardDetached = true;
    this.crashFlash = reason;
    this.board.x = this.x;
    this.board.y = this.y + 30;
    this.soundFX.crash();
    this.fpsBannerEl.textContent = 'FATAL: PHYSX DETACHED';

    if (!this.slamTriggered) {
      this.slamTriggered = true;
      window.setTimeout(() => {
        if (this.active && this.onSlamReady) this.onSlamReady('crash');
      }, 650);
    }
  }

  _loop(now) {
    if (!this.active) return;

    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameAt) / 1000));
    this.lastFrameAt = now;
    this.elapsed += dt;

    // Update janky physics every frame for responsive input
    this._update(dt);

    // Intentionally render at ~12–16 FPS for authentic "SHADER COMPILING" comedy
    if (now - this.lastRenderAt >= 68) {
      this.lastRenderAt = now;
      this._render();
    }

    this.raf = requestAnimationFrame((t) => this._loop(t));
  }

  _update(dt) {
    this.timerEl.textContent = `Playtest: ${Math.min(8, this.elapsed).toFixed(1)}s / 8.0s`;

    // Trigger giant red button after 8 seconds even if somehow alive
    if (this.elapsed >= 8 && !this.slamTriggered) {
      this.slamTriggered = true;
      if (this.onSlamReady) this.onSlamReady('timer');
    }

    // Random gravity flips!
    if (!this.crashed && this.elapsed >= this.nextFlipAt) {
      this.gravityDir *= -1;
      this.nextFlipAt = this.elapsed + 1.9 + Math.random() * 1.4;
      this.soundFX.gravityFlip();
      this.gravityEl.textContent =
        this.gravityDir < 0 ? 'GRAVITY: -9.81 (BUG!)' : 'GRAVITY: +9.81';
    }

    if (!this.crashed) {
      const accel = 520 * dt;
      if (this.input.left) this.vx -= accel;
      if (this.input.right) this.vx += accel;
      this.vx *= Math.pow(0.08, dt);
      this.x = Math.max(24, Math.min(this.canvas.width - 24, this.x + this.vx * dt));

      // Gravity flip pushes snowboarder vertically!
      this.y += (this.gravityDir < 0 ? -42 : 34) * dt;
      this.y = Math.max(48, Math.min(182, this.y));
      this.rot = this.gravityDir < 0 ? Math.PI : Math.max(-0.25, Math.min(0.25, this.vx * 0.001));

      // Scroll trees (direction flips with gravity!)
      const treeSpeed = this.gravityDir < 0 ? -100 : 185;
      for (const t of this.trees) {
        t.y -= treeSpeed * dt;
        if (t.y < -35) {
          t.y = this.canvas.height + 28;
          t.x = 50 + Math.random() * (this.canvas.width - 100);
          t.insideSpawn = false;
        }
        if (t.y > this.canvas.height + 55) {
          t.y = -24;
          t.x = 50 + Math.random() * (this.canvas.width - 100);
        }

        // Collision check (generously forgiving early, jankier later)
        if (this.elapsed > 1.3 && Math.hypot(this.x - t.x, this.y - t.y) < 36) {
          this._triggerCrash(t.insideSpawn ? 'TREE SPAWNED INSIDE PLAYER!' : 'HIT 110px DEBUG HITBOX!');
        }
      }

      // Intentionally spawn a sneaky tree right near/inside the player around 4.8s
      if (this.elapsed >= this.nextSpawnAt && this.trees.length < 6) {
        this.nextSpawnAt = this.elapsed + 1.8;
        const spawnInside = this.elapsed > 4.4 && this.trees.length === 4;
        this.trees.push({
          x: spawnInside ? this.x + 6 : 60 + Math.random() * (this.canvas.width - 120),
          y: spawnInside ? this.y + 4 : this.canvas.height + 24,
          insideSpawn: spawnInside,
        });
      }
    } else {
      // Ragdoll tumble into missing-texture void
      this.rot += 9 * dt;
      this.y += 140 * dt;
      this.board.x += this.board.vx;
      this.board.y += this.board.vy;
      this.board.vy += 0.35;
      this.board.rot += 14 * dt;
      if (this.y > this.canvas.height - 20) {
        this.voidMode = true;
      }
    }

    for (const s of this.snowflakes) {
      s.y += s.speed * (this.gravityDir < 0 ? -1.4 : 1.4);
      if (s.y > this.canvas.height) {
        s.y = -4;
        s.x = Math.random() * this.canvas.width;
      }
      if (s.y < -6) {
        s.y = this.canvas.height;
      }
    }
  }

  _render() {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;

    if (this.voidMode) {
      // Classic missing-texture magenta/teal checkerboard void
      const sz = 20;
      for (let gx = 0; gx < w; gx += sz) {
        for (let gy = 0; gy < h; gy += sz) {
          ctx.fillStyle = ((gx + gy) / sz) % 2 === 0 ? '#008080' : '#ff00ff';
          ctx.fillRect(gx, gy, sz, sz);
        }
      }
    } else {
      // Scuffed white slope
      ctx.fillStyle = '#edf3f8';
      ctx.fillRect(0, 0, w, h);

      // Janky horizontal terrain seam lines
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const ly = (((i * 58 - this.elapsed * 165 * this.gravityDir) % h) + h) % h;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(w, ly + (this.gravityDir < 0 ? -6 : 6));
        ctx.stroke();
      }

      // Slope ski-track noise
      ctx.fillStyle = '#c8d6e5';
      for (const s of this.snowflakes) {
        ctx.fillRect(s.x, s.y, 3, 3);
      }
    }

    // Draw trees + red debug wireframe hitboxes
    for (const t of this.trees) {
      ctx.strokeStyle = 'rgba(204, 0, 0, 0.45)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(t.x - 28, t.y - 28, 56, 56);
      ctx.setLineDash([]);

      // Trunk
      ctx.fillStyle = '#5c3a21';
      ctx.fillRect(t.x - 4, t.y + 4, 8, 16);
      // Pine triangle
      ctx.fillStyle = '#1e7a1e';
      ctx.beginPath();
      ctx.moveTo(t.x, t.y - 28);
      ctx.lineTo(t.x - 16, t.y + 6);
      ctx.lineTo(t.x + 16, t.y + 6);
      ctx.closePath();
      ctx.fill();
      if (t.insideSpawn) {
        ctx.fillStyle = '#ff0000';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('SPAWN!', t.x - 18, t.y - 32);
      }
    }

    // Snowboard
    ctx.save();
    const bx = this.boardDetached ? this.board.x : this.x;
    const by = this.boardDetached ? this.board.y : this.y + 28 * Math.cos(this.rot);
    ctx.translate(bx, by);
    ctx.rotate(this.boardDetached ? this.board.rot : this.rot);
    ctx.fillStyle = '#000080';
    ctx.fillRect(-24, -4, 48, 8);
    ctx.fillStyle = '#ffff00';
    ctx.fillRect(-10, -2, 20, 4);
    ctx.restore();

    // Orange-Jacket Snowboarder (T-Pose rig!)
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rot);

    // Legs
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(-8, 8, 6, 20);
    ctx.fillRect(2, 8, 6, 20);

    // Bright Orange Jacket (iconic!)
    ctx.fillStyle = '#ff5500';
    ctx.fillRect(-11, -14, 22, 23);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-11, -14, 22, 23);

    // Rigid T-Pose Arms
    ctx.fillStyle = '#ff5500';
    ctx.fillRect(-30, -12, 60, 7);
    ctx.strokeRect(-30, -12, 60, 7);

    // Head + Beanie
    ctx.fillStyle = '#ffdbac';
    ctx.fillRect(-7, -28, 14, 14);
    ctx.fillStyle = '#000080';
    ctx.fillRect(-8, -31, 16, 6);
    ctx.restore();

    // Flashing top HUD banner: "12 FPS | SHADER COMPILING"
    const flashOn = Math.floor(this.elapsed * 5) % 2 === 0;
    ctx.fillStyle = flashOn ? '#8b0000' : '#000000';
    ctx.fillRect(6, 6, 250, 22);
    ctx.strokeStyle = '#ffff00';
    ctx.lineWidth = 1;
    ctx.strokeRect(6, 6, 250, 22);
    ctx.fillStyle = '#ffff00';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('12 FPS | SHADER COMPILING (3/984)', 13, 21);

    if (this.gravityDir < 0 && !this.voidMode) {
      ctx.fillStyle = '#000080';
      ctx.fillRect(w - 190, 6, 184, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('!! GRAVITY INVERTED !!', w - 180, 21);
    }

    // In-canvas Win98 Crash Reporter dialog
    if (this.voidMode) {
      const dw = Math.min(410, w - 40);
      const dx = (w - dw) / 2;
      const dy = 84;
      ctx.fillStyle = '#c0c0c0';
      ctx.fillRect(dx, dy, dw, 114);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx, dy, dw, 114);
      ctx.fillStyle = '#8b0000';
      ctx.fillRect(dx + 2, dy + 2, dw - 4, 22);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('UNREAL ENGINE 5.9 CRASH REPORTER', dx + 10, dy + 17);
      ctx.fillStyle = '#000000';
      ctx.font = 'bold 11px monospace';
      ctx.fillText(`FATAL: ${this.crashFlash}`, dx + 12, dy + 48);
      ctx.font = '11px monospace';
      ctx.fillText('Snowboard detached. Player fell into void.', dx + 12, dy + 70);
      ctx.fillStyle = '#cc0000';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('VERDICT: FIRE EVERYBODY IMMEDIATELY.', dx + 12, dy + 94);
    }
  }
}

// Hand-crafted crisp 64x64 pixel-art golden RPG sword & shield icon
export function drawGoldenArtifactIcon(canvas) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const px = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Classic Win98 velvet-indigo museum backdrop (matte, zero glow)
  px(0, 0, 64, 64, '#1a1a3a');
  // Subtle checkerboard border frame
  for (let i = 0; i < 64; i += 2) {
    px(i, 0, 1, 1, '#3a3a6a');
    px(i + 1, 63, 1, 1, '#3a3a6a');
  }
  for (let y = 1; y < 63; y += 2) {
    px(0, y, 1, 1, '#3a3a6a');
    px(63, y + 1, 1, 1, '#3a3a6a');
  }

  // Diagonal Golden RPG Sword (pass 1: dark outline so blade core never gets overwritten)
  for (let i = 0; i < 35; i++) {
    const bx = 17 + i;
    const by = 43 - i;
    px(bx - 1, by - 2, 4, 5, '#120a02');
  }
  // Sharp sword tip outline
  px(50, 9, 4, 2, '#120a02');
  px(51, 8, 3, 2, '#120a02');

  // Diagonal Golden RPG Sword (pass 2: gleaming steel/silver blade + golden fuller)
  for (let i = 0; i < 34; i++) {
    const bx = 17 + i;
    const by = 43 - i;
    px(bx, by - 1, 2, 3, '#c8d6e8');
    px(bx, by - 1, 2, 1, '#f4f8ff');
    px(bx + 1, by + 1, 1, 1, '#7f93ad');
    if (i > 4 && i < 29 && i % 2 === 0) {
      px(bx + 1, by, 1, 1, '#ffd447');
    }
  }
  px(51, 9, 2, 2, '#ffffff');
  px(52, 8, 1, 1, '#ffffff');

  // Golden Crossguard
  for (let g = -6; g <= 6; g++) {
    px(18 + g, 42 + Math.round(g * 0.7), 3, 3, '#1a0e00');
  }
  for (let g = -5; g <= 5; g++) {
    px(18 + g, 42 + Math.round(g * 0.7), 2, 2, g < 0 ? '#ffe066' : '#c98800');
  }
  // Ruby gem in crossguard
  px(18, 42, 3, 3, '#880018');
  px(18, 42, 2, 2, '#ff2a4d');
  px(18, 42, 1, 1, '#ffccd5');

  // Leather grip & golden pommel
  for (let h = 1; h <= 7; h++) {
    px(17 - h, 43 + h, 3, 3, '#1a0e00');
    px(17 - h + 1, 43 + h, 2, 2, h % 2 === 0 ? '#6e3b1e' : '#4a2410');
  }
  px(8, 50, 5, 5, '#1a0e00');
  px(9, 51, 3, 3, '#f7b801');
  px(9, 51, 2, 1, '#fff1a8');

  // Ornate Heater Shield (centered slightly right for heroic composition)
  const sx = 24;
  const sy = 18;
  const rows = [
    [0, 26],
    [0, 26],
    [0, 26],
    [0, 26],
    [0, 26],
    [0, 26],
    [0, 26],
    [0, 26],
    [1, 24],
    [1, 24],
    [1, 24],
    [2, 22],
    [2, 22],
    [3, 20],
    [3, 20],
    [4, 18],
    [5, 16],
    [5, 16],
    [6, 14],
    [7, 12],
    [8, 10],
    [9, 8],
    [10, 6],
    [11, 4],
    [12, 2],
  ];

  // Outer dark border
  rows.forEach(([ox, w], r) => {
    px(sx + ox - 2, sy + r - 1, w + 4, 2, '#120a02');
  });
  // Golden rim
  rows.forEach(([ox, w], r) => {
    px(sx + ox, sy + r, w, 1, r < 6 ? '#ffe066' : r < 15 ? '#e3a008' : '#a86b00');
  });
  // Top highlight bevel
  px(sx + 1, sy, 24, 1, '#fff4b8');
  px(sx + 1, sy + 1, 2, 8, '#fff4b8');
  // Royal blue enameled interior field
  rows.forEach(([ox, w], r) => {
    if (r >= 3 && r <= 21 && w > 6) {
      px(sx + ox + 3, sy + r, w - 6, 1, r < 11 ? '#1246a8' : '#0b2c70');
    }
  });
  // Left enamel sheen
  px(sx + 4, sy + 4, 3, 6, '#3b7cff');
  px(sx + 5, sy + 5, 2, 3, '#7db2ff');
  // Golden cross emblem inside shield
  px(sx + 11, sy + 4, 4, 16, '#ffd447');
  px(sx + 11, sy + 4, 2, 16, '#fff4b8');
  px(sx + 14, sy + 4, 1, 16, '#a86b00');
  px(sx + 5, sy + 10, 16, 4, '#ffd447');
  px(sx + 5, sy + 10, 16, 2, '#fff4b8');
  px(sx + 5, sy + 13, 16, 1, '#a86b00');
  // Center emerald/sapphire jewel boss
  px(sx + 11, sy + 10, 4, 4, '#120a02');
  px(sx + 12, sy + 11, 2, 2, '#00e5ff');
  px(sx + 12, sy + 11, 1, 1, '#ffffff');
  // Bottom rivets
  px(sx + 3, sy + 3, 1, 1, '#fff4b8');
  px(sx + 22, sy + 3, 1, 1, '#a86b00');

  // Crisp pixel sparkles (no blur)
  const drawSparkle = (cx, cy, color = '#fff4b8') => {
    px(cx, cy - 2, 1, 5, color);
    px(cx - 2, cy, 5, 1, color);
    px(cx, cy, 1, 1, '#ffffff');
  };
  drawSparkle(12, 13, '#ffe066');
  drawSparkle(54, 48, '#ffd447');
  px(17, 23, 1, 1, '#ffffff');
  px(55, 22, 1, 1, '#ffffff');
  px(48, 55, 1, 1, '#7db2ff');
}

