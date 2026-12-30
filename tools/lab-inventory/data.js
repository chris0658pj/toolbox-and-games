export const CATEGORIES = [
  'medium',
  '試劑',
  '酵素與蛋白',
  '塑膠器皿',
  '緩衝液與溶劑',
  '其他',
];

export const STORAGE_ZONES = [
  { value: '-80°C', label: '-80°C', className: 'zone-m80' },
  { value: '-20°C', label: '-20°C', className: 'zone-m20' },
  { value: '4°C', label: '4°C', className: 'zone-4c' },
  { value: '室溫', label: '室溫', className: 'zone-rt' },
  { value: '藥品櫃', label: '藥品櫃', className: 'zone-chem' },
  { value: '其他', label: '其他', className: 'zone-other' },
];

export const ZONE_MAP = Object.fromEntries(
  STORAGE_ZONES.map((z) => [z.value, z])
);

export const COMMON_UNITS = ['盒', '箱', '包', '瓶', '支', '管', '張', '片', '組', 'mL', 'L', 'g', 'mg'];

// ====== Antibody Module Constants ======

export const AB_TYPES = ['一抗', '二抗', '其他'];

export const HOST_SPECIES = [
  'Rabbit',
  'Mouse',
  'Goat',
  'Rat',
  'Chicken',
  'Donkey',
  'Guinea Pig',
  'Sheep',
  '其他',
];

export const CONJUGATES = [
  '無標記',
  'HRP',
  'AP',
  'Biotin',
  'AF488',
  'AF555',
  'AF594',
  'AF647',
  'FITC',
  'PE',
  'APC',
  'Cy3',
  'Cy5',
  '其他',
];

export const AB_STORAGE_ZONES = [
  { value: '-80°C', label: '-80°C', className: 'zone-m80' },
  { value: '-20°C', label: '-20°C', className: 'zone-m20' },
  { value: '4°C', label: '4°C', className: 'zone-4c' },
  { value: '其他', label: '其他', className: 'zone-other' },
];

export const AB_UNITS = ['µL', 'mL', '管'];

export const LOG_TYPE_META = {
  use: { label: '領用', badgeClass: 'log-use' },
  restock: { label: '補貨', badgeClass: 'log-restock' },
  adjust: { label: '盤點調整', badgeClass: 'log-adjust' },
  create: { label: '新增品項', badgeClass: 'log-create' },
  delete: { label: '刪除品項', badgeClass: 'log-delete' },
};

export function roundQty(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 1000) / 1000;
}

export function formatQty(value) {
  const rounded = roundQty(value);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function getDefaultAbQuickSteps(unit = 'µL') {
  if (unit === 'mL') return [0.1, 0.5, 1];
  if (unit === '管') return [1];
  return [1, 5, 10];
}

export function getDefaultAbMinStock(unit = 'µL') {
  if (unit === 'mL') return 0.5;
  if (unit === '管') return 1;
  return 20;
}

export function getDefaultAbRestockStep(unit = 'µL') {
  return unit === 'µL' ? 100 : 1;
}

export function parseAbQuickSteps(raw, unit = 'µL') {
  const parts = Array.isArray(raw)
    ? raw
    : String(raw ?? '')
        .split(/[,，、;\s/]+/)
        .filter(Boolean);

  const seen = new Set();
  const result = [];
  for (const part of parts) {
    const val = roundQty(part);
    if (val > 0 && !seen.has(val)) {
      seen.add(val);
      result.push(val);
      if (result.length >= 3) break;
    }
  }
  return result.length > 0 ? result : getDefaultAbQuickSteps(unit);
}

export function formatAbQuickStepsInput(raw, unit = 'µL') {
  return parseAbQuickSteps(raw, unit).map(formatQty).join(', ');
}

export function getStockLevel(item) {
  const qty = roundQty(item.quantity);
  const min = roundQty(item.minStock);
  if (qty <= 0) return 'empty';
  if (min > 0 && qty <= min) return 'low';
  return 'ok';
}

export function getStockPercent(item) {
  const qty = Math.max(0, roundQty(item.quantity));
  const min = Math.max(0, roundQty(item.minStock));
  if (qty <= 0) return 0;
  const target = min > 0 ? min * 2 : Math.max(qty, 10);
  return Math.min(100, Math.round((qty / target) * 100));
}

export function createSampleState() {
  const now = Date.now();
  const iso = (minsAgo) => new Date(now - minsAgo * 60000).toISOString();

  const items = [
    {
      id: 'item-tip-1000',
      name: '1000 µL 濾芯 Tip',
      category: '塑膠器皿',
      storageZone: '室溫',
      storageDetail: 'A2 上層',
      quantity: 8,
      unit: '盒',
      minStock: 4,
      quickStep: 1,
      note: '無菌低吸附（範例）',
      updatedAt: iso(180),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'item-tube-15',
      name: '1.5 mL 微量離心管',
      category: '塑膠器皿',
      storageZone: '室溫',
      storageDetail: 'B1 抽屜',
      quantity: 12,
      unit: '包',
      minStock: 5,
      quickStep: 1,
      note: '每包 500 支（範例）',
      updatedAt: iso(240),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'item-taq',
      name: 'Taq DNA Polymerase',
      category: '酵素與蛋白',
      storageZone: '-20°C',
      storageDetail: '1 號冰櫃上格',
      quantity: 2,
      unit: '支',
      minStock: 3,
      quickStep: 1,
      note: '5 U/µL，含 10X Buffer（範例）',
      updatedAt: iso(95),
      version: 2,
      deletedAt: null,
    },
    {
      id: 'item-pbs',
      name: '10X PBS 緩衝液',
      category: '緩衝液與溶劑',
      storageZone: '4°C',
      storageDetail: '冷藏櫃中層',
      quantity: 3,
      unit: '瓶',
      minStock: 2,
      quickStep: 1,
      note: '1 L/瓶，使用前稀釋（範例）',
      updatedAt: iso(420),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'item-fbs',
      name: 'FBS 胎牛血清',
      category: 'medium',
      storageZone: '-80°C',
      storageDetail: '超低溫櫃 Box 3',
      quantity: 0,
      unit: '瓶',
      minStock: 2,
      quickStep: 1,
      note: '500 mL/瓶，請儘速補購（範例）',
      updatedAt: iso(45),
      version: 3,
      deletedAt: null,
    },
    {
      id: 'item-etoh75',
      name: '75% 消毒用酒精',
      category: '緩衝液與溶劑',
      storageZone: '藥品櫃',
      storageDetail: '防爆櫃下層',
      quantity: 4,
      unit: '瓶',
      minStock: 2,
      quickStep: 1,
      note: '500 mL 噴瓶裝（範例）',
      updatedAt: iso(300),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'item-gloves-m',
      name: 'Nitrile 無粉手套 (M)',
      category: '其他',
      storageZone: '室溫',
      storageDetail: '入口置物架',
      quantity: 3,
      unit: '盒',
      minStock: 3,
      quickStep: 1,
      note: '100 隻/盒（範例）',
      updatedAt: iso(60),
      version: 2,
      deletedAt: null,
    },
  ];

  const logs = [
    {
      id: 'log-sample-1',
      itemId: 'item-fbs',
      itemName: 'FBS 胎牛血清',
      unit: '瓶',
      type: 'use',
      delta: -1,
      beforeQty: 1,
      afterQty: 0,
      actor: '值班人員',
      note: '細胞培養解凍使用（範例）',
      createdAt: iso(45),
      synced: false,
    },
    {
      id: 'log-sample-2',
      itemId: 'item-gloves-m',
      itemName: 'Nitrile 無粉手套 (M)',
      unit: '盒',
      type: 'use',
      delta: -1,
      beforeQty: 4,
      afterQty: 3,
      actor: '值班人員',
      note: '更換實驗桌耗材（範例）',
      createdAt: iso(60),
      synced: false,
    },
    {
      id: 'log-sample-3',
      itemId: 'item-taq',
      itemName: 'Taq DNA Polymerase',
      unit: '支',
      type: 'use',
      delta: -1,
      beforeQty: 3,
      afterQty: 2,
      actor: '值班人員',
      note: 'PCR 反應配製（範例）',
      createdAt: iso(95),
      synced: false,
    },
    {
      id: 'log-sample-4',
      itemId: 'item-tip-1000',
      itemName: '1000 µL 濾芯 Tip',
      unit: '盒',
      type: 'restock',
      delta: 5,
      beforeQty: 3,
      afterQty: 8,
      actor: '值班人員',
      note: '月底到貨入庫（範例）',
      createdAt: iso(180),
      synced: false,
    },
  ];

  return {
    schemaVersion: 2,
    updatedAt: new Date(now).toISOString(),
    isSampleData: true,
    actors: ['值班人員'],
    activeActor: '',
    items,
    deletedItems: [],
    logs,
    // Antibody module starts completely empty (no sample antibodies)
    antibodies: [],
    deletedAntibodies: [],
    antibodyLogs: [],
    pendingMutations: [],
  };
}
