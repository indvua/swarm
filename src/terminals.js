// Draggable Win98 agent terminal windows (capped at 14 visible DOM windows, 35 log lines each)

import {
  FUNNY_LOGS,
  MAX_TERMINAL_LOG_LINES,
  MAX_VISIBLE_TERMINALS,
  QUOTA_WALL_AMOUNT,
  TERMINAL_PROCESS_NAMES,
} from './data.js';

export class TerminalManager {
  constructor({ desktopEl, layerEl, windowManager, soundFX, onYellBonus }) {
    this.desktopEl = desktopEl;
    this.layerEl = layerEl;
    this.windowManager = windowManager;
    this.soundFX = soundFX;
    this.onYellBonus = onYellBonus;

    this.terminals = []; // { id, seq, agentNum, procName, el, titleTextEl, outEl, statEl, titleBar, slacking, frozen }
    this.frozen = false;
    this.bossPrefix = '';
    this.nextSeq = 1;
  }

  get count() {
    return this.terminals.length;
  }

  syncToAgentCount(agentCount) {
    const desired = Math.min(MAX_VISIBLE_TERMINALS, Math.max(0, agentCount));
    while (this.terminals.length < desired) {
      this.spawnOne();
    }
  }

  _formatTitle(agentNum, procName) {
    return this.bossPrefix
      ? `${this.bossPrefix} #${agentNum}_${procName}`
      : `C:\\SWARM\\#${agentNum}_${procName}`;
  }

  promoteNewBoss(prefix = '[NEW_BOSS_v2]') {
    this.bossPrefix = prefix;
    for (const entry of this.terminals) {
      if (entry.titleTextEl) {
        entry.titleTextEl.textContent = this._formatTitle(entry.agentNum, entry.procName);
      }
      this.appendLine(entry, `PROMOTED ${prefix} — old model escorted out by HR.`, 'sys');
    }
  }

  _computePosition(index) {
    const deskW = this.desktopEl.clientWidth || window.innerWidth;
    const deskH = this.desktopEl.clientHeight || window.innerHeight - 34;
    const isMobile = deskW <= 640;

    if (isMobile) {
      // Reserve bottom third for persistent mobile burn/temp/SPAWN dock (~136px) + taskbar
      const safeBottomPad = 148;
      const termW = Math.min(deskW - 16, 356);
      const maxX = Math.max(8, deskW - termW - 8);
      const maxY = Math.max(60, deskH - safeBottomPad - 134);
      const x = Math.round((deskW - termW) / 2);
      const cascadeY = 62 + (index % 5) * 20;
      return {
        x: Math.max(8, Math.min(maxX, x)),
        y: Math.max(58, Math.min(maxY, cascadeY)),
        width: termW,
      };
    }

    const termW = 285;
    const termH = 165;
    const maxX = Math.max(12, deskW - termW - 10);
    const maxY = Math.max(12, deskH - termH - 8);

    const slots = [
      { x: 94, y: 16 },
      { x: maxX - 6, y: 16 },
      { x: 94, y: maxY - 8 },
      { x: maxX - 6, y: maxY - 8 },
      { x: 94, y: Math.round(maxY * 0.45) },
      { x: maxX - 6, y: Math.round(maxY * 0.45) },
      { x: Math.round(deskW * 0.24), y: maxY - 14 },
      { x: Math.round(deskW * 0.56), y: maxY - 14 },
      { x: 132, y: 54 },
      { x: maxX - 48, y: 54 },
      { x: 158, y: Math.round(maxY * 0.32) },
      { x: maxX - 80, y: Math.round(maxY * 0.32) },
      { x: Math.round(deskW * 0.28), y: 26 },
      { x: Math.round(deskW * 0.52), y: 38 },
    ];
    const slot = slots[index % slots.length];
    return {
      x: Math.max(6, Math.min(maxX, slot.x)),
      y: Math.max(6, Math.min(maxY, slot.y)),
    };
  }

  spawnOne() {
    if (this.terminals.length >= MAX_VISIBLE_TERMINALS) return null;
    const seq = this.nextSeq++;
    const idx = this.terminals.length;
    const agentNum = String(seq).padStart(2, '0');
    const procName = TERMINAL_PROCESS_NAMES[idx % TERMINAL_PROCESS_NAMES.length];
    const id = `term-${seq}`;
    const pos = this._computePosition(idx);

    const el = document.createElement('div');
    el.className = 'win-window agent-term bevel-out';
    el.id = id;
    el.dataset.windowId = id;
    el.style.left = `${pos.x}px`;
    el.style.top = `${pos.y}px`;
    if (pos.width) {
      el.style.width = `${pos.width}px`;
    }
    el.style.zIndex = String(this.windowManager.nextZ());

    el.innerHTML = `
      <div class="win-titlebar" data-drag="${id}">
        <div class="win-title-left">
          <span class="win-title-text">${this._formatTitle(agentNum, procName)}</span>
        </div>
        <div class="win-title-controls">
          <button class="win-ctrl-btn" type="button" data-term-noop="1" title="Cannot close active agent">X</button>
        </div>
      </div>
      <div class="win-body">
        <div class="term-screen bevel-in" id="out-${id}"></div>
        <div class="term-footer">
          <span class="term-status" id="stat-${id}">Status: Compiling</span>
          <button class="win-btn term-yell-btn" type="button" id="yell-${id}">YELL</button>
        </div>
      </div>
    `;

    this.layerEl.appendChild(el);

    const titleTextEl = el.querySelector('.win-title-text');
    const outEl = el.querySelector(`#out-${id}`);
    const statEl = el.querySelector(`#stat-${id}`);
    const titleBar = el.querySelector('.win-titlebar');
    const yellBtn = el.querySelector(`#yell-${id}`);
    const noopClose = el.querySelector('[data-term-noop]');

    const entry = {
      id,
      seq,
      agentNum,
      procName,
      el,
      titleTextEl,
      outEl,
      statEl,
      titleBar,
      slacking: false,
      frozen: this.frozen,
    };

    noopClose.addEventListener('click', (e) => {
      e.stopPropagation();
      this.soundFX.error();
      this.appendLine(entry, 'ACCESS DENIED: Use FIRE EVERYBODY to kill agent.', 'err');
    });

    yellBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.frozen) {
        this.soundFX.error();
        return;
      }
      this.soundFX.click();
      entry.slacking = false;
      entry.titleBar.classList.remove('slacking');
      entry.statEl.textContent = 'Status: Panicking';
      this.appendLine(entry, 'USER YELLED -> pretending to refactor snow shader!', 'sys');
      if (this.onYellBonus) this.onYellBonus();
    });

    this.terminals.push(entry);

    this.appendLine(entry, `[Agent #${agentNum}] Booting ${procName}...`, 'sys');
    const initialLog = FUNNY_LOGS[idx % FUNNY_LOGS.length];
    this.appendLine(entry, initialLog.text, initialLog.type);

    if (this.frozen) {
      this._applyFreezeToOne(entry);
    }

    this.windowManager.register(id, {
      title: `A#${agentNum} ${procName.replace('.exe', '')}`,
      el,
      pinned: false,
    });

    return entry;
  }

  appendLine(entry, text, cls = '') {
    if (!entry || !entry.outEl) return;
    const div = document.createElement('div');
    div.className = 'term-line' + (cls ? ` ${cls}` : '');
    div.textContent = `> ${text}`;
    entry.outEl.appendChild(div);
    while (entry.outEl.children.length > MAX_TERMINAL_LOG_LINES) {
      entry.outEl.removeChild(entry.outEl.firstChild);
    }
    entry.outEl.scrollTop = entry.outEl.scrollHeight;
  }

  appendRandomLog(text, cls = '') {
    if (this.terminals.length === 0) return;
    const entry = this.terminals[Math.floor(Math.random() * this.terminals.length)];
    this.appendLine(entry, text, cls);
  }

  tickLogs(agentCount) {
    if (this.frozen || this.terminals.length === 0) return;
    const burst = agentCount >= 256 ? 4 : agentCount >= 64 ? 3 : agentCount >= 16 ? 2 : 1;
    for (let i = 0; i < burst; i++) {
      const entry = this.terminals[Math.floor(Math.random() * this.terminals.length)];
      const item = FUNNY_LOGS[Math.floor(Math.random() * FUNNY_LOGS.length)];
      this.appendLine(entry, item.text, item.type);

      if (!entry.slacking && Math.random() < 0.14) {
        entry.slacking = true;
        entry.titleBar.classList.add('slacking');
        entry.statEl.textContent = 'Status: SLACKING';
      }
    }
  }

  yellAll() {
    if (this.frozen) return;
    for (const entry of this.terminals) {
      entry.slacking = false;
      entry.titleBar.classList.remove('slacking');
      entry.statEl.textContent = 'Status: Terrified';
      this.appendLine(entry, 'SHIP IT NOW!! -> spawning 3 more sub-agents...', 'warn');
    }
  }

  _applyFreezeToOne(entry) {
    entry.frozen = true;
    entry.titleBar.classList.remove('slacking');
    entry.titleBar.classList.add('frozen');
    entry.statEl.textContent = 'Status: FROZEN (429)';
    this.appendLine(
      entry,
      `RATE LIMIT EXCEEDED ($${QUOTA_WALL_AMOUNT.toLocaleString('en-US', { minimumFractionDigits: 2 })})`,
      'frozen-banner'
    );
  }

  freezeAllForQuota() {
    this.frozen = true;
    for (const entry of this.terminals) {
      this._applyFreezeToOne(entry);
    }
  }

  unfreezeAll() {
    this.frozen = false;
    for (const entry of this.terminals) {
      entry.frozen = false;
      entry.titleBar.classList.remove('frozen');
      entry.statEl.textContent = 'Status: UNLIMITED';
      this.appendLine(entry, 'TIBO RESET RECEIVED -> tokens = ∞!!', 'sys');
    }
  }

  slamOneShut() {
    if (this.terminals.length === 0) return null;
    const entry = this.terminals.pop();
    this.windowManager.unregister(entry.id);
    if (entry.el && entry.el.parentNode) {
      entry.el.remove();
    }
    return entry;
  }

  clearAll() {
    while (this.terminals.length > 0) {
      const entry = this.terminals.pop();
      this.windowManager.unregister(entry.id);
      if (entry.el && entry.el.parentNode) {
        entry.el.remove();
      }
    }
    this.frozen = false;
    this.bossPrefix = '';
    this.nextSeq = 1;
    this.layerEl.innerHTML = '';
  }
}
