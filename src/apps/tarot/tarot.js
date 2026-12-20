import {
  MAJOR_ARCANA,
  SAMPLE_QUESTIONS,
  SPREADS,
  synthesizeReading,
} from './deck.js';
import { renderCardBackSVG, renderCardFrontSVG } from './artwork.js';
import { createSoundEngine } from './sound.js';

const NAMESPACE = 'tarot';
const STYLE_ID = 'tarot-app-stylesheet';
const MAX_HISTORY = 50;

function ensureStylesheet() {
  if (document.getElementById(STYLE_ID)) return;
  const link = document.createElement('link');
  link.id = STYLE_ID;
  link.rel = 'stylesheet';
  link.href = './src/apps/tarot/tarot.css';
  document.head.appendChild(link);
}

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

function secureRandomBool() {
  return secureRandomInt(2) === 1;
}

function shuffleDeck(allowReversed) {
  const deck = MAJOR_ARCANA.map((card) => ({
    card,
    reversed: allowReversed ? secureRandomBool() : false,
  }));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = secureRandomInt(i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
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

function buildCopyText(spread, question, drawnCards) {
  const lines = [`【塔羅牌占卜】${spread.name}`];
  if (question && question.trim()) {
    lines.push(`提問：${question.trim()}`);
  }
  lines.push('');
  drawnCards.forEach((item, idx) => {
    const pos = spread.positions[idx] || `第 ${idx + 1} 張`;
    const orient = item.reversed ? '逆位' : '正位';
    const meaning = item.reversed ? item.card.reversed : item.card.upright;
    lines.push(`${idx + 1}. ${pos}：${item.card.numeral} ${item.card.zh}（${orient}）`);
    lines.push(`   關鍵詞：${meaning.keywords.join('・')}`);
    lines.push(`   建議：${meaning.advice}`);
  });
  const syn = synthesizeReading(drawnCards, spread, question);
  lines.push('');
  lines.push(`綜合總覽：${syn.summary}`);
  if (syn.elementNote) lines.push(`元素觀察：${syn.elementNote}`);
  return lines.join('\n');
}

function attachFoilPointer(stageEl) {
  stageEl.addEventListener('pointermove', (event) => {
    const rect = stageEl.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    stageEl.style.setProperty('--mx', `${x.toFixed(1)}%`);
    stageEl.style.setProperty('--my', `${y.toFixed(1)}%`);
  });
}

function renderDetailPanel(entry, positionLabel) {
  const { card, reversed } = entry;
  const meaning = reversed ? card.reversed : card.upright;
  const box = el('div', 'tarot-detail-card');

  const head = el('div', 'tarot-detail-head');
  const titleText = positionLabel
    ? `${positionLabel}｜${card.numeral} ${card.zh}（${card.en}）`
    : `${card.numeral} ${card.zh}（${card.en}）`;
  head.append(el('h3', 'tarot-detail-title', titleText));

  const badges = el('div', 'tarot-chip-row');
  badges.append(
    el('span', `tarot-badge${reversed ? ' is-reversed' : ''}`, reversed ? '逆位' : '正位'),
    el('span', 'tarot-badge is-meta', `${card.element}元素 · ${card.astro}`)
  );
  head.append(badges);
  box.append(head);

  const kwRow = el('div', 'tarot-keywords');
  for (const kw of meaning.keywords) {
    kwRow.append(el('span', 'tarot-keyword', kw));
  }
  box.append(kwRow);

  const aspects = el('div', 'tarot-aspect-grid');
  const defs = [
    ['整體解析', meaning.general],
    ['感情關係', meaning.love],
    ['事業學業', meaning.career],
    ['行動建議', meaning.advice],
  ];
  for (const [label, body] of defs) {
    const item = el('div', 'tarot-aspect');
    item.append(el('h4', '', label), el('p', '', body));
    aspects.append(item);
  }
  box.append(aspects);

  return box;
}

export const tarotApp = {
  id: 'tarot-reading',
  title: '塔羅牌占卜',
  subtitle: '22 張大阿爾克那原創燙金牌組・4 種牌陣・洗牌與 3D 翻牌・圖鑑與紀錄',
  category: 'game',
  icon: '🔮',
  accent: 'linear-gradient(135deg, rgba(99,102,241,0.45), rgba(234,179,8,0.38))',

  mount(container, { storage }) {
    ensureStylesheet();

    const savedPrefs = storage.getItem(NAMESPACE, 'prefs', {}) || {};
    const state = {
      activeTab: 'reading', // reading | encyclopedia | history
      phase: 'setup', // setup | shuffling | picking | result
      spreadId: savedPrefs.spreadId || 'daily',
      question: '',
      allowReversed: savedPrefs.allowReversed !== false,
      soundEnabled: savedPrefs.soundEnabled !== false,
      shuffledDeck: [],
      pickedIndices: [],
      drawnCards: [], // { card, reversed, flipped }
      selectedSlotIndex: null,
      savedCurrentDrawId: null,
      currentDrawId: null,
      encElement: '全部',
      encReversed: false,
      encSelectedCardId: null,
      expandedHistoryId: null,
      feedback: '',
    };

    const sound = createSoundEngine(state.soundEnabled);
    const timers = new Set();
    let disposed = false;

    const root = el('div', 'tarot-app');
    container.appendChild(root);

    function schedule(fn, delay) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!disposed) fn();
      }, delay);
      timers.add(id);
      return id;
    }

    function clearTimers() {
      for (const id of timers) window.clearTimeout(id);
      timers.clear();
    }

    function persistPrefs() {
      storage.setItem(NAMESPACE, 'prefs', {
        spreadId: state.spreadId,
        allowReversed: state.allowReversed,
        soundEnabled: state.soundEnabled,
      });
    }

    function getSpread() {
      return SPREADS.find((s) => s.id === state.spreadId) || SPREADS[0];
    }

    function getStats() {
      return storage.getItem(NAMESPACE, 'stats', {}) || {};
    }

    function recordDrawStats(drawnCards) {
      const stats = getStats();
      for (const item of drawnCards) {
        const key = String(item.card.id);
        stats[key] = (Number(stats[key]) || 0) + 1;
      }
      storage.setItem(NAMESPACE, 'stats', stats);
    }

    function getHistory() {
      const list = storage.getItem(NAMESPACE, 'history', []);
      return Array.isArray(list) ? list : [];
    }

    function setHistory(list) {
      storage.setItem(NAMESPACE, 'history', list.slice(0, MAX_HISTORY));
    }

    function startShuffle() {
      clearTimers();
      state.feedback = '';
      state.pickedIndices = [];
      state.drawnCards = [];
      state.selectedSlotIndex = null;
      state.savedCurrentDrawId = null;
      state.currentDrawId = `${Date.now()}-${secureRandomInt(999999)}`;
      state.shuffledDeck = shuffleDeck(state.allowReversed);
      state.phase = 'shuffling';
      sound.playShuffle();
      render();

      schedule(() => {
        state.phase = 'picking';
        render();
      }, 1250);
    }

    function finalizeSelection() {
      const spread = getSpread();
      state.drawnCards = state.pickedIndices.map((idx) => ({
        card: state.shuffledDeck[idx].card,
        reversed: state.shuffledDeck[idx].reversed,
        flipped: false,
      }));
      recordDrawStats(state.drawnCards);
      state.phase = 'result';
      state.selectedSlotIndex = null;
      state.feedback = `已抽出 ${spread.positions.length} 張牌，點擊牌面逐一翻開揭示訊息。`;
      render();
    }

    function pickCardAt(deckIndex) {
      const spread = getSpread();
      if (state.phase !== 'picking') return;
      if (state.pickedIndices.includes(deckIndex)) return;
      if (state.pickedIndices.length >= spread.positions.length) return;

      state.pickedIndices.push(deckIndex);
      sound.playPick();

      if (state.pickedIndices.length >= spread.positions.length) {
        render();
        schedule(() => finalizeSelection(), 420);
      } else {
        render();
      }
    }

    function autoPickRemaining() {
      const spread = getSpread();
      const needed = spread.positions.length - state.pickedIndices.length;
      if (needed <= 0) return;
      const available = [];
      for (let i = 0; i < state.shuffledDeck.length; i += 1) {
        if (!state.pickedIndices.includes(i)) available.push(i);
      }
      for (let k = 0; k < needed && available.length > 0; k += 1) {
        const pickPos = secureRandomInt(available.length);
        state.pickedIndices.push(available.splice(pickPos, 1)[0]);
      }
      sound.playPick();
      finalizeSelection();
    }

    function flipSlot(slotIndex) {
      const item = state.drawnCards[slotIndex];
      if (!item) return;
      if (!item.flipped) {
        item.flipped = true;
        sound.playFlip(item.reversed);
      }
      state.selectedSlotIndex = slotIndex;
      state.feedback = '';
      render();
    }

    function flipAllSlots() {
      let flippedAny = false;
      state.drawnCards.forEach((item, idx) => {
        if (!item.flipped) {
          item.flipped = true;
          flippedAny = true;
          if (state.selectedSlotIndex === null) state.selectedSlotIndex = idx;
        }
      });
      if (flippedAny) {
        const last = state.drawnCards[state.drawnCards.length - 1];
        sound.playFlip(last?.reversed);
      } else if (state.selectedSlotIndex === null && state.drawnCards.length > 0) {
        state.selectedSlotIndex = 0;
      }
      state.feedback = '';
      render();
    }

    function saveCurrentReading() {
      if (state.drawnCards.length === 0) return;
      if (state.savedCurrentDrawId === state.currentDrawId) {
        state.feedback = '這次占卜已經儲存過囉。';
        render();
        return;
      }
      const spread = getSpread();
      const record = {
        id: state.currentDrawId,
        createdAt: new Date().toISOString(),
        spreadId: spread.id,
        spreadName: spread.name,
        question: state.question.trim(),
        cards: state.drawnCards.map((d, idx) => ({
          position: spread.positions[idx] || `第 ${idx + 1} 張`,
          cardId: d.card.id,
          reversed: d.reversed,
        })),
      };
      const history = getHistory();
      history.unshift(record);
      setHistory(history);
      state.savedCurrentDrawId = state.currentDrawId;
      state.feedback = '已儲存至本機占卜紀錄！';
      render();
    }

    async function copyReadingSummary() {
      const spread = getSpread();
      const text = buildCopyText(spread, state.question, state.drawnCards);
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
          state.feedback = '已複製解牌摘要，可直接貼上分享！';
        } else {
          throw new Error('clipboard unavailable');
        }
      } catch {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
          state.feedback = '已複製解牌摘要，可直接貼上分享！';
        } catch {
          state.feedback = '此瀏覽器不支援自動複製，請手動選取內容。';
        }
      }
      render();
    }

    function renderTabs() {
      const bar = el('div', 'tarot-tabs');
      bar.setAttribute('role', 'tablist');
      const tabs = [
        { id: 'reading', label: '🔮 占卜' },
        { id: 'encyclopedia', label: '📖 牌義圖鑑' },
        { id: 'history', label: '📜 占卜紀錄' },
      ];
      for (const tab of tabs) {
        const btn = el(
          'button',
          `tarot-tab${state.activeTab === tab.id ? ' is-active' : ''}`,
          tab.label
        );
        btn.type = 'button';
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(state.activeTab === tab.id));
        btn.addEventListener('click', () => {
          state.activeTab = tab.id;
          state.feedback = '';
          render();
        });
        bar.append(btn);
      }
      return bar;
    }

    function renderSetup() {
      const panel = el('div', 'tarot-panel');
      panel.append(
        el('h3', 'tarot-heading', '選擇占卜牌陣'),
        el('p', 'tarot-subtext', '靜下心想著你的問題，接著選擇適合的牌陣並開始洗牌。')
      );

      const grid = el('div', 'tarot-spread-grid');
      for (const spread of SPREADS) {
        const btn = el(
          'button',
          `tarot-spread-card${state.spreadId === spread.id ? ' is-selected' : ''}`
        );
        btn.type = 'button';
        const top = el('div', 'tarot-spread-top');
        top.append(
          el('span', 'tarot-spread-name', `${spread.icon} ${spread.name}`),
          el('span', 'tarot-spread-count', `${spread.positions.length} 張`)
        );
        btn.append(top, el('span', 'tarot-spread-desc', spread.description));
        btn.addEventListener('click', () => {
          state.spreadId = spread.id;
          persistPrefs();
          render();
        });
        grid.append(btn);
      }
      panel.append(grid);

      const qLabel = el('h3', 'tarot-heading', '心中問題（選填）');
      const input = el('input', 'tarot-input');
      input.type = 'text';
      input.maxLength = 120;
      input.placeholder = '例如：近期工作或感情的走向是什麼？';
      input.value = state.question;
      input.addEventListener('input', () => {
        state.question = input.value;
      });
      panel.append(qLabel, input);

      const chipRow = el('div', 'tarot-chip-row');
      for (const q of SAMPLE_QUESTIONS) {
        const chip = el(
          'button',
          `tarot-chip${state.question === q ? ' is-active' : ''}`,
          q
        );
        chip.type = 'button';
        chip.addEventListener('click', () => {
          state.question = q;
          input.value = q;
          render();
        });
        chipRow.append(chip);
      }
      panel.append(chipRow);

      const toggles = el('div', 'tarot-toggles');
      const revLabel = el('label', 'tarot-toggle');
      const revCheck = document.createElement('input');
      revCheck.type = 'checkbox';
      revCheck.checked = state.allowReversed;
      revCheck.addEventListener('change', () => {
        state.allowReversed = revCheck.checked;
        persistPrefs();
      });
      revLabel.append(revCheck, document.createTextNode('包含逆位解讀'));

      const sndLabel = el('label', 'tarot-toggle');
      const sndCheck = document.createElement('input');
      sndCheck.type = 'checkbox';
      sndCheck.checked = state.soundEnabled;
      sndCheck.addEventListener('change', () => {
        state.soundEnabled = sndCheck.checked;
        sound.setEnabled(state.soundEnabled);
        persistPrefs();
      });
      sndLabel.append(sndCheck, document.createTextNode('開啟音效'));
      toggles.append(revLabel, sndLabel);
      panel.append(toggles);

      const actions = el('div', 'tarot-actions');
      const startBtn = el('button', 'tarot-btn tarot-btn-primary', '✨ 開始洗牌');
      startBtn.type = 'button';
      startBtn.addEventListener('click', startShuffle);
      actions.append(startBtn);
      panel.append(actions);

      return panel;
    }

    function renderShuffling() {
      const spread = getSpread();
      const panel = el('div', 'tarot-panel');
      panel.append(el('h3', 'tarot-heading', '正在為你洗牌…'));
      if (state.question.trim()) {
        panel.append(el('p', 'tarot-subtext', `專注提問：${state.question.trim()}`));
      } else {
        panel.append(el('p', 'tarot-subtext', `牌陣：${spread.name}（${spread.positions.length} 張）`));
      }

      const stage = el('div', 'tarot-shuffle-stage');
      for (let i = 0; i < 5; i += 1) {
        const cardWrap = el('div', 'tarot-shuffle-card');
        cardWrap.innerHTML = renderCardBackSVG();
        stage.append(cardWrap);
      }
      panel.append(stage);
      panel.append(el('p', 'tarot-subtext', '深呼吸一次，讓直覺帶領你的手。'));
      return panel;
    }

    function renderPicking() {
      const spread = getSpread();
      const total = spread.positions.length;
      const pickedCount = state.pickedIndices.length;
      const panel = el('div', 'tarot-panel');

      const prompt =
        pickedCount < total
          ? `請憑直覺抽出第 ${pickedCount + 1} / ${total} 張牌：${spread.positions[pickedCount]}`
          : '抽牌完成，正在展開牌陣…';
      panel.append(el('h3', 'tarot-heading', prompt));
      if (state.question.trim()) {
        panel.append(el('p', 'tarot-subtext', `提問：${state.question.trim()}`));
      }

      const strip = el('div', 'tarot-deck-strip');
      state.shuffledDeck.forEach((_, idx) => {
        const pickOrder = state.pickedIndices.indexOf(idx);
        const isPicked = pickOrder !== -1;
        const btn = el('button', `tarot-deck-card${isPicked ? ' is-picked' : ''}`);
        btn.type = 'button';
        btn.setAttribute('aria-label', `第 ${idx + 1} 張蓋牌`);
        btn.innerHTML = renderCardBackSVG();
        if (isPicked) {
          btn.append(el('span', 'tarot-deck-order', String(pickOrder + 1)));
        }
        btn.addEventListener('click', () => pickCardAt(idx));
        strip.append(btn);
      });
      panel.append(strip);

      // Selected slots preview
      const slots = el('div', 'tarot-spread-slots');
      spread.positions.forEach((posName, idx) => {
        const slot = el('div', 'tarot-slot');
        const filled = idx < state.pickedIndices.length;
        const box = el('div', 'tarot-slot-placeholder', filled ? `已選 #${idx + 1}` : '待抽取');
        if (filled) {
          box.textContent = '';
          box.style.borderStyle = 'solid';
          box.style.padding = '0';
          box.style.overflow = 'hidden';
          box.innerHTML = renderCardBackSVG();
        }
        slot.append(box, el('span', 'tarot-slot-label', posName));
        slots.append(slot);
      });
      panel.append(slots);

      const actions = el('div', 'tarot-actions');
      const autoBtn = el('button', 'tarot-btn tarot-btn-primary', '✨ 隨機抽完');
      autoBtn.type = 'button';
      autoBtn.disabled = pickedCount >= total;
      autoBtn.addEventListener('click', autoPickRemaining);

      const reshuffleBtn = el('button', 'tarot-btn', '重新洗牌');
      reshuffleBtn.type = 'button';
      reshuffleBtn.addEventListener('click', startShuffle);

      const cancelBtn = el('button', 'tarot-btn', '返回設定');
      cancelBtn.type = 'button';
      cancelBtn.addEventListener('click', () => {
        state.phase = 'setup';
        render();
      });

      actions.append(autoBtn, reshuffleBtn, cancelBtn);
      panel.append(actions);

      return panel;
    }

    function renderResult() {
      const spread = getSpread();
      const allFlipped =
        state.drawnCards.length > 0 && state.drawnCards.every((c) => c.flipped);
      const wrap = el('div', 'tarot-panel');

      const head = el('h3', 'tarot-heading', `${spread.icon} ${spread.name}・占卜結果`);
      wrap.append(head);
      if (state.question.trim()) {
        wrap.append(el('p', 'tarot-subtext', `提問：${state.question.trim()}`));
      }

      const slots = el('div', 'tarot-spread-slots');
      state.drawnCards.forEach((item, idx) => {
        const slot = el('div', 'tarot-slot');
        slot.append(el('span', 'tarot-slot-label', spread.positions[idx] || `位置 ${idx + 1}`));

        const stage = el(
          'button',
          `tarot-card-stage${item.flipped ? ' is-flipped' : ''}${
            state.selectedSlotIndex === idx ? ' is-selected' : ''
          }`
        );
        stage.type = 'button';
        stage.setAttribute(
          'aria-label',
          item.flipped
            ? `${spread.positions[idx]}：${item.card.zh}${item.reversed ? ' 逆位' : ' 正位'}`
            : `翻開 ${spread.positions[idx]}`
        );

        const inner = el('div', 'tarot-card-inner');
        const back = el('div', 'tarot-card-face tarot-card-back');
        back.innerHTML = renderCardBackSVG();
        const front = el('div', 'tarot-card-face tarot-card-front');
        front.innerHTML = renderCardFrontSVG(item.card, { reversed: item.reversed });
        inner.append(back, front);
        stage.append(inner);
        attachFoilPointer(stage);
        stage.addEventListener('click', () => flipSlot(idx));

        slot.append(stage);
        slot.append(
          el(
            'span',
            'tarot-slot-hint',
            item.flipped
              ? `${item.card.zh}・${item.reversed ? '逆位' : '正位'}`
              : '點擊翻開'
          )
        );
        slots.append(slot);
      });
      wrap.append(slots);

      const actionBar = el('div', 'tarot-actions');
      if (!allFlipped) {
        const revealBtn = el('button', 'tarot-btn tarot-btn-primary', '一次全部翻開');
        revealBtn.type = 'button';
        revealBtn.addEventListener('click', flipAllSlots);
        actionBar.append(revealBtn);
      }

      const saveBtn = el('button', 'tarot-btn', '💾 儲存紀錄');
      saveBtn.type = 'button';
      saveBtn.disabled = !allFlipped;
      saveBtn.addEventListener('click', saveCurrentReading);

      const copyBtn = el('button', 'tarot-btn', '📋 複製解牌摘要');
      copyBtn.type = 'button';
      copyBtn.disabled = !allFlipped;
      copyBtn.addEventListener('click', copyReadingSummary);

      const resetBtn = el('button', 'tarot-btn', '🔄 重新占卜');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', () => {
        state.phase = 'setup';
        state.feedback = '';
        render();
      });

      actionBar.append(saveBtn, copyBtn, resetBtn);
      wrap.append(actionBar);

      if (state.feedback) {
        wrap.append(el('p', 'tarot-feedback', state.feedback));
      }

      // Active card detail
      if (state.selectedSlotIndex !== null) {
        const selected = state.drawnCards[state.selectedSlotIndex];
        if (selected && selected.flipped) {
          wrap.append(
            renderDetailPanel(
              selected,
              spread.positions[state.selectedSlotIndex] || ''
            )
          );
        }
      }

      // Synthesized overview once all cards are revealed
      if (allFlipped) {
        const syn = synthesizeReading(state.drawnCards, spread, state.question);
        const synBox = el('div', 'tarot-summary-box');
        synBox.append(
          el('h3', '', `綜合解牌總覽｜${syn.headline}`),
          el('p', '', syn.summary)
        );
        if (syn.elementNote) {
          synBox.append(el('p', '', `能量觀察：${syn.elementNote}`));
        }
        if (syn.actionTip) {
          synBox.append(el('p', '', `核心建議：${syn.actionTip}`));
        }
        wrap.append(synBox);
      }

      return wrap;
    }

    function renderEncyclopedia() {
      const panel = el('div', 'tarot-panel');
      const stats = getStats();
      const totalDrawn = Object.values(stats).reduce((sum, n) => sum + (Number(n) || 0), 0);

      panel.append(
        el('h3', 'tarot-heading', '22 張大阿爾克那圖鑑'),
        el(
          'p',
          'tarot-subtext',
          `已蒐集觀覽全部 22 張原創燙金牌面（累計抽牌 ${totalDrawn} 次）。點擊任意牌面即可閱讀完整正逆位牌義。`
        )
      );

      const controls = el('div', 'tarot-enc-controls');
      const elRow = el('div', 'tarot-chip-row');
      for (const elem of ['全部', '火', '水', '風', '土']) {
        const chip = el(
          'button',
          `tarot-chip${state.encElement === elem ? ' is-active' : ''}`,
          elem
        );
        chip.type = 'button';
        chip.addEventListener('click', () => {
          state.encElement = elem;
          render();
        });
        elRow.append(chip);
      }

      const revToggle = el('label', 'tarot-toggle');
      const revCheck = document.createElement('input');
      revCheck.type = 'checkbox';
      revCheck.checked = state.encReversed;
      revCheck.addEventListener('change', () => {
        state.encReversed = revCheck.checked;
        render();
      });
      revToggle.append(revCheck, document.createTextNode('預覽逆位'));
      controls.append(elRow, revToggle);
      panel.append(controls);

      const list =
        state.encElement === '全部'
          ? MAJOR_ARCANA
          : MAJOR_ARCANA.filter((c) => c.element === state.encElement);

      const grid = el('div', 'tarot-enc-grid');
      for (const card of list) {
        const item = el('button', 'tarot-enc-item');
        item.type = 'button';
        const art = document.createElement('div');
        art.innerHTML = renderCardFrontSVG(card, { reversed: state.encReversed });
        const count = Number(stats[String(card.id)]) || 0;
        const meta = el(
          'span',
          'tarot-enc-meta',
          `${card.element}元素 · 已抽 ${count} 次`
        );
        item.append(art, meta);
        item.addEventListener('click', () => {
          state.encSelectedCardId = card.id;
          render();
        });
        grid.append(item);
      }
      panel.append(grid);

      if (state.encSelectedCardId !== null) {
        const card = MAJOR_ARCANA.find((c) => c.id === state.encSelectedCardId);
        if (card) {
          const backdrop = el('div', 'tarot-modal-backdrop');
          backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) {
              state.encSelectedCardId = null;
              render();
            }
          });

          const modal = el('div', 'tarot-modal');
          const topBar = el('div', 'tarot-detail-head');
          topBar.append(
            el('h3', 'tarot-heading', `${card.numeral} ${card.zh}（${card.en}）`)
          );
          const closeBtn = el('button', 'tarot-btn', '關閉');
          closeBtn.type = 'button';
          closeBtn.addEventListener('click', () => {
            state.encSelectedCardId = null;
            render();
          });
          topBar.append(closeBtn);
          modal.append(topBar);

          const layout = el('div', 'tarot-modal-layout');
          const artWrap = el('div', 'tarot-modal-art');
          artWrap.innerHTML = renderCardFrontSVG(card, { reversed: state.encReversed });

          const infoWrap = el('div', '');
          infoWrap.style.display = 'flex';
          infoWrap.style.flexDirection = 'column';
          infoWrap.style.gap = '12px';
          infoWrap.append(
            renderDetailPanel({ card, reversed: false }, '正位牌義'),
            renderDetailPanel({ card, reversed: true }, '逆位牌義')
          );

          layout.append(artWrap, infoWrap);
          modal.append(layout);
          backdrop.append(modal);
          panel.append(backdrop);
        }
      }

      return panel;
    }

    function renderHistory() {
      const panel = el('div', 'tarot-panel');
      const history = getHistory();

      const head = el('div', 'tarot-detail-head');
      head.append(el('h3', 'tarot-heading', `本機占卜紀錄（${history.length} 筆）`));
      if (history.length > 0) {
        const clearBtn = el('button', 'tarot-btn tarot-btn-danger', '清空紀錄');
        clearBtn.type = 'button';
        clearBtn.addEventListener('click', () => {
          if (window.confirm('確定要清空所有已儲存的占卜紀錄嗎？')) {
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
          el('p', 'tarot-subtext', '目前還沒有儲存的占卜紀錄。完成一次占卜後點擊「儲存紀錄」，即可在此回顧。')
        );
        return panel;
      }

      const list = el('div', 'tarot-history-list');
      for (const rec of history) {
        const item = el('div', 'tarot-history-item');
        const row = el('div', 'tarot-history-head');
        row.append(
          el('span', 'tarot-spread-count', rec.spreadName),
          el('span', 'tarot-history-time', formatDate(rec.createdAt))
        );
        item.append(row);
        item.append(el('p', 'tarot-history-q', rec.question || '（無特定提問）'));

        const chips = el('div', 'tarot-chip-row');
        for (const c of rec.cards || []) {
          const cardObj = MAJOR_ARCANA.find((m) => m.id === c.cardId);
          if (!cardObj) continue;
          chips.append(
            el(
              'span',
              `tarot-badge${c.reversed ? ' is-reversed' : ''}`,
              `${cardObj.zh}・${c.reversed ? '逆' : '正'}`
            )
          );
        }
        item.append(chips);

        const actions = el('div', 'tarot-actions');
        const isExpanded = state.expandedHistoryId === rec.id;
        const toggleBtn = el('button', 'tarot-btn', isExpanded ? '收合詳情' : '展開詳情');
        toggleBtn.type = 'button';
        toggleBtn.addEventListener('click', () => {
          state.expandedHistoryId = isExpanded ? null : rec.id;
          render();
        });

        const delBtn = el('button', 'tarot-btn tarot-btn-danger', '刪除');
        delBtn.type = 'button';
        delBtn.addEventListener('click', () => {
          const next = getHistory().filter((h) => h.id !== rec.id);
          setHistory(next);
          if (state.expandedHistoryId === rec.id) state.expandedHistoryId = null;
          render();
        });

        actions.append(toggleBtn, delBtn);
        item.append(actions);

        if (isExpanded) {
          for (const c of rec.cards || []) {
            const cardObj = MAJOR_ARCANA.find((m) => m.id === c.cardId);
            if (!cardObj) continue;
            item.append(
              renderDetailPanel({ card: cardObj, reversed: Boolean(c.reversed) }, c.position)
            );
          }
        }

        list.append(item);
      }

      panel.append(list);
      return panel;
    }

    function render() {
      if (disposed) return;
      root.textContent = '';
      root.append(renderTabs());

      if (state.activeTab === 'encyclopedia') {
        root.append(renderEncyclopedia());
        return;
      }
      if (state.activeTab === 'history') {
        root.append(renderHistory());
        return;
      }

      if (state.phase === 'setup') {
        root.append(renderSetup());
      } else if (state.phase === 'shuffling') {
        root.append(renderShuffling());
      } else if (state.phase === 'picking') {
        root.append(renderPicking());
      } else {
        root.append(renderResult());
      }
    }

    render();

    return () => {
      disposed = true;
      clearTimers();
    };
  },
};
