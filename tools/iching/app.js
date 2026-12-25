import { initPWA } from './pwa.js';
import * as storage from './storage.js';
import {
  HEXAGRAMS,
  SAMPLE_QUESTIONS,
  TRIGRAMS,
  buildAIPrompt,
  computeReading,
} from './iching-data.js';
import { createSoundEngine } from './sound.js';

const MAX_HISTORY = 50;
const POS_SHORT = ['初爻', '二爻', '三爻', '四爻', '五爻', '上爻'];

const statusPill = document.getElementById('status-pill');
const statusText = document.getElementById('status-text');
const soundBtn = document.getElementById('sound-btn');
const backupBtn = document.getElementById('backup-btn');
const backupDialog = document.getElementById('backup-dialog');
const dialogCloseBtn = document.getElementById('dialog-close-btn');
const exportBtn = document.getElementById('export-btn');
const importInput = document.getElementById('import-input');
const backupFeedback = document.getElementById('backup-feedback');
const updateToast = document.getElementById('update-toast');
const updateReloadBtn = document.getElementById('update-reload-btn');
const appRoot = document.getElementById('iching-root');

const pwa = initPWA({
  onStatusChange({ state, label }) {
    statusPill.dataset.state = state;
    statusText.textContent = label;
  },
  onUpdateAvailable() {
    updateToast.hidden = false;
  },
});

updateReloadBtn.addEventListener('click', () => {
  updateToast.hidden = true;
  pwa.applyUpdate();
});

function secureRandomInt(max) {
  if (window.crypto && typeof window.crypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let value;
    do {
      window.crypto.getRandomValues(arr);
      value = arr[0];
    } while (value >= limit);
    return value % max;
  }
  return Math.floor(Math.random() * max);
}

// Each coin: head(文字面=陽)=3, tail(花面=陰)=2. Sum of 3 coins => 6/7/8/9.
function tossThreeCoins() {
  const coins = [
    secureRandomInt(2) === 1 ? 3 : 2,
    secureRandomInt(2) === 1 ? 3 : 2,
    secureRandomInt(2) === 1 ? 3 : 2,
  ];
  return { coins, sum: coins[0] + coins[1] + coins[2] };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString('zh-TW', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

let coinSvgUid = 0;
function renderCoinSVG(face) {
  coinSvgUid += 1;
  const rimId = `coin-rim-${coinSvgUid}`;
  const fieldId = `coin-fld-${coinSvgUid}`;
  const collarId = `coin-col-${coinSvgUid}`;
  if (face === 3) {
    return `<svg viewBox="0 0 120 120" class="ic-coin-svg" role="img" aria-label="銅錢正面（陽）">
      <defs>
        <linearGradient id="${rimId}" x1="14%" y1="10%" x2="86%" y2="90%">
          <stop offset="0%" stop-color="#fff0bd"/>
          <stop offset="28%" stop-color="#e0b452"/>
          <stop offset="68%" stop-color="#8a6319"/>
          <stop offset="100%" stop-color="#4a330a"/>
        </linearGradient>
        <radialGradient id="${fieldId}" cx="42%" cy="38%" r="65%">
          <stop offset="0%" stop-color="#e3be68"/>
          <stop offset="56%" stop-color="#b8892e"/>
          <stop offset="100%" stop-color="#7a5818"/>
        </radialGradient>
        <linearGradient id="${collarId}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fae4a4"/>
          <stop offset="52%" stop-color="#b98a2f"/>
          <stop offset="100%" stop-color="#583c0c"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="58.5" fill="url(#${rimId})" stroke="#4a320b" stroke-width="2"/>
      <path d="M18 39 A49 49 0 0 1 82 16" fill="none" stroke="#fff4cc" stroke-width="2.1" stroke-linecap="round" opacity="0.7"/>
      <circle cx="60" cy="60" r="48.5" fill="none" stroke="#53380d" stroke-width="2.4" opacity="0.88"/>
      <circle cx="60" cy="60" r="47.5" fill="url(#${fieldId})"/>
      <circle cx="60" cy="60" r="46.2" fill="none" stroke="#fae5ab" stroke-width="0.9" opacity="0.32"/>
      <rect x="40" y="40" width="40" height="40" rx="3" fill="url(#${collarId})" stroke="#4f350a" stroke-width="1.4"/>
      <path d="M41.5 78.5 V41.5 H78.5" fill="none" stroke="#fff0c0" stroke-width="1.1" opacity="0.65"/>
      <rect x="45" y="45" width="30" height="30" rx="1.5" fill="#240807"/>
      <path d="M45 75 V45 H75" fill="none" stroke="#0d0202" stroke-width="3.2" opacity="0.85"/>
      <path d="M45 75 H75 V45" fill="none" stroke="#7c5b1e" stroke-width="1.4" opacity="0.65"/>
      <g font-family="Georgia, 'Songti TC', serif" font-size="16" font-weight="700" text-anchor="middle">
        <text x="60.9" y="34.1" fill="#3a2506" opacity="0.82">乾</text>
        <text x="60" y="33" fill="#fae29c" stroke="#6d4c12" stroke-width="0.6">乾</text>
        <text x="60.9" y="100.6" fill="#3a2506" opacity="0.82">隆</text>
        <text x="60" y="99.5" fill="#fae29c" stroke="#6d4c12" stroke-width="0.6">隆</text>
        <text x="94.4" y="66.6" fill="#3a2506" opacity="0.82">通</text>
        <text x="93.5" y="65.5" fill="#fae29c" stroke="#6d4c12" stroke-width="0.6">通</text>
        <text x="27.4" y="66.6" fill="#3a2506" opacity="0.82">寶</text>
        <text x="26.5" y="65.5" fill="#fae29c" stroke="#6d4c12" stroke-width="0.6">寶</text>
      </g>
    </svg>`;
  }
  return `<svg viewBox="0 0 120 120" class="ic-coin-svg" role="img" aria-label="銅錢反面（陰）">
    <defs>
      <linearGradient id="${rimId}" x1="14%" y1="10%" x2="86%" y2="90%">
        <stop offset="0%" stop-color="#f2d68d"/>
        <stop offset="30%" stop-color="#c39742"/>
        <stop offset="70%" stop-color="#6e4d16"/>
        <stop offset="100%" stop-color="#3c2809"/>
      </linearGradient>
      <radialGradient id="${fieldId}" cx="42%" cy="38%" r="65%">
        <stop offset="0%" stop-color="#c9a255"/>
        <stop offset="56%" stop-color="#967028"/>
        <stop offset="100%" stop-color="#5c4112"/>
      </radialGradient>
      <linearGradient id="${collarId}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#e3c072"/>
        <stop offset="55%" stop-color="#96712a"/>
        <stop offset="100%" stop-color="#47300a"/>
      </linearGradient>
    </defs>
    <circle cx="60" cy="60" r="58.5" fill="url(#${rimId})" stroke="#3b2608" stroke-width="2"/>
    <path d="M18 39 A49 49 0 0 1 82 16" fill="none" stroke="#f7e2a8" stroke-width="1.9" stroke-linecap="round" opacity="0.58"/>
    <circle cx="60" cy="60" r="48.5" fill="none" stroke="#3f290a" stroke-width="2.4" opacity="0.9"/>
    <circle cx="60" cy="60" r="47.5" fill="url(#${fieldId})"/>
    <circle cx="60" cy="60" r="46.2" fill="none" stroke="#ead090" stroke-width="0.9" opacity="0.25"/>
    <rect x="40" y="40" width="40" height="40" rx="3" fill="url(#${collarId})" stroke="#3f2909" stroke-width="1.4"/>
    <path d="M41.5 78.5 V41.5 H78.5" fill="none" stroke="#f0d592" stroke-width="1.1" opacity="0.55"/>
    <rect x="45" y="45" width="30" height="30" rx="1.5" fill="#240807"/>
    <path d="M45 75 V45 H75" fill="none" stroke="#0d0202" stroke-width="3.2" opacity="0.85"/>
    <path d="M45 75 H75 V45" fill="none" stroke="#6c4d18" stroke-width="1.4" opacity="0.6"/>
    <g fill="none" stroke-linecap="round">
      <path d="M24.9 51 Q30.9 43 36.9 51 M24.9 69 Q30.9 77 36.9 69 M26.9 60 H34.9" stroke="#2d1c05" stroke-width="3" opacity="0.75"/>
      <path d="M24 50 Q30 42 36 50 M24 68 Q30 76 36 68 M26 59 H34" stroke="#e8c87a" stroke-width="2.4"/>
      <path d="M84.9 51 Q90.9 43 96.9 51 M84.9 69 Q90.9 77 96.9 69 M86.9 60 H94.9" stroke="#2d1c05" stroke-width="3" opacity="0.75"/>
      <path d="M84 50 Q90 42 96 50 M84 68 Q90 76 96 68 M86 59 H94" stroke="#e8c87a" stroke-width="2.4"/>
    </g>
    <circle cx="60.8" cy="27.8" r="3.6" fill="#2d1c05" opacity="0.78"/>
    <circle cx="60" cy="26.8" r="3.3" fill="#e8c87a" stroke="#5b3f10" stroke-width="0.8"/>
    <circle cx="60.8" cy="94.2" r="3.6" fill="#2d1c05" opacity="0.78"/>
    <circle cx="60" cy="93.2" r="3.3" fill="#e8c87a" stroke="#5b3f10" stroke-width="0.8"/>
  </svg>`;
}

let animFrameId = null;
let activePhysicsToken = 0;
let activeStageRefs = null;

function randFloat(min, max) {
  return min + Math.random() * (max - min);
}

function getCoinMetrics(coinsRow) {
  const wide = window.innerWidth >= 540;
  const radius = wide ? 37 : 30;
  const gap = wide ? 20 : 16;
  const step = radius * 2 + gap;
  const w = (coinsRow && coinsRow.clientWidth) || (wide ? 320 : 280);
  const h = (coinsRow && coinsRow.clientHeight) || (wide ? 168 : 148);
  const halfW = Math.max(step + 8, Math.floor(w / 2 - radius - 6));
  const halfH = Math.max(34, Math.floor(h / 2 - radius - 6));
  const slots = [-step, 0, step];
  return { radius, step, halfW, halfH, slots };
}

function stopCoinPhysics() {
  activePhysicsToken += 1;
  if (animFrameId !== null) {
    window.cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }
}

function spawnClashSpark(coinsRow, x, y) {
  if (!coinsRow || !coinsRow.isConnected) return;
  const spark = el('span', 'ic-clash-spark');
  spark.style.setProperty('--sx', `${Math.round(x)}px`);
  spark.style.setProperty('--sy', `${Math.round(y)}px`);
  coinsRow.append(spark);
  window.setTimeout(() => {
    spark.remove();
  }, 400);
}

function applyCoinTransform(refs, c) {
  refs.wrap.style.transform = `translate3d(${c.x.toFixed(1)}px, ${c.y.toFixed(1)}px, 0)`;
  refs.jump.style.transform = `translate3d(0, ${(-c.z).toFixed(1)}px, 0) scale(${(1 + c.z * 0.0032).toFixed(3)})`;
  refs.coin3d.style.transform = `rotateX(${c.rx.toFixed(1)}deg) rotateY(${c.ry.toFixed(1)}deg) rotateZ(${c.rz.toFixed(1)}deg)`;
  const glint = 0.08 + Math.abs(Math.sin((c.rx * Math.PI) / 180)) * 0.42;
  refs.coin3d.style.setProperty('--glint', glint.toFixed(2));
  refs.shadow.style.transform = `scale(${Math.max(0.45, 1 - c.z * 0.0085).toFixed(3)})`;
  refs.shadow.style.opacity = `${Math.max(0.22, 0.9 - c.z * 0.011).toFixed(2)}`;
}

function renderCoin3D(index, face, slotX) {
  const wrap = el('div', 'ic-coin-wrap');
  const shadow = el('div', 'ic-coin-shadow');
  const jump = el('div', 'ic-coin-jump');
  const coin3d = el('div', 'ic-coin-3d');

  for (const zOff of [-3, -2, -1, 0, 1, 2, 3]) {
    const slice = el('div', `ic-coin-rim${Math.abs(zOff) <= 1 ? ' is-mid' : ''}`);
    slice.style.transform = `translateZ(${zOff}px)`;
    coin3d.append(slice);
  }
  const front = el('div', 'ic-coin-face is-front');
  front.innerHTML = renderCoinSVG(3);
  const back = el('div', 'ic-coin-face is-back');
  back.innerHTML = renderCoinSVG(2);

  coin3d.append(front, back);
  jump.append(coin3d);
  wrap.append(shadow, jump);

  const refs = { wrap, jump, coin3d, shadow };
  applyCoinTransform(refs, {
    x: slotX,
    y: 0,
    z: 0,
    rx: face === 3 ? 0 : 180,
    ry: 0,
    rz: 0,
  });
  return refs;
}

function runCoinPhysics(prevFaces, targetFaces, impulse, onDone) {
  stopCoinPhysics();
  const token = activePhysicsToken;
  const stage = activeStageRefs;

  const reducedMotion =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!stage || !stage.coinsRow.isConnected || reducedMotion) {
    tossTimer = window.setTimeout(() => {
      tossTimer = null;
      if (token !== activePhysicsToken) return;
      onDone();
    }, 280);
    return;
  }

  const { coinsRow, coins: coinRefs } = stage;
  const { radius, halfW, halfH, slots } = getCoinMetrics(coinsRow);
  const minDist = radius * 2;
  const impX = impulse ? Math.max(-240, Math.min(240, impulse.x)) : 0;
  const impY = impulse ? Math.max(-240, Math.min(240, impulse.y)) : 0;
  const impBoost = impulse ? Math.min(1.25, Math.hypot(impX, impY) / 240) : 0;

  // Random meeting zone near the center of the crimson cloth
  const meetX = randFloat(-22, 22);
  const meetY = randFloat(-14, 14);

  const bodies = [0, 1, 2].map((i) => {
    const startX = slots[i] + randFloat(-6, 6);
    const startY = randFloat(-6, 6);
    const dx = meetX - startX;
    const dy = meetY - startY;
    const speedFactor = randFloat(2.0, 2.75);
    const fromDeg = prevFaces[i] === 3 ? 0 : 180;
    const restDeg = targetFaces[i] === 3 ? 0 : 180;
    return {
      slotX: slots[i],
      x: startX,
      y: startY,
      z: randFloat(6, 16),
      vx: dx * speedFactor + randFloat(-75, 75) + impX * 0.55,
      vy: dy * speedFactor + randFloat(-75, 75) + impY * 0.55,
      vz: randFloat(250, 380) + impBoost * 55,
      rx: fromDeg,
      ry: randFloat(-14, 14),
      rz: randFloat(-10, 10),
      vrx: randFloat(620, 1040),
      vry: randFloat(-280, 280),
      vrz: randFloat(-340, 340),
      fromDeg,
      restDeg,
      targetRx: null,
      landX: slots[i],
      landY: 0,
      landRz: 0,
    };
  });

  let phase = 'roll'; // roll | hold | arrange
  let elapsed = 0;
  let phaseElapsed = 0;
  let lastNow = performance.now();

  function lockTargetRx(b) {
    if (b.targetRx !== null) return;
    let snapped = Math.round((b.rx - b.restDeg) / 360) * 360 + b.restDeg;
    const minRx = b.fromDeg + 720;
    while (snapped < minRx) snapped += 360;
    b.targetRx = snapped;
  }

  function step(now) {
    if (token !== activePhysicsToken || !coinsRow.isConnected) return;
    const dt = Math.min(0.032, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    elapsed += dt;
    phaseElapsed += dt;

    if (phase === 'roll') {
      let allCalm = true;
      for (const b of bodies) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vz -= 1220 * dt;
        b.z += b.vz * dt;

        if (b.z <= 0) {
          b.z = 0;
          if (b.vz < -50) {
            b.vz = -b.vz * 0.44;
            b.vx += randFloat(-28, 28);
            b.vy += randFloat(-24, 24);
            sound.playCoinBounce(Math.abs(b.vz) / 260);
          } else {
            b.vz = 0;
            const damp = Math.pow(0.14, dt);
            b.vx *= damp;
            b.vy *= damp;
          }
        }

        const speed = Math.hypot(b.vx, b.vy);
        if (b.x < -halfW) {
          b.x = -halfW;
          b.vx = Math.abs(b.vx) * 0.62;
          b.vrz += randFloat(-60, 60);
          if (speed > 70) sound.playCoinBounce(0.45);
        } else if (b.x > halfW) {
          b.x = halfW;
          b.vx = -Math.abs(b.vx) * 0.62;
          b.vrz += randFloat(-60, 60);
          if (speed > 70) sound.playCoinBounce(0.45);
        }

        if (b.y < -halfH) {
          b.y = -halfH;
          b.vy = Math.abs(b.vy) * 0.62;
          b.vrz += randFloat(-60, 60);
          if (speed > 70) sound.playCoinBounce(0.45);
        } else if (b.y > halfH) {
          b.y = halfH;
          b.vy = -Math.abs(b.vy) * 0.62;
          b.vrz += randFloat(-60, 60);
          if (speed > 70) sound.playCoinBounce(0.45);
        }
      }

      // Pairwise elastic coin-to-coin collisions
      for (const [i, j] of [
        [0, 1],
        [0, 2],
        [1, 2],
      ]) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.001 && dist < minDist && Math.abs(a.z - b.z) < 28) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x = Math.max(-halfW, Math.min(halfW, a.x - nx * overlap));
          a.y = Math.max(-halfH, Math.min(halfH, a.y - ny * overlap));
          b.x = Math.max(-halfW, Math.min(halfW, b.x + nx * overlap));
          b.y = Math.max(-halfH, Math.min(halfH, b.y + ny * overlap));

          const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (vn < 0) {
            const imp = -(1 + 0.84) * vn * 0.5;
            a.vx -= imp * nx;
            a.vy -= imp * ny;
            b.vx += imp * nx;
            b.vy += imp * ny;
            a.vry += randFloat(-140, 140);
            b.vry += randFloat(-140, 140);
            a.vrz += randFloat(-180, 180);
            b.vrz += randFloat(-180, 180);
            if (a.z < 10) a.vz = Math.max(a.vz, 55);
            if (b.z < 10) b.vz = Math.max(b.vz, 55);
            spawnClashSpark(coinsRow, (a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
            sound.playCoinClash(Math.abs(vn) / 220);
          }
        }
      }

      // 3D tumbling orientation & settling to exact target face
      for (const b of bodies) {
        const speed = Math.hypot(b.vx, b.vy);
        if (b.z > 0 || speed > 95) {
          b.rx += b.vrx * dt;
          b.ry += b.vry * dt;
          b.rz += b.vrz * dt;
          if (b.z === 0) {
            const aDamp = Math.pow(0.28, dt);
            b.vrx *= aDamp;
            b.vry *= aDamp;
            b.vrz *= aDamp;
          }
          allCalm = false;
        } else {
          lockTargetRx(b);
          const settle = 1 - Math.pow(0.002, dt);
          b.rx += (b.targetRx - b.rx) * settle;
          b.ry += (0 - b.ry) * settle;
          b.rz += b.vrz * dt;
          b.vrz *= Math.pow(0.12, dt);
          if (Math.abs(b.targetRx - b.rx) > 2 || Math.abs(b.ry) > 2 || speed > 18) {
            allCalm = false;
          }
        }
        if (elapsed > 0.95) {
          lockTargetRx(b);
          const settleFast = 1 - Math.pow(0.0005, dt);
          b.rx += (b.targetRx - b.rx) * settleFast;
          b.ry += (0 - b.ry) * settleFast;
        }
      }

      if ((elapsed >= 0.85 && allCalm) || elapsed >= 1.45) {
        for (const b of bodies) {
          lockTargetRx(b);
          b.z = 0;
          b.rx = b.targetRx;
          b.ry = 0;
          b.landX = b.x;
          b.landY = b.y;
          b.landRz = b.rz;
        }
        phase = 'hold';
        phaseElapsed = 0;
      }
    } else if (phase === 'hold') {
      if (phaseElapsed >= 0.22) {
        phase = 'arrange';
        phaseElapsed = 0;
        sound.playCoinArrange();
      }
    } else if (phase === 'arrange') {
      const u = Math.min(1, phaseElapsed / 0.34);
      const e = 1 - Math.pow(1 - u, 3);
      for (const b of bodies) {
        b.x = b.landX + (b.slotX - b.landX) * e;
        b.y = b.landY * (1 - e);
        b.rz = b.landRz * (1 - e);
        b.z = 0;
        b.rx = b.targetRx;
        b.ry = 0;
      }
      if (u >= 1) {
        animFrameId = null;
        onDone();
        return;
      }
    }

    for (let i = 0; i < 3; i += 1) {
      applyCoinTransform(coinRefs[i], bodies[i]);
    }
    animFrameId = window.requestAnimationFrame(step);
  }

  animFrameId = window.requestAnimationFrame(step);
}

function renderHexStack(linesData, { compact = false } = {}) {
  const stack = el('div', compact ? 'ic-mini-stack' : 'ic-hex-stack');
  for (let i = 0; i < 6; i += 1) {
    const info = linesData[i];
    const row = el('div', compact ? 'ic-hex-row is-compact' : 'ic-hex-row');

    if (!compact) {
      row.append(el('span', 'ic-line-lbl', info ? info.label : POS_SHORT[i]));
    }

    const bar = el(
      'div',
      `ic-line-bar${!info ? ' is-placeholder' : ''}${info && info.isMoving ? ' is-moving' : ''}`
    );

    if (!info || info.isYang) {
      bar.append(el('span', 'ic-line-seg'));
    } else {
      bar.append(el('span', 'ic-line-seg'), el('span', 'ic-line-seg'));
    }
    row.append(bar);

    if (!compact) {
      row.append(
        el('span', 'ic-line-mark', info && info.isMoving ? (info.isYang ? '○' : '✕') : '')
      );
    }

    stack.append(row);
  }
  return stack;
}

function hexagramToLines(hex) {
  return hex.code.split('').map((bit, index) => ({
    index,
    isYang: bit === '1',
    isMoving: false,
    label: '',
  }));
}

function copyTextSync(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.contentEditable = 'true';
  ta.readOnly = true;
  ta.style.position = 'fixed';
  ta.style.top = '-9999px';
  ta.style.left = '-9999px';
  ta.style.fontSize = '16px';
  ta.style.opacity = '0';
  document.body.appendChild(ta);

  let ok = false;
  try {
    ta.focus({ preventScroll: true });
    const range = document.createRange();
    range.selectNodeContents(ta);
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
    ta.setSelectionRange(0, text.length);
    ok = Boolean(document.execCommand('copy'));
  } catch {
    ok = false;
  } finally {
    ta.remove();
  }
  return ok;
}

async function copyText(text) {
  if (copyTextSync(text)) return true;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

function selectElementText(node) {
  try {
    const range = document.createRange();
    range.selectNodeContents(node);
    const selection = window.getSelection();
    if (selection) {
      selection.removeAllRanges();
      selection.addRange(range);
    }
  } catch {
    // ignore
  }
}

const savedPrefs = storage.getItem('prefs', {}) || {};
const state = {
  activeTab: 'cast', // cast | history
  resultSubTab: 'overview', // overview | aspects | lines
  question: '',
  soundEnabled: savedPrefs.soundEnabled !== false,
  shakeEnabled: false,
  shakeStatus: '',
  isTossing: false,
  prevCoins: [3, 2, 3],
  lastCoins: [3, 2, 3],
  tossCount: 0,
  lastTossSummary: '輕點紅布、按按鈕，或搖動手機擲幣',
  lineValues: [],
  castId: null,
  castTime: null,
  savedCastId: null,
  feedback: '',
  feedbackWarn: false,
  libOpen: false,
  libSearch: '',
  libTrigram: '全部',
  libSelectedNum: null,
  expandedHistoryId: null,
};

const sound = createSoundEngine(state.soundEnabled);
let lastShakeAt = 0;
let prevAccel = null;
let tossTimer = null;

function persistPrefs() {
  storage.setItem('prefs', { soundEnabled: state.soundEnabled });
}

function syncSoundButton() {
  soundBtn.textContent = state.soundEnabled ? '🔊' : '🔇';
  soundBtn.setAttribute('aria-pressed', String(state.soundEnabled));
  soundBtn.title = state.soundEnabled ? '音效已開啟（點擊靜音）' : '音效已靜音（點擊開啟）';
}

soundBtn.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  sound.setEnabled(state.soundEnabled);
  persistPrefs();
  syncSoundButton();
  if (state.soundEnabled) sound.playCoinToss();
});
syncSoundButton();

backupBtn.addEventListener('click', () => {
  backupFeedback.textContent = '';
  backupFeedback.dataset.error = 'false';
  if (typeof backupDialog.showModal === 'function') backupDialog.showModal();
});
dialogCloseBtn.addEventListener('click', () => backupDialog.close());
backupDialog.addEventListener('click', (event) => {
  if (event.target === backupDialog) backupDialog.close();
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && state.libOpen) {
    state.libOpen = false;
    state.libSelectedNum = null;
    render();
  }
});

exportBtn.addEventListener('click', () => {
  try {
    const payload = storage.exportBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `iching-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    backupFeedback.dataset.error = 'false';
    backupFeedback.textContent = '已匯出卦例備份檔。';
  } catch (err) {
    backupFeedback.dataset.error = 'true';
    backupFeedback.textContent = `匯出失敗：${err.message}`;
  }
});

importInput.addEventListener('change', async () => {
  const file = importInput.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const count = storage.importBackup(text);
    backupFeedback.dataset.error = 'false';
    backupFeedback.textContent = `已成功還原 ${count} 筆卦例資料。`;
    render();
  } catch (err) {
    backupFeedback.dataset.error = 'true';
    backupFeedback.textContent = `還原失敗：${err.message}`;
  } finally {
    importInput.value = '';
  }
});

function getHistory() {
  const list = storage.getItem('history', []);
  return Array.isArray(list) ? list : [];
}

function setHistory(list) {
  storage.setItem('history', list.slice(0, MAX_HISTORY));
}

function resetCast() {
  stopCoinPhysics();
  if (tossTimer) {
    window.clearTimeout(tossTimer);
    tossTimer = null;
  }
  state.isTossing = false;
  state.lineValues = [];
  state.resultSubTab = 'overview';
  state.castId = null;
  state.castTime = null;
  state.savedCastId = null;
  state.prevCoins = [3, 2, 3];
  state.lastCoins = [3, 2, 3];
  state.lastTossSummary = '輕點紅布、按按鈕，或搖動手機擲幣';
  state.feedback = '';
  state.feedbackWarn = false;
  render();
}

function tossOnce(impulse = null) {
  if (state.isTossing || state.lineValues.length >= 6) return;

  if (!state.castId) {
    state.castId = `${Date.now()}-${secureRandomInt(999999)}`;
    state.castTime = new Date().toISOString();
  }

  state.isTossing = true;
  state.feedback = '';
  state.feedbackWarn = false;
  sound.playCoinToss();
  try {
    navigator.vibrate?.(35);
  } catch {
    // ignore
  }

  const { coins, sum } = tossThreeCoins();
  const prevFaces = [...state.lastCoins];
  state.prevCoins = prevFaces;
  state.lastCoins = coins;
  state.tossCount += 1;
  render();

  runCoinPhysics(prevFaces, coins, impulse, () => {
    state.isTossing = false;
    state.lineValues.push(sum);
    const heads = coins.filter((v) => v === 3).length;
    const typeMap = {
      6: '老陰（動 ✕）',
      7: '少陽',
      8: '少陰',
      9: '老陽（動 ○）',
    };
    state.lastTossSummary = `${POS_SHORT[state.lineValues.length - 1]}：${heads}正${3 - heads}反 → ${typeMap[sum]}`;
    if (state.lineValues.length === 6) {
      sound.playComplete();
      state.resultSubTab = 'overview';
      state.castTime = new Date().toISOString();
    }
    render();
  });
}

function castAllAtOnce() {
  if (state.isTossing) return;
  if (!state.castId) {
    state.castId = `${Date.now()}-${secureRandomInt(999999)}`;
  }
  state.isTossing = true;
  sound.playCoinToss();
  const batch = [];
  for (let i = state.lineValues.length; i < 6; i += 1) {
    batch.push(tossThreeCoins());
  }
  const finalDraw = batch[batch.length - 1];
  const prevFaces = [...state.lastCoins];
  const targetFaces = finalDraw ? finalDraw.coins : [...state.lastCoins];
  state.prevCoins = prevFaces;
  state.lastCoins = targetFaces;
  state.tossCount += 1;
  render();

  runCoinPhysics(prevFaces, targetFaces, null, () => {
    state.isTossing = false;
    for (const item of batch) {
      state.lineValues.push(item.sum);
    }
    state.castTime = new Date().toISOString();
    state.resultSubTab = 'overview';
    sound.playComplete();
    render();
  });
}

function handleDeviceMotion(event) {
  if (!state.shakeEnabled || state.activeTab !== 'cast' || state.libOpen) return;
  if (state.isTossing || state.lineValues.length >= 6) return;

  const linear = event.acceleration;
  let mag = 0;
  let impX = 0;
  let impY = 0;
  if (linear && (linear.x !== null || linear.y !== null || linear.z !== null)) {
    const ax = linear.x || 0;
    const ay = linear.y || 0;
    mag = Math.hypot(ax, ay, linear.z || 0);
    if (mag < 12) return;
    impX = Math.max(-240, Math.min(240, ax * 14));
    impY = Math.max(-240, Math.min(240, -ay * 14));
  } else {
    const acc = event.accelerationIncludingGravity;
    if (!acc || (acc.x === null && acc.y === null && acc.z === null)) return;
    if (prevAccel) {
      const dx = (acc.x || 0) - prevAccel.x;
      const dy = (acc.y || 0) - prevAccel.y;
      const dz = (acc.z || 0) - prevAccel.z;
      mag = Math.hypot(dx, dy, dz);
      impX = Math.max(-240, Math.min(240, dx * 12));
      impY = Math.max(-240, Math.min(240, -dy * 12));
    }
    prevAccel = { x: acc.x || 0, y: acc.y || 0, z: acc.z || 0 };
    if (mag < 16) return;
  }

  const now = Date.now();
  if (now - lastShakeAt < 950) return;
  lastShakeAt = now;
  tossOnce({ x: impX, y: impY });
}

async function toggleShakeSensor() {
  if (state.shakeEnabled) {
    state.shakeEnabled = false;
    state.shakeStatus = '已關閉搖一搖感測。';
    window.removeEventListener('devicemotion', handleDeviceMotion);
    prevAccel = null;
    render();
    return;
  }

  if (typeof window.DeviceMotionEvent === 'undefined') {
    state.shakeStatus = '此裝置不支援搖晃感測，請用按鈕擲幣。';
    render();
    return;
  }

  try {
    if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
      const permission = await window.DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') {
        state.shakeStatus = '未允許感測權限，請改用按鈕擲幣。';
        render();
        return;
      }
    }
    state.shakeEnabled = true;
    state.shakeStatus = '搖一搖已開啟，輕搖手機即可擲出下一爻。';
    prevAccel = null;
    window.addEventListener('devicemotion', handleDeviceMotion);
  } catch {
    state.shakeStatus = '無法啟用感測器，請改用按鈕擲幣。';
  }
  render();
}

function saveCurrentCast(reading) {
  if (state.savedCastId === state.castId) {
    state.feedback = '已儲存過此卦例。';
    state.feedbackWarn = false;
    render();
    return;
  }
  const history = getHistory();
  history.unshift({
    id: state.castId,
    createdAt: state.castTime || new Date().toISOString(),
    question: state.question.trim(),
    lineValues: [...state.lineValues],
    primaryName: reading.primary.fullName,
    relatingName: reading.relating ? reading.relating.fullName : null,
  });
  setHistory(history);
  state.savedCastId = state.castId;
  state.feedback = '已儲存至本機紀錄。';
  state.feedbackWarn = false;
  render();
}

function buildAIQuickBar(reading, question, castTime) {
  const prompt = buildAIPrompt(reading, question, castTime);
  const bar = el('div', 'ic-ai-bar');

  const head = el('div', 'ic-ai-head');
  head.append(
    el('h3', 'ic-heading', '✨ AI 白話解卦'),
    el('span', 'ic-gua-sub', '不重複卦象，直接說重點')
  );
  bar.append(head);

  const grid = el('div', 'ic-ai-grid');
  const noteEl = el('p', 'ic-feedback');
  const promptPre = el('pre', 'ic-prompt-preview', prompt);

  function showGeminiLink(prefixText, isWarn = false) {
    noteEl.dataset.warn = String(isWarn);
    noteEl.textContent = prefixText;
    const link = el('a', '', ' 開啟 Gemini ↗');
    link.href = 'https://gemini.google.com/app';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.color = 'var(--gold-bright)';
    link.style.textDecoration = 'underline';
    noteEl.append(link);
  }

  const gptBtn = el('button', 'ic-btn ic-btn-primary', '🤖 ChatGPT');
  gptBtn.type = 'button';
  gptBtn.addEventListener('click', () => {
    const copied = copyTextSync(prompt);
    window.open(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`, '_blank', 'noopener,noreferrer');
    noteEl.dataset.warn = 'false';
    noteEl.textContent = copied
      ? '已開啟 ChatGPT 並預填提示詞（已同步複製）。'
      : '已開啟 ChatGPT 並預填提示詞。';
  });

  const geminiBtn = el('button', 'ic-btn', '✨ 複製→Gemini');
  geminiBtn.type = 'button';
  geminiBtn.addEventListener('click', async () => {
    if (copyTextSync(prompt)) {
      noteEl.dataset.warn = 'false';
      noteEl.textContent = '已複製提示詞，進 Gemini 貼上送出即可！';
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
      return;
    }
    let copiedAsync = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(prompt);
        copiedAsync = true;
      } catch {
        copiedAsync = false;
      }
    }
    if (copiedAsync) {
      showGeminiLink('已複製提示詞！');
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
    } else {
      selectElementText(promptPre);
      showGeminiLink('無法自動複製，已選取下方提示詞，請複製後再', true);
    }
  });

  const shareBtn = el('button', 'ic-btn', '🍎 分享／捷徑');
  shareBtn.type = 'button';
  shareBtn.addEventListener('click', async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: '金錢卦解卦', text: prompt });
        noteEl.dataset.warn = 'false';
        noteEl.textContent = '已開啟系統分享選單。';
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          const ok = await copyText(prompt);
          noteEl.dataset.warn = String(!ok);
          noteEl.textContent = ok ? '已改為複製提示詞。' : '請手動選取下方提示詞。';
          if (!ok) selectElementText(promptPre);
        }
      }
    } else {
      const ok = await copyText(prompt);
      noteEl.dataset.warn = String(!ok);
      noteEl.textContent = ok ? '已複製提示詞。' : '請手動選取下方提示詞。';
      if (!ok) selectElementText(promptPre);
    }
  });

  const copyBtn = el('button', 'ic-btn', '📋 複製');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(prompt);
    noteEl.dataset.warn = String(!ok);
    noteEl.textContent = ok ? '已複製精簡提示詞！' : '無法自動複製，已選取下方提示詞。';
    if (!ok) selectElementText(promptPre);
  });

  grid.append(gptBtn, geminiBtn, shareBtn, copyBtn);
  bar.append(grid, noteEl);

  const details = el('details', 'ic-prompt-details');
  details.open = false;
  details.append(el('summary', '', '檢視提示詞內容'));
  details.append(promptPre);
  bar.append(details);

  return bar;
}

function renderCastingScreen() {
  const panel = el('div', 'ic-panel');

  const input = el('input', 'ic-input');
  input.type = 'text';
  input.maxLength = 120;
  input.placeholder = '默念並寫下所問之事（選填）';
  input.value = state.question;
  input.addEventListener('input', () => {
    state.question = input.value;
  });
  panel.append(input);

  const chips = el('div', 'ic-chip-row is-scroll');
  for (const q of SAMPLE_QUESTIONS) {
    const btn = el('button', `ic-chip${state.question === q ? ' is-active' : ''}`, q);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.question = q;
      input.value = q;
      render();
    });
    chips.append(btn);
  }
  panel.append(chips);

  const stage = el('div', 'ic-cast-stage');
  const arena = el('div', `ic-coin-arena${state.isTossing ? ' is-busy' : ''}`);
  arena.title = '輕點紅布擲銅錢';
  arena.addEventListener('click', () => {
    if (!state.isTossing && state.lineValues.length < 6) tossOnce();
  });
  const coinsRow = el('div', 'ic-coins-row');
  coinsRow.dataset.toss = String(state.tossCount);
  const { slots } = getCoinMetrics(coinsRow);
  const displayFaces = state.isTossing ? state.prevCoins : state.lastCoins;
  const coinRefs = displayFaces.map((face, idx) => {
    const refs = renderCoin3D(idx, face, slots[idx]);
    coinsRow.append(refs.wrap);
    return refs;
  });
  activeStageRefs = { coinsRow, coins: coinRefs };
  arena.append(
    coinsRow,
    el('div', 'ic-last-toss', state.isTossing ? '銅錢滾動碰撞中…' : state.lastTossSummary)
  );

  const hexBox = el('div', 'ic-hex-box');
  hexBox.append(el('h3', 'ic-hex-title', `已成 ${state.lineValues.length} / 6 爻`));
  hexBox.append(
    renderHexStack(
      state.lineValues.map((value, index) => ({
        index,
        value,
        isYang: value === 7 || value === 9,
        isMoving: value === 6 || value === 9,
        label: POS_SHORT[index],
      }))
    )
  );
  hexBox.append(el('span', 'ic-gua-sub', '初爻 → 上爻'));

  stage.append(arena, hexBox);
  panel.append(stage);

  const controls = el('div', 'ic-cast-controls');
  const tossBtn = el(
    'button',
    'ic-btn ic-btn-primary',
    `🪙 擲第 ${state.lineValues.length + 1} 爻（${POS_SHORT[state.lineValues.length]}）`
  );
  tossBtn.type = 'button';
  tossBtn.disabled = state.isTossing;
  tossBtn.addEventListener('click', () => tossOnce());

  const allBtn = el('button', 'ic-btn', '⚡ 一鍵成卦');
  allBtn.type = 'button';
  allBtn.disabled = state.isTossing;
  allBtn.addEventListener('click', castAllAtOnce);

  const shakeBtn = el(
    'button',
    `ic-btn ic-btn-shake${state.shakeEnabled ? ' is-active' : ''}`,
    state.shakeEnabled ? '📳 感測開' : '📳 搖一搖'
  );
  shakeBtn.type = 'button';
  shakeBtn.addEventListener('click', toggleShakeSensor);

  controls.append(tossBtn, allBtn, shakeBtn);
  panel.append(controls);

  if (state.lineValues.length > 0 || state.shakeStatus) {
    const foot = el('div', 'ic-result-topbar');
    foot.append(el('span', 'ic-subtext', state.shakeStatus || '三枚銅錢：字面陽 3、背紋陰 2'));
    if (state.lineValues.length > 0) {
      const clr = el('button', 'ic-btn is-sm', '重置');
      clr.type = 'button';
      clr.addEventListener('click', resetCast);
      foot.append(clr);
    }
    panel.append(foot);
  }

  return panel;
}

function renderRowItem(title, body) {
  const item = el('div', 'ic-row-item');
  item.append(el('h4', '', title), el('p', '', body));
  return item;
}

function renderResultScreen(reading) {
  const panel = el('div', 'ic-panel');

  // Top bar
  const topbar = el('div', 'ic-result-topbar');
  const backBtn = el('button', 'ic-btn is-sm', '← 重新起卦');
  backBtn.type = 'button';
  backBtn.addEventListener('click', resetCast);

  const saveBtn = el(
    'button',
    'ic-btn is-sm ic-btn-primary',
    state.savedCastId === state.castId ? '✓ 已儲存' : '💾 儲存卦例'
  );
  saveBtn.type = 'button';
  saveBtn.addEventListener('click', () => saveCurrentCast(reading));

  topbar.append(backBtn, saveBtn);
  panel.append(topbar);

  if (state.question.trim()) {
    panel.append(el('div', 'ic-question-pill', `問：${state.question.trim()}`));
  }

  if (state.feedback) {
    const fb = el('p', 'ic-feedback', state.feedback);
    fb.dataset.warn = String(state.feedbackWarn);
    panel.append(fb);
  }

  // Horizontal Hero Strip: 本卦 → 變卦 + 互卦 footer
  const hero = el('div', 'ic-hero-strip');
  const pair = el('div', `ic-hero-pair${reading.relating ? '' : ' is-single'}`);

  const makeHeroItem = (role, hex) => {
    const item = el('div', 'ic-hero-item');
    item.append(
      el('span', 'ic-gua-role', role),
      renderHexStack(hexagramToLines(hex), { compact: true }),
      el('h2', 'ic-gua-name', hex.fullName),
      el('span', 'ic-gua-sub', `第${hex.number}卦・${TRIGRAMS[hex.upper].nature}上${TRIGRAMS[hex.lower].nature}下`),
      el('span', 'ic-seal', hex.luck)
    );
    return item;
  };

  pair.append(makeHeroItem(reading.relating ? '本卦・現在' : '本卦・現在（靜卦）', reading.primary));
  if (reading.relating) {
    pair.append(el('span', 'ic-hero-arrow', '→'));
    pair.append(makeHeroItem('變卦・未來走向', reading.relating));
  }
  hero.append(pair);

  const foot = el('div', 'ic-hero-foot');
  foot.append(
    el('span', '', `互卦（中間過程）：第 ${reading.nuclear.number} 卦・${reading.nuclear.fullName}`),
    el('span', '', `動爻（轉折點）：${reading.movingIndices.length > 0 ? reading.movingIndices.map((i) => reading.lines[i].label).join('、') : '無'}`)
  );
  hero.append(foot);
  panel.append(hero);

  // Segmented Detail Sub-tabs
  const subtabs = el('div', 'ic-subtabs');
  for (const t of [
    { id: 'overview', label: '總覽' },
    { id: 'aspects', label: '事業・感情' },
    { id: 'lines', label: '六爻明細' },
  ]) {
    const b = el('button', `ic-subtab${state.resultSubTab === t.id ? ' is-active' : ''}`, t.label);
    b.type = 'button';
    b.addEventListener('click', () => {
      state.resultSubTab = t.id;
      render();
    });
    subtabs.append(b);
  }
  panel.append(subtabs);

  const card = el('div', 'ic-reading-card');
  if (state.resultSubTab === 'overview') {
    const ruleBox = el('div', 'ic-rule-line');
    ruleBox.append(
      el('span', 'ic-rule-title', '📌 怎麼看這組卦（解卦重點）'),
      document.createTextNode(reading.movingRule)
    );
    card.append(
      ruleBox,
      el('p', 'ic-card-note', `以下為本卦「${reading.primary.fullName}」解讀，代表目前處境：`),
      renderRowItem('傳統卦辭（原文）', reading.primary.judgement),
      renderRowItem('白話總論', reading.primary.summary),
      renderRowItem('核心心法', reading.primary.advice)
    );
    if (reading.relating) {
      card.append(
        renderRowItem(
          `變卦走向・${reading.relating.fullName}（未來趨勢）`,
          reading.relating.summary
        )
      );
    }
  } else if (state.resultSubTab === 'aspects') {
    card.append(
      el('p', 'ic-card-note', `依本卦「${reading.primary.fullName}」推演現況建議：`),
      renderRowItem('事業與決策', reading.primary.career),
      renderRowItem('感情與人際', reading.primary.love)
    );
    if (reading.relating) {
      card.append(
        renderRowItem(
          `變卦走向｜${reading.relating.fullName}（未來趨勢）`,
          `${reading.relating.summary} ${reading.relating.advice}`
        )
      );
    }
  } else {
    card.append(
      el('p', 'ic-card-note', '由下往上為初爻至上爻；紅框標示「動爻」（事情轉折點，陰陽反轉後成為變卦）。')
    );
    const list = el('div', 'ic-lines-list');
    for (const l of reading.lines) {
      const row = el('div', `ic-lines-item${l.isMoving ? ' is-moving' : ''}`);
      row.append(
        el('strong', '', l.label),
        el('span', 'ic-lines-tag', l.typeLabel),
        el('span', 'ic-lines-tag', l.isYang ? (l.isMoving ? '○ 變陰' : '⚊ 陽') : (l.isMoving ? '✕ 變陽' : '⚋ 陰'))
      );
      list.append(row);
    }
    card.append(list, renderRowItem(`互卦（中間過程與內在脈絡）｜${reading.nuclear.fullName}`, reading.nuclear.summary));
  }
  panel.append(card);

  // Compact AI Quick Bar
  panel.append(buildAIQuickBar(reading, state.question, state.castTime || new Date()));

  return panel;
}

function renderCastTab() {
  if (state.lineValues.length === 6) {
    return renderResultScreen(computeReading(state.lineValues));
  }
  return renderCastingScreen();
}

function closeLibraryModal() {
  state.libOpen = false;
  state.libSelectedNum = null;
  render();
}

function renderLibraryModal() {
  const backdrop = el('div', 'ic-modal-backdrop');
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeLibraryModal();
  });

  const modal = el('div', 'ic-modal ic-lib-modal');
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', '六十四卦卦典');

  const head = el('div', 'ic-modal-head');
  const closeBtn = el('button', 'ic-btn is-sm', '✕');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', '關閉');
  closeBtn.addEventListener('click', closeLibraryModal);

  const body = el('div', 'ic-lib-body');

  if (state.libSelectedNum !== null) {
    const h = HEXAGRAMS.find((item) => item.number === state.libSelectedNum);
    if (h) {
      const left = el('div', 'ic-modal-head-left');
      const backBtn = el('button', 'ic-btn is-sm', '← 返回');
      backBtn.type = 'button';
      backBtn.addEventListener('click', () => {
        state.libSelectedNum = null;
        render();
      });
      left.append(backBtn, el('h2', 'ic-heading', `第 ${h.number} 卦・${h.fullName}`));
      head.append(left, closeBtn);

      const topInfo = el('div', 'ic-hero-item');
      topInfo.append(
        renderHexStack(hexagramToLines(h), { compact: true }),
        el(
          'span',
          'ic-gua-sub',
          `${TRIGRAMS[h.upper].nature}（${TRIGRAMS[h.upper].name}）上 · ${TRIGRAMS[h.lower].nature}（${TRIGRAMS[h.lower].name}）下`
        ),
        el('span', 'ic-seal', h.luck)
      );

      const bodyCard = el('div', 'ic-reading-card');
      bodyCard.append(
        renderRowItem('傳統卦辭', h.judgement),
        renderRowItem('白話總論', h.summary),
        renderRowItem('事業與決策', h.career),
        renderRowItem('感情與人際', h.love),
        renderRowItem('核心心法', h.advice)
      );
      body.append(topInfo, bodyCard);
      modal.append(head, body);
      backdrop.append(modal);
      return backdrop;
    }
    state.libSelectedNum = null;
  }

  head.append(el('h2', 'ic-heading', '📜 六十四卦卦典'), closeBtn);

  const search = el('input', 'ic-input');
  search.type = 'search';
  search.placeholder = '搜尋卦名或關鍵詞（如：泰、謙、事業）';
  search.value = state.libSearch;

  const trigramRow = el('div', 'ic-chip-row is-scroll');
  const grid = el('div', 'ic-enc-grid');

  function renderGridOnly() {
    grid.textContent = '';
    const q = state.libSearch.toLowerCase();
    const filtered = HEXAGRAMS.filter((h) => {
      if (state.libTrigram !== '全部') {
        if (
          TRIGRAMS[h.upper].name !== state.libTrigram &&
          TRIGRAMS[h.lower].name !== state.libTrigram
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        h.name.includes(q) ||
        h.fullName.includes(q) ||
        h.summary.includes(q) ||
        h.advice.includes(q) ||
        String(h.number) === q
      );
    });
    if (filtered.length === 0) {
      const empty = el('p', 'ic-subtext', '找不到符合條件的卦象。');
      empty.style.gridColumn = '1 / -1';
      grid.append(empty);
      return;
    }
    for (const h of filtered) {
      const btn = el('button', 'ic-enc-item');
      btn.type = 'button';
      btn.append(
        el('span', 'ic-enc-num', `第 ${h.number} 卦`),
        renderHexStack(hexagramToLines(h), { compact: true }),
        el('span', 'ic-enc-name', h.fullName),
        el('span', 'ic-enc-num', h.luck)
      );
      btn.addEventListener('click', () => {
        state.libSelectedNum = h.number;
        render();
      });
      grid.append(btn);
    }
  }

  const chipBtns = [];
  for (const name of ['全部', '乾', '坤', '震', '巽', '坎', '離', '艮', '兌']) {
    const btn = el('button', `ic-chip${state.libTrigram === name ? ' is-active' : ''}`, name);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.libTrigram = name;
      for (const item of chipBtns) {
        item.el.classList.toggle('is-active', item.name === name);
      }
      renderGridOnly();
    });
    chipBtns.push({ name, el: btn });
    trigramRow.append(btn);
  }

  search.addEventListener('input', () => {
    state.libSearch = search.value.trim();
    renderGridOnly();
  });

  renderGridOnly();
  body.append(search, trigramRow, grid);
  modal.append(head, body);
  backdrop.append(modal);
  return backdrop;
}

function renderCornerRef() {
  const bar = el('div', 'ic-corner-bar');
  const btn = el('button', 'ic-corner-btn', '📜 六十四卦');
  btn.type = 'button';
  btn.title = '開啟六十四卦卦典（補充參考）';
  btn.addEventListener('click', () => {
    state.libOpen = true;
    state.libSelectedNum = null;
    render();
  });
  bar.append(btn);
  return bar;
}

function renderHistoryTab() {
  const panel = el('div', 'ic-panel');
  const history = getHistory();

  const head = el('div', 'ic-history-head');
  head.append(el('h2', 'ic-heading', `卦例紀錄（${history.length} 筆）`));
  if (history.length > 0) {
    const clearBtn = el('button', 'ic-btn is-sm ic-btn-danger', '清空');
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', () => {
      if (window.confirm('確定要清空所有已儲存的卦例紀錄嗎？')) {
        setHistory([]);
        state.expandedHistoryId = null;
        render();
      }
    });
    head.append(clearBtn);
  }
  panel.append(head);

  if (history.length === 0) {
    panel.append(el('p', 'ic-subtext', '尚無紀錄。起完六爻後點「儲存卦例」即可在此回顧。'));
    return panel;
  }

  const list = el('div', 'ic-history-list');
  for (const rec of history) {
    const item = el('div', 'ic-history-item');
    const row = el('div', 'ic-history-head');
    const tag = rec.relatingName
      ? `${rec.primaryName} → ${rec.relatingName}`
      : `${rec.primaryName}（靜卦）`;
    row.append(el('span', 'ic-seal', tag), el('span', 'ic-history-time', formatDate(rec.createdAt)));
    item.append(row, el('p', 'ic-history-q', rec.question || '（無特定提問）'));

    const actions = el('div', 'ic-actions');
    const expanded = state.expandedHistoryId === rec.id;
    const toggleBtn = el('button', 'ic-btn is-sm', expanded ? '收合' : '展開解讀');
    toggleBtn.type = 'button';
    toggleBtn.addEventListener('click', () => {
      state.expandedHistoryId = expanded ? null : rec.id;
      render();
    });
    const delBtn = el('button', 'ic-btn is-sm ic-btn-danger', '刪除');
    delBtn.type = 'button';
    delBtn.addEventListener('click', () => {
      setHistory(getHistory().filter((h) => h.id !== rec.id));
      if (state.expandedHistoryId === rec.id) state.expandedHistoryId = null;
      render();
    });
    actions.append(toggleBtn, delBtn);
    item.append(actions);

    if (expanded && Array.isArray(rec.lineValues) && rec.lineValues.length === 6) {
      const r = computeReading(rec.lineValues);
      const card = el('div', 'ic-reading-card');
      card.append(
        el('div', 'ic-rule-line', r.movingRule),
        renderRowItem('白話總論', r.primary.summary),
        renderRowItem('核心心法', r.primary.advice)
      );
      item.append(card, buildAIQuickBar(r, rec.question || '', rec.createdAt));
    }

    list.append(item);
  }
  panel.append(list);
  return panel;
}

function renderTabs() {
  const bar = el('div', 'ic-tabs');
  bar.setAttribute('role', 'tablist');
  for (const t of [
    { id: 'cast', label: '🪙 起卦' },
    { id: 'history', label: '🗂️ 紀錄' },
  ]) {
    const btn = el('button', `ic-tab${state.activeTab === t.id ? ' is-active' : ''}`, t.label);
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.activeTab === t.id));
    btn.addEventListener('click', () => {
      if (t.id !== 'cast' && state.isTossing) {
        stopCoinPhysics();
        state.isTossing = false;
      }
      state.activeTab = t.id;
      render();
    });
    bar.append(btn);
  }
  return bar;
}

function render() {
  appRoot.textContent = '';
  appRoot.append(renderTabs());
  if (state.activeTab === 'history') {
    appRoot.append(renderHistoryTab());
  } else {
    appRoot.append(renderCastTab());
  }
  appRoot.append(renderCornerRef());
  if (state.libOpen) {
    appRoot.append(renderLibraryModal());
  }
}

render();
