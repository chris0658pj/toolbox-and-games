import {
  BASE_SPECIES,
  COLLOQUIAL_ALIASES,
  QUICK_PICKS,
  TEMPLATE_OPTIONS,
  findSpeciesIdByZh,
  normalizeText,
} from './birds-data.js';
import {
  createThumbnailDataUrl,
  generateSampleBirdImage,
  renderBirdCard,
} from './canvas.js';
import { emptyExif, formatExifLine, parseJpegExif } from './exif.js';
import { initPWA } from './pwa.js';
import { dbClear, dbDelete, dbGetAll, dbPut, isMemoryOnly, openAtlasDB } from './storage.js';

const PAGE_BATCH_SIZE = 60;

const ICONS = {
  camera:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/></svg>',
  book:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
  settings:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  upload:
    '<svg class="icon-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>',
  search:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>',
  download:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  importIcon:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  share:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
  sliders:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
  chevronDown:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
  chevronUp:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
  check:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  back:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
  star:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  trash:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
  bird:
    '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity="0.5"><path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="m20 7 2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/><path d="M7 18a6 6 0 0 0 3.84-10.61"/></svg>',
  external:
    '<svg class="icon-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>',
};

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

const state = {
  activeTab: 'studio',
  selectedSpeciesId: null,
  species: BASE_SPECIES.slice(),
  photos: [],
  settings: {
    photographer_name: 'Photo by 爸爸',
    default_template: 'gallery_white',
  },
  pwaLabel: '純本機儲存',
  // Studio
  imageObj: null,
  studioSpeciesId: findSpeciesIdByZh('臺灣藍鵲'),
  template: 'gallery_white',
  photographerDraft: 'Photo by 爸爸',
  exif: emptyExif(),
  locationName: '',
  notes: '',
  showAdvanced: false,
  pickerQuery: '',
  pickerOpen: false,
  studioStatus: '',
  studioError: '',
  isBusy: false,
  // Atlas
  filterMode: 'all',
  onlyCollected: false,
  atlasSearch: '',
  visibleCount: PAGE_BATCH_SIZE,
  // Detail
  confirmDeleteId: null,
  // Settings & Transfer
  settingsSavedMsg: '',
  transferBusy: false,
  transferStatus: '',
  transferError: '',
  pendingImport: null, // { filename, exportedAt, totalPhotos, speciesCount, hasImages, payload }
};

function getSpeciesById(id) {
  return state.species.find((s) => s.id === id) || null;
}

function computeStats() {
  const bySpecies = new Map();
  for (const p of state.photos) {
    if (!bySpecies.has(p.species_id)) bySpecies.set(p.species_id, []);
    bySpecies.get(p.species_id).push(p);
  }
  const enriched = state.species.map((s) => {
    const list = (bySpecies.get(s.id) || []).slice().sort((a, b) => {
      if (b.is_cover !== a.is_cover) return b.is_cover - a.is_cover;
      return (b.created_at || '').localeCompare(a.created_at || '') || b.id - a.id;
    });
    const cover = list[0] || null;
    let latestDate = '';
    for (const p of list) {
      if (p.shot_date && p.shot_date > latestDate) latestDate = p.shot_date;
    }
    return {
      ...s,
      photo_count: list.length,
      cover_thumb: cover ? cover.thumb_data_url || cover.card_data_url : '',
      latest_shot_date: latestDate,
    };
  });
  enriched.sort((a, b) => {
    const ac = a.photo_count > 0 ? 0 : 1;
    const bc = b.photo_count > 0 ? 0 : 1;
    if (ac !== bc) return ac - bc;
    if (b.is_endemic !== a.is_endemic) return b.is_endemic - a.is_endemic;
    return a.id - b.id;
  });

  const collected = enriched.filter((s) => s.photo_count > 0).length;
  const endemicTotal = enriched.filter((s) => s.is_endemic === 1).length;
  const endemicCollected = enriched.filter((s) => s.is_endemic === 1 && s.photo_count > 0).length;

  return {
    enriched,
    summary: {
      total_species: enriched.length,
      collected_species: collected,
      endemic_total: endemicTotal,
      endemic_collected: endemicCollected,
      total_photos: state.photos.length,
    },
  };
}

function updateHeader() {
  const { summary } = computeStats();
  const d = document.getElementById('hdr-count-desktop');
  const m = document.getElementById('hdr-count-mobile');
  const pwaEl = document.getElementById('pwa-status-desktop');
  if (d) d.textContent = String(summary.collected_species);
  if (m) m.textContent = String(summary.collected_species);
  if (pwaEl) pwaEl.textContent = state.pwaLabel;
}

function renderNavs() {
  const items = [
    { id: 'studio', label: '做圖卡', icon: ICONS.camera },
    { id: 'atlas', label: '我的圖鑑', icon: ICONS.book },
    { id: 'settings', label: '設定', icon: ICONS.settings },
  ];

  const dNav = document.getElementById('desktop-nav');
  dNav.innerHTML = items
    .map(
      (it) =>
        `<button type="button" data-nav="${it.id}" class="nav-btn ${
          state.activeTab === it.id ? 'active' : ''
        }">${it.icon}<span>${it.label}</span></button>`
    )
    .join('');

  const mNav = document.getElementById('mobile-nav');
  mNav.innerHTML = items
    .map(
      (it) =>
        `<button type="button" data-nav="${it.id}" class="mob-nav-btn ${
          state.activeTab === it.id ? 'active' : ''
        }">${it.icon}<span>${it.label}</span></button>`
    )
    .join('');

  document.querySelectorAll('[data-nav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-nav');
      state.activeTab = next;
      if (next !== 'atlas') {
        state.selectedSpeciesId = null;
        state.confirmDeleteId = null;
      }
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function drawLivePreview() {
  const canvas = document.getElementById('live-card-canvas');
  if (!canvas || !state.imageObj) return;
  const sp = getSpeciesById(state.studioSpeciesId);
  renderBirdCard(canvas, state.imageObj, {
    template: state.template,
    birdZhName: sp ? sp.zh_name : '請選擇鳥種名稱',
    birdEnName: sp ? sp.en_name : '',
    birdScientificName: sp ? sp.scientific_name : '',
    isEndemic: sp ? sp.is_endemic === 1 : false,
    photographer_name: state.photographerDraft || state.settings.photographer_name,
    shot_date: state.exif.shot_date,
    location_name: state.locationName,
    camera_model: state.exif.camera_model,
    lens_model: state.exif.lens_model,
    focal_length: state.exif.focal_length,
    aperture: state.exif.aperture,
    shutter_speed: state.exif.shutter_speed,
    iso: state.exif.iso,
  });
}

function loadSampleBird() {
  state.studioError = '';
  state.studioStatus = '';
  const dataUrl = generateSampleBirdImage();
  const img = new Image();
  img.onload = () => {
    state.imageObj = img;
    state.studioSpeciesId = findSpeciesIdByZh('臺灣藍鵲', state.species);
    state.locationName = '大雪山林道 23K';
    state.exif = {
      camera_model: 'SONY ILCE-7RM5',
      lens_model: 'FE 200-600mm F5.6-6.3 G',
      focal_length: '600mm',
      aperture: 'f/6.3',
      shutter_speed: '1/2000s',
      iso: 'ISO 800',
      shot_date: todayISO(),
      latitude: 24.2412,
      longitude: 120.9964,
    };
    renderStudio();
  };
  img.src = dataUrl;
}

function handleImageFile(file) {
  if (!file) return;
  const lower = (file.name || '').toLowerCase();
  const isImg =
    (file.type && file.type.startsWith('image/')) || /\.(jpe?g|png|webp)$/i.test(lower);
  if (!isImg) {
    state.studioError = '請選擇 JPG、PNG 或 WebP 格式的照片檔案。';
    renderStudio();
    return;
  }
  state.studioError = '';
  state.studioStatus = '';
  const reader = new FileReader();
  reader.onload = () => {
    const buf = reader.result;
    const isJpeg = /\.(jpe?g)$/i.test(lower) || file.type === 'image/jpeg';
    state.exif = isJpeg ? parseJpegExif(buf) : emptyExif();
    const blob = new Blob([buf], { type: file.type || 'image/jpeg' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      state.imageObj = img;
      renderStudio();
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      state.studioError = '無法讀取這張圖片，請換一張 JPG / PNG / WebP 檔案。';
      renderStudio();
    };
    img.src = url;
  };
  reader.readAsArrayBuffer(file);
}

async function createCustomSpecies(rawName) {
  const trimmed = String(rawName || '').trim();
  if (!trimmed) return;
  const norm = normalizeText(trimmed);
  const exists = state.species.find((s) => normalizeText(s.zh_name) === norm);
  if (exists) {
    state.studioSpeciesId = exists.id;
    state.pickerQuery = '';
    state.pickerOpen = false;
    renderStudio();
    return;
  }
  const maxId = state.species.reduce((m, s) => Math.max(m, s.id), 703);
  const created = {
    id: maxId + 1,
    zh_name: trimmed,
    en_name: '',
    scientific_name: '',
    family_zh: '自訂鳥種',
    status_tag: '留鳥',
    is_endemic: 0,
  };
  await dbPut('custom_species', created);
  state.species.push(created);
  state.studioSpeciesId = created.id;
  state.pickerQuery = '';
  state.pickerOpen = false;
  renderStudio();
}

function saveCardAndAction(mode) {
  state.studioError = '';
  state.studioStatus = '';
  const canvas = document.getElementById('live-card-canvas');
  if (!state.imageObj || !canvas) {
    state.studioError = '請先選擇照片（或按「載入範例鳥照」立即試玩）！';
    renderStudio();
    return;
  }
  const sp = getSpeciesById(state.studioSpeciesId);
  if (!sp) {
    state.studioError = '請先選擇這是哪一種鳥。';
    renderStudio();
    return;
  }

  state.isBusy = true;
  renderStudio();
  drawLivePreview();

  window.setTimeout(async () => {
    try {
      const c = document.getElementById('live-card-canvas');
      if (!c) return;
      const cardDataUrl = c.toDataURL('image/jpeg', 0.9);
      const thumbDataUrl = createThumbnailDataUrl(c);
      const existingCount = state.photos.filter((p) => p.species_id === sp.id).length;
      const isFirstCapture = existingCount === 0;

      const record = {
        species_id: sp.id,
        card_data_url: cardDataUrl,
        thumb_data_url: thumbDataUrl,
        is_cover: isFirstCapture ? 1 : 0,
        shot_date: state.exif.shot_date || todayISO(),
        location_name: state.locationName.trim(),
        latitude: state.exif.latitude,
        longitude: state.exif.longitude,
        camera_model: state.exif.camera_model,
        lens_model: state.exif.lens_model,
        focal_length: state.exif.focal_length,
        aperture: state.exif.aperture,
        shutter_speed: state.exif.shutter_speed,
        iso: state.exif.iso,
        template_used: state.template,
        notes: state.notes.trim(),
        created_at: new Date().toISOString(),
      };

      const newId = await dbPut('photos', record);
      record.id = newId || Date.now();
      state.photos.push(record);
      updateHeader();

      const { summary } = computeStats();
      let congrats = '';
      if (isFirstCapture) {
        if (sp.is_endemic === 1) {
          congrats = ` 🎉 恭喜解鎖台灣特有種（${summary.endemic_collected} / ${summary.endemic_total}）！`;
        } else if (sp.status_tag === '迷鳥') {
          congrats = ` 🌟 恭喜收錄難得一見的迷鳥（生涯第 ${summary.collected_species} 種）！`;
        } else {
          congrats = ` 🎉 恭喜解鎖生涯第 ${summary.collected_species} 種！`;
        }
      }

      c.toBlob(
        async (blob) => {
          const safeName = sp.zh_name.replace(/[\\/:*?"<>|]/g, '_');
          const filename = `爸爸的野鳥圖鑑_${safeName}_${record.shot_date}.jpg`;

          if (mode === 'share' && blob && navigator.share && navigator.canShare) {
            const shareFile = new File([blob], filename, { type: 'image/jpeg' });
            if (navigator.canShare({ files: [shareFile] })) {
              try {
                await navigator.share({
                  files: [shareFile],
                  title: `${sp.zh_name}｜爸爸的野鳥圖鑑`,
                  text: `${sp.zh_name}${record.location_name ? `（${record.location_name}）` : ''}`,
                });
                state.studioStatus = `已分享並將「${sp.zh_name}」收入我的圖鑑！${congrats}`;
                state.isBusy = false;
                renderStudio();
                return;
              } catch {
                state.studioStatus = `已將「${sp.zh_name}」收入圖鑑！${congrats}`;
                state.isBusy = false;
                renderStudio();
                return;
              }
            }
          }

          if (blob) triggerDownload(blob, filename);
          state.studioStatus =
            mode === 'share'
              ? `已下載「${sp.zh_name}」圖卡（可直接傳 LINE）並收入圖鑑！${congrats}`
              : `已下載「${sp.zh_name}」圖卡，並成功收錄到我的圖鑑！${congrats}`;
          state.isBusy = false;
          renderStudio();
        },
        'image/jpeg',
        0.92
      );
    } catch {
      state.studioError = '寫入本機圖鑑時發生錯誤，請再試一次。';
      state.isBusy = false;
      renderStudio();
    }
  }, 30);
}

function fieldInput(id, label, value, placeholder, type = 'text') {
  return `<label class="field">
    <span class="field-label">${esc(label)}</span>
    <input id="${id}" type="${type}" value="${esc(value)}" placeholder="${esc(placeholder)}" class="input" />
  </label>`;
}

function bindLiveField(id, setter) {
  const input = document.getElementById(id);
  if (!input) return;
  input.addEventListener('input', (e) => {
    setter(e.target.value);
    drawLivePreview();
  });
}

function renderStudioPickerResults() {
  const container = document.getElementById('bird-picker-results');
  if (!container) return;

  const qNorm = normalizeText(state.pickerQuery);
  if (!state.pickerOpen && qNorm.length === 0) {
    container.innerHTML = '';
    return;
  }

  const filtered = qNorm
    ? state.species
        .filter((b) => {
          const aliases = (COLLOQUIAL_ALIASES[b.zh_name] || []).map(normalizeText);
          return (
            normalizeText(b.zh_name).includes(qNorm) ||
            b.en_name.toLowerCase().includes(qNorm) ||
            b.scientific_name.toLowerCase().includes(qNorm) ||
            normalizeText(b.family_zh).includes(qNorm) ||
            aliases.some((a) => a.includes(qNorm))
          );
        })
        .slice(0, 28)
    : state.species.slice(0, 20);

  const hasExact =
    !qNorm || state.species.some((b) => normalizeText(b.zh_name) === qNorm);

  container.innerHTML = `<div class="picker-dropdown">
    <div class="picker-list">
      ${
        filtered.length > 0
          ? filtered
              .map((b) => {
                const active = state.studioSpeciesId === b.id;
                return `<button type="button" data-pick-sp="${b.id}" class="picker-item ${
                  active ? 'active' : ''
                }">
                  <div style="min-width:0">
                    <div class="badge-row">
                      <strong>${esc(b.zh_name)}</strong>
                      ${
                        b.is_endemic === 1
                          ? '<span class="badge-endemic">台灣特有種</span>'
                          : ''
                      }
                    </div>
                    <div class="muted" style="font-size:0.8rem">${esc(
                      [b.family_zh, b.en_name, b.status_tag].filter(Boolean).join(' · ')
                    )}</div>
                  </div>
                  ${active ? ICONS.check : ''}
                </button>`;
              })
              .join('')
          : `<div style="padding:14px" class="muted">找不到「${esc(
              state.pickerQuery.trim()
            )}」的預設鳥種。</div>`
      }
    </div>
    ${
      qNorm.length > 0 && !hasExact
        ? `<div style="padding:10px;border-top:2px solid var(--border);background:var(--surface-soft)">
            <button type="button" id="btn-create-custom-sp" class="btn btn-primary" style="width:100%">＋ 一鍵新增自訂鳥種「${esc(
              state.pickerQuery.trim()
            )}」</button>
          </div>`
        : ''
    }
  </div>`;

  container.querySelectorAll('[data-pick-sp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studioSpeciesId = Number(btn.getAttribute('data-pick-sp'));
      state.pickerQuery = '';
      state.pickerOpen = false;
      renderStudio();
    });
  });

  document.getElementById('btn-create-custom-sp')?.addEventListener('click', () => {
    void createCustomSpecies(state.pickerQuery);
  });
}

function renderStudio() {
  const el = document.getElementById('view-studio');
  const sp = getSpeciesById(state.studioSpeciesId);
  const exifSummary = formatExifLine(state.exif);
  const hasExif = Boolean(
    state.exif.camera_model || state.exif.lens_model || exifSummary || state.exif.shot_date
  );

  const quickHtml = QUICK_PICKS.map((name) => {
    const item = state.species.find((s) => s.zh_name === name);
    if (!item) return '';
    return `<button type="button" data-pick-sp="${item.id}" class="chip ${
      state.studioSpeciesId === item.id ? 'active' : ''
    }">${esc(item.zh_name)}</button>`;
  }).join('');

  const templateHtml = TEMPLATE_OPTIONS.map(
    (opt) =>
      `<button type="button" data-tpl="${opt.id}" class="tpl-btn ${
        state.template === opt.id ? 'active' : ''
      }">
        <div class="tpl-title">${esc(opt.label)}</div>
        <div class="tpl-sub">${esc(opt.subtitle)}</div>
      </button>`
  ).join('');

  el.innerHTML = `
    <section class="card">
      <div class="section-head">
        <h2 class="section-title serif">選一張鳥照，一鍵做圖卡</h2>
        <div class="row-wrap">
          <button type="button" id="btn-load-sample" class="btn btn-sm">載入範例鳥照</button>
          ${
            state.imageObj
              ? '<button type="button" id="btn-choose-file" class="btn btn-outline-forest btn-sm">換一張照片</button>'
              : ''
          }
        </div>
      </div>
      <input id="file-input" type="file" accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" class="hidden" />
      ${
        !state.imageObj
          ? `<button type="button" id="dropzone-btn" class="dropzone">
              <div class="dropzone-icon">${ICONS.upload}</div>
              <div class="dropzone-title">點這裡選取鳥類照片</div>
              <div class="dropzone-sub">支援手機相簿與電腦照片（JPG / PNG / WebP），也可直接拖曳進來</div>
            </button>`
          : `<div class="canvas-stage">
              <canvas id="live-card-canvas" aria-label="野鳥圖卡預覽"></canvas>
            </div>
            ${
              hasExif
                ? `<div class="exif-strip">
                    <span class="row-wrap" style="gap:6px;font-weight:700;color:var(--forest)">${ICONS.camera}拍攝資訊：</span>
                    ${state.exif.camera_model ? `<span>${esc(state.exif.camera_model)}</span>` : ''}
                    ${state.exif.lens_model ? `<span>${esc(state.exif.lens_model)}</span>` : ''}
                    ${exifSummary ? `<strong>${esc(exifSummary)}</strong>` : ''}
                    ${state.exif.shot_date ? `<span>${esc(state.exif.shot_date)}</span>` : ''}
                  </div>`
                : ''
            }`
      }
    </section>

    <section class="card">
      <div class="section-head" style="margin-bottom:10px">
        <h3 class="step-title" style="margin:0">1. 這是哪一種鳥？（必填・收錄台灣 703 種）</h3>
        ${sp ? `<span class="badge-soft">已選：${esc(sp.zh_name)}</span>` : ''}
      </div>
      ${
        sp
          ? `<div class="selected-bird-box">
              <div style="min-width:0">
                <div class="badge-row">
                  <strong class="serif" style="font-size:1.18rem">${esc(sp.zh_name)}</strong>
                  ${
                    sp.is_endemic === 1
                      ? '<span class="badge-endemic">台灣特有種</span>'
                      : ''
                  }
                  <span class="badge-soft">${esc(sp.family_zh || sp.status_tag)}</span>
                </div>
                ${
                  sp.en_name || sp.scientific_name
                    ? `<div class="muted" style="font-size:0.84rem;margin-top:2px">${esc(
                        [sp.en_name, sp.scientific_name].filter(Boolean).join(' · ')
                      )}</div>`
                    : ''
                }
              </div>
              <button type="button" id="btn-toggle-picker" class="btn btn-outline-forest btn-sm">${
                state.pickerOpen ? '收合選單' : '換一隻鳥'
              }</button>
            </div>`
          : ''
      }
      <div class="input-wrap" style="margin-bottom:12px">
        <span class="input-icon">${ICONS.search}</span>
        <input id="bird-search" type="text" value="${esc(
          state.pickerQuery
        )}" placeholder="輸入鳥名搜尋（支援臺／台容錯、俗名如帝雉、綠繡眼）..." class="input input-search" />
      </div>
      <div style="margin-bottom:4px">
        <div class="muted" style="font-size:0.84rem;margin-bottom:6px;font-weight:700">常見快選：</div>
        <div class="chip-group">${quickHtml}</div>
      </div>
      <div id="bird-picker-results"></div>
    </section>

    <section class="card">
      <h3 class="step-title">2. 挑選圖卡版型</h3>
      <div class="grid-3">${templateHtml}</div>
    </section>

    <section class="card collapse-card">
      <button type="button" id="btn-toggle-adv" aria-expanded="${
        state.showAdvanced
      }" class="collapse-trigger">
        <span class="row-wrap" style="gap:8px">${
          ICONS.sliders
        }微調參數（選填：署名、拍攝地點、日期、EXIF、筆記）</span>
        ${state.showAdvanced ? ICONS.chevronUp : ICONS.chevronDown}
      </button>
      ${
        state.showAdvanced
          ? `<div class="collapse-body grid-2">
              ${fieldInput('adv-sign', '攝影署名', state.photographerDraft, 'Photo by 爸爸')}
              ${fieldInput(
                'adv-loc',
                '拍攝地點',
                state.locationName,
                '例如：大雪山林道、植物園、七股'
              )}
              ${fieldInput('adv-date', '拍攝日期', state.exif.shot_date, '', 'date')}
              ${fieldInput('adv-cam', '相機機身', state.exif.camera_model, '例如：SONY ILCE-7RM5')}
              ${fieldInput('adv-lens', '鏡頭型號', state.exif.lens_model, '例如：FE 200-600mm G')}
              <div class="grid-2" style="grid-template-columns:1fr 1fr">
                ${fieldInput('adv-focal', '焦段', state.exif.focal_length, '600mm')}
                ${fieldInput('adv-ap', '光圈', state.exif.aperture, 'f/6.3')}
              </div>
              <div class="grid-2" style="grid-template-columns:1fr 1fr">
                ${fieldInput('adv-shut', '快門', state.exif.shutter_speed, '1/2000s')}
                ${fieldInput('adv-iso', 'ISO', state.exif.iso, 'ISO 800')}
              </div>
              <label class="field span-2">
                <span class="field-label">賞鳥筆記／備註</span>
                <textarea id="adv-notes" class="textarea" placeholder="記錄一下今天的天氣或鳥兒的有趣動作...">${esc(
                  state.notes
                )}</textarea>
              </label>
            </div>`
          : ''
      }
    </section>

    ${
      state.studioError
        ? `<div role="alert" class="alert alert-error">${esc(state.studioError)}</div>`
        : ''
    }
    ${
      state.studioStatus
        ? `<div role="status" class="alert alert-success">
            <span class="row-wrap" style="gap:8px">${ICONS.check}<span>${esc(
              state.studioStatus
            )}</span></span>
            <button type="button" id="btn-goto-atlas" class="btn btn-primary btn-sm">前往我的圖鑑</button>
          </div>`
        : ''
    }

    <div class="grid-2">
      <button type="button" id="btn-save-download" ${
        state.isBusy ? 'disabled' : ''
      } class="btn btn-primary btn-lg">
        ${ICONS.download}<span>${state.isBusy ? '正在製作與存檔...' : '下載並收入圖鑑'}</span>
      </button>
      <button type="button" id="btn-save-share" ${
        state.isBusy ? 'disabled' : ''
      } class="btn btn-outline-forest btn-lg">
        ${ICONS.share}<span>直接分享（LINE）</span>
      </button>
    </div>
  `;

  const fileInput = document.getElementById('file-input');
  if (fileInput) {
    fileInput.addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) handleImageFile(f);
      e.target.value = '';
    });
  }

  const dz = document.getElementById('dropzone-btn');
  if (dz) {
    dz.addEventListener('click', () => fileInput.click());
    dz.addEventListener('dragover', (e) => {
      e.preventDefault();
      dz.classList.add('dragging');
    });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragging'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('dragging');
      const f = e.dataTransfer?.files?.[0];
      if (f) handleImageFile(f);
    });
  }

  document.getElementById('btn-choose-file')?.addEventListener('click', () => fileInput.click());
  document.getElementById('btn-load-sample')?.addEventListener('click', loadSampleBird);
  document.getElementById('btn-toggle-picker')?.addEventListener('click', () => {
    state.pickerOpen = !state.pickerOpen;
    renderStudio();
  });

  const birdSearch = document.getElementById('bird-search');
  if (birdSearch) {
    let composing = false;
    const syncBirdSearch = () => {
      state.pickerQuery = birdSearch.value;
      state.pickerOpen = true;
      renderStudioPickerResults();
    };
    birdSearch.addEventListener('focus', () => {
      if (!state.pickerOpen) {
        state.pickerOpen = true;
        renderStudioPickerResults();
      }
    });
    birdSearch.addEventListener('compositionstart', () => {
      composing = true;
    });
    birdSearch.addEventListener('compositionend', () => {
      composing = false;
      syncBirdSearch();
    });
    birdSearch.addEventListener('input', (e) => {
      if (composing || e.isComposing) return;
      syncBirdSearch();
    });
  }

  el.querySelectorAll('[data-pick-sp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.studioSpeciesId = Number(btn.getAttribute('data-pick-sp'));
      state.pickerQuery = '';
      state.pickerOpen = false;
      renderStudio();
    });
  });

  renderStudioPickerResults();

  el.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.template = btn.getAttribute('data-tpl');
      renderStudio();
    });
  });

  document.getElementById('btn-toggle-adv')?.addEventListener('click', () => {
    state.showAdvanced = !state.showAdvanced;
    renderStudio();
  });

  bindLiveField('adv-sign', (v) => {
    state.photographerDraft = v;
  });
  bindLiveField('adv-loc', (v) => {
    state.locationName = v;
  });
  bindLiveField('adv-date', (v) => {
    state.exif.shot_date = v;
  });
  bindLiveField('adv-cam', (v) => {
    state.exif.camera_model = v;
  });
  bindLiveField('adv-lens', (v) => {
    state.exif.lens_model = v;
  });
  bindLiveField('adv-focal', (v) => {
    state.exif.focal_length = v;
  });
  bindLiveField('adv-ap', (v) => {
    state.exif.aperture = v;
  });
  bindLiveField('adv-shut', (v) => {
    state.exif.shutter_speed = v;
  });
  bindLiveField('adv-iso', (v) => {
    state.exif.iso = v;
  });
  bindLiveField('adv-notes', (v) => {
    state.notes = v;
  });

  document
    .getElementById('btn-save-download')
    ?.addEventListener('click', () => saveCardAndAction('download'));
  document
    .getElementById('btn-save-share')
    ?.addEventListener('click', () => saveCardAndAction('share'));
  document.getElementById('btn-goto-atlas')?.addEventListener('click', () => {
    state.activeTab = 'atlas';
    state.selectedSpeciesId = null;
    renderAll();
  });

  if (state.imageObj) {
    drawLivePreview();
  }
}

function renderAtlasResults() {
  const countEl = document.getElementById('atlas-result-count');
  const container = document.getElementById('atlas-results');
  if (!container) return;

  const { enriched } = computeStats();
  const qNorm = normalizeText(state.atlasSearch);
  const filtered = enriched.filter((item) => {
    if (state.onlyCollected && item.photo_count === 0) return false;
    if (state.filterMode === 'endemic' && item.is_endemic !== 1) return false;
    if (state.filterMode === 'resident' && item.status_tag !== '留鳥') return false;
    if (
      state.filterMode === 'migratory' &&
      !item.status_tag.includes('候鳥') &&
      !item.status_tag.includes('過境')
    ) {
      return false;
    }
    if (
      state.filterMode === 'other' &&
      (item.is_endemic === 1 ||
        item.status_tag === '留鳥' ||
        item.status_tag.includes('候鳥') ||
        item.status_tag.includes('過境'))
    ) {
      return false;
    }
    if (qNorm) {
      const aliases = (COLLOQUIAL_ALIASES[item.zh_name] || []).map(normalizeText);
      return (
        normalizeText(item.zh_name).includes(qNorm) ||
        item.en_name.toLowerCase().includes(qNorm) ||
        normalizeText(item.family_zh).includes(qNorm) ||
        item.scientific_name.toLowerCase().includes(qNorm) ||
        aliases.some((a) => a.includes(qNorm))
      );
    }
    return true;
  });

  const visible = filtered.slice(0, state.visibleCount);
  const remaining = Math.max(0, filtered.length - visible.length);

  if (countEl) {
    countEl.innerHTML = `目前符合：共 <strong style="color:var(--forest)">${filtered.length}</strong> 種${
      remaining > 0 ? `（先顯示前 ${visible.length} 種）` : ''
    }`;
  }

  container.innerHTML =
    filtered.length === 0
      ? `<div class="card" style="text-align:center;padding:36px 18px;border-style:dashed">
          <p style="margin:0 0 6px;font-weight:700;font-size:1.1rem">目前沒有符合條件的鳥種</p>
          <p class="muted" style="margin:0;font-size:0.94rem">試著切換篩選分類，或點「做圖卡」收錄第一張野鳥照片！</p>
        </div>`
      : `<div class="species-grid">
          ${visible
            .map(
              (sp) =>
                `<button type="button" data-open-sp="${sp.id}" class="species-card ${
                  sp.photo_count > 0 ? 'collected' : ''
                }">
                  <div class="species-thumb">
                    ${
                      sp.cover_thumb
                        ? `<img src="${sp.cover_thumb}" alt="${esc(sp.zh_name)}" loading="lazy" />`
                        : `<div class="thumb-placeholder">${ICONS.bird}<span>尚未拍到</span></div>`
                    }
                    ${
                      sp.is_endemic === 1
                        ? '<span class="badge-endemic thumb-tag-tl">台灣特有種</span>'
                        : ''
                    }
                    ${
                      sp.photo_count > 0
                        ? `<span class="thumb-tag-br">${sp.photo_count} 張</span>`
                        : ''
                    }
                  </div>
                  <div class="species-body">
                    <h3 class="species-name serif">${esc(sp.zh_name)}</h3>
                    <p class="species-sub">${esc(
                      [sp.family_zh, sp.en_name].filter(Boolean).join(' · ')
                    )}</p>
                    <div class="species-meta">
                      <span>${esc(sp.status_tag)}</span>
                      ${
                        sp.latest_shot_date
                          ? `<span>最近：${esc(sp.latest_shot_date)}</span>`
                          : ''
                      }
                    </div>
                  </div>
                </button>`
            )
            .join('')}
        </div>
        ${
          remaining > 0
            ? `<div class="center-action">
                <button type="button" id="btn-load-more" class="btn btn-outline-forest btn-lg">
                  ${ICONS.chevronDown}<span>顯示更多鳥種（還有 ${remaining} 種）</span>
                </button>
              </div>`
            : ''
        }`;

  document.getElementById('btn-load-more')?.addEventListener('click', () => {
    state.visibleCount += PAGE_BATCH_SIZE;
    renderAtlasResults();
  });

  container.querySelectorAll('[data-open-sp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedSpeciesId = Number(btn.getAttribute('data-open-sp'));
      state.confirmDeleteId = null;
      renderAll();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function renderAtlas() {
  const el = document.getElementById('view-atlas');
  const { summary } = computeStats();
  const pct =
    summary.endemic_total > 0
      ? Math.min(100, Math.round((summary.endemic_collected / summary.endemic_total) * 100))
      : 0;

  const filters = [
    { id: 'all', label: '全部' },
    { id: 'endemic', label: '台灣特有種' },
    { id: 'resident', label: '留鳥' },
    { id: 'migratory', label: '候鳥／過境鳥' },
    { id: 'other', label: '迷鳥／其他' },
  ];

  el.innerHTML = `
    <section class="dashboard">
      <h2 class="dashboard-title serif">爸爸的野鳥收集成績單</h2>
      <div class="grid-3">
        <div class="stat-box">
          <div class="stat-label">已收集鳥種</div>
          <div class="stat-value">${summary.collected_species}<span class="stat-unit">/ ${
            summary.total_species
          } 種</span></div>
        </div>
        <div class="stat-box">
          <div class="stat-label">台灣特有種進度</div>
          <div class="stat-value">${summary.endemic_collected}<span class="stat-unit">/ ${
            summary.endemic_total
          }</span></div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
        </div>
        <div class="stat-box">
          <div class="stat-label">總收藏圖卡張數</div>
          <div class="stat-value">${summary.total_photos}<span class="stat-unit">張</span></div>
        </div>
      </div>
    </section>

    <section class="card stack" style="gap:14px">
      <div class="chip-group">
        ${filters
          .map(
            (f) =>
              `<button type="button" data-filter="${f.id}" class="chip ${
                state.filterMode === f.id ? 'active' : ''
              }">${f.label}</button>`
          )
          .join('')}
        <button type="button" id="btn-only-collected" class="chip ${
          state.onlyCollected ? 'active' : ''
        }" style="margin-left:auto">${
          state.onlyCollected ? '✓ 只看已拍到' : '只看已拍到'
        }</button>
      </div>
      <div class="input-wrap">
        <span class="input-icon">${ICONS.search}</span>
        <input id="atlas-search" type="text" value="${esc(
          state.atlasSearch
        )}" placeholder="在圖鑑中搜尋鳥名、俗名、科別..." class="input input-search" />
      </div>
      <div id="atlas-result-count" class="muted" style="font-size:0.88rem"></div>
    </section>

    <div id="atlas-results" class="stack"></div>
  `;

  el.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.filterMode = btn.getAttribute('data-filter');
      state.visibleCount = PAGE_BATCH_SIZE;
      renderAtlas();
    });
  });

  document.getElementById('btn-only-collected')?.addEventListener('click', () => {
    state.onlyCollected = !state.onlyCollected;
    state.visibleCount = PAGE_BATCH_SIZE;
    renderAtlas();
  });

  const search = document.getElementById('atlas-search');
  if (search) {
    let composing = false;
    const syncAtlasSearch = () => {
      state.atlasSearch = search.value;
      state.visibleCount = PAGE_BATCH_SIZE;
      renderAtlasResults();
    };
    search.addEventListener('compositionstart', () => {
      composing = true;
    });
    search.addEventListener('compositionend', () => {
      composing = false;
      syncAtlasSearch();
    });
    search.addEventListener('input', (e) => {
      if (composing || e.isComposing) return;
      syncAtlasSearch();
    });
  }

  renderAtlasResults();
}

function renderDetail() {
  const el = document.getElementById('view-detail');
  const sp = getSpeciesById(state.selectedSpeciesId);
  if (!sp) {
    state.selectedSpeciesId = null;
    renderAll();
    return;
  }

  const list = state.photos
    .filter((p) => p.species_id === sp.id)
    .sort((a, b) => {
      if (b.is_cover !== a.is_cover) return b.is_cover - a.is_cover;
      return (b.created_at || '').localeCompare(a.created_at || '') || b.id - a.id;
    });

  const refQuery = encodeURIComponent(sp.scientific_name || sp.zh_name);
  const inatUrl = `https://taiwan.inaturalist.org/search?q=${refQuery}`;

  el.innerHTML = `
    <div class="row-between">
      <button type="button" id="btn-detail-back" class="btn btn-outline-forest">${
        ICONS.back
      }<span>返回我的圖鑑</span></button>
      <button type="button" id="btn-detail-add" class="btn btn-primary">＋ 新增這隻鳥的圖卡</button>
    </div>

    <section class="card">
      <div class="badge-row" style="margin-bottom:6px">
        <h2 class="serif" style="margin:0;font-size:1.55rem">${esc(sp.zh_name)}</h2>
        ${sp.is_endemic === 1 ? '<span class="badge-endemic">台灣特有種</span>' : ''}
        <span class="badge-soft">${esc(sp.status_tag)}</span>
      </div>
      <p class="muted" style="margin:0 0 10px;font-size:0.92rem">${esc(
        [sp.family_zh, sp.en_name, sp.scientific_name].filter(Boolean).join(' · ')
      )}</p>
      <div class="row-between">
        <strong style="color:var(--forest)">已收錄 ${list.length} 張拍攝紀錄</strong>
        <a href="${inatUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-sm">
          ${ICONS.external}<span>查參考照（iNaturalist）</span>
        </a>
      </div>
    </section>

    ${
      list.length === 0
        ? `<div class="card" style="text-align:center;padding:36px 18px;border-style:dashed">
            <p style="margin:0 0 6px;font-weight:700;font-size:1.12rem">尚未收錄「${esc(
              sp.zh_name
            )}」的照片</p>
            <p class="muted" style="margin:0 0 16px;font-size:0.94rem">下次拍到牠時，點按鈕就能直接做圖卡並點亮這格圖鑑！</p>
            <button type="button" id="btn-detail-add-empty" class="btn btn-primary btn-lg">馬上製作圖卡</button>
          </div>`
        : list
            .map((p) => {
              const exifText = formatExifLine(p);
              const isConfirm = state.confirmDeleteId === p.id;
              return `<article class="photo-article">
                <div class="photo-article-media">
                  <img src="${p.card_data_url}" alt="${esc(sp.zh_name)}" />
                </div>
                <div class="photo-article-body">
                  <div class="row-wrap" style="font-size:0.94rem">
                    ${
                      p.is_cover === 1
                        ? `<span class="badge-endemic">${ICONS.star}圖鑑封面</span>`
                        : ''
                    }
                    ${p.shot_date ? `<span>📅 ${esc(p.shot_date)}</span>` : ''}
                    ${p.location_name ? `<span>📍 ${esc(p.location_name)}</span>` : ''}
                  </div>
                  ${
                    p.camera_model || p.lens_model || exifText
                      ? `<div class="exif-strip" style="margin-top:0">
                          ${ICONS.camera}
                          ${p.camera_model ? `<span>${esc(p.camera_model)}</span>` : ''}
                          ${p.lens_model ? `<span>${esc(p.lens_model)}</span>` : ''}
                          ${exifText ? `<strong>${esc(exifText)}</strong>` : ''}
                        </div>`
                      : ''
                  }
                  ${
                    p.notes
                      ? `<p style="margin:0;padding:10px 14px;border-radius:12px;background:var(--bg);border:1px solid var(--border)">筆記：${esc(
                          p.notes
                        )}</p>`
                      : ''
                  }
                  <div class="row-wrap">
                    ${
                      p.is_cover !== 1
                        ? `<button type="button" data-set-cover="${p.id}" class="btn btn-outline-forest btn-sm">${ICONS.star}設為封面</button>`
                        : ''
                    }
                    <a href="${p.card_data_url}" download="${esc(
                      `${sp.zh_name}_${p.shot_date || p.id}.jpg`
                    )}" class="btn btn-primary btn-sm">${ICONS.download}下載圖卡</a>
                    ${
                      !isConfirm
                        ? `<button type="button" data-ask-del="${p.id}" class="btn btn-danger-outline btn-sm" style="margin-left:auto">${ICONS.trash}刪除紀錄</button>`
                        : `<div class="confirm-box">
                            <strong style="color:var(--danger)">確定要永久刪除這張照片與圖卡嗎？</strong>
                            <div class="row-wrap">
                              <button type="button" id="btn-cancel-del" class="btn btn-sm">取消</button>
                              <button type="button" data-confirm-del="${p.id}" class="btn btn-danger btn-sm">確定刪除</button>
                            </div>
                          </div>`
                    }
                  </div>
                </div>
              </article>`;
            })
            .join('')
    }
  `;

  document.getElementById('btn-detail-back')?.addEventListener('click', () => {
    state.selectedSpeciesId = null;
    state.confirmDeleteId = null;
    renderAll();
  });

  const goStudio = () => {
    state.studioSpeciesId = sp.id;
    state.selectedSpeciesId = null;
    state.activeTab = 'studio';
    renderAll();
  };
  document.getElementById('btn-detail-add')?.addEventListener('click', goStudio);
  document.getElementById('btn-detail-add-empty')?.addEventListener('click', goStudio);

  el.querySelectorAll('[data-set-cover]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pid = Number(btn.getAttribute('data-set-cover'));
      const tasks = state.photos
        .filter((p) => p.species_id === sp.id)
        .map((p) => {
          p.is_cover = p.id === pid ? 1 : 0;
          return dbPut('photos', p);
        });
      await Promise.all(tasks);
      renderDetail();
    });
  });

  el.querySelectorAll('[data-ask-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.confirmDeleteId = Number(btn.getAttribute('data-ask-del'));
      renderDetail();
    });
  });

  document.getElementById('btn-cancel-del')?.addEventListener('click', () => {
    state.confirmDeleteId = null;
    renderDetail();
  });

  el.querySelectorAll('[data-confirm-del]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const pid = Number(btn.getAttribute('data-confirm-del'));
      const target = state.photos.find((p) => p.id === pid);
      await dbDelete('photos', pid);
      state.photos = state.photos.filter((p) => p.id !== pid);
      state.confirmDeleteId = null;
      if (target && target.is_cover === 1) {
        const rest = state.photos
          .filter((p) => p.species_id === sp.id)
          .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '') || b.id - a.id);
        if (rest[0]) {
          rest[0].is_cover = 1;
          await dbPut('photos', rest[0]);
        }
      }
      updateHeader();
      renderDetail();
    });
  });
}

function formatBytes(bytes) {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function estimateAtlasBackupBytes() {
  let bytes = 4096;
  for (const p of state.photos) {
    bytes += (p.card_data_url ? p.card_data_url.length : 0) + (p.thumb_data_url ? p.thumb_data_url.length : 0) + 512;
  }
  return bytes;
}

function buildFullBackupPayload() {
  const speciesById = new Map(state.species.map((s) => [s.id, s]));
  const baseIds = new Set(BASE_SPECIES.map((s) => s.id));
  const customSpecies = state.species.filter((s) => !baseIds.has(s.id));

  return {
    app: 'dad-bird-atlas',
    format: 'dad-bird-atlas-full-backup',
    version: 2,
    checklist: 'TWBF-2026-0820',
    exported_at: new Date().toISOString(),
    settings: { ...state.settings },
    custom_species: customSpecies,
    photos: state.photos.map((p) => {
      const sp = speciesById.get(p.species_id);
      return {
        species_id: p.species_id,
        species_zh_name: sp ? sp.zh_name : '',
        species_scientific_name: sp ? sp.scientific_name : '',
        species_en_name: sp ? sp.en_name : '',
        species_family_zh: sp ? sp.family_zh : '',
        species_status_tag: sp ? sp.status_tag : '留鳥',
        species_is_endemic: sp ? sp.is_endemic : 0,
        card_data_url: p.card_data_url || '',
        thumb_data_url: p.thumb_data_url || '',
        is_cover: p.is_cover ? 1 : 0,
        shot_date: p.shot_date || '',
        location_name: p.location_name || '',
        latitude: p.latitude ?? null,
        longitude: p.longitude ?? null,
        camera_model: p.camera_model || '',
        lens_model: p.lens_model || '',
        focal_length: p.focal_length || '',
        aperture: p.aperture || '',
        shutter_speed: p.shutter_speed || '',
        iso: p.iso || '',
        template_used: p.template_used || 'gallery_white',
        notes: p.notes || '',
        created_at: p.created_at || new Date().toISOString(),
      };
    }),
  };
}

function photoFingerprint(speciesId, p) {
  const card = String(p.card_data_url || '');
  const head = card.slice(0, 64);
  const tail = card.slice(-64);
  return `${speciesId}|${p.created_at || ''}|${p.shot_date || ''}|${p.location_name || ''}|${card.length}|${head}|${tail}`;
}

async function exportFullAtlas(mode) {
  state.transferError = '';
  state.transferStatus = '';
  state.transferBusy = true;
  renderSettings();

  try {
    const payload = buildFullBackupPayload();
    const jsonText = JSON.stringify(payload);
    const blob = new Blob([jsonText], { type: 'application/json' });
    const filename = `爸爸的野鳥圖鑑_完整備份_${todayISO()}.json`;

    if (mode === 'share' && navigator.share && navigator.canShare) {
      const shareFile = new File([blob], filename, { type: 'application/json' });
      if (navigator.canShare({ files: [shareFile] })) {
        try {
          await navigator.share({
            files: [shareFile],
            title: '爸爸的野鳥圖鑑完整備份',
            text: `共 ${payload.photos.length} 張鳥類圖卡，可在手機或電腦的「設定 → 輸入圖鑑」還原。`,
          });
          state.transferStatus = `已開啟分享視窗傳送「${filename}」（共 ${payload.photos.length} 張圖卡，約 ${formatBytes(blob.size)}）！`;
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') {
            state.transferStatus = '已取消分享。您也可以點「下載完整圖鑑檔」直接存檔。';
            return;
          }
        }
      }
    }

    triggerDownload(blob, filename);
    state.transferStatus = `已輸出「${filename}」（含 ${payload.photos.length} 張圖卡，約 ${formatBytes(blob.size)}）！把這個檔案用 LINE、AirDrop 或隨身碟傳到另一台裝置，再按「輸入圖鑑」即可轉移。`;
  } catch {
    state.transferError = '輸出圖鑑失敗，請再試一次。';
  } finally {
    state.transferBusy = false;
    renderSettings();
  }
}

function inspectImportFile(file) {
  if (!file) return;
  state.transferError = '';
  state.transferStatus = '';
  state.pendingImport = null;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      if (!parsed || parsed.app !== 'dad-bird-atlas' || !Array.isArray(parsed.photos)) {
        state.transferError = '這不是「爸爸的野鳥圖鑑」的備份檔，請確認檔案有沒有選錯。';
        renderSettings();
        return;
      }

      const validPhotos = parsed.photos.filter((p) => p && typeof p.card_data_url === 'string' && p.card_data_url.startsWith('data:image/'));
      const totalListed = parsed.photos.length;
      if (totalListed > 0 && validPhotos.length === 0) {
        state.transferError = '這個檔案是舊版「純文字紀錄備份」，裡面沒有包含圖卡照片；請改用新版「輸出完整圖鑑」產生的檔案來轉移。';
        renderSettings();
        return;
      }

      const speciesKeys = new Set();
      for (const p of validPhotos) {
        speciesKeys.add(p.species_zh_name || p.species_scientific_name || String(p.species_id));
      }

      const exportedDate = parsed.exported_at
        ? new Date(parsed.exported_at).toLocaleString('zh-TW', { hour12: false })
        : '未知時間';

      state.pendingImport = {
        filename: file.name,
        exportedAt: exportedDate,
        totalPhotos: validPhotos.length,
        speciesCount: speciesKeys.size,
        photographerName: parsed.settings?.photographer_name || '',
        payload: parsed,
      };
      renderSettings();
    } catch {
      state.transferError = '無法讀取這個備份檔（檔案可能損毀或不是 JSON 格式）。';
      renderSettings();
    }
  };
  reader.onerror = () => {
    state.transferError = '讀取檔案失敗，請再試一次。';
    renderSettings();
  };
  reader.readAsText(file, 'utf-8');
}

async function applyPendingImport(mode) {
  if (!state.pendingImport) return;
  const { payload } = state.pendingImport;
  state.transferError = '';
  state.transferStatus = '';
  state.transferBusy = true;
  renderSettings();

  try {
    if (mode === 'replace') {
      await Promise.all([dbClear('photos'), dbClear('custom_species')]);
      state.photos = [];
      state.species = BASE_SPECIES.slice();
    }

    const oldSpeciesMap = new Map();
    if (Array.isArray(payload.species)) {
      for (const s of payload.species) {
        if (s && s.id != null) oldSpeciesMap.set(Number(s.id), s);
      }
    }
    if (Array.isArray(payload.custom_species)) {
      for (const cs of payload.custom_species) {
        if (cs && cs.id != null) oldSpeciesMap.set(Number(cs.id), cs);
      }
    }

    async function resolveTargetSpeciesId(photoRec) {
      const refSp = oldSpeciesMap.get(Number(photoRec.species_id));
      const zhName = String(photoRec.species_zh_name || refSp?.zh_name || '').trim();
      const sciName = String(photoRec.species_scientific_name || refSp?.scientific_name || '').trim();

      if (sciName) {
        const bySci = state.species.find(
          (s) => s.scientific_name && s.scientific_name.toLowerCase() === sciName.toLowerCase()
        );
        if (bySci) return bySci.id;
      }
      if (zhName) {
        const norm = normalizeText(zhName);
        const byZh = state.species.find((s) => normalizeText(s.zh_name) === norm);
        if (byZh) return byZh.id;
      }
      if (photoRec.species_id != null) {
        const byId = state.species.find((s) => s.id === Number(photoRec.species_id));
        if (byId && (!zhName || normalizeText(byId.zh_name) === normalizeText(zhName))) {
          return byId.id;
        }
      }

      const finalZh = zhName || `匯入鳥種 #${photoRec.species_id || Date.now()}`;
      const maxId = state.species.reduce((m, s) => Math.max(m, s.id), 703);
      const created = {
        id: maxId + 1,
        zh_name: finalZh,
        en_name: String(photoRec.species_en_name || refSp?.en_name || '').trim(),
        scientific_name: sciName,
        family_zh: String(photoRec.species_family_zh || refSp?.family_zh || '自訂鳥種').trim(),
        status_tag: String(photoRec.species_status_tag || refSp?.status_tag || '留鳥').trim(),
        is_endemic: photoRec.species_is_endemic ? 1 : 0,
      };
      await dbPut('custom_species', created);
      state.species.push(created);
      return created.id;
    }

    // Restore custom species declared in backup
    if (Array.isArray(payload.custom_species)) {
      for (const cs of payload.custom_species) {
        if (!cs || !cs.zh_name) continue;
        const norm = normalizeText(cs.zh_name);
        const exists = state.species.some((s) => normalizeText(s.zh_name) === norm);
        if (!exists) {
          const maxId = state.species.reduce((m, s) => Math.max(m, s.id), 703);
          const created = {
            id: maxId + 1,
            zh_name: String(cs.zh_name).trim(),
            en_name: String(cs.en_name || '').trim(),
            scientific_name: String(cs.scientific_name || '').trim(),
            family_zh: String(cs.family_zh || '自訂鳥種').trim(),
            status_tag: String(cs.status_tag || '留鳥').trim(),
            is_endemic: cs.is_endemic ? 1 : 0,
          };
          await dbPut('custom_species', created);
          state.species.push(created);
        }
      }
    }

    const existingFingerprints = new Set(
      state.photos.map((p) => photoFingerprint(p.species_id, p))
    );
    const hasCoverBySpecies = new Set(
      state.photos.filter((p) => p.is_cover === 1).map((p) => p.species_id)
    );

    let added = 0;
    let skipped = 0;
    const incomingPhotos = (payload.photos || []).filter(
      (p) => p && typeof p.card_data_url === 'string' && p.card_data_url.startsWith('data:image/')
    );

    for (const p of incomingPhotos) {
      const targetSpeciesId = await resolveTargetSpeciesId(p);
      const fp = photoFingerprint(targetSpeciesId, p);
      if (mode === 'merge' && existingFingerprints.has(fp)) {
        skipped += 1;
        continue;
      }

      const shouldCover = !hasCoverBySpecies.has(targetSpeciesId) ? 1 : 0;
      if (shouldCover === 1) hasCoverBySpecies.add(targetSpeciesId);

      const rec = {
        species_id: targetSpeciesId,
        card_data_url: p.card_data_url,
        thumb_data_url: p.thumb_data_url || p.card_data_url,
        is_cover: shouldCover,
        shot_date: String(p.shot_date || ''),
        location_name: String(p.location_name || ''),
        latitude: p.latitude ?? null,
        longitude: p.longitude ?? null,
        camera_model: String(p.camera_model || ''),
        lens_model: String(p.lens_model || ''),
        focal_length: String(p.focal_length || ''),
        aperture: String(p.aperture || ''),
        shutter_speed: String(p.shutter_speed || ''),
        iso: String(p.iso || ''),
        template_used: String(p.template_used || 'gallery_white'),
        notes: String(p.notes || ''),
        created_at: String(p.created_at || new Date().toISOString()),
      };

      const newId = await dbPut('photos', rec);
      rec.id = newId || Date.now() + added;
      state.photos.push(rec);
      existingFingerprints.add(fp);
      added += 1;
    }

    if (mode === 'replace' && payload.settings) {
      if (typeof payload.settings.photographer_name === 'string' && payload.settings.photographer_name.trim()) {
        state.settings.photographer_name = payload.settings.photographer_name.trim();
        state.photographerDraft = state.settings.photographer_name;
        await dbPut('settings', { key: 'photographer_name', value: state.settings.photographer_name });
      }
      if (
        typeof payload.settings.default_template === 'string' &&
        ['gallery_white', 'cinema_black', 'corner_watermark'].includes(payload.settings.default_template)
      ) {
        state.settings.default_template = payload.settings.default_template;
        state.template = state.settings.default_template;
        await dbPut('settings', { key: 'default_template', value: state.settings.default_template });
      }
    }

    state.pendingImport = null;
    updateHeader();
    const { summary } = computeStats();
    if (mode === 'replace') {
      state.transferStatus = `已完成還原！共匯入 ${added} 張圖卡，目前圖鑑收錄 ${summary.collected_species} 種台灣野鳥。`;
    } else {
      state.transferStatus = `合併完成！新增 ${added} 張圖卡${skipped > 0 ? `（自動略過 ${skipped} 張已存在的重複紀錄）` : ''}，目前圖鑑共收錄 ${summary.collected_species} 種野鳥。`;
    }
  } catch {
    state.transferError = '輸入圖鑑時發生錯誤（可能是裝置儲存空間不足），請再試一次。';
  } finally {
    state.transferBusy = false;
    renderSettings();
  }
}

function renderSettings() {
  const el = document.getElementById('view-settings');
  const { summary } = computeStats();
  const estBytes = estimateAtlasBackupBytes();

  el.innerHTML = `
    <section class="card stack" style="gap:16px">
      <div>
        <h2 class="section-title serif" style="margin-bottom:6px">手機 ⇄ 電腦 轉移圖鑑（免雲端帳號）</h2>
        <p class="muted" style="margin:0;font-size:0.92rem">
          會把<strong>全部已拍到的鳥類圖卡、縮圖、拍攝地點、EXIF 紀錄與署名</strong>打包成一個檔案；用 LINE 傳給自己、AirDrop 或 USB 傳到電腦／新手機，再點「輸入圖鑑」就能完整轉移！
        </p>
      </div>

      <div class="grid-3">
        <div style="padding:14px;border-radius:14px;background:var(--bg);border:1px solid var(--border)">
          <div class="muted" style="font-size:0.86rem">收錄台灣鳥種名錄</div>
          <div style="font-size:1.5rem;font-weight:700;margin-top:4px">${
            summary.total_species
          } 種</div>
        </div>
        <div style="padding:14px;border-radius:14px;background:var(--bg);border:1px solid var(--border)">
          <div class="muted" style="font-size:0.86rem">已拍到鳥種</div>
          <div style="font-size:1.5rem;font-weight:700;color:var(--forest);margin-top:4px">${
            summary.collected_species
          } 種</div>
        </div>
        <div style="padding:14px;border-radius:14px;background:var(--bg);border:1px solid var(--border)">
          <div class="muted" style="font-size:0.86rem">累計圖卡（預估大小）</div>
          <div style="font-size:1.5rem;font-weight:700;color:var(--forest);margin-top:4px">${
            summary.total_photos
          } 張 <span class="muted" style="font-size:0.82rem;font-weight:500">約 ${formatBytes(estBytes)}</span></div>
        </div>
      </div>

      <div class="grid-2">
        <button type="button" id="btn-export-full" ${state.transferBusy ? 'disabled' : ''} class="btn btn-primary btn-lg">
          ${ICONS.download}<span>${state.transferBusy ? '處理中...' : '輸出圖鑑（下載備份檔）'}</span>
        </button>
        <button type="button" id="btn-share-backup" ${state.transferBusy ? 'disabled' : ''} class="btn btn-outline-forest btn-lg">
          ${ICONS.share}<span>傳到 LINE / AirDrop 備份</span>
        </button>
      </div>

      <div style="border-top:2px dashed var(--border);padding-top:16px" class="stack">
        <input id="import-file-input" type="file" accept=".json,application/json" class="hidden" />
        <button type="button" id="btn-pick-import" ${state.transferBusy ? 'disabled' : ''} class="btn btn-outline-forest btn-lg" style="width:100%">
          ${ICONS.importIcon}<span>輸入圖鑑（從備份檔匯入／合併）</span>
        </button>

        ${
          state.pendingImport
            ? `<div style="border:2px solid var(--forest);background:var(--forest-soft);border-radius:16px;padding:16px" class="stack">
                <div>
                  <strong style="font-size:1.05rem;color:var(--forest)">已讀取備份檔：${esc(state.pendingImport.filename)}</strong>
                  <div style="font-size:0.92rem;margin-top:4px">
                    內含 <strong>${state.pendingImport.totalPhotos} 張圖卡</strong>（涵蓋 <strong>${state.pendingImport.speciesCount} 種野鳥</strong>）<br/>
                    備份時間：${esc(state.pendingImport.exportedAt)}${
                      state.pendingImport.photographerName
                        ? `・署名：${esc(state.pendingImport.photographerName)}`
                        : ''
                    }
                  </div>
                </div>
                <div class="grid-2">
                  <button type="button" id="btn-import-merge" ${state.transferBusy ? 'disabled' : ''} class="btn btn-primary btn-lg">
                    合併匯入（推薦・保留原有照片）
                  </button>
                  <button type="button" id="btn-import-replace" ${state.transferBusy ? 'disabled' : ''} class="btn btn-danger-outline btn-lg">
                    完整還原（覆蓋本機全部紀錄）
                  </button>
                </div>
                <div style="text-align:right">
                  <button type="button" id="btn-import-cancel" class="btn btn-sm">取消匯入</button>
                </div>
              </div>`
            : ''
        }

        ${
          state.transferError
            ? `<div role="alert" class="alert alert-error">${esc(state.transferError)}</div>`
            : ''
        }
        ${
          state.transferStatus
            ? `<div role="status" class="alert alert-success">
                <span>${esc(state.transferStatus)}</span>
                <button type="button" id="btn-transfer-goto-atlas" class="btn btn-primary btn-sm">前往我的圖鑑</button>
              </div>`
            : ''
        }
      </div>

      <div class="muted" style="font-size:0.84rem">
        名錄來源：中華民國野鳥學會《2026 臺灣鳥類名錄（0820 修正版）》・目前狀態：${esc(
          state.pwaLabel
        )}
      </div>
    </section>

    <form id="settings-form" class="card stack" style="gap:16px">
      <h2 class="section-title serif">個人設定與圖卡預設</h2>
      <label class="field">
        <span class="field-label">攝影署名（會印在每張圖卡上）</span>
        <input id="set-name" type="text" value="${esc(
          state.settings.photographer_name
        )}" placeholder="Photo by 爸爸" class="input" />
      </label>
      <div>
        <div class="field-label" style="margin-bottom:8px">預設圖卡版型</div>
        <div class="grid-3">
          ${TEMPLATE_OPTIONS.map(
            (opt) =>
              `<button type="button" data-def-tpl="${opt.id}" class="tpl-btn ${
                state.settings.default_template === opt.id ? 'active' : ''
              }">
                <div class="tpl-title">${esc(opt.label)}</div>
                <div class="tpl-sub">${esc(opt.subtitle)}</div>
              </button>`
          ).join('')}
        </div>
      </div>
      ${
        state.settingsSavedMsg
          ? `<div class="alert alert-success"><span>${esc(state.settingsSavedMsg)}</span></div>`
          : ''
      }
      <div>
        <button type="submit" class="btn btn-primary btn-lg">儲存設定</button>
      </div>
    </form>
  `;

  el.querySelectorAll('[data-def-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.settings.default_template = btn.getAttribute('data-def-tpl');
      state.settingsSavedMsg = '';
      renderSettings();
    });
  });

  document.getElementById('settings-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nameInput = document.getElementById('set-name');
    state.settings.photographer_name = (nameInput.value || '').trim() || 'Photo by 爸爸';
    state.photographerDraft = state.settings.photographer_name;
    state.template = state.settings.default_template;
    await Promise.all([
      dbPut('settings', { key: 'photographer_name', value: state.settings.photographer_name }),
      dbPut('settings', { key: 'default_template', value: state.settings.default_template }),
    ]);
    state.settingsSavedMsg = '設定已儲存！之後製作圖卡會自動套用。';
    renderSettings();
  });

  document.getElementById('btn-export-full')?.addEventListener('click', () => {
    void exportFullAtlas('download');
  });
  document.getElementById('btn-share-backup')?.addEventListener('click', () => {
    void exportFullAtlas('share');
  });

  const importInput = document.getElementById('import-file-input');
  document.getElementById('btn-pick-import')?.addEventListener('click', () => {
    importInput?.click();
  });
  importInput?.addEventListener('change', (e) => {
    const f = e.target.files?.[0];
    if (f) inspectImportFile(f);
    e.target.value = '';
  });

  document.getElementById('btn-import-merge')?.addEventListener('click', () => {
    void applyPendingImport('merge');
  });
  document.getElementById('btn-import-replace')?.addEventListener('click', () => {
    void applyPendingImport('replace');
  });
  document.getElementById('btn-import-cancel')?.addEventListener('click', () => {
    state.pendingImport = null;
    renderSettings();
  });
  document.getElementById('btn-transfer-goto-atlas')?.addEventListener('click', () => {
    state.activeTab = 'atlas';
    state.selectedSpeciesId = null;
    renderAll();
  });
}

function renderAll() {
  updateHeader();
  renderNavs();
  const vStudio = document.getElementById('view-studio');
  const vAtlas = document.getElementById('view-atlas');
  const vDetail = document.getElementById('view-detail');
  const vSettings = document.getElementById('view-settings');

  vStudio.classList.toggle('hidden', state.activeTab !== 'studio');
  vAtlas.classList.toggle(
    'hidden',
    !(state.activeTab === 'atlas' && state.selectedSpeciesId === null)
  );
  vDetail.classList.toggle(
    'hidden',
    !(state.activeTab === 'atlas' && state.selectedSpeciesId !== null)
  );
  vSettings.classList.toggle('hidden', state.activeTab !== 'settings');

  if (state.activeTab === 'studio') renderStudio();
  else if (state.activeTab === 'atlas' && state.selectedSpeciesId === null) renderAtlas();
  else if (state.activeTab === 'atlas' && state.selectedSpeciesId !== null) renderDetail();
  else if (state.activeTab === 'settings') renderSettings();
}

async function boot() {
  const pwa = initPWA({
    onStatusChange(status) {
      state.pwaLabel = status.label;
      updateHeader();
    },
    onUpdateAvailable() {
      const banner = document.getElementById('update-banner');
      if (banner) banner.classList.remove('hidden');
    },
  });

  document.getElementById('btn-apply-update')?.addEventListener('click', () => {
    pwa.applyUpdate();
  });

  await openAtlasDB();
  if (isMemoryOnly()) {
    document.getElementById('storage-warn')?.classList.remove('hidden');
  }

  const [photos, customs, settingsRows] = await Promise.all([
    dbGetAll('photos'),
    dbGetAll('custom_species'),
    dbGetAll('settings'),
  ]);

  state.photos = photos;
  for (const cs of customs) {
    const csNorm = normalizeText(cs.zh_name);
    if (!state.species.some((s) => s.id === cs.id || normalizeText(s.zh_name) === csNorm)) {
      state.species.push(cs);
    }
  }
  for (const row of settingsRows) {
    if (row.key === 'photographer_name' && row.value) {
      state.settings.photographer_name = row.value;
      state.photographerDraft = row.value;
    }
    if (row.key === 'default_template' && row.value) {
      state.settings.default_template = row.value;
      state.template = row.value;
    }
  }

  renderAll();
}

void boot();
