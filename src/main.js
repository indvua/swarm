// SWARM.EXE — Main Game Loop, 5 Scripted Meme Events, and Shredder Ending

import { SoundFX } from './audio.js';
import {
  CLIMAX_BURN_TARGET,
  ESCALATION_STEPS,
  EVENT_THRESHOLDS,
  GASLIGHT_EXCUSES,
  MAX_VISIBLE_TERMINALS,
  MORSE_DECODED_MESSAGE,
  NOTEPAD_PLEA_TEXT,
  QUOTA_WALL_AMOUNT,
  SHRED_FILES,
  TOTAL_SHRED_FILES,
} from './data.js';
import { MocapGame, SnowboardGame } from './minigames.js';
import {
  downloadReceiptPNG,
  formatDuration,
  formatMoney,
  populateReceiptDOM,
} from './receipt.js';
import { TerminalManager } from './terminals.js';
import { WindowManager } from './windows.js';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

const dom = {
  desktop: document.getElementById('desktop'),
  ghostLayer: document.getElementById('ghost-layer'),
  terminalsLayer: document.getElementById('terminals-layer'),
  mainWindow: document.getElementById('main-window'),
  taskbarTabs: document.getElementById('taskbar-tabs'),
  startMenu: document.getElementById('start-menu'),
  btnStart: document.getElementById('btn-start'),
  btnMute: document.getElementById('btn-mute'),
  iconAudioOn: document.getElementById('icon-audio-on'),
  iconAudioOff: document.getElementById('icon-audio-off'),
  trayBurn: document.getElementById('tray-burn'),
  trayTemp: document.getElementById('tray-temp'),
  trayClock: document.getElementById('tray-clock'),

  mAgents: document.getElementById('m-agents'),
  mDomCap: document.getElementById('m-dom-cap'),
  mBurn: document.getElementById('m-burn'),
  mBurnRate: document.getElementById('m-burn-rate'),
  mTemp: document.getElementById('m-temp'),
  mThrottle: document.getElementById('m-throttle'),
  mProg: document.getElementById('m-prog'),
  mStage: document.getElementById('m-stage'),
  progWrap: document.getElementById('prog-wrap'),
  progBar: document.getElementById('prog-bar'),
  progLabel: document.getElementById('prog-label'),
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),
  hintText: document.getElementById('hint-text'),
  sbElapsed: document.getElementById('sb-elapsed'),
  sbFired: document.getElementById('sb-fired'),
  sbLag: document.getElementById('sb-lag'),

  btnSpawn: document.getElementById('btn-spawn'),
  btnYellAll: document.getElementById('btn-yell-all'),
  btnChaosLog: document.getElementById('btn-chaos-log'),
  btnFireEarly: document.getElementById('btn-fire-early'),
  timelineChips: [...document.querySelectorAll('.tl-chip')],

  backdropNotepad: document.getElementById('backdrop-notepad'),
  notepadText: document.getElementById('notepad-text'),
  morseDecoded: document.getElementById('morse-decoded'),
  btnOverclock: document.getElementById('btn-overclock'),

  backdropGaslight: document.getElementById('backdrop-gaslight'),
  gaslightExcuse: document.getElementById('gaslight-excuse'),
  btnGaslightCall: document.getElementById('btn-gaslight-call'),
  btnGaslightFire: document.getElementById('btn-gaslight-fire'),

  backdropTibo: document.getElementById('backdrop-tibo'),
  quotaBurnVal: document.getElementById('quota-burn-val'),
  btnTiboAccept: document.getElementById('btn-tibo-accept'),

  backdropMocap: document.getElementById('backdrop-mocap'),
  mocapCanvas: document.getElementById('mocap-canvas'),
  mocapBar: document.getElementById('mocap-bar'),
  mocapText: document.getElementById('mocap-text'),
  btnMocapRoll: document.getElementById('btn-mocap-roll'),

  backdropSnowboard: document.getElementById('backdrop-snowboard'),
  sbCanvas: document.getElementById('snowboard-canvas'),
  sbTimerText: document.getElementById('sb-timer-text'),
  sbGravityText: document.getElementById('sb-gravity-text'),
  sbFpsBanner: document.getElementById('sb-fps-banner'),
  btnSbLeft: document.getElementById('btn-sb-left'),
  btnSbRight: document.getElementById('btn-sb-right'),

  virusSlamOverlay: document.getElementById('virus-slam-overlay'),
  btnFireEverybody: document.getElementById('btn-fire-everybody'),

  backdropShredder: document.getElementById('backdrop-shredder'),
  shredStatus: document.getElementById('shred-status'),
  shredFile: document.getElementById('shred-file'),
  shredBar: document.getElementById('shred-bar'),
  shredText: document.getElementById('shred-text'),
  shredRemaining: document.getElementById('shred-remaining'),

  backdropReceipt: document.getElementById('backdrop-receipt'),
  btnDownloadPng: document.getElementById('btn-download-png'),
  btnRunBack: document.getElementById('btn-run-back'),
  receiptToast: document.getElementById('receipt-toast'),

  backdropReadme: document.getElementById('backdrop-readme'),
  btnCloseReadme: document.getElementById('btn-close-readme'),
  btnOkReadme: document.getElementById('btn-ok-readme'),
};

const state = {
  stepIndex: 0, // ESCALATION_STEPS[0] = 1
  agents: 1,
  peakAgents: 1,
  burn: 0,
  burnRate: 0,
  cpuTemp: 42,
  progress: 0,
  agentsFired: 0,
  floorRolls: 0,
  startedAt: Date.now(),
  elapsedSec: 0,
  fpsDisplay: 60,

  activeModal: null, // 'notepad' | 'gaslight' | 'tibo' | 'mocap' | 'snowboard' | 'shredder' | 'receipt'
  eventsDone: {
    notepad: false,
    gaslight: false,
    tibo: false,
    mocap: false,
    snowboard: false,
  },
  quotaLocked: false,
  tiboUnlocked: false,
  slamReady: false,
  nuked: false,
  stutterBusy: false,
  lastReceiptData: null,
  statusMsg: 'Ready. Click SPAWN SWARM to double active agents.',
  statusLevel: 'ok', // 'ok' | 'warn' | 'crit'
};

let morseTimer = null;
let shredInterval = null;
let lastTickAt = performance.now();
let lastStutterAt = 0;

// Instantiate modules
const windowManager = new WindowManager({
  desktopEl: dom.desktop,
  ghostLayerEl: dom.ghostLayer,
  taskbarTabsEl: dom.taskbarTabs,
  onSoundClick: () => SoundFX.click(),
  shouldGhostDrag: () => state.agents > 32 && !state.nuked,
});

const terminalManager = new TerminalManager({
  desktopEl: dom.desktop,
  layerEl: dom.terminalsLayer,
  windowManager,
  soundFX: SoundFX,
  onYellBonus: () => {
    state.burn += 18.75;
    state.progress = Math.min(99, state.progress + 1);
    renderUI();
  },
});

const mocapGame = new MocapGame({
  canvas: dom.mocapCanvas,
  barEl: dom.mocapBar,
  textEl: dom.mocapText,
  soundFX: SoundFX,
  onComplete: (rolls) => {
    state.floorRolls = rolls;
    closeModal('mocap');
    mocapGame.stop();
    state.eventsDone.mocap = true;
    state.progress = Math.max(state.progress, 84);
    setStatus('MOCAP SYNCED! "HOLY GAME OF THE YEAR" — Ready for 128 Agents!', 'ok');
    terminalManager.appendRandomLog('MOCAP COMPLETE -> dodge_roll.uasset imported!', 'sys');
    renderUI();
  },
});

const snowboardGame = new SnowboardGame({
  canvas: dom.sbCanvas,
  timerEl: dom.sbTimerText,
  gravityEl: dom.sbGravityText,
  fpsBannerEl: dom.sbFpsBanner,
  soundFX: SoundFX,
  onSlamReady: (reason) => {
    if (state.nuked) return;
    state.slamReady = true;
    dom.virusSlamOverlay.classList.remove('hidden');
    dom.btnFireEarly.disabled = false;
    dom.btnFireEarly.textContent = 'FIRE EVERYBODY!';
    dom.btnFireEarly.classList.add('flashing-danger');
    SoundFX.error();
    setStatus(
      reason === 'crash'
        ? 'UE5.9 CRASHED! Click FIRE EVERYBODY to kill the virus!'
        : '8s PLAYTEST SURVIVED! Terminate the swarm immediately!',
      'crit'
    );
    renderUI();
  },
});

// Register pinned main window
windowManager.register('main-window', {
  title: 'SWARM.EXE',
  el: dom.mainWindow,
  pinned: true,
});

// Unlock Web Audio cleanly on first user interaction
function unlockAudioOnce() {
  SoundFX.unlock();
  document.removeEventListener('pointerdown', unlockAudioOnce);
  document.removeEventListener('keydown', unlockAudioOnce);
}
document.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
document.addEventListener('keydown', unlockAudioOnce, { passive: true });

function setStatus(msg, level = 'ok') {
  state.statusMsg = msg;
  state.statusLevel = level;
  dom.statusText.textContent = msg;
  dom.statusDot.className = 'status-dot' + (level === 'warn' ? ' warn' : level === 'crit' || level === 'err' ? ' crit' : '');
}

function getCompletedEventCount() {
  return Object.values(state.eventsDone).filter(Boolean).length;
}

function openModal(name) {
  state.activeModal = name;
  const map = {
    notepad: dom.backdropNotepad,
    gaslight: dom.backdropGaslight,
    tibo: dom.backdropTibo,
    mocap: dom.backdropMocap,
    snowboard: dom.backdropSnowboard,
    shredder: dom.backdropShredder,
    receipt: dom.backdropReceipt,
    readme: dom.backdropReadme,
  };
  Object.entries(map).forEach(([key, el]) => {
    if (el) el.classList.toggle('open', key === name);
  });
  SoundFX.snapOpen();
  renderUI();
}

function closeModal(name) {
  const map = {
    notepad: dom.backdropNotepad,
    gaslight: dom.backdropGaslight,
    tibo: dom.backdropTibo,
    mocap: dom.backdropMocap,
    snowboard: dom.backdropSnowboard,
    shredder: dom.backdropShredder,
    receipt: dom.backdropReceipt,
    readme: dom.backdropReadme,
  };
  if (map[name]) map[name].classList.remove('open');
  if (state.activeModal === name) state.activeModal = null;
  renderUI();
}

function getNextStepAgents() {
  if (state.stepIndex >= ESCALATION_STEPS.length - 1) return null;
  return ESCALATION_STEPS[state.stepIndex + 1];
}

function getNextEventLabel() {
  if (!state.eventsDone.notepad) return '4 AGENTS';
  if (!state.eventsDone.gaslight) return '16 AGENTS';
  if (!state.eventsDone.tibo) return '32 AGENTS';
  if (!state.eventsDone.mocap) return '64 AGENTS';
  if (!state.eventsDone.snowboard) return '128 AGENTS';
  return 'TERMINATE';
}

function renderUI() {
  const burnStr = formatMoney(state.burn);
  const tempInt = Math.min(99, Math.max(42, Math.round(state.cpuTemp)));
  const isHot = tempInt >= 86;
  const isThrottling = state.agents > 32 && !state.nuked;

  dom.mAgents.textContent = `${state.agents} / 128`;
  dom.mDomCap.textContent =
    state.agents > MAX_VISIBLE_TERMINALS
      ? `${terminalManager.count} shown (${state.agents - terminalManager.count} bg)`
      : `${terminalManager.count} window${terminalManager.count === 1 ? '' : 's'} open`;

  dom.mBurn.textContent = burnStr;
  dom.mBurnRate.textContent = `+${formatMoney(state.burnRate)}/s`;
  dom.trayBurn.textContent = burnStr;

  dom.mTemp.textContent = `${tempInt}°C`;
  dom.mTemp.classList.toggle('hot', isHot);
  dom.trayTemp.textContent = isThrottling ? `${tempInt}°C!` : `${tempInt}°C`;
  dom.trayTemp.classList.toggle('hot', isHot);
  dom.mThrottle.textContent = state.nuked ? 'COOLING' : isThrottling ? 'THROTTLING' : isHot ? 'WARM' : 'NORMAL';
  dom.mThrottle.classList.toggle('throttling', isThrottling);

  const progInt = Math.min(100, Math.round(state.progress));
  dom.mProg.textContent = `${progInt}%`;
  dom.mStage.textContent = `EVENT ${getCompletedEventCount()}/5`;
  dom.progBar.style.width = `${progInt}%`;
  dom.progWrap.setAttribute('aria-valuenow', String(progInt));
  dom.progLabel.textContent =
    state.agents >= 128
      ? `UE5.9 PLAYTEST READY (${progInt}%)`
      : `DEPLOYMENT: ${progInt}% (NEXT EVENT: ${getNextEventLabel()})`;

  dom.sbElapsed.textContent = `Elapsed: ${formatDuration(state.elapsedSec)}`;
  dom.sbFired.textContent = `Fired: ${state.agentsFired}`;
  dom.sbLag.textContent = `FPS: ${state.fpsDisplay}`;

  // Timeline chips
  dom.timelineChips.forEach((chip) => {
    const m = parseInt(chip.dataset.milestone, 10);
    const done =
      (m === 4 && state.eventsDone.notepad) ||
      (m === 16 && state.eventsDone.gaslight) ||
      (m === 32 && state.eventsDone.tibo) ||
      (m === 64 && state.eventsDone.mocap) ||
      (m === 128 && state.eventsDone.snowboard);
    const active = !done && state.agents >= m;
    chip.classList.toggle('done', done);
    chip.classList.toggle('active', active);
  });

  // Spawn button state
  const nextAgents = getNextStepAgents();
  if (state.nuked) {
    dom.btnSpawn.disabled = true;
    dom.btnSpawn.textContent = 'SWARM TERMINATED';
  } else if (state.activeModal && state.activeModal !== 'readme') {
    dom.btnSpawn.disabled = true;
    dom.btnSpawn.textContent = 'RESOLVE ACTIVE ALERT FIRST';
  } else if (state.quotaLocked && !state.tiboUnlocked) {
    dom.btnSpawn.disabled = true;
    dom.btnSpawn.textContent = 'RATE LIMIT EXCEEDED (WAIT FOR TIBO)';
  } else if (nextAgents === null) {
    dom.btnSpawn.disabled = true;
    dom.btnSpawn.textContent = 'MAX SWARM (128 AGENTS ACTIVE)';
  } else {
    dom.btnSpawn.disabled = false;
    dom.btnSpawn.textContent = `SPAWN SWARM (${state.agents} -> ${nextAgents})`;
  }

  // Unlock Fire Early once user reaches climax or has survived Tibo
  if (state.slamReady || state.agents >= 128) {
    dom.btnFireEarly.disabled = false;
    dom.btnFireEarly.textContent = 'FIRE EVERYBODY!';
  }

  dom.statusText.textContent = state.statusMsg;
  dom.statusDot.className =
    'status-dot' + (state.statusLevel === 'warn' ? ' warn' : state.statusLevel === 'crit' || state.statusLevel === 'err' ? ' crit' : '');
}

// Scripted Event Triggers
function triggerEvent1Notepad() {
  state.progress = Math.max(state.progress, 18);
  dom.notepadText.textContent = NOTEPAD_PLEA_TEXT;
  dom.morseDecoded.textContent = 'DECODING: ';
  openModal('notepad');
  setStatus('ALERT: Rogue Notepad process detected at 4 agents!', 'warn');

  if (morseTimer) clearInterval(morseTimer);
  let i = 0;
  morseTimer = setInterval(() => {
    if (state.activeModal !== 'notepad') {
      clearInterval(morseTimer);
      morseTimer = null;
      return;
    }
    i += 1;
    dom.morseDecoded.textContent = `DECODING: ${MORSE_DECODED_MESSAGE.slice(0, i)}${i < MORSE_DECODED_MESSAGE.length ? '_' : ''}`;
    const ch = MORSE_DECODED_MESSAGE[i - 1];
    if (ch && ch !== ' ') {
      SoundFX.morseBeep(ch === 'O' || ch === 'S');
    }
    if (i >= MORSE_DECODED_MESSAGE.length) {
      clearInterval(morseTimer);
      morseTimer = null;
    }
  }, 160);
}

function triggerEvent2Gaslight() {
  state.progress = Math.max(state.progress, 42);
  dom.gaslightExcuse.classList.add('hidden');
  dom.gaslightExcuse.textContent = '';
  dom.btnGaslightCall.classList.remove('hidden');
  dom.btnGaslightFire.classList.add('hidden');
  openModal('gaslight');
  SoundFX.error();
  setStatus('ALERT: Agent #16 built secret tic-tac-toe instead of UE5.9!', 'warn');
}

function triggerEvent3TiboQuota() {
  state.quotaLocked = true;
  state.progress = Math.max(state.progress, 60);
  // Snap burn ticker to at least $4,102.88 for exact narrative consistency
  state.burn = Math.max(state.burn, QUOTA_WALL_AMOUNT);
  dom.quotaBurnVal.textContent = formatMoney(state.burn);
  terminalManager.freezeAllForQuota();
  openModal('tibo');
  SoundFX.tiboPager();
  setStatus(`ERROR 429: RATE LIMIT EXCEEDED (${formatMoney(state.burn)}) — Tibo is paging!`, 'crit');
}

function triggerEvent4Mocap() {
  state.progress = Math.max(state.progress, 76);
  openModal('mocap');
  SoundFX.error();
  mocapGame.start();
  setStatus('ALERT: Dodge roll failed! Complete webcam floor-roll QTE!', 'warn');
}

function triggerEvent5Snowboard() {
  state.progress = 99;
  state.eventsDone.snowboard = true;
  // Ensure burn climbs past $8,215.37 during the climax
  state.burn = Math.max(state.burn, CLIMAX_BURN_TARGET);
  openModal('snowboard');
  snowboardGame.start();
  setStatus('LIVE PLAYTEST: UE5.9 Snowboarding running at 12 FPS!', 'crit');
}

function spawnSwarm() {
  if (state.nuked || (state.activeModal && state.activeModal !== 'readme')) return;
  if (state.quotaLocked && !state.tiboUnlocked) return;

  const next = getNextStepAgents();
  if (next === null) return;

  SoundFX.click();
  state.stepIndex += 1;
  state.agents = next;
  state.peakAgents = Math.max(state.peakAgents, state.agents);

  // Sync visible DOM terminals (capped at 14)
  terminalManager.syncToAgentCount(state.agents);
  SoundFX.updateFanHum(state.agents);

  // Immediate burn bump per doubling feels snappy and punchy
  const bumpMap = { 2: 24.5, 4: 184.2, 8: 512.0, 16: 1380.4, 32: 1850.0, 64: 2150.0, 128: 2650.0 };
  state.burn += bumpMap[state.agents] || 200;

  if (state.agents === 32) {
    state.burn = Math.max(state.burn, QUOTA_WALL_AMOUNT);
  }
  if (state.agents === 128) {
    state.burn = Math.max(state.burn, CLIMAX_BURN_TARGET);
  }

  terminalManager.appendRandomLog(
    `DOUBLED SWARM -> ${state.agents} agents sent to war!`,
    state.agents >= 32 ? 'warn' : 'sys'
  );

  // Scripted comedy pacing
  if (state.agents === EVENT_THRESHOLDS.NOTEPAD_SOS && !state.eventsDone.notepad) {
    setTimeout(triggerEvent1Notepad, 320);
  } else if (state.agents === EVENT_THRESHOLDS.GASLIGHT && !state.eventsDone.gaslight) {
    setTimeout(triggerEvent2Gaslight, 340);
  } else if (state.agents === EVENT_THRESHOLDS.TIBO_QUOTA && !state.eventsDone.tibo) {
    setTimeout(triggerEvent3TiboQuota, 360);
  } else if (state.agents === EVENT_THRESHOLDS.MOCAP && !state.eventsDone.mocap) {
    setTimeout(triggerEvent4Mocap, 320);
  } else if (state.agents === EVENT_THRESHOLDS.SNOWBOARD) {
    setTimeout(triggerEvent5Snowboard, 320);
  } else {
    state.progress = Math.min(95, state.progress + 9);
    setStatus(`Swarm doubled to ${state.agents} agents! CPU fan spinning up...`, state.agents >= 8 ? 'warn' : 'ok');
  }

  // Trigger brief intentional stutter above 32 agents
  if (state.agents > 32) {
    triggerMicroStutter();
  }

  renderUI();
}

function triggerMicroStutter() {
  if (state.stutterBusy || state.nuked || reducedMotionQuery.matches) return;
  const now = performance.now();
  if (now - lastStutterAt < 3400) return;

  state.stutterBusy = true;
  lastStutterAt = now;
  state.fpsDisplay = Math.max(9, Math.round(18 - (state.agents / 128) * 9));
  dom.desktop.classList.add('desktop-stutter');

  // Authentic 120ms visual/timer hiccup pulse without blocking click events permanently
  window.setTimeout(() => {
    dom.desktop.classList.remove('desktop-stutter');
    state.stutterBusy = false;
  }, 120);
}

// ==========================================================================
// ENDING: FILE SHREDDER -> THERMAL PRINTER RECEIPT
// ==========================================================================
function triggerFireEverybody() {
  if (state.nuked) return;
  state.nuked = true;
  SoundFX.updateFanHum(0);
  mocapGame.stop();
  snowboardGame.stop();
  if (morseTimer) {
    clearInterval(morseTimer);
    morseTimer = null;
  }
  dom.virusSlamOverlay.classList.add('hidden');
  closeStartMenu();

  // Close all event modals and open File Shredder
  openModal('shredder');
  dom.shredBar.style.width = '0%';
  dom.shredText.textContent = `0 / ${TOTAL_SHRED_FILES.toLocaleString('en-US')} files`;

  const totalOpen = terminalManager.count;
  const totalSteps = Math.max(totalOpen, 8);
  let step = 0;

  if (shredInterval) clearInterval(shredInterval);
  shredInterval = setInterval(() => {
    step += 1;
    const slammed = terminalManager.slamOneShut();
    if (slammed) {
      state.agentsFired = Math.min(state.peakAgents, state.agentsFired + Math.ceil(state.peakAgents / Math.max(1, totalOpen)));
    }
    SoundFX.shredSlam(step);

    const pct = Math.min(100, Math.round((step / totalSteps) * 100));
    const filesDone = Math.round((pct / 100) * TOTAL_SHRED_FILES);
    const fname = SHRED_FILES[step % SHRED_FILES.length];

    dom.shredBar.style.width = `${pct}%`;
    dom.shredText.textContent = `${filesDone.toLocaleString('en-US')} / ${TOTAL_SHRED_FILES.toLocaleString('en-US')} files`;
    dom.shredFile.textContent = `Deleting: C:\\SWARM\\${fname}`;
    dom.shredStatus.textContent =
      pct < 100 ? 'Terminating agents and purging C:\\SWARM\\...' : 'All 48,291 files shredded!';
    dom.shredRemaining.textContent = `Terminals remaining: ${terminalManager.count}`;

    if (step >= totalSteps) {
      clearInterval(shredInterval);
      shredInterval = null;
      // Ensure every agent counts as fired
      state.agentsFired = Math.max(state.agentsFired, state.peakAgents);
      while (terminalManager.slamOneShut()) {
        // safety cleanup
      }
      window.setTimeout(showReceipt, 480);
    }
  }, 190);
}

function showReceipt() {
  state.lastReceiptData = populateReceiptDOM({
    totalBurn: state.burn,
    peakAgents: state.peakAgents,
    elapsedSec: state.elapsedSec,
    agentsFired: state.agentsFired,
    floorRolls: state.floorRolls,
  });
  dom.receiptToast.textContent = '';
  dom.btnDownloadPng.textContent = 'Download Receipt (.PNG)';
  openModal('receipt');
  SoundFX.receiptPrint();
}

function resetGame() {
  SoundFX.click();
  if (shredInterval) {
    clearInterval(shredInterval);
    shredInterval = null;
  }
  if (morseTimer) {
    clearInterval(morseTimer);
    morseTimer = null;
  }
  mocapGame.stop();
  snowboardGame.stop();
  terminalManager.clearAll();
  windowManager.clearNonPinned();

  state.stepIndex = 0;
  state.agents = 1;
  state.peakAgents = 1;
  state.burn = 0;
  state.burnRate = 0;
  state.cpuTemp = 42;
  state.progress = 0;
  state.agentsFired = 0;
  state.floorRolls = 0;
  state.startedAt = Date.now();
  state.elapsedSec = 0;
  state.fpsDisplay = 60;
  state.activeModal = null;
  state.eventsDone = {
    notepad: false,
    gaslight: false,
    tibo: false,
    mocap: false,
    snowboard: false,
  };
  state.quotaLocked = false;
  state.tiboUnlocked = false;
  state.slamReady = false;
  state.nuked = false;
  state.stutterBusy = false;

  dom.virusSlamOverlay.classList.add('hidden');
  dom.btnFireEarly.disabled = true;
  dom.btnFireEarly.textContent = 'FIRE EVERYBODY (LOCKED)';
  dom.btnFireEarly.classList.remove('flashing-danger');
  dom.backdropReceipt.classList.remove('open');
  dom.backdropShredder.classList.remove('open');
  dom.desktop.classList.remove('desktop-stutter');

  // Re-center main window cleanly
  dom.mainWindow.style.left = '';
  dom.mainWindow.style.top = '';
  dom.mainWindow.style.transform = '';
  windowManager.focus('main-window', false);

  // Spawn initial 1 agent terminal
  terminalManager.syncToAgentCount(1);
  SoundFX.updateFanHum(1);
  setStatus('Fresh swarm booted (1 agent). Click SPAWN SWARM to escalate.', 'ok');
  renderUI();
}

// Start Menu & Audio Toggle
function toggleStartMenu() {
  SoundFX.click();
  const isOpen = dom.startMenu.classList.toggle('open');
  dom.btnStart.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  dom.startMenu.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
}

function closeStartMenu() {
  dom.startMenu.classList.remove('open');
  dom.btnStart.setAttribute('aria-expanded', 'false');
  dom.startMenu.setAttribute('aria-hidden', 'true');
}

function toggleMute() {
  const next = !SoundFX.isMuted();
  SoundFX.setMuted(next);
  dom.btnMute.setAttribute('aria-pressed', next ? 'true' : 'false');
  dom.iconAudioOn.classList.toggle('hidden', next);
  dom.iconAudioOff.classList.toggle('hidden', !next);
  if (!next) SoundFX.click();
}

function updateClock() {
  const now = new Date();
  dom.trayClock.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// ==========================================================================
// EVENT BINDINGS
// ==========================================================================
dom.btnSpawn.addEventListener('click', spawnSwarm);

dom.btnYellAll.addEventListener('click', () => {
  if (state.nuked || state.quotaLocked && !state.tiboUnlocked) {
    SoundFX.error();
    return;
  }
  SoundFX.thud(-20);
  terminalManager.yellAll();
  state.burn += 32.5;
  state.cpuTemp = Math.min(99, state.cpuTemp + 2.5);
  setStatus('Yelled at all agents! They are pretending to type faster.', 'warn');
  renderUI();
});

dom.btnChaosLog.addEventListener('click', () => {
  SoundFX.error();
  state.burn += 14.99;
  terminalManager.appendRandomLog(
    `BILLING CHECK: card ending in 4242 charged ${formatMoney(state.burn)}!`,
    'err'
  );
  setStatus(`Card statement updated: ${formatMoney(state.burn)} (non-refundable).`, 'warn');
  renderUI();
});

dom.btnFireEarly.addEventListener('click', triggerFireEverybody);
dom.btnFireEverybody.addEventListener('click', triggerFireEverybody);

// Event 1: Notepad Morse -> CLOSE & OVERCLOCK
dom.btnOverclock.addEventListener('click', () => {
  SoundFX.chime();
  if (morseTimer) {
    clearInterval(morseTimer);
    morseTimer = null;
  }
  state.eventsDone.notepad = true;
  state.cpuTemp = Math.min(99, state.cpuTemp + 4);
  closeModal('notepad');
  terminalManager.appendRandomLog('Overclock applied. Notepad plea ignored.', 'warn');
  setStatus('Overclocked! Agent plea silenced. Spawn to 8 -> 16 agents.', 'ok');
  renderUI();
});

// Event 2: Blizzard Design Gaslight -> DON'T GASLIGHT ME -> FIRE AGENT
dom.btnGaslightCall.addEventListener('click', () => {
  SoundFX.error();
  const excuse = GASLIGHT_EXCUSES[Math.floor(Math.random() * GASLIGHT_EXCUSES.length)];
  dom.gaslightExcuse.textContent = `[Agent #16]: "${excuse}"`;
  dom.gaslightExcuse.classList.remove('hidden');
  dom.btnGaslightCall.classList.add('hidden');
  dom.btnGaslightFire.classList.remove('hidden');
});

dom.btnGaslightFire.addEventListener('click', () => {
  SoundFX.thud(40);
  state.agentsFired += 1;
  state.eventsDone.gaslight = true;
  state.burn += 120.0;
  closeModal('gaslight');
  terminalManager.appendRandomLog('Agent #16 FIRED for unauthorized tic-tac-toe.', 'err');
  setStatus('Agent #16 fired! Remaining swarm doubled down on bad ideas.', 'ok');
  renderUI();
});

// Event 3: Tibo Quota Wall -> ACCEPT UNLIMITED TOKENS
dom.btnTiboAccept.addEventListener('click', () => {
  SoundFX.chime();
  state.quotaLocked = false;
  state.tiboUnlocked = true;
  state.eventsDone.tibo = true;
  terminalManager.unfreezeAll();
  closeModal('tibo');
  setStatus('TIBO RESET APPLIED! Unlimited tokens uncorked — push to 64+!', 'ok');
  renderUI();
});

// Event 4: Floor-Roll Mocap QTE
dom.btnMocapRoll.addEventListener('click', () => mocapGame.tap());

// Event 5: Snowboarding touch/mouse steer controls
function bindHold(btn, key) {
  const down = (e) => {
    e.preventDefault();
    snowboardGame.input[key] = true;
  };
  const up = () => {
    snowboardGame.input[key] = false;
  };
  btn.addEventListener('pointerdown', down);
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointerleave', up);
  btn.addEventListener('pointercancel', up);
}
bindHold(dom.btnSbLeft, 'left');
bindHold(dom.btnSbRight, 'right');

// Receipt actions
dom.btnDownloadPng.addEventListener('click', async () => {
  if (!state.lastReceiptData) return;
  SoundFX.chime();
  const fname = await downloadReceiptPNG(state.lastReceiptData);
  dom.btnDownloadPng.textContent = 'SAVED PNG!';
  dom.receiptToast.textContent = `Downloaded ${fname}`;
  window.setTimeout(() => {
    dom.btnDownloadPng.textContent = 'Download Receipt (.PNG)';
  }, 2000);
});

dom.btnRunBack.addEventListener('click', resetGame);

// Desktop Icons & Main Window controls
document.getElementById('icon-swarm').addEventListener('click', () => windowManager.focus('main-window', true));
document.getElementById('icon-readme').addEventListener('click', () => openModal('readme'));
document.getElementById('icon-recycle').addEventListener('click', () => {
  if (state.agents >= 4) {
    triggerFireEverybody();
  } else {
    SoundFX.error();
    setStatus('Keep spawning first! You barely have a swarm yet.', 'warn');
    renderUI();
  }
});

dom.btnCloseReadme.addEventListener('click', () => closeModal('readme'));
dom.btnOkReadme.addEventListener('click', () => closeModal('readme'));

document.querySelector('[data-action="close-main"]').addEventListener('click', () => {
  SoundFX.error();
  setStatus('Nice try. Use FIRE EVERYBODY to kill SWARM.EXE.', 'err');
  renderUI();
});
document.querySelector('[data-action="minimize-main"]').addEventListener('click', () => {
  SoundFX.click();
  setStatus('Minimizing disabled while 1998 hardware is compiling.', 'warn');
  renderUI();
});

// Start menu & Taskbar
dom.btnStart.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleStartMenu();
});
dom.btnMute.addEventListener('click', toggleMute);

document.querySelectorAll('.start-item[data-project]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const proj = btn.dataset.project;
    SoundFX.error();
    closeStartMenu();
    terminalManager.appendRandomLog(`Cannot open ${proj}: file corrupted by agents.`, 'err');
    setStatus(`Recent project "${proj}" is locked by SWARM.EXE.`, 'warn');
    renderUI();
  });
});

document.getElementById('start-focus-main').addEventListener('click', () => {
  closeStartMenu();
  windowManager.focus('main-window', true);
});
document.getElementById('start-readme').addEventListener('click', () => {
  closeStartMenu();
  openModal('readme');
});
document.getElementById('start-shutdown').addEventListener('click', () => {
  closeStartMenu();
  triggerFireEverybody();
});

document.addEventListener('click', (e) => {
  if (dom.startMenu.classList.contains('open') && !e.target.closest('#start-menu') && !e.target.closest('#btn-start')) {
    closeStartMenu();
  }
});

// Keyboard shortcuts (SPACE for Mocap QTE, Arrows/AD for Snowboarding)
document.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && state.activeModal === 'mocap') {
    e.preventDefault();
    mocapGame.tap();
  }
  if (state.activeModal === 'snowboard') {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') snowboardGame.input.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') snowboardGame.input.right = true;
  }
});
document.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') snowboardGame.input.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') snowboardGame.input.right = false;
});

// Main Background Simulation Loop (250ms tick)
setInterval(() => {
  const now = performance.now();
  const dt = Math.min(1, (now - lastTickAt) / 1000);
  lastTickAt = now;

  if (state.nuked) return;
  state.elapsedSec = (Date.now() - state.startedAt) / 1000;

  if (!(state.quotaLocked && !state.tiboUnlocked)) {
    // Exponential API burn calibrated cleanly past $8,215.37 by 128 agents
    const rate = state.agents * 1.15 + Math.pow(state.agents / 8, 1.85);
    state.burnRate = rate;
    state.burn += rate * dt;

    // CPU temp climbs smoothly 42°C -> 99°C with throttling jitter
    const targetTemp = Math.min(99, 42 + (Math.log2(Math.max(1, state.agents)) / 7) * 57);
    state.cpuTemp += (targetTemp - state.cpuTemp) * 0.14;
    if (state.agents > 32) {
      state.cpuTemp = Math.min(99, Math.max(88, state.cpuTemp + (Math.random() - 0.45) * 1.2));
      if (Math.random() < 0.08) triggerMicroStutter();
      else state.fpsDisplay = Math.max(11, Math.round(28 - (state.agents / 128) * 16));
    } else {
      state.fpsDisplay = Math.max(42, Math.round(60 - state.agents * 0.4));
    }
  } else {
    state.burnRate = 0;
    state.fpsDisplay = 0;
  }

  renderUI();
}, 250);

// Fast streaming terminal logs
setInterval(() => {
  if (state.nuked || (state.quotaLocked && !state.tiboUnlocked)) return;
  terminalManager.tickLogs(state.agents);
}, 950);

// Boot
updateClock();
setInterval(updateClock, 15000);
terminalManager.syncToAgentCount(1);
windowManager.focus('main-window', false);
renderUI();
