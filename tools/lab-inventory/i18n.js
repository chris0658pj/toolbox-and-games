export const SUPPORTED_LANGS = ['zh-TW', 'en'];
export const LANG_STORAGE_KEY = 'lab_inventory_lang_v1';

let memLang = 'zh-TW';

export function getSavedLang() {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
  } catch {
    // ignore storage restrictions
  }
  return memLang;
}

export function saveLang(lang) {
  const normalized = SUPPORTED_LANGS.includes(lang) ? lang : 'zh-TW';
  memLang = normalized;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, normalized);
  } catch {
    // ignore storage restrictions
  }
}

const MESSAGES = {
  'zh-TW': {
    appTitle: '實驗室庫存管家',
    subtitleFront: '前台・快速登記使用量',
    subtitleAdmin: '後台・品項與庫存管理',
    subtitleLogs: '紀錄・異動流水帳與匯出',
    pwaReady: '離線就緒',
    pwaOfflineReady: '離線模式',
    pwaOffline: '離線中',
    pwaChecking: '連線預覽',
    pwaPreview: '互動預覽',
    statusTitle: '離線狀態',
    logsBtn: '📋 流水帳',
    logsBtnAria: '查看異動流水帳',
    backupBtn: '備份',
    backupBtnAria: '備份與同步設定',
    langToggleLabel: 'EN',
    langToggleAria: '切換為英文介面',
    tabFront: '🧪 前台・使用',
    tabAdmin: '⚙️ 後台・管理',
    updateAvailable: '已有新版本可用',
    updateReload: '立即更新',
    undoBtn: '↩️ 復原',
    cancel: '取消',
    confirm: '確認',
    closeAria: '關閉',
    searchPlaceholder: '搜尋品項名稱、位置、貨號或備註...',
    clearSearchAria: '清除搜尋',
    lowFilterBtn: '待補 ({count})',
    zoneLabel: '溫層',
    catLabel: '分類',
    all: '全部',
    frontUserLabel: '使用人',
    frontNoUsers: '請先於後台新增使用人',
    adminActorsTitle: '人員名單（點名字切換目前操作人）',
    actorCount: '共 {count} 位',
    adminNoActors: '尚未新增人員，請於下方輸入新增。',
    removeActorAria: '移除 {name}',
    actorInputPlaceholder: '輸入人員名稱或簡稱（如：王小明）',
    addActorBtn: '＋新增',
    actorAddedToast: '已新增並切換操作人：{name}',
    actorRemovedToast: '已移除人員：{name}',
    statusEmpty: '缺貨',
    statusLow: '偏低',
    statusOk: '充足',
    minStockLabel: '警戒值 {min} {unit}',
    outOfStockBtn: '已缺貨',
    quickUseBtn: '− 領用 {step} {unit}',
    customBtn: '自訂量',
    usedUndoToast: '已領用 {name} −{delta} {unit}（剩 {left}）',
    usedShortToast: '已領用 {name} −{delta} {unit}',
    quickRestockNote: '後台快速補貨',
    restockedToast: '{name} 已補貨 +{delta} {unit}',
    adjustBtn: '補貨／盤點',
    editBtn: '編輯',
    deleteBtn: '刪除',
    quickStepMeta: '快速扣量：{step} {unit}',
    updatedMeta: '更新：{time}',
    emptyInventory: '目前還沒有任何庫存品項。',
    addFirstItem: '＋ 新增第一個品項',
    emptyFiltered: '沒有符合目前篩選條件的品項。',
    resetFilter: '重設篩選',
    sampleBannerText: '目前顯示的是範例品項，方便先試用前台扣量與後台警示。',
    clearSampleBtn: '清空範例資料',
    addItemBtn: '＋ 新增品項',
    copyRestockBtn: '📋 複製待補貨 ({count})',
    copyRestockOk: '已複製待補貨清單，可直接貼到群組！',
    copyRestockFail: '無法自動複製，請改用 CSV 匯出。',
    exportInvCsvBtn: '📊 匯出庫存 CSV',
    exportInvCsvOk: '已下載庫存清單 CSV（Excel 可直接開啟）',
    emptyLogs: '目前沒有符合條件的異動紀錄。',
    logActorPrefix: '人員：{actor}',
    logNotePrefix: '備註：{note}',
    backToAdmin: '← 返回後台',
    backToFront: '← 返回前台',
    exportLogsCsvBtn: '📄 匯出流水帳 CSV',
    exportLogsCsvOk: '已下載異動流水帳 CSV（Excel 可直接開啟）',
    logsCountHint: '共 {count} 筆（保留最新 500 筆）',
    logsSearchPlaceholder: '搜尋品項名稱、操作人員或備註...',
    checkoutTitle: '自訂領用數量',
    currentStock: '現有 {qty} {unit}',
    checkoutQtyLabel: '本次領用數量',
    checkoutActorLabel: '使用人 *',
    noteOptional: '備註（選填）',
    checkoutNotePlaceholder: '例如：實驗批號、用途',
    checkoutConfirm: '確認領用',
    checkoutQtyError: '請輸入大於 0 的領用數量',
    checkoutActorError: '請先至後台新增並選擇使用人',
    adjustTitle: '補貨與庫存盤點',
    adjustModeRestock: '➕ 補貨入庫',
    adjustModeSet: '📏 盤點設為',
    adjustLabelRestock: '補貨數量（加到現有庫存）',
    adjustLabelSet: '盤點後實際庫存總數',
    adjustPreviewRestock: '調整後庫存：{before} + {add} = {after} {unit}',
    adjustPreviewSet: '調整後庫存：{target} {unit}（差額 {delta}）',
    adjustActorLabel: '操作人員 *',
    adjustActorError: '請先至後台新增並選擇操作人員',
    adjustNotePlaceholder: '例如：廠商到貨、月底實盤',
    saveChanges: '儲存變更',
    adjustUnchanged: '盤點數量與目前相同，未產生異動紀錄',
    adjustDoneToast: '{name} 已更新為 {qty} {unit}',
    itemTitleAdd: '新增品項',
    itemTitleEdit: '編輯品項資料',
    itemNameLabel: '品項名稱 *',
    itemNamePlaceholder: '例如：200 µL 濾芯 Tip',
    itemCatLabel: '分類',
    itemZoneLabel: '溫層／存放區',
    itemLocDetailLabel: '詳細存放位置（選填）',
    itemLocDetailPlaceholder: '例如：A2 上層、Box 3',
    itemInitQtyLabel: '初始數量',
    itemUnitLabel: '單位',
    itemUnitPlaceholder: '盒',
    itemUnitAria: '常用單位快選',
    itemMinLabel: '低庫存警戒值',
    itemStepLabel: '前台每次快速扣量',
    itemNoteLabel: '備註（選填，如規格、廠牌、貨號）',
    itemNotePlaceholder: '例如：每盒 96 支、Cat.#1234',
    saveItem: '儲存品項',
    itemUpdatedToast: '已更新「{name}」',
    itemAddedToast: '已新增「{name}」',
    itemDeletedToast: '已刪除「{name}」',
    backupTitle: '備份與儲存模式',
    syncTitle: '純本機離線模式',
    syncDesc:
      '所有庫存與流水帳只存在這台裝置中，斷網也能秒開使用。資料架構已預留雲端同步介面，之後可無痛擴充接上 Google Sheets 或資料庫。',
    exportJsonBtn: '⬇️ 匯出完整備份（JSON）',
    importJsonBtn: '⬆️ 匯入還原備份（JSON）',
    reloadSampleBtn: '🧪 重新載入範例資料',
    clearAllBtn: '🧹 清空全部品項與紀錄',
    exportJsonOk: '已下載完整 JSON 備份檔，可妥善保存或傳送到其他裝置還原。',
    importJsonOk: '匯入成功！共還原 {items} 項品項與 {logs} 筆流水帳紀錄。',
    importJsonFail: '匯入失敗：{msg}',
    reloadSampleOk: '已重新載入範例資料。',
    clearAllOk: '已清空所有品項與紀錄。',
    sampleClearedToast: '已清空範例資料，現在可以開始新增品項！',
    undoOk: '已復原剛才的操作',
    confirmTitleDefault: '確認操作',
    confirmDeleteTitle: '刪除品項',
    confirmDeleteMsg: '確定刪除「{name}」嗎？\n刪除紀錄會保留在異動流水帳中。',
    confirmDeleteBtn: '確定刪除',
    confirmClearSampleTitle: '清空範例資料',
    confirmClearSampleMsg: '確定要清空所有範例品項與紀錄，從空白開始建立嗎？',
    confirmClearSampleBtn: '清空範例',
    confirmReloadSampleTitle: '重新載入範例資料',
    confirmReloadSampleMsg: '這會覆蓋目前的資料並重新載入範例品項，確定繼續嗎？',
    confirmReloadSampleBtn: '重新載入',
    confirmClearAllTitle: '清空全部資料',
    confirmClearAllMsg: '確定要清空全部品項與流水帳紀錄嗎？（建議先匯出 JSON 備份）',
    confirmClearAllBtn: '全部清空',
    errNotFound: '找不到該品項',
    errNoActor: '請先至後台新增並選擇人員',
    errNoFrontActor: '請先至後台新增並選擇使用人',
    errInvalidUseQty: '領用數量必須大於 0',
    errOutOfStock: '目前庫存為 0，請先至後台補貨',
    errInvalidRestockQty: '補貨數量必須大於 0',
    errNoLogUndo: '找不到可復原的紀錄',
    errCannotUndoType: '此紀錄類型不支援快速復原',
    errMissingName: '請填寫品項名稱',
    errMissingActorName: '請輸入人員名稱或簡稱',
    errBadBackupFormat: '備份檔格式不正確（非實驗室庫存管家備份檔）',
    errCorruptBackup: '備份檔內容損毀，無法匯入',
    restockHeaderEmpty: '【實驗室待補貨清單】{date}\n目前所有品項庫存皆高於警戒值，暫無待補貨項目。',
    restockHeaderList: '【實驗室待補貨清單】{date}（共 {count} 項）',
    restockLine: '{index}. [{status}] {name}｜剩 {qty} {unit}（警戒值 {min}）｜{loc}',
    csvInvHeaders: [
      '品項名稱',
      '分類',
      '溫層／存放區',
      '詳細位置',
      '目前庫存',
      '單位',
      '警戒值',
      '快速領用單位',
      '庫存狀態',
      '備註',
      '最後更新時間',
    ],
    csvLogHeaders: ['時間', '類型', '品項名稱', '異動數量', '單位', '異動前', '異動後', '操作人員', '備註'],
  },
  en: {
    appTitle: 'Lab Inventory',
    subtitleFront: 'Front Desk · Quick Usage',
    subtitleAdmin: 'Admin · Items & Stock',
    subtitleLogs: 'Logs · Activity & Export',
    pwaReady: 'Offline Ready',
    pwaOfflineReady: 'Offline Mode',
    pwaOffline: 'Offline',
    pwaChecking: 'Online',
    pwaPreview: 'Preview',
    statusTitle: 'Offline status',
    logsBtn: '📋 Logs',
    logsBtnAria: 'View activity logs',
    backupBtn: 'Backup',
    backupBtnAria: 'Backup & storage settings',
    langToggleLabel: '中',
    langToggleAria: 'Switch to Traditional Chinese',
    tabFront: '🧪 Front Desk',
    tabAdmin: '⚙️ Admin',
    updateAvailable: 'Update available',
    updateReload: 'Reload',
    undoBtn: '↩️ Undo',
    cancel: 'Cancel',
    confirm: 'Confirm',
    closeAria: 'Close',
    searchPlaceholder: 'Search item, location, cat.#, or note...',
    clearSearchAria: 'Clear search',
    lowFilterBtn: 'Low ({count})',
    zoneLabel: 'Zone',
    catLabel: 'Cat.',
    all: 'All',
    frontUserLabel: 'User',
    frontNoUsers: 'Add users in Admin first',
    adminActorsTitle: 'Users (tap a name to set active)',
    actorCount: '{count} total',
    adminNoActors: 'No users yet. Add one below.',
    removeActorAria: 'Remove {name}',
    actorInputPlaceholder: 'Enter name or initials (e.g. Alex)',
    addActorBtn: '+ Add',
    actorAddedToast: 'Added & selected user: {name}',
    actorRemovedToast: 'Removed user: {name}',
    statusEmpty: 'Out',
    statusLow: 'Low',
    statusOk: 'OK',
    minStockLabel: 'Min {min} {unit}',
    outOfStockBtn: 'Out of Stock',
    quickUseBtn: '− Use {step} {unit}',
    customBtn: 'Custom',
    usedUndoToast: 'Used {delta} {unit} of {name} ({left} left)',
    usedShortToast: 'Used {delta} {unit} of {name}',
    quickRestockNote: 'Admin quick restock',
    restockedToast: 'Restocked +{delta} {unit} for {name}',
    adjustBtn: 'Restock / Count',
    editBtn: 'Edit',
    deleteBtn: 'Delete',
    quickStepMeta: 'Quick step: {step} {unit}',
    updatedMeta: 'Updated: {time}',
    emptyInventory: 'No inventory items yet.',
    addFirstItem: '+ Add First Item',
    emptyFiltered: 'No items match the current filters.',
    resetFilter: 'Reset Filters',
    sampleBannerText: 'Showing sample items so you can test checkout and low-stock alerts.',
    clearSampleBtn: 'Clear Samples',
    addItemBtn: '+ Add Item',
    copyRestockBtn: '📋 Copy Restock ({count})',
    copyRestockOk: 'Copied restock list. Ready to paste!',
    copyRestockFail: 'Copy failed. Please use CSV export instead.',
    exportInvCsvBtn: '📊 Export Stock CSV',
    exportInvCsvOk: 'Inventory CSV downloaded.',
    emptyLogs: 'No matching activity logs.',
    logActorPrefix: 'By: {actor}',
    logNotePrefix: 'Note: {note}',
    backToAdmin: '← Back to Admin',
    backToFront: '← Back to Front',
    exportLogsCsvBtn: '📄 Export Logs CSV',
    exportLogsCsvOk: 'Activity logs CSV downloaded.',
    logsCountHint: '{count} records (latest 500 kept)',
    logsSearchPlaceholder: 'Search item, user, or note...',
    checkoutTitle: 'Custom Usage',
    currentStock: 'In stock: {qty} {unit}',
    checkoutQtyLabel: 'Quantity to use',
    checkoutActorLabel: 'User *',
    noteOptional: 'Note (optional)',
    checkoutNotePlaceholder: 'e.g. Lot #, experiment',
    checkoutConfirm: 'Confirm Use',
    checkoutQtyError: 'Quantity must be greater than 0',
    checkoutActorError: 'Add and select a user in Admin first',
    adjustTitle: 'Restock & Stocktake',
    adjustModeRestock: '➕ Restock',
    adjustModeSet: '📏 Set Count',
    adjustLabelRestock: 'Amount to add to current stock',
    adjustLabelSet: 'Actual counted stock total',
    adjustPreviewRestock: 'New stock: {before} + {add} = {after} {unit}',
    adjustPreviewSet: 'New stock: {target} {unit} (delta {delta})',
    adjustActorLabel: 'Operator *',
    adjustActorError: 'Add and select a user in Admin first',
    adjustNotePlaceholder: 'e.g. Delivery received, monthly count',
    saveChanges: 'Save Changes',
    adjustUnchanged: 'Count matches current stock; no log created',
    adjustDoneToast: '{name} updated to {qty} {unit}',
    itemTitleAdd: 'Add Item',
    itemTitleEdit: 'Edit Item',
    itemNameLabel: 'Item Name *',
    itemNamePlaceholder: 'e.g. 200 µL Filter Tips',
    itemCatLabel: 'Category',
    itemZoneLabel: 'Storage Zone',
    itemLocDetailLabel: 'Location Detail (optional)',
    itemLocDetailPlaceholder: 'e.g. Shelf A2, Box 3',
    itemInitQtyLabel: 'Initial Quantity',
    itemUnitLabel: 'Unit',
    itemUnitPlaceholder: 'box',
    itemUnitAria: 'Common units',
    itemMinLabel: 'Low-Stock Threshold',
    itemStepLabel: 'Front-Desk Quick Step',
    itemNoteLabel: 'Note (optional: spec, vendor, cat.#)',
    itemNotePlaceholder: 'e.g. 96 tips/box, Cat.#1234',
    saveItem: 'Save Item',
    itemUpdatedToast: 'Updated "{name}"',
    itemAddedToast: 'Added "{name}"',
    itemDeletedToast: 'Deleted "{name}"',
    backupTitle: 'Backup & Storage Mode',
    syncTitle: 'Local Offline Mode',
    syncDesc:
      'All inventory and logs stay on this device and work offline. The storage layer includes a sync adapter contract for future Google Sheets or cloud integration.',
    exportJsonBtn: '⬇️ Export Backup (JSON)',
    importJsonBtn: '⬆️ Import Backup (JSON)',
    reloadSampleBtn: '🧪 Reload Sample Data',
    clearAllBtn: '🧹 Clear All Items & Logs',
    exportJsonOk: 'JSON backup downloaded for safekeeping or transfer.',
    importJsonOk: 'Imported {items} items and {logs} activity logs.',
    importJsonFail: 'Import failed: {msg}',
    reloadSampleOk: 'Sample data reloaded.',
    clearAllOk: 'All items and logs cleared.',
    sampleClearedToast: 'Sample data cleared. Ready to add your items!',
    undoOk: 'Action undone',
    confirmTitleDefault: 'Confirm Action',
    confirmDeleteTitle: 'Delete Item',
    confirmDeleteMsg: 'Delete "{name}"?\nThe deletion record will remain in activity logs.',
    confirmDeleteBtn: 'Delete',
    confirmClearSampleTitle: 'Clear Sample Data',
    confirmClearSampleMsg: 'Clear all sample items and logs and start fresh?',
    confirmClearSampleBtn: 'Clear Samples',
    confirmReloadSampleTitle: 'Reload Sample Data',
    confirmReloadSampleMsg: 'This replaces current data with sample items. Continue?',
    confirmReloadSampleBtn: 'Reload',
    confirmClearAllTitle: 'Clear All Data',
    confirmClearAllMsg: 'Clear all items and activity logs? (Export a JSON backup first.)',
    confirmClearAllBtn: 'Clear All',
    errNotFound: 'Item not found',
    errNoActor: 'Add and select a user in Admin first',
    errNoFrontActor: 'Add and select a user in Admin first',
    errInvalidUseQty: 'Usage amount must be greater than 0',
    errOutOfStock: 'Stock is 0. Restock in Admin first.',
    errInvalidRestockQty: 'Restock amount must be greater than 0',
    errNoLogUndo: 'No record found to undo',
    errCannotUndoType: 'This log type cannot be undone',
    errMissingName: 'Item name is required',
    errMissingActorName: 'Enter a user name or initials',
    errBadBackupFormat: 'Invalid backup format (not a Lab Inventory backup)',
    errCorruptBackup: 'Backup data is corrupted and cannot be imported',
    restockHeaderEmpty: '[Lab Restock List] {date}\nAll items are above minimum stock.',
    restockHeaderList: '[Lab Restock List] {date} ({count} items)',
    restockLine: '{index}. [{status}] {name} | {qty} {unit} left (min {min}) | {loc}',
    csvInvHeaders: [
      'Item Name',
      'Category',
      'Storage Zone',
      'Location Detail',
      'Current Stock',
      'Unit',
      'Min Stock',
      'Quick Step',
      'Status',
      'Note',
      'Updated At',
    ],
    csvLogHeaders: ['Time', 'Type', 'Item Name', 'Delta', 'Unit', 'Before', 'After', 'User', 'Note'],
  },
};

const CATEGORY_EN = {
  耗材: 'Consumables',
  試劑: 'Reagents',
  抗體與酵素: 'Antibodies & Enzymes',
  塑膠器皿: 'Plasticware',
  緩衝液與溶劑: 'Buffers & Solvents',
  其他: 'Other',
};

const ZONE_EN = {
  '-80°C': '-80°C',
  '-20°C': '-20°C',
  '4°C': '4°C',
  室溫櫃: 'Room Temp',
  藥品櫃: 'Chem Cabinet',
  其他: 'Other',
};

const UNIT_EN = {
  盒: 'box',
  箱: 'case',
  包: 'pack',
  瓶: 'bottle',
  支: 'ea',
  管: 'tube',
  張: 'sheet',
  片: 'pcs',
  組: 'kit',
  個: 'ea',
};

const LOG_TYPE_ZH = {
  use: '領用',
  restock: '補貨',
  adjust: '盤點調整',
  create: '新增品項',
  delete: '刪除品項',
};

const LOG_TYPE_EN = {
  use: 'Used',
  restock: 'Restock',
  adjust: 'Stocktake',
  create: 'Added',
  delete: 'Deleted',
};

const ACTOR_EN = {
  值班人員: 'On-Duty Staff',
};

const SAMPLE_TEXT_EN = {
  '1000 µL 濾芯 Tip': '1000 µL Filter Tips',
  'A2 上層': 'Shelf A2 (Upper)',
  '無菌低吸附（範例）': 'Sterile low-retention (sample)',
  '1.5 mL 微量離心管': '1.5 mL Microcentrifuge Tubes',
  'B1 抽屜': 'Drawer B1',
  '每包 500 支（範例）': '500 tubes/pack (sample)',
  '1 號冰櫃上格': 'Freezer 1 Top Rack',
  '5 U/µL，含 10X Buffer（範例）': '5 U/µL w/ 10X Buffer (sample)',
  '10X PBS 緩衝液': '10X PBS Buffer',
  冷藏櫃中層: 'Fridge Mid Shelf',
  '1 L/瓶，使用前稀釋（範例）': '1 L/bottle, dilute before use (sample)',
  'FBS 胎牛血清': 'FBS (Fetal Bovine Serum)',
  '超低溫櫃 Box 3': 'ULT Freezer Box 3',
  '500 mL/瓶，請儘速補購（範例）': '500 mL/bottle, reorder soon (sample)',
  '75% 消毒用酒精': '75% Ethanol Disinfectant',
  防爆櫃下層: 'Flammable Cabinet Lower',
  '500 mL 噴瓶裝（範例）': '500 mL spray bottle (sample)',
  'Nitrile 無粉手套 (M)': 'Nitrile Powder-Free Gloves (M)',
  入口置物架: 'Entrance Rack',
  '100 隻/盒（範例）': '100 pcs/box (sample)',
  '細胞培養解凍使用（範例）': 'Thawed for cell culture (sample)',
  '更換實驗桌耗材（範例）': 'Bench restock (sample)',
  'PCR 反應配製（範例）': 'PCR master mix prep (sample)',
  '月底到貨入庫（範例）': 'Month-end delivery (sample)',
  後台快速補貨: 'Admin quick restock',
  後台移除品項: 'Removed in Admin',
};

export function t(lang, key, params = {}) {
  const dict = MESSAGES[lang] || MESSAGES['zh-TW'];
  const template = dict[key] ?? MESSAGES['zh-TW'][key] ?? key;
  if (typeof template !== 'string') return template;
  return template.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined && params[k] !== null ? String(params[k]) : `{${k}}`
  );
}

export function tCategory(lang, value) {
  if (lang !== 'en') return value;
  return CATEGORY_EN[value] || value;
}

export function tZone(lang, value) {
  if (lang !== 'en') return value;
  return ZONE_EN[value] || value;
}

export function tUnit(lang, value) {
  if (lang !== 'en') return value;
  return UNIT_EN[value] || value;
}

export function tLogType(lang, type) {
  if (lang === 'en') return LOG_TYPE_EN[type] || type;
  return LOG_TYPE_ZH[type] || type;
}

export function tActor(lang, actor) {
  if (!actor) return '—';
  if (lang !== 'en') return actor;
  return ACTOR_EN[actor] || actor;
}

export function tText(lang, value) {
  if (!value || lang !== 'en') return value || '';
  if (SAMPLE_TEXT_EN[value]) return SAMPLE_TEXT_EN[value];
  if (value.startsWith('位置：')) {
    const rest = value.slice(3);
    const parts = rest.split(' ');
    const zone = tZone('en', parts[0]);
    const detail = parts.slice(1).join(' ');
    return detail ? `Loc: ${zone} ${tText('en', detail)}` : `Loc: ${zone}`;
  }
  return value;
}
