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
  const sum = coins[0] + coins[1] + coins[2];
  return { coins, sum };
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
      year: 'numeric',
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
  const gId = `coin-g-${coinSvgUid}`;
  const isHead = face === 3;
  if (isHead) {
    // 正面（文字面：乾隆通寶 = 陽 3）
    return `<svg viewBox="0 0 120 120" class="ic-coin-svg" role="img" aria-label="銅錢正面（陽）">
      <defs>
        <radialGradient id="${gId}" cx="38%" cy="32%" r="70%">
          <stop offset="0%" stop-color="#fae6ad"/>
          <stop offset="55%" stop-color="#d4a94f"/>
          <stop offset="100%" stop-color="#7c5b1b"/>
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#${gId})" stroke="#5e4312" stroke-width="3"/>
      <circle cx="60" cy="60" r="47" fill="none" stroke="#6d4f17" stroke-width="1.8" opacity="0.72"/>
      <rect x="44" y="44" width="32" height="32" rx="3" fill="#14120f" stroke="#7c5b1b" stroke-width="3"/>
      <text x="60" y="34" text-anchor="middle" fill="#3a280a" font-family="Georgia, serif" font-size="16" font-weight="700">乾</text>
      <text x="60" y="99" text-anchor="middle" fill="#3a280a" font-family="Georgia, serif" font-size="16" font-weight="700">隆</text>
      <text x="93" y="66" text-anchor="middle" fill="#3a280a" font-family="Georgia, serif" font-size="16" font-weight="700">通</text>
      <text x="27" y="66" text-anchor="middle" fill="#3a280a" font-family="Georgia, serif" font-size="16" font-weight="700">寶</text>
    </svg>`;
  }
  // 反面（祥雲紋 = 陰 2）
  return `<svg viewBox="0 0 120 120" class="ic-coin-svg" role="img" aria-label="銅錢反面（陰）">
    <defs>
      <radialGradient id="${gId}" cx="38%" cy="32%" r="70%">
        <stop offset="0%" stop-color="#d9be83"/>
        <stop offset="58%" stop-color="#9e7a34"/>
        <stop offset="100%" stop-color="#533d14"/>
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="56" fill="url(#${gId})" stroke="#3f2e0f" stroke-width="3"/>
    <circle cx="60" cy="60" r="47" fill="none" stroke="#4f3912" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.72"/>
    <rect x="44" y="44" width="32" height="32" rx="3" fill="#14120f" stroke="#533d14" stroke-width="3"/>
    <path d="M24 52 Q30 44 36 52 M24 68 Q30 76 36 68" fill="none" stroke="#3a280a" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M84 52 Q90 44 96 52 M84 68 Q90 76 96 68" fill="none" stroke="#3a280a" stroke-width="2.4" stroke-linecap="round"/>
    <circle cx="60" cy="27" r="3.2" fill="#3a280a"/>
    <circle cx="60" cy="93" r="3.2" fill="#3a280a"/>
  </svg>`;
}

function renderHexStack(linesData, { compact = false, movingSet = null } = {}) {
  const stack = el('div', compact ? 'ic-mini-stack' : 'ic-hex-stack');
  for (let i = 0; i < 6; i += 1) {
    const info = linesData[i];
    const row = el('div', compact ? 'ic-hex-row is-compact' : 'ic-hex-row');

    if (!compact) {
      row.append(el('span', 'ic-line-lbl', info ? info.label : POS_SHORT[i]));
    }

    const isMoving = info
      ? Boolean(info.isMoving || (movingSet && movingSet.has(i)))
      : false;
    const bar = el(
      'div',
      `ic-line-bar${!info ? ' is-placeholder' : ''}${isMoving ? ' is-moving' : ''}`
    );

    if (!info || info.isYang) {
      bar.append(el('span', 'ic-line-seg'));
    } else {
      bar.append(el('span', 'ic-line-seg'), el('span', 'ic-line-seg'));
    }
    row.append(bar);

    if (!compact) {
      let markText = '';
      if (info && info.isMoving) {
        markText = info.isYang ? '○' : '✕';
      }
      row.append(el('span', 'ic-line-mark', markText));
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
    // ignore selection errors
  }
}

const savedPrefs = storage.getItem('prefs', {}) || {};
const state = {
  activeTab: 'cast', // cast | library | history
  question: '',
  soundEnabled: savedPrefs.soundEnabled !== false,
  shakeEnabled: false,
  shakeStatus: '',
  isTossing: false,
  lastCoins: [3, 2, 3],
  lastTossSummary: '輕按「擲銅錢」或開啟「搖一搖」開始起卦',
  lineValues: [], // length 0..6
  castId: null,
  castTime: null,
  savedCastId: null,
  feedback: '',
  feedbackWarn: false,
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
  if (tossTimer) {
    window.clearTimeout(tossTimer);
    tossTimer = null;
  }
  state.isTossing = false;
  state.lineValues = [];
  state.castId = null;
  state.castTime = null;
  state.savedCastId = null;
  state.lastCoins = [3, 2, 3];
  state.lastTossSummary = '輕按「擲銅錢」或開啟「搖一搖」開始起卦';
  state.feedback = '';
  state.feedbackWarn = false;
  render();
}

function tossOnce() {
  if (state.isTossing) return;
  if (state.lineValues.length >= 6) return;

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
  state.lastCoins = coins;
  render();

  tossTimer = window.setTimeout(() => {
    tossTimer = null;
    state.isTossing = false;
    state.lineValues.push(sum);
    const readingSoFar =
      state.lineValues.length === 6 ? computeReading(state.lineValues) : null;
    const heads = coins.filter((v) => v === 3).length;
    const tails = 3 - heads;
    const lineIdx = state.lineValues.length - 1;
    const typeMap = {
      6: '老陰（動 ✕）',
      7: '少陽',
      8: '少陰',
      9: '老陽（動 ○）',
    };
    state.lastTossSummary = `${POS_SHORT[lineIdx]}：${heads} 正 ${tails} 反 → ${typeMap[sum]}`;
    if (readingSoFar) {
      sound.playComplete();
      state.castTime = new Date().toISOString();
    }
    render();
  }, 660);
}

function castAllAtOnce() {
  if (state.isTossing) return;
  if (!state.castId) {
    state.castId = `${Date.now()}-${secureRandomInt(999999)}`;
  }
  state.isTossing = true;
  sound.playCoinToss();
  render();

  tossTimer = window.setTimeout(() => {
    tossTimer = null;
    state.isTossing = false;
    while (state.lineValues.length < 6) {
      const { coins, sum } = tossThreeCoins();
      state.lastCoins = coins;
      state.lineValues.push(sum);
    }
    state.castTime = new Date().toISOString();
    state.lastTossSummary = '六爻已成，卦象已排出。';
    sound.playComplete();
    render();
  }, 620);
}

function handleDeviceMotion(event) {
  if (!state.shakeEnabled || state.activeTab !== 'cast') return;
  if (state.isTossing || state.lineValues.length >= 6) return;

  const linear = event.acceleration;
  let mag = 0;
  if (linear && (linear.x !== null || linear.y !== null || linear.z !== null)) {
    mag = Math.hypot(linear.x || 0, linear.y || 0, linear.z || 0);
    if (mag < 12) return;
  } else {
    const acc = event.accelerationIncludingGravity;
    if (!acc || (acc.x === null && acc.y === null && acc.z === null)) return;
    if (prevAccel) {
      const dx = (acc.x || 0) - prevAccel.x;
      const dy = (acc.y || 0) - prevAccel.y;
      const dz = (acc.z || 0) - prevAccel.z;
      mag = Math.hypot(dx, dy, dz);
    }
    prevAccel = { x: acc.x || 0, y: acc.y || 0, z: acc.z || 0 };
    if (mag < 16) return;
  }

  const now = Date.now();
  if (now - lastShakeAt < 950) return;
  lastShakeAt = now;
  tossOnce();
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
    state.shakeStatus = '此裝置或瀏覽器不支援動作感測器，請改用按鈕擲幣。';
    render();
    return;
  }

  try {
    if (typeof window.DeviceMotionEvent.requestPermission === 'function') {
      const permission = await window.DeviceMotionEvent.requestPermission();
      if (permission !== 'granted') {
        state.shakeStatus = '未允許動作感測權限，請改用按鈕擲幣，或在 Safari 設定重新允許。';
        render();
        return;
      }
    }
    state.shakeEnabled = true;
    state.shakeStatus = '搖一搖已開啟！輕搖手機即可擲出下一爻。';
    prevAccel = null;
    window.addEventListener('devicemotion', handleDeviceMotion);
  } catch {
    state.shakeStatus = '無法啟用動作感測器，請改用按鈕擲幣。';
  }
  render();
}

function saveCurrentCast(reading) {
  if (state.savedCastId === state.castId) {
    state.feedback = '這個卦例已經儲存過囉。';
    state.feedbackWarn = false;
    render();
    return;
  }
  const rec = {
    id: state.castId,
    createdAt: state.castTime || new Date().toISOString(),
    question: state.question.trim(),
    lineValues: [...state.lineValues],
    primaryName: reading.primary.fullName,
    relatingName: reading.relating ? reading.relating.fullName : null,
  };
  const history = getHistory();
  history.unshift(rec);
  setHistory(history);
  state.savedCastId = state.castId;
  state.feedback = '已儲存至本機卦例紀錄！';
  state.feedbackWarn = false;
  render();
}

function buildAIActionsBlock(reading, question, castTime) {
  const prompt = buildAIPrompt(reading, question, castTime);
  const aiBox = el('div', 'ic-ai-box');
  aiBox.append(
    el('h3', 'ic-heading', '✨ 交給 AI 深度解卦'),
    el(
      'p',
      'ic-subtext',
      '已整理成精簡解卦提示詞，讓 AI 不重複基本卦象，直接針對你的問題給白話重點與建議。'
    )
  );

  const btnRow = el('div', 'ic-actions');
  const noteEl = el('p', 'ic-feedback');
  const promptPre = el('pre', 'ic-prompt-preview', prompt);

  function showGeminiLink(prefixText, isWarn = false) {
    noteEl.dataset.warn = String(isWarn);
    noteEl.textContent = prefixText;
    const link = el('a', '', ' 點此開啟 Gemini ↗');
    link.href = 'https://gemini.google.com/app';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.style.color = 'var(--gold-bright)';
    link.style.textDecoration = 'underline';
    noteEl.append(link);
  }

  // ChatGPT deep-link (supports ?q=)
  const gptBtn = el('button', 'ic-btn ic-btn-primary', '🤖 前往 ChatGPT 解卦');
  gptBtn.type = 'button';
  gptBtn.addEventListener('click', () => {
    const copied = copyTextSync(prompt);
    const url = `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    noteEl.dataset.warn = 'false';
    noteEl.textContent = copied
      ? '已開啟 ChatGPT 並預填（同時複製）解卦提示詞。'
      : '已開啟 ChatGPT 並預填解卦提示詞。';
  });

  // Gemini handoff (sync copy first, async fallback, never jump empty-handed)
  const geminiBtn = el('button', 'ic-btn', '✨ 複製並前往 Gemini');
  geminiBtn.type = 'button';
  geminiBtn.addEventListener('click', async () => {
    if (copyTextSync(prompt)) {
      noteEl.dataset.warn = 'false';
      noteEl.textContent = '已複製解卦提示詞，進入 Gemini 後貼上送出即可！';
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
      showGeminiLink('已複製解卦提示詞！');
      window.open('https://gemini.google.com/app', '_blank', 'noopener,noreferrer');
    } else {
      selectElementText(promptPre);
      showGeminiLink('無法自動複製，已幫你選取下方提示詞，請複製後再開啟 Gemini。', true);
    }
  });

  // iOS Share Sheet / Shortcuts (for Apple Intelligence)
  const shareBtn = el('button', 'ic-btn', '🍎 系統分享／捷徑');
  shareBtn.type = 'button';
  shareBtn.addEventListener('click', async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: '金錢卦解卦提示詞', text: prompt });
        noteEl.dataset.warn = 'false';
        noteEl.textContent = '已開啟系統分享選單，可傳送給 iOS 捷徑（Apple Intelligence）或其他 App。';
      } catch (err) {
        if (err && err.name !== 'AbortError') {
          const ok = await copyText(prompt);
          noteEl.dataset.warn = String(!ok);
          noteEl.textContent = ok
            ? '已改為複製提示詞至剪貼簿。'
            : '無法自動複製，請選取下方提示詞手動複製。';
          if (!ok) selectElementText(promptPre);
        }
      }
    } else {
      const ok = await copyText(prompt);
      noteEl.dataset.warn = String(!ok);
      noteEl.textContent = ok
        ? '此瀏覽器不支援系統分享，已複製解卦提示詞。'
        : '無法自動複製，請選取下方提示詞手動複製。';
      if (!ok) selectElementText(promptPre);
    }
  });

  // Plain copy
  const copyBtn = el('button', 'ic-btn', '📋 複製提示詞');
  copyBtn.type = 'button';
  copyBtn.addEventListener('click', async () => {
    const ok = await copyText(prompt);
    noteEl.dataset.warn = String(!ok);
    noteEl.textContent = ok
      ? '已複製精簡解卦提示詞！'
      : '無法自動複製，已幫你選取下方提示詞，請手動複製。';
    if (!ok) selectElementText(promptPre);
  });

  btnRow.append(gptBtn, geminiBtn, shareBtn, copyBtn);
  aiBox.append(btnRow, noteEl);

  const details = el('details', 'ic-prompt-details');
  details.open = true;
  details.append(el('summary', '', '即將傳給 AI 的提示詞'));
  details.append(promptPre);
  aiBox.append(details);

  return aiBox;
}

function renderReadingSection(reading, showAI = true, questionText = state.question, castTime = state.castTime || new Date()) {
  const wrap = document.createElement('div');
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = '14px';

  // Primary / Relating / Nuclear summary cards
  const grid = el('div', 'ic-result-grid');
  const buildCard = (role, hex, isPrimary = false) => {
    const card = el('div', `ic-gua-card${isPrimary ? ' is-primary' : ''}`);
    card.append(
      el('span', 'ic-gua-role', role),
      el('h3', 'ic-gua-name', hex.fullName),
      renderHexStack(hexagramToLines(hex), { compact: true }),
      el(
        'span',
        'ic-gua-sub',
        `第 ${hex.number} 卦｜${TRIGRAMS[hex.upper].nature}上${TRIGRAMS[hex.lower].nature}下`
      ),
      el('span', 'ic-seal', hex.luck)
    );
    return card;
  };

  grid.append(buildCard('本卦（當下現況）', reading.primary, true));
  if (reading.relating) {
    grid.append(buildCard('變卦（後續趨勢）', reading.relating));
  } else {
    const stillCard = el('div', 'ic-gua-card');
    stillCard.append(
      el('span', 'ic-gua-role', '變卦'),
      el('h3', 'ic-gua-name', '靜卦'),
      el('span', 'ic-gua-sub', '六爻皆靜，無動爻'),
      el('span', 'ic-gua-sub', '專注參詳本卦卦辭即可')
    );
    grid.append(stillCard);
  }
  grid.append(buildCard('互卦（內在脈絡）', reading.nuclear));
  wrap.append(grid);

  wrap.append(el('div', 'ic-rule-box', `斷卦重點：${reading.movingRule}`));

  const aspects = el('div', 'ic-aspect-grid');
  const sections = [
    ['傳統卦辭', reading.primary.judgement],
    ['白話總論', reading.primary.summary],
    ['事業與決策', reading.primary.career],
    ['感情與人際', reading.primary.love],
    ['核心心法', reading.primary.advice],
  ];
  if (reading.relating) {
    sections.push([
      `變卦趨勢｜${reading.relating.fullName}`,
      `${reading.relating.summary} ${reading.relating.advice}`,
    ]);
  }
  for (const [title, body] of sections) {
    const box = el('div', 'ic-aspect');
    box.append(el('h4', '', title), el('p', '', body));
    aspects.append(box);
  }
  wrap.append(aspects);

  if (showAI) {
    wrap.append(buildAIActionsBlock(reading, questionText, castTime));
  }

  return wrap;
}

function renderCastTab() {
  const panel = el('div', 'ic-panel');
  const done = state.lineValues.length === 6;
  const reading = done ? computeReading(state.lineValues) : null;

  panel.append(
    el('h2', 'ic-heading', '默念所問，擲幣六次成卦'),
    el('p', 'ic-subtext', '三枚古銅錢依傳統「字面陽 3、背紋陰 2」計數，由初爻往上依序排出本卦、互卦與變卦。')
  );

  const input = el('input', 'ic-input');
  input.type = 'text';
  input.maxLength = 120;
  input.placeholder = '寫下心中所問之事（選填，會自動帶入 AI 解卦提示詞）';
  input.value = state.question;
  input.addEventListener('input', () => {
    state.question = input.value;
  });
  panel.append(input);

  const chips = el('div', 'ic-chip-row');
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

  const castLayout = el('div', 'ic-cast-layout');
  const arena = el('div', 'ic-coin-arena');

  const coinsRow = el('div', `ic-coins-row${state.isTossing ? ' is-tossing' : ''}`);
  for (const face of state.lastCoins) {
    const wrap = el('div', 'ic-coin-wrap');
    wrap.innerHTML = renderCoinSVG(face);
    coinsRow.append(wrap);
  }
  arena.append(coinsRow);
  arena.append(el('div', 'ic-last-toss', state.lastTossSummary));

  const actionRow = el('div', 'ic-actions');
  if (!done) {
    const nextLabel = `🪙 擲第 ${state.lineValues.length + 1} 爻（${POS_SHORT[state.lineValues.length]}）`;
    const tossBtn = el('button', 'ic-btn ic-btn-primary', nextLabel);
    tossBtn.type = 'button';
    tossBtn.disabled = state.isTossing;
    tossBtn.addEventListener('click', tossOnce);

    const allBtn = el('button', 'ic-btn', '⚡ 一鍵搖完');
    allBtn.type = 'button';
    allBtn.disabled = state.isTossing;
    allBtn.addEventListener('click', castAllAtOnce);

    actionRow.append(tossBtn, allBtn);
  } else {
    const saveBtn = el('button', 'ic-btn ic-btn-primary', '💾 儲存卦例');
    saveBtn.type = 'button';
    saveBtn.addEventListener('click', () => saveCurrentCast(reading));

    const resetBtn = el('button', 'ic-btn ic-btn-vermilion', '重新起卦');
    resetBtn.type = 'button';
    resetBtn.addEventListener('click', resetCast);

    actionRow.append(saveBtn, resetBtn);
  }
  arena.append(actionRow);

  const shakeBar = el('div', 'ic-shake-bar');
  const shakeBtn = el(
    'button',
    `ic-btn ic-btn-shake${state.shakeEnabled ? ' is-active' : ''}`,
    state.shakeEnabled ? '📳 搖一搖感測：開啟中' : '📳 開啟搖一搖起卦'
  );
  shakeBtn.type = 'button';
  shakeBtn.addEventListener('click', toggleShakeSensor);
  shakeBar.append(shakeBtn);

  if (!done && state.lineValues.length > 0) {
    const clearBtn = el('button', 'ic-btn', '重置');
    clearBtn.type = 'button';
    clearBtn.addEventListener('click', resetCast);
    shakeBar.append(clearBtn);
  }
  arena.append(shakeBar);

  if (state.shakeStatus) {
    arena.append(el('p', 'ic-subtext', state.shakeStatus));
  }

  // Right column: live stacked hexagram
  const hexBox = el('div', 'ic-hex-box');
  hexBox.append(
    el('h3', 'ic-hex-title', reading ? `本卦・${reading.primary.fullName}` : `卦象累積（${state.lineValues.length}/6）`)
  );
  const partialLines = state.lineValues.map((value, index) => {
    const isYang = value === 7 || value === 9;
    const isMoving = value === 6 || value === 9;
    return {
      index,
      value,
      isYang,
      isMoving,
      label: POS_SHORT[index],
    };
  });
  hexBox.append(renderHexStack(partialLines));
  hexBox.append(
    el('span', 'ic-gua-sub', '（由下往上排列：初爻 → 上爻）')
  );

  castLayout.append(arena, hexBox);
  panel.append(castLayout);

  if (state.feedback) {
    const fb = el('p', 'ic-feedback', state.feedback);
    fb.dataset.warn = String(state.feedbackWarn);
    panel.append(fb);
  }

  if (reading) {
    panel.append(renderReadingSection(reading, true));
  }

  return panel;
}

function renderLibraryTab() {
  const panel = el('div', 'ic-panel');
  panel.append(
    el('h2', 'ic-heading', '文王六十四卦圖鑑'),
    el('p', 'ic-subtext', '依卦名、關鍵詞或上下卦篩選，點擊任一卦即可查看完整離線解讀。')
  );

  const controls = el('div', 'ic-enc-controls');
  const search = el('input', 'ic-input');
  search.type = 'search';
  search.placeholder = '搜尋卦名或關鍵詞（如：泰、謙、事業）';
  search.value = state.libSearch;
  search.addEventListener('input', () => {
    state.libSearch = search.value.trim();
    renderGridOnly();
  });
  controls.append(search);
  panel.append(controls);

  const trigramRow = el('div', 'ic-chip-row');
  const triNames = ['全部', '乾', '坤', '震', '巽', '坎', '離', '艮', '兌'];
  for (const name of triNames) {
    const btn = el('button', `ic-chip${state.libTrigram === name ? ' is-active' : ''}`, name);
    btn.type = 'button';
    btn.addEventListener('click', () => {
      state.libTrigram = name;
      render();
    });
    trigramRow.append(btn);
  }
  panel.append(trigramRow);

  const grid = el('div', 'ic-enc-grid');
  function renderGridOnly() {
    grid.textContent = '';
    const q = state.libSearch.toLowerCase();
    const filtered = HEXAGRAMS.filter((h) => {
      if (state.libTrigram !== '全部') {
        const up = TRIGRAMS[h.upper].name;
        const lo = TRIGRAMS[h.lower].name;
        if (up !== state.libTrigram && lo !== state.libTrigram) return false;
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
  renderGridOnly();
  panel.append(grid);

  if (state.libSelectedNum !== null) {
    const h = HEXAGRAMS.find((item) => item.number === state.libSelectedNum);
    if (h) {
      const backdrop = el('div', 'ic-modal-backdrop');
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) {
          state.libSelectedNum = null;
          render();
        }
      });

      const modal = el('div', 'ic-modal');
      const head = el('div', 'ic-history-head');
      head.append(el('h2', 'ic-heading', `第 ${h.number} 卦・${h.fullName}`));
      const closeBtn = el('button', 'ic-btn', '關閉');
      closeBtn.type = 'button';
      closeBtn.addEventListener('click', () => {
        state.libSelectedNum = null;
        render();
      });
      head.append(closeBtn);
      modal.append(head);

      const topInfo = el('div', 'ic-gua-card is-primary');
      topInfo.append(
        renderHexStack(hexagramToLines(h), { compact: true }),
        el('span', 'ic-gua-sub', `${TRIGRAMS[h.upper].nature}（${TRIGRAMS[h.upper].name}）上 · ${TRIGRAMS[h.lower].nature}（${TRIGRAMS[h.lower].name}）下`),
        el('span', 'ic-seal', h.luck)
      );
      modal.append(topInfo);

      const aspects = el('div', 'ic-aspect-grid');
      for (const [label, body] of [
        ['傳統卦辭', h.judgement],
        ['白話總論', h.summary],
        ['事業與決策', h.career],
        ['感情與人際', h.love],
        ['核心心法', h.advice],
      ]) {
        const box = el('div', 'ic-aspect');
        box.append(el('h4', '', label), el('p', '', body));
        aspects.append(box);
      }
      modal.append(aspects);
      backdrop.append(modal);
      panel.append(backdrop);
    }
  }

  return panel;
}

function renderHistoryTab() {
  const panel = el('div', 'ic-panel');
  const history = getHistory();

  const head = el('div', 'ic-history-head');
  head.append(el('h2', 'ic-heading', `本機卦例紀錄（${history.length} 筆）`));
  if (history.length > 0) {
    const clearBtn = el('button', 'ic-btn ic-btn-danger', '清空紀錄');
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
    panel.append(
      el('p', 'ic-subtext', '尚無已儲存的卦例。起完六爻後點擊「儲存卦例」，即可隨時回顧或重新交給 AI 解卦。')
    );
    return panel;
  }

  const list = el('div', 'ic-history-list');
  for (const rec of history) {
    const item = el('div', 'ic-history-item');
    const row = el('div', 'ic-history-head');
    const tag = rec.relatingName
      ? `${rec.primaryName} → ${rec.relatingName}`
      : `${rec.primaryName}（靜卦）`;
    row.append(
      el('span', 'ic-seal', tag),
      el('span', 'ic-history-time', formatDate(rec.createdAt))
    );
    item.append(row, el('p', 'ic-history-q', rec.question || '（無特定提問）'));

    const actions = el('div', 'ic-actions');
    const expanded = state.expandedHistoryId === rec.id;
    const toggleBtn = el('button', 'ic-btn', expanded ? '收合詳情' : '展開詳情');
    toggleBtn.type = 'button';
    toggleBtn.addEventListener('click', () => {
      state.expandedHistoryId = expanded ? null : rec.id;
      render();
    });

    const delBtn = el('button', 'ic-btn ic-btn-danger', '刪除');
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
      item.append(renderReadingSection(r, true, rec.question || '', rec.createdAt));
    }

    list.append(item);
  }
  panel.append(list);

  return panel;
}

function renderTabs() {
  const bar = el('div', 'ic-tabs');
  bar.setAttribute('role', 'tablist');
  const tabs = [
    { id: 'cast', label: '🪙 起卦' },
    { id: 'library', label: '📜 六十四卦' },
    { id: 'history', label: '🗂️ 紀錄' },
  ];
  for (const t of tabs) {
    const btn = el(
      'button',
      `ic-tab${state.activeTab === t.id ? ' is-active' : ''}`,
      t.label
    );
    btn.type = 'button';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(state.activeTab === t.id));
    btn.addEventListener('click', () => {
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
  if (state.activeTab === 'library') {
    appRoot.append(renderLibraryTab());
  } else if (state.activeTab === 'history') {
    appRoot.append(renderHistoryTab());
  } else {
    appRoot.append(renderCastTab());
  }
}

render();
