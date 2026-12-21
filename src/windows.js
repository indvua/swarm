// Window Manager: z-index stack, dragging, ghost trails, and live taskbar tabs

const BASE_Z = 15;
const MAX_Z = 480;

export class WindowManager {
  constructor({ desktopEl, ghostLayerEl, taskbarTabsEl, onSoundClick, shouldGhostDrag }) {
    this.desktopEl = desktopEl;
    this.ghostLayerEl = ghostLayerEl;
    this.taskbarTabsEl = taskbarTabsEl;
    this.onSoundClick = onSoundClick;
    this.shouldGhostDrag = shouldGhostDrag;

    this.topZ = BASE_Z;
    this.activeId = 'main-window';
    this.registry = new Map(); // id -> { id, title, el, pinned, onFocus }

    this.dragState = null;
    this.ghostCooldown = 0;

    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this._bindEvents();
  }

  _bindEvents() {
    document.addEventListener('pointerdown', (e) => {
      const winEl = e.target.closest('.win-window[data-window-id]');
      if (winEl) {
        const id = winEl.getAttribute('data-window-id');
        if (this.registry.has(id)) {
          this.focus(id, false);
        }
      }

      const dragBar = e.target.closest('[data-drag]');
      if (!dragBar || e.target.closest('.win-ctrl-btn')) return;

      const targetId = dragBar.getAttribute('data-drag');
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      // Don't drag full-backdrop modals on very narrow mobile screens
      if (targetEl.classList.contains('modal-window') && window.innerWidth <= 640) {
        return;
      }

      const rect = targetEl.getBoundingClientRect();
      if (!targetEl.classList.contains('modal-window')) {
        const deskRect = this.desktopEl.getBoundingClientRect();
        targetEl.style.transform = 'none';
        targetEl.style.left = `${rect.left - deskRect.left}px`;
        targetEl.style.top = `${rect.top - deskRect.top}px`;
      } else {
        targetEl.style.position = 'relative';
        if (!targetEl.dataset.offsetX) {
          targetEl.dataset.offsetX = '0';
          targetEl.dataset.offsetY = '0';
        }
      }

      this.dragState = {
        el: targetEl,
        isModal: targetEl.classList.contains('modal-window'),
        startX: e.clientX,
        startY: e.clientY,
        originLeft: parseFloat(targetEl.style.left) || 0,
        originTop: parseFloat(targetEl.style.top) || 0,
        originOffX: parseFloat(targetEl.dataset.offsetX) || 0,
        originOffY: parseFloat(targetEl.dataset.offsetY) || 0,
      };
    });

    document.addEventListener('pointermove', (e) => {
      if (!this.dragState) return;
      const d = this.dragState;
      const dx = e.clientX - d.startX;
      const dy = e.clientY - d.startY;

      if (d.isModal) {
        const nx = Math.max(-160, Math.min(160, d.originOffX + dx));
        const ny = Math.max(-90, Math.min(90, d.originOffY + dy));
        d.el.style.transform = `translate(${nx}px, ${ny}px)`;
        d.el.dataset.offsetX = String(nx);
        d.el.dataset.offsetY = String(ny);
        return;
      }

      // Optional faint Win98 ghost trail above 32 agents
      if (
        this.shouldGhostDrag() &&
        !this.reducedMotionQuery.matches &&
        performance.now() - this.ghostCooldown > 48
      ) {
        this.ghostCooldown = performance.now();
        this.spawnGhost(d.el);
      }

      const deskW = this.desktopEl.clientWidth;
      const deskH = this.desktopEl.clientHeight;
      const elW = d.el.offsetWidth || 260;
      const elH = d.el.offsetHeight || 160;

      const minX = 0;
      const maxX = Math.max(0, deskW - Math.min(elW, deskW));
      const minY = 0;
      const maxY = Math.max(0, deskH - Math.min(elH, 48));

      const nx = Math.max(minX, Math.min(maxX, d.originLeft + dx));
      const ny = Math.max(minY, Math.min(maxY, d.originTop + dy));
      d.el.style.left = `${nx}px`;
      d.el.style.top = `${ny}px`;
    });

    const endDrag = () => {
      this.dragState = null;
    };
    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);

    window.addEventListener('resize', () => this.clampAllWindows());
  }

  spawnGhost(winEl) {
    if (!this.ghostLayerEl) return;
    const deskRect = this.desktopEl.getBoundingClientRect();
    const rect = winEl.getBoundingClientRect();
    const ghost = document.createElement('div');
    ghost.className = 'drag-ghost';
    ghost.style.left = `${rect.left - deskRect.left}px`;
    ghost.style.top = `${rect.top - deskRect.top}px`;
    ghost.style.width = `${rect.width}px`;
    ghost.style.height = `${rect.height}px`;
    const bar = document.createElement('div');
    bar.className = 'drag-ghost-bar';
    ghost.appendChild(bar);
    this.ghostLayerEl.appendChild(ghost);
    window.setTimeout(() => ghost.remove(), 220);
  }

  register(id, { title, el, pinned = false, onFocus = null }) {
    this.registry.set(id, { id, title, el, pinned, onFocus });
    this.renderTaskbar();
  }

  unregister(id) {
    this.registry.delete(id);
    if (this.activeId === id) {
      this.activeId = 'main-window';
      const main = this.registry.get('main-window');
      if (main) main.el.classList.add('active-window');
    }
    this.renderTaskbar();
  }

  nextZ() {
    this._normalizeZ();
    return ++this.topZ;
  }

  clearNonPinned() {
    for (const [id, entry] of [...this.registry.entries()]) {
      if (!entry.pinned) {
        this.registry.delete(id);
      }
    }
    this.activeId = 'main-window';
    this.topZ = BASE_Z;
    this.renderTaskbar();
  }

  _normalizeZ() {
    if (this.topZ < MAX_Z) return;
    const items = [...this.registry.values()]
      .filter((entry) => entry.el && !entry.el.classList.contains('modal-window'))
      .sort((a, b) => (parseInt(a.el.style.zIndex, 10) || BASE_Z) - (parseInt(b.el.style.zIndex, 10) || BASE_Z));
    this.topZ = BASE_Z;
    for (const item of items) {
      item.el.style.zIndex = String(++this.topZ);
    }
  }

  focus(id, playSound = true) {
    const entry = this.registry.get(id);
    if (!entry || !entry.el) return;

    if (playSound && this.onSoundClick) this.onSoundClick();

    for (const item of this.registry.values()) {
      if (item.el && !item.el.classList.contains('modal-window')) {
        item.el.classList.toggle('active-window', item.id === id);
      }
    }

    if (!entry.el.classList.contains('modal-window')) {
      entry.el.classList.remove('hidden');
      this._normalizeZ();
      entry.el.style.zIndex = String(++this.topZ);
    }

    this.activeId = id;
    if (entry.onFocus) entry.onFocus();
    this.renderTaskbar();
  }

  clampAllWindows() {
    const deskW = this.desktopEl.clientWidth;
    const deskH = this.desktopEl.clientHeight;
    const isMobile = deskW <= 640;

    for (const entry of this.registry.values()) {
      const el = entry.el;
      if (!el || el.classList.contains('modal-window')) continue;

      if (entry.id === 'main-window' && isMobile) {
        el.style.left = '8px';
        el.style.top = '58px';
        el.style.transform = 'none';
        continue;
      }

      if (el.style.transform && el.style.transform !== 'none') continue;
      const left = parseFloat(el.style.left) || 8;
      const top = parseFloat(el.style.top) || 8;
      const elW = el.offsetWidth || 260;
      const safeBottom = isMobile ? 168 : 54;
      const maxX = Math.max(isMobile ? 8 : 0, deskW - Math.min(elW, deskW) - (isMobile ? 8 : 0));
      const maxY = Math.max(isMobile ? 58 : 0, deskH - safeBottom);
      el.style.left = `${Math.max(isMobile ? 8 : 0, Math.min(maxX, left))}px`;
      el.style.top = `${Math.max(isMobile ? 58 : 0, Math.min(maxY, top))}px`;
    }
  }

  renderTaskbar() {
    if (!this.taskbarTabsEl) return;
    this.taskbarTabsEl.innerHTML = '';

    for (const entry of this.registry.values()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'win-btn task-tab' + (entry.id === this.activeId ? ' active' : '');
      btn.textContent = entry.title;
      btn.title = entry.title;
      btn.setAttribute('aria-selected', entry.id === this.activeId ? 'true' : 'false');
      btn.addEventListener('click', () => this.focus(entry.id, true));
      this.taskbarTabsEl.appendChild(btn);
    }
  }
}
