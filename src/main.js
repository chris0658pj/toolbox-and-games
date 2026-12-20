import { initPWA } from './core/pwa.js';
import * as storage from './core/storage.js';
import { APP_REGISTRY } from './registry.js';

const statusPill = document.getElementById('status-pill');
const statusText = document.getElementById('status-text');
const hubView = document.getElementById('hub-view');
const activeView = document.getElementById('active-view');
const activeTitle = document.getElementById('active-title');
const appGrid = document.getElementById('app-grid');
const appMount = document.getElementById('app-mount');
const backBtn = document.getElementById('back-btn');
const filterTabs = Array.from(document.querySelectorAll('.filter-tab'));
const updateToast = document.getElementById('update-toast');
const updateReloadBtn = document.getElementById('update-reload-btn');
const backupBtn = document.getElementById('backup-btn');
const backupDialog = document.getElementById('backup-dialog');
const dialogCloseBtn = document.getElementById('dialog-close-btn');
const exportBtn = document.getElementById('export-btn');
const importInput = document.getElementById('import-input');
const backupFeedback = document.getElementById('backup-feedback');

let currentFilter = 'all';
let currentUnmount = null;
let latestSwLabel = '檢查中…';

const pwa = initPWA({
  onStatusChange({ state, label }) {
    statusPill.dataset.state = state;
    statusText.textContent = label;
    latestSwLabel = label;
    const diagSw = document.getElementById('diag-sw');
    if (diagSw) diagSw.textContent = label;
  },
  onUpdateAvailable() {
    updateToast.hidden = false;
  },
});

updateReloadBtn.addEventListener('click', () => {
  updateToast.hidden = true;
  pwa.applyUpdate();
});

function createDiagItem(label, value, valueId) {
  const item = document.createElement('div');
  item.className = 'diag-item';
  const lbl = document.createElement('span');
  lbl.className = 'diag-label';
  lbl.textContent = label;
  const val = document.createElement('span');
  val.className = 'diag-value';
  if (valueId) val.id = valueId;
  val.textContent = value;
  item.append(lbl, val);
  return item;
}

function renderEmptyState() {
  const wrapper = document.createElement('div');
  wrapper.className = 'empty-state';

  const badge = document.createElement('span');
  badge.className = 'empty-badge';
  badge.textContent = 'PWA 離線框架已就緒';

  const heading = document.createElement('h2');
  heading.textContent = '準備好放入你的第一個小工具或遊戲';

  const desc = document.createElement('p');
  desc.textContent =
    currentFilter === 'all'
      ? '這個專案已經設定好 iPhone / iPad 主畫面圖示、離線快取（Service Worker）、本機備份與 GitHub Pages 部署流程。只要在 src/registry.js 加入模組，卡片就會自動出現在這裡。'
      : `目前「${currentFilter === 'tool' ? '小工具' : '小遊戲'}」分類還沒有已安裝的項目。`;

  const diag = document.createElement('div');
  diag.className = 'diag-grid';
  diag.append(
    createDiagItem('離線快取狀態', latestSwLabel, 'diag-sw'),
    createDiagItem(
      '本機儲存（localStorage）',
      storage.isStorageAvailable()
        ? `可用（已存 ${storage.countKeys()} 筆）`
        : '不可用'
    ),
    createDiagItem(
      '已註冊模組',
      `${APP_REGISTRY.length} 個項目`
    )
  );

  wrapper.append(badge, heading, desc, diag);
  return wrapper;
}

function renderGrid() {
  appGrid.textContent = '';
  const items =
    currentFilter === 'all'
      ? APP_REGISTRY
      : APP_REGISTRY.filter((item) => item.category === currentFilter);

  if (items.length === 0) {
    appGrid.append(renderEmptyState());
    return;
  }

  for (const item of items) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'app-card';
    card.addEventListener('click', () => {
      location.hash = `#app/${encodeURIComponent(item.id)}`;
    });

    const icon = document.createElement('span');
    icon.className = 'app-card-icon';
    icon.textContent = item.icon || '📦';
    if (item.accent) icon.style.background = item.accent;

    const title = document.createElement('h3');
    title.className = 'app-card-title';
    title.textContent = item.title;

    const subtitle = document.createElement('p');
    subtitle.className = 'app-card-subtitle';
    subtitle.textContent = item.subtitle;

    card.append(icon, title, subtitle);
    appGrid.append(card);
  }
}

function unmountActive() {
  if (typeof currentUnmount === 'function') {
    try {
      currentUnmount();
    } catch {
      // ignore cleanup errors
    }
    currentUnmount = null;
  }
  appMount.textContent = '';
}

function syncRoute() {
  const hash = location.hash || '';
  if (hash.startsWith('#app/')) {
    const id = decodeURIComponent(hash.slice(5));
    const entry = APP_REGISTRY.find((item) => item.id === id);
    if (entry && typeof entry.mount === 'function') {
      unmountActive();
      hubView.hidden = true;
      activeView.hidden = false;
      activeTitle.textContent = entry.title;
      const cleanup = entry.mount(appMount, { storage });
      if (typeof cleanup === 'function') {
        currentUnmount = cleanup;
      }
      return;
    }
  }

  unmountActive();
  activeView.hidden = true;
  hubView.hidden = false;
  renderGrid();
}

for (const tab of filterTabs) {
  tab.addEventListener('click', () => {
    currentFilter = tab.dataset.filter;
    for (const btn of filterTabs) {
      const active = btn === tab;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    }
    renderGrid();
  });
}

backBtn.addEventListener('click', () => {
  location.hash = '';
});

window.addEventListener('hashchange', syncRoute);

backupBtn.addEventListener('click', () => {
  backupFeedback.textContent = '';
  backupFeedback.dataset.error = 'false';
  if (typeof backupDialog.showModal === 'function') {
    backupDialog.showModal();
  }
});

dialogCloseBtn.addEventListener('click', () => {
  backupDialog.close();
});

backupDialog.addEventListener('click', (event) => {
  if (event.target === backupDialog) backupDialog.close();
});

exportBtn.addEventListener('click', () => {
  try {
    const payload = storage.exportAll();
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `toolbox-and-games-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    backupFeedback.dataset.error = 'false';
    backupFeedback.textContent = '已匯出備份檔。';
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
    const count = storage.importAll(text);
    backupFeedback.dataset.error = 'false';
    backupFeedback.textContent = `已成功還原 ${count} 筆本機資料。`;
    renderGrid();
  } catch (err) {
    backupFeedback.dataset.error = 'true';
    backupFeedback.textContent = `還原失敗：${err.message}`;
  } finally {
    importInput.value = '';
  }
});

syncRoute();
