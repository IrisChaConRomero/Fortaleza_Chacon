import {
  activatePower,
  createInitialState,
  GameState,
  Lane,
  PowerKind,
  SLOT_COST,
  spinSlotMachine,
  stepGame,
  summonUnit,
  UNIT_COOLDOWN,
  UNIT_SPECS,
  UnitKind,
} from './game/engine';
import { sound } from './game/sound';
import { loadSprites } from './game/sprites';
import './style.css';

const BEST_KEY = 'ember_knights_best_v1';

const canvas = document.getElementById('arena') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const overlay = document.getElementById('overlay') as HTMLDivElement;
const overlayTitle = document.getElementById('overlay-title') as HTMLHeadingElement;
const overlayDesc = document.getElementById('overlay-desc') as HTMLParagraphElement;
const startBtn = document.getElementById('start-btn') as HTMLButtonElement;

const coinsBox = document.getElementById('coins-box') as HTMLElement;
const coinsVal = document.getElementById('coins-val') as HTMLElement;
const hpVal = document.getElementById('hp-val') as HTMLElement;
const waveVal = document.getElementById('wave-val') as HTMLElement;
const scoreVal = document.getElementById('score-val') as HTMLElement;
const bestVal = document.getElementById('best-val') as HTMLElement;
const muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
const muteIco = document.getElementById('mute-ico') as HTMLElement;
const pauseBtn = document.getElementById('pause-btn') as HTMLButtonElement;
const pauseIco = document.getElementById('pause-ico') as HTMLElement;
const pauseLbl = document.getElementById('pause-lbl') as HTMLElement;
const hutBtn = document.getElementById('hut-btn') as HTMLButtonElement;
const hutMsg = document.getElementById('hut-msg') as HTMLElement;
const reels = [
  document.getElementById('reel-0') as HTMLElement,
  document.getElementById('reel-1') as HTMLElement,
  document.getElementById('reel-2') as HTMLElement,
];

const sprites = loadSprites();

interface Projectile {
  kind: 'arrow' | 'fire' | 'slash';
  lane: Lane;
  x: number;
  targetX: number;
  life: number;
}

interface FloatingText {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
}

interface FlyingCoin {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  spin: number;
  life: number;
}

interface PowerSweep {
  kind: PowerKind;
  progress: number; // 0 -> 1 de izquierda a derecha
}

interface DeathGhost {
  x: number;
  y: number;
  life: number;
}

interface CastleExplosion {
  x: number;
  y: number;
  life: number;
}

interface OrcSkull {
  x: number;
  y: number;
  life: number;
}

let projectiles: Projectile[] = [];
let popups: FloatingText[] = [];
let flyingCoins: FlyingCoin[] = [];
let sweeps: PowerSweep[] = [];
let ghosts: DeathGhost[] = [];
let explosions: CastleExplosion[] = [];
let skulls: OrcSkull[] = [];
const prevTimers = new Map<number, number>();
const prevEnemyHp = new Map<number, number>();
const hitFlashes = new Map<number, number>();
let slotSpinning = false;

function safeGetBest(): number {
  try {
    return Number(localStorage.getItem(BEST_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function safeSetBest(val: number): void {
  try {
    localStorage.setItem(BEST_KEY, String(val));
  } catch {
    // Modo local file:// en iOS sin persistencia
  }
}

let bestScore = safeGetBest();
bestVal.textContent = String(bestScore);

let state: GameState = createInitialState();
let running = false;
let paused = false;
let lastTime = 0;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

muteBtn.addEventListener('click', () => {
  const muted = sound.toggleMute();
  muteIco.innerHTML = `<use href="#${muted ? 'i-bell-off' : 'i-bell'}"/>`;
});

function togglePause() {
  if (!running || state.gameOver) return;
  paused = !paused;
  sound.playPause();
  pauseBtn.classList.toggle('is-paused', paused);
  pauseIco.textContent = paused ? '▶️' : '⏸️';
  pauseLbl.textContent = paused ? 'Seguir' : 'Pausa';
  if (paused) {
    sound.stopMusic();
    overlayTitle.classList.remove('game-over-title');
    overlayTitle.textContent = '⏸️ PAUSA';
    overlayDesc.textContent = 'Pulsa Reanudar para continuar la batalla.';
    startBtn.textContent = 'Reanudar';
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
    sound.startMusic();
    lastTime = performance.now();
    requestAnimationFrame(loop);
  }
}

pauseBtn.addEventListener('click', togglePause);

document.querySelectorAll<HTMLButtonElement>('.unit-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const kind = btn.dataset.unit as UnitKind;
    state.selectedUnit = kind;
    document.querySelectorAll('.unit-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
  });
});

document.querySelectorAll<HTMLButtonElement>('.power-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!running) return;
    const pwr = btn.dataset.power as PowerKind;
    if (activatePower(state, pwr)) {
      sound.playPower(pwr);
      sweeps.push({ kind: pwr, progress: 0 });
      const msg =
        pwr === 'slow'
          ? '❄️ ¡BARRIDO DE HIELO (6s)!'
          : pwr === 'firestorm'
            ? '🔥 ¡OLA DE FUEGO (-50 HP)!'
            : '🛡️ ¡FURIA DORADA!';
      popups.push({ text: msg, x: canvas.width * 0.5, y: 48, color: '#fef08a', life: 1.3 });
    }
  });
});

function laneFromClientY(clientY: number): Lane {
  const rect = canvas.getBoundingClientRect();
  const rel = (clientY - rect.top) / rect.height;
  if (rel < 1 / 3) return 0;
  if (rel < 2 / 3) return 1;
  return 2;
}

canvas.addEventListener('pointerdown', (e) => {
  if (!running || paused) return;
  if (summonUnit(state, laneFromClientY(e.clientY))) sound.playUnitSummon();
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'p' || e.key === 'P') {
    togglePause();
    return;
  }
  if (!running || paused) return;
  if (e.key === '1' && summonUnit(state, 0)) sound.playUnitSummon();
  if (e.key === '2' && summonUnit(state, 1)) sound.playUnitSummon();
  if (e.key === '3' && summonUnit(state, 2)) sound.playUnitSummon();
});

startBtn.addEventListener('click', () => {
  if (paused) {
    togglePause();
    return;
  }
  overlayTitle.classList.remove('game-over-title');
  const chosen = state.selectedUnit;
  state = createInitialState();
  state.selectedUnit = chosen;
  projectiles = [];
  popups = [];
  flyingCoins = [];
  sweeps = [];
  ghosts = [];
  explosions = [];
  skulls = [];
  prevTimers.clear();
  prevEnemyHp.clear();
  hitFlashes.clear();
  slotSpinning = false;
  paused = false;
  pauseBtn.classList.remove('is-paused');
  pauseIco.textContent = '⏸️';
  pauseLbl.textContent = 'Pausa';
  running = true;
  lastTime = performance.now();
  sound.startMusic();
  hutMsg.textContent = 'Gana monedas de oro derrotando orcos y tira para cargar hechizos en el tablero.';
  overlay.classList.add('hidden');
  requestAnimationFrame(loop);
});

hutBtn.addEventListener('click', () => {
  if (!running || slotSpinning || state.coins < SLOT_COST) return;
  const res = spinSlotMachine(state);
  if (!res) return;

  slotSpinning = true;
  const iconSvg = (id: string) => `<svg class="reel-ico"><use href="#i-${id}"/></svg>`;
  const symbols = ['ice', 'fire', 'gem', 'dragon'];
  const finalReels =
    res === 'slow'
      ? ['ice', 'ice', 'ice']
      : res === 'firestorm'
        ? ['fire', 'fire', 'fire']
        : res === 'ready'
          ? ['gem', 'gem', 'gem']
          : ['ice', 'fire', 'gem'];

  hutMsg.textContent = 'Girando rodillos...';
  reels.forEach((r) => r.classList.add('spinning'));

  const spinInterval = setInterval(() => {
    sound.playSlotTick();
    reels.forEach((r) => {
      if (r.classList.contains('spinning')) {
        r.innerHTML = iconSvg(symbols[Math.floor(Math.random() * symbols.length)]);
      }
    });
  }, 85);

  [350, 620, 900].forEach((delay, idx) => {
    setTimeout(() => {
      reels[idx].classList.remove('spinning');
      reels[idx].innerHTML = iconSvg(finalReels[idx]);
      if (idx === 2) {
        clearInterval(spinInterval);
        slotSpinning = false;
        if (res === 'miss') {
          sound.playSlotMiss();
          hutMsg.textContent = 'Casi... Sin premio esta vez. ¡Consigue 2 monedas y vuelve a tirar!';
        } else {
          sound.playSlotWin();
          if (res === 'slow') hutMsg.textContent = '❄️ ¡Premio! Hielo 5s cargado en tu tablero';
          else if (res === 'firestorm') hutMsg.textContent = '🔥 ¡Premio! Fuego 5s cargado en tu tablero';
          else hutMsg.textContent = '💎 ¡Premio! Furia 5s cargada en tu tablero';
        }
      }
    }, delay);
  });
});

function updateUnitAndPowerBars() {
  (['knight', 'archer', 'dragon'] as UnitKind[]).forEach((kind) => {
    const cd = state.unitCooldowns[kind];
    const maxCd = UNIT_COOLDOWN[kind];
    const fillEl = document.getElementById(`cd-${kind}`) as HTMLElement;
    const stEl = document.getElementById(`st-${kind}`) as HTMLElement;
    const btnEl = document.querySelector(`.unit-btn[data-unit="${kind}"]`) as HTMLElement;

    const pct = Math.max(0, Math.min(100, ((maxCd - cd) / maxCd) * 100));
    fillEl.style.width = `${pct}%`;

    if (cd > 0) {
      stEl.textContent = '⏳ Cargando energía...';
      btnEl.classList.add('cooling');
      btnEl.classList.remove('ready-alert');
    } else {
      stEl.textContent = '⚡ ¡LISTO PARA USAR!';
      btnEl.classList.remove('cooling');
      btnEl.classList.add('ready-alert');
    }
  });

  (['slow', 'firestorm', 'ready'] as PowerKind[]).forEach((pwr) => {
    const count = state.powers[pwr];
    const btn = document.getElementById(`pwr-${pwr}`) as HTMLButtonElement;
    const badge = document.getElementById(`cnt-${pwr}`) as HTMLElement;
    badge.textContent = String(count);
    btn.disabled = !running || count <= 0;
    btn.classList.toggle('ready', running && count > 0);
  });
}

function drawHpBar(x: number, y: number, w: number, ratio: number, color: string) {
  ctx.fillStyle = '#09090b';
  ctx.fillRect(x - w / 2, y, w, 5);
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y, w * Math.max(0, ratio), 5);
}

function drawFire(tx: number, ty: number, now: number, hueColor: string, scale = 1) {
  const flicker = (6 + Math.sin(now * 0.024 + tx) * 2.5) * scale;
  const g = ctx.createRadialGradient(tx, ty, 1, tx, ty, flicker * 2.6);
  g.addColorStop(0, '#fef08a');
  g.addColorStop(0.45, hueColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(tx, ty, flicker * 2.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.moveTo(tx - 3 * scale, ty);
  ctx.quadraticCurveTo(tx, ty - 12 * scale - flicker * 0.4, tx + 3 * scale, ty);
  ctx.fill();
}

function drawGoldCoin(x: number, y: number, spin: number) {
  const rx = Math.max(3.5, Math.abs(Math.cos(spin)) * 14);
  ctx.save();
  ctx.shadowColor = '#facc15';
  ctx.shadowBlur = 16;

  // Borde exterior oscuro + cuerpo dorado 3D
  ctx.fillStyle = '#713f12';
  ctx.beginPath();
  ctx.ellipse(x + 1.5, y + 1.5, rx, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  const grad = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, 14);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, '#fef08a');
  grad.addColorStop(0.65, '#facc15');
  grad.addColorStop(1, '#b45309');
  ctx.fillStyle = grad;

  ctx.beginPath();
  ctx.ellipse(x, y, rx, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#713f12';
  ctx.stroke();

  if (rx > 7) {
    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.72, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#713f12';
    ctx.font = 'bold 12px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', x, y + 0.5);
  }
  ctx.restore();
}

function drawSweep(sweep: PowerSweep, W: number, H: number, now: number) {
  const cx = sweep.progress * W;
  const bandW = 200;
  const grad = ctx.createLinearGradient(cx - bandW, 0, cx + 40, 0);
  if (sweep.kind === 'firestorm') {
    grad.addColorStop(0, 'rgba(255, 64, 0, 0)');
    grad.addColorStop(0.5, 'rgba(255, 80, 0, 0.88)');
    grad.addColorStop(0.86, 'rgba(254, 240, 138, 0.96)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  } else if (sweep.kind === 'slow') {
    grad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.88)');
    grad.addColorStop(0.86, 'rgba(224, 242, 254, 0.98)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  } else {
    grad.addColorStop(0, 'rgba(250, 204, 21, 0)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.85)');
    grad.addColorStop(0.86, 'rgba(254, 240, 138, 0.98)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(cx - bandW, 0, bandW + 40, H);

  for (let y = 14; y < H - 10; y += 20) {
    for (let col = 0; col < 3; col++) {
      const px = cx - col * 36 + Math.sin(now * 0.025 + y + col) * 16;
      const py = y + Math.cos(now * 0.02 + col * 2 + y) * 6;
      if (sweep.kind === 'firestorm') {
        drawFire(px, py, now + col * 50, col === 0 ? '#ff4000' : '#ff7a00', 1.45 - col * 0.15);
      } else if (sweep.kind === 'slow') {
        ctx.fillStyle = col === 0 ? '#ffffff' : '#bae6fd';
        ctx.beginPath();
        ctx.moveTo(px, py - 9); ctx.lineTo(px + 8, py); ctx.lineTo(px, py + 9); ctx.lineTo(px - 8, py);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(px - 14, py + 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(px - 7, py - 9, 14, 18);
      }
    }
  }
}

function draw(now: number) {
  const W = canvas.width;
  const H = canvas.height;
  const laneH = H / 3;

  // Luz y hierba brillante a la izquierda -> oscuridad terrorífica a la derecha
  const sky = ctx.createLinearGradient(0, 0, W, 0);
  sky.addColorStop(0, '#365e32');
  sky.addColorStop(0.45, '#254a29');
  sky.addColorStop(0.75, '#1f1419');
  sky.addColorStop(1, '#080306');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const terror = ctx.createRadialGradient(W - 40, H * 0.5, 20, W - 40, H * 0.5, 240);
  terror.addColorStop(0, 'rgba(220, 38, 38, 0.4)');
  terror.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = terror;
  ctx.fillRect(W - 290, 0, 290, H);

  // Rayos de sol cálidos desde el castillo aliado (contraste 16-bit)
  ctx.save();
  const sun = ctx.createLinearGradient(0, 0, W * 0.48, H * 0.85);
  sun.addColorStop(0, 'rgba(254, 240, 138, 0.16)');
  sun.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(340, H);
  ctx.lineTo(110, H);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(190, 0);
  ctx.lineTo(290, 0);
  ctx.lineTo(440, H);
  ctx.lineTo(350, H);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.lineTo(140, 18);
  ctx.lineTo(290, 42);
  ctx.lineTo(460, 14);
  ctx.lineTo(630, 38);
  ctx.lineTo(W, 20);
  ctx.lineTo(W, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < 3; i++) {
    const y0 = i * laneH;
    const grass = ctx.createLinearGradient(0, 0, W, 0);
    grass.addColorStop(0, 'rgba(74, 222, 128, 0.22)');
    grass.addColorStop(0.55, 'rgba(34, 197, 94, 0.08)');
    grass.addColorStop(1, 'rgba(0, 0, 0, 0.52)');
    ctx.fillStyle = grass;
    ctx.fillRect(0, y0, W, laneH);

    // Matas de hierba en el lado luminoso izquierdo
    ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
    ctx.lineWidth = 1.6;
    for (let gx = 84; gx < W * 0.48; gx += 76) {
      const gy = y0 + laneH * 0.14;
      ctx.beginPath();
      ctx.moveTo(gx, gy); ctx.lineTo(gx - 4, gy - 8);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 1, gy - 10);
      ctx.moveTo(gx, gy); ctx.lineTo(gx + 5, gy - 7);
      ctx.stroke();
    }

    // Calaveras y grietas oscuras en el lado terrorífico derecho
    ctx.fillStyle = 'rgba(226, 232, 240, 0.22)';
    for (let bx = W * 0.62; bx < W - 90; bx += 98) {
      const by = y0 + laneH * 0.88;
      ctx.beginPath();
      ctx.arc(bx + (i * 21) % 30, by, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    const road = ctx.createLinearGradient(64, 0, W - 64, 0);
    road.addColorStop(0, '#785e43');
    road.addColorStop(0.55, '#4b3829');
    road.addColorStop(1, '#221216');
    ctx.fillStyle = road;
    ctx.fillRect(64, y0 + laneH * 0.24, W - 128, laneH * 0.52);

    ctx.strokeStyle = state.slowTimer > 0 ? 'rgba(125, 211, 252, 0.5)' : 'rgba(255, 191, 0, 0.34)';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(64, y0 + laneH * 0.24, W - 128, laneH * 0.52);

    // Adoquines 16-bit escalonados con sombra y brillo en el pasillo
    for (let sx = 78; sx < W - 82; sx += 38) {
      const ox = sx + ((i * 17) % 14);
      const isDark = sx > W * 0.62;
      ctx.fillStyle = isDark ? 'rgba(15, 10, 12, 0.55)' : 'rgba(255, 248, 220, 0.14)';
      ctx.fillRect(ox, y0 + laneH * 0.34, 24, 10);
      ctx.fillRect(ox + 12, y0 + laneH * 0.54, 22, 10);
      ctx.strokeStyle = isDark ? 'rgba(239, 68, 68, 0.22)' : 'rgba(255, 255, 255, 0.12)';
      ctx.lineWidth = 1;
      ctx.strokeRect(ox, y0 + laneH * 0.34, 24, 10);
    }

    // Bordillos de piedra retro en el pasillo
    ctx.fillStyle = 'rgba(203, 213, 225, 0.16)';
    ctx.fillRect(64, y0 + laneH * 0.22, W - 128, 3);
    ctx.fillRect(64, y0 + laneH * 0.76, W - 128, 3);

    // Grietas de lava en la zona orca del pasillo
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(W * 0.72, y0 + laneH * 0.34);
    ctx.lineTo(W * 0.76, y0 + laneH * 0.48);
    ctx.lineTo(W * 0.74, y0 + laneH * 0.64);
    ctx.stroke();

    // Antorchas en los bordes del pasillo
    drawFire(148 + i * 24, y0 + laneH * 0.2, now, '#ffbf00', 0.62);
    drawFire(W - 148 - i * 24, y0 + laneH * 0.2, now, '#ef4444', 0.68);

    ctx.fillStyle = 'rgba(255, 240, 200, 0.68)';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`CARRIL ${i + 1}`, 74, y0 + 16);
  }

  // Chispas y luciérnagas RPG flotando por la arena
  for (let p = 0; p < 16; p++) {
    const fx = ((p * 67 + now * 0.018) % (W - 140)) + 70;
    const fy = 28 + ((p * 43 + Math.sin(now * 0.004 + p) * 18) % (H - 56));
    ctx.fillStyle = fx < W * 0.52 ? 'rgba(254, 240, 138, 0.45)' : 'rgba(239, 68, 68, 0.5)';
    ctx.beginPath();
    ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (sprites.castle.complete) ctx.drawImage(sprites.castle, 4, 8, 76, H - 16);
  if (sprites.fortress.complete) ctx.drawImage(sprites.fortress, W - 80, 8, 76, H - 16);

  [
    [66, 36, '#ff7a00', 1.1],
    [66, H * 0.5, '#ffbf00', 0.9],
    [66, H - 36, '#ff7a00', 1.1],
    [22, 22, '#ff4000', 0.85],
    [W - 66, 36, '#ef4444', 1.2],
    [W - 66, H * 0.5, '#ff4000', 1.0],
    [W - 66, H - 36, '#ef4444', 1.2],
    [W - 22, 24, '#dc2626', 0.9],
  ].forEach(([tx, ty, color, sc]) => drawFire(tx as number, ty as number, now, color as string, sc as number));

  for (const p of projectiles) {
    const py = p.lane * laneH + laneH / 2;
    const px = (p.x / 100) * W;
    if (p.kind === 'arrow') {
      // Estela dorada + flecha emplumada
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(px - 24, py);
      ctx.lineTo(px - 6, py);
      ctx.stroke();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px - 14, py);
      ctx.lineTo(px + 7, py);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(px + 12, py);
      ctx.lineTo(px + 4, py - 4.5);
      ctx.lineTo(px + 4, py + 4.5);
      ctx.fill();
    } else if (p.kind === 'fire') {
      // Bola de fuego multicapa con chispas
      const grad = ctx.createRadialGradient(px, py, 2, px, py, 22);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, '#fef08a');
      grad.addColorStop(0.55, '#ff7a00');
      grad.addColorStop(1, 'rgba(255, 64, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4000';
      ctx.beginPath();
      ctx.arc(px - 12, py + Math.sin(now * 0.05) * 4, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Doble onda expansiva de lanza
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(px + 12, py, 15, -0.85, 0.85);
      ctx.stroke();
      ctx.strokeStyle = '#ff4000';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px + 18, py, 10, -0.7, 0.7);
      ctx.stroke();
    }
  }

  for (const a of state.allies) {
    const cx = (a.x / 100) * W;
    const bob = Math.sin(now * (a.kind === 'knight' ? 0.015 : 0.009) + a.id) * 3;
    const cy = a.lane * laneH + laneH / 2 + bob;
    const w = a.kind === 'archer' ? 46 : 62;
    const h = 48;
    ctx.fillStyle = a.kind === 'dragon' ? 'rgba(255, 122, 0, 0.22)' : 'rgba(250, 204, 21, 0.16)';
    ctx.beginPath();
    ctx.ellipse(cx, a.lane * laneH + laneH / 2 + 20, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const img = sprites[a.kind];
    if (img.complete) ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    drawHpBar(cx, cy - h / 2 - 7, 36, a.hp / a.maxHp, '#fbbf24');
  }

  for (const en of state.enemies) {
    const cx = (en.x / 100) * W;
    const bob = state.barrierTimer > 0 ? 0 : Math.sin(now * (state.slowTimer > 0 ? 0.005 : 0.011) + en.id) * 2.5;
    const cy = en.lane * laneH + laneH / 2 + bob;
    ctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
    ctx.beginPath();
    ctx.ellipse(cx, en.lane * laneH + laneH / 2 + 20, 18, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (sprites.enemy.complete) ctx.drawImage(sprites.enemy, cx - 23, cy - 23, 46, 46);

    const flash = hitFlashes.get(en.id) ?? 0;
    if (flash > 0) {
      ctx.fillStyle = `rgba(255, 50, 40, ${Math.min(0.7, flash * 3.2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    if (state.slowTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.42)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (state.burnTimer > 0) {
      drawFire(cx - 8, cy + 6, now, '#ff4000', 0.95);
      drawFire(cx + 8, cy + 4, now + 90, '#ff7a00', 0.95);
    }
    if (state.barrierTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 12;
      ctx.strokeRect(cx - 24, cy - 25, 48, 48);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.fillRect(cx - 24, cy - 25, 48, 48);
      ctx.restore();
    }

    drawHpBar(cx, cy - 29, 34, en.hp / en.maxHp, state.slowTimer > 0 ? '#38bdf8' : state.barrierTimer > 0 ? '#facc15' : '#22c55e');
  }

  // Muro de Barrera Mágica de 5s en el campo
  if (state.barrierTimer > 0) {
    const pulse = 0.7 + Math.sin(now * 0.015) * 0.3;
    ctx.save();
    ctx.fillStyle = `rgba(56, 189, 248, ${0.22 * pulse})`;
    ctx.fillRect(W * 0.38, 12, 16, H - 24);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 16;
    ctx.strokeRect(W * 0.38, 12, 16, H - 24);
    ctx.restore();
  }

  // Ventisca intensa de nieve durante 5s cuando Hielo está activo
  if (state.slowTimer > 0) {
    ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
    for (let k = 0; k < 48; k++) {
      const sx = ((k * 73 + now * 0.08) % (W - 40)) + 20;
      const sy = ((k * 53 + now * 0.11) % (H - 20)) + 10;
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (k % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lluvia de llamas durante 5s cuando Fuego está activo
  if (state.burnTimer > 0) {
    for (let k = 0; k < 22; k++) {
      const fx = ((k * 89 + Math.sin(now * 0.01 + k) * 20) % (W - 140)) + 70;
      const fy = ((k * 61 - now * 0.09) % H + H) % H;
      drawFire(fx, fy, now + k * 30, k % 2 === 0 ? '#ff4000' : '#ff7a00', 0.9);
    }
  }

  for (const s of sweeps) drawSweep(s, W, H, now);
  for (const c of flyingCoins) drawGoldCoin(c.x, c.y, c.spin);

  // Fantasma de muerte cuando una tropa alcanza el castillo enemigo
  for (const g of ghosts) {
    const alpha = Math.max(0, g.life / 1.1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#e0f2fe';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(g.x, g.y - 6, 12, Math.PI, 0);
    ctx.lineTo(g.x + 12, g.y + 12);
    ctx.lineTo(g.x + 6, g.y + 7);
    ctx.lineTo(g.x, g.y + 12);
    ctx.lineTo(g.x - 6, g.y + 7);
    ctx.lineTo(g.x - 12, g.y + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(g.x - 4, g.y - 6, 2, 0, Math.PI * 2);
    ctx.arc(g.x + 4, g.y - 6, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Calavera cuando muere un orco
  for (const sk of skulls) {
    const alpha = Math.max(0, sk.life / 1.15);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(sk.x, sk.y - 4, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sk.x - 6, sk.y + 2, 12, 7);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(sk.x - 3.5, sk.y - 4, 2.3, 0, Math.PI * 2);
    ctx.arc(sk.x + 3.5, sk.y - 4, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(sk.x - 1.5, sk.y + 1);
    ctx.lineTo(sk.x + 1.5, sk.y + 1);
    ctx.lineTo(sk.x, sk.y - 1.5);
    ctx.fill();
    ctx.fillRect(sk.x - 3.5, sk.y + 4.5, 1.5, 3);
    ctx.fillRect(sk.x - 0.5, sk.y + 4.5, 1.5, 3);
    ctx.fillRect(sk.x + 2.5, sk.y + 4.5, 1.5, 3);
    ctx.restore();
  }

  // Explosión lenta y cargada de fuego cuando un orco impacta el castillo bueno
  for (const ex of explosions) {
    const total = 1.85;
    const t = 1 - ex.life / total;
    const rad = 24 + t * 68;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ex.life / total + 0.15));
    const grad = ctx.createRadialGradient(ex.x, ex.y, 4, ex.x, ex.y, rad);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, '#fef08a');
    grad.addColorStop(0.55, '#ff4000');
    grad.addColorStop(0.85, 'rgba(185, 28, 28, 0.7)');
    grad.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffbf00';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, rad * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, rad * 0.55, 0, Math.PI * 2);
    ctx.stroke();
    for (let f = 0; f < 8; f++) {
      const ang = (f / 8) * Math.PI * 2 + now * 0.004;
      const fx = ex.x + Math.cos(ang) * (10 + t * 34);
      const fy = ex.y + Math.sin(ang) * (10 + t * 30);
      drawFire(fx, fy, now + f * 40, f % 2 === 0 ? '#ff4000' : '#ff7a00', 1.35);
    }
    ctx.restore();
  }

  for (const ft of popups) {
    ctx.globalAlpha = Math.max(0, ft.life * 1.3);
    ctx.fillStyle = ft.color;
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.globalAlpha = 1;
  }

  coinsVal.textContent = String(state.coins);
  hpVal.textContent = `${state.castleHp}%`;
  waveVal.textContent = String(state.wave);
  scoreVal.textContent = String(state.score);

  updateUnitAndPowerBars();

  hutBtn.disabled = !running || slotSpinning || state.coins < SLOT_COST;
  if (slotSpinning) {
    hutBtn.textContent = 'Girando...';
  } else {
    hutBtn.innerHTML = `Tirar (${SLOT_COST} <svg class="coin-ico"><use href="#i-coin"/></svg>)`;
  }
}

function loop(now: number) {
  if (!running || paused) return;
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const allySnapshot = state.allies.map((a) => ({ id: a.id, x: a.x, lane: a.lane }));
  const enemySnapshot = state.enemies.map((e) => ({ id: e.id, x: e.x, lane: e.lane }));
  const prevCoins = state.coins;
  const prevScore = state.score;
  const prevCastleHp = state.castleHp;

  stepGame(state, dt);

  // Fantasma de muerte cuando un rol llega al castillo enemigo y desaparece
  const aliveAllyIds = new Set(state.allies.map((a) => a.id));
  for (const prevA of allySnapshot) {
    if (!aliveAllyIds.has(prevA.id) && prevA.x >= 87) {
      ghosts.push({
        x: canvas.width - 68,
        y: prevA.lane * (canvas.height / 3) + canvas.height / 6,
        life: 1.1,
      });
    }
  }

  // Explosión lenta con mucho fuego cuando un orco golpea el castillo bueno
  if (state.castleHp < prevCastleHp) {
    sound.playCastleHit();
    sound.playFire();
    const attacker = enemySnapshot.find((e) => e.x <= 7.5) ?? { lane: 1 as Lane };
    explosions.push({
      x: 56,
      y: attacker.lane * (canvas.height / 3) + canvas.height / 6,
      life: 1.85,
    });
  }

  // Detectar orcos dañados para efecto de color
  for (const en of state.enemies) {
    const oldHp = prevEnemyHp.get(en.id);
    if (oldHp !== undefined && en.hp < oldHp) {
      hitFlashes.set(en.id, 0.22);
    }
    prevEnemyHp.set(en.id, en.hp);
  }
  for (const [id, t] of hitFlashes.entries()) {
    if (t - dt <= 0) hitFlashes.delete(id);
    else hitFlashes.set(id, t - dt);
  }

  // Moneda dorada brillante + sonido agudo cuando muere un orco
  if (state.coins > prevCoins) {
    sound.playOrcDeath();
    const aliveIds = new Set(state.enemies.map((e) => e.id));
    const fallen = enemySnapshot.filter((e) => !aliveIds.has(e.id) && e.x > 7);
    const source = fallen[0] ?? { x: 50, lane: 1 as Lane };
    for (const f of fallen) {
      skulls.push({
        x: (f.x / 100) * canvas.width,
        y: f.lane * (canvas.height / 3) + canvas.height / 6,
        life: 1.15,
      });
    }
    flyingCoins.push({
      x: (source.x / 100) * canvas.width,
      y: source.lane * (canvas.height / 3) + canvas.height / 6,
      targetX: canvas.width * 0.45,
      targetY: 16,
      spin: 0,
      life: 0.75,
    });
    coinsBox.classList.add('coin-pop');
    setTimeout(() => coinsBox.classList.remove('coin-pop'), 240);
  }

  if (state.score > prevScore) {
    popups.push({ text: `+${state.score - prevScore} pts`, x: canvas.width * 0.42, y: 28, color: '#ffbf00', life: 0.9 });
  }

  for (const a of state.allies) {
    const prev = prevTimers.get(a.id) ?? 0;
    if (a.atkTimer > prev + 0.2) {
      if (a.kind === 'archer') sound.playArrow();
      else if (a.kind === 'dragon') sound.playFire();
      else sound.playLance();

      const target = state.enemies
        .filter((e) => e.lane === a.lane && e.x >= a.x)
        .sort((x, y) => x.x - y.x)[0];
      projectiles.push({
        kind: a.kind === 'dragon' ? 'fire' : a.kind === 'archer' ? 'arrow' : 'slash',
        lane: a.lane,
        x: a.x + 3,
        targetX: target ? target.x : a.x + 18,
        life: a.kind === 'knight' ? 0.18 : 0.32,
      });
      if (target) {
        popups.push({
          text: `-${UNIT_SPECS[a.kind].damage}`,
          x: (target.x / 100) * canvas.width,
          y: target.lane * (canvas.height / 3) + 28,
          color: a.kind === 'dragon' ? '#ff7a00' : '#fef08a',
          life: 0.65,
        });
      }
    }
    prevTimers.set(a.id, a.atkTimer);
  }

  for (const p of projectiles) {
    p.life -= dt;
    if (p.kind !== 'slash') p.x += (p.targetX - p.x) * Math.min(1, dt * 12);
  }
  projectiles = projectiles.filter((p) => p.life > 0);

  for (const s of sweeps) s.progress += dt * 0.52;
  sweeps = sweeps.filter((s) => s.progress <= 1.25);

  for (const c of flyingCoins) {
    c.life -= dt;
    c.spin += dt * 14;
    c.x += (c.targetX - c.x) * Math.min(1, dt * 6);
    c.y += (c.targetY - c.y) * Math.min(1, dt * 6);
  }
  flyingCoins = flyingCoins.filter((c) => c.life > 0);

  for (const ft of popups) {
    ft.life -= dt;
    ft.y -= dt * 22;
  }
  popups = popups.filter((ft) => ft.life > 0);

  for (const g of ghosts) {
    g.life -= dt;
    g.y -= dt * 34;
  }
  ghosts = ghosts.filter((g) => g.life > 0);

  for (const ex of explosions) {
    ex.life -= dt;
  }
  explosions = explosions.filter((ex) => ex.life > 0);

  for (const sk of skulls) {
    sk.life -= dt;
    sk.y -= dt * 28;
  }
  skulls = skulls.filter((sk) => sk.life > 0);

  draw(now);

  if (state.gameOver) {
    running = false;
    sound.stopMusic();
    if (state.score > bestScore) {
      bestScore = state.score;
      safeSetBest(bestScore);
      bestVal.textContent = String(bestScore);
    }
    overlayTitle.textContent = 'GAME OVER';
    overlayTitle.classList.add('game-over-title');
    overlayDesc.innerHTML = `<span class="go-score">Puntuación: <strong>${state.score} pts</strong> · Oleada ${state.wave}</span><br><span class="go-best">🏆 Récord: <strong>${bestScore} pts</strong></span>`;
    startBtn.textContent = 'Jugar de nuevo';
    overlay.classList.remove('hidden');
    return;
  }

  if (running) requestAnimationFrame(loop);
}

setTimeout(() => draw(performance.now()), 80);
