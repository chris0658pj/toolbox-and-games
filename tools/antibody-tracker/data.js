export const AB_TYPES = ['一抗', '二抗', '同型對照', '其他'];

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

export const STORAGE_ZONES = [
  { value: '-80°C', label: '-80°C', className: 'zone-m80' },
  { value: '-20°C', label: '-20°C', className: 'zone-m20' },
  { value: '4°C', label: '4°C', className: 'zone-4c' },
  { value: '其他', label: '其他', className: 'zone-other' },
];

export const ZONE_MAP = Object.fromEntries(
  STORAGE_ZONES.map((z) => [z.value, z])
);

export const COMMON_UNITS = ['µL', 'mL', '管'];

export const LOG_TYPE_META = {
  use: { label: '取用', badgeClass: 'log-use' },
  restock: { label: '補貨', badgeClass: 'log-restock' },
  adjust: { label: '盤點調整', badgeClass: 'log-adjust' },
  create: { label: '新增抗體', badgeClass: 'log-create' },
  delete: { label: '刪除抗體', badgeClass: 'log-delete' },
};

export function roundQty(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 1000) / 1000;
}

export function formatQty(value) {
  const rounded = roundQty(value);
  return String(rounded);
}

export function getDefaultQuickSteps(unit = 'µL') {
  if (unit === 'mL') return [0.1, 0.5, 1];
  if (unit === '管') return [1];
  return [1, 5, 10];
}

export function getDefaultMinStock(unit = 'µL') {
  if (unit === 'mL') return 0.5;
  if (unit === '管') return 1;
  return 20;
}

export function getDefaultRestockStep(unit = 'µL') {
  return unit === 'µL' ? 100 : 1;
}

export function parseQuickSteps(raw, unit = 'µL') {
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
  return result.length > 0 ? result : getDefaultQuickSteps(unit);
}

export function formatQuickStepsInput(raw, unit = 'µL') {
  return parseQuickSteps(raw, unit).map(formatQty).join(', ');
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
  const target = min > 0 ? min * 2 : Math.max(qty, 100);
  return Math.min(100, Math.round((qty / target) * 100));
}

export function createSampleState() {
  const now = Date.now();
  const iso = (minsAgo) => new Date(now - minsAgo * 60000).toISOString();

  const items = [
    {
      id: 'ab-gapdh',
      name: 'Anti-GAPDH (14C10)',
      abType: '一抗',
      host: 'Rabbit',
      vendor: 'CST',
      catalogNo: '#2118',
      lotNo: 'Lot 14',
      applications: 'WB 1:1000, IF 1:200',
      mw: '37 kDa',
      conjugate: '無標記',
      storageZone: '-20°C',
      storageDetail: 'Box A-1',
      quantity: 85,
      unit: 'µL',
      minStock: 20,
      quickSteps: '1, 5, 10',
      note: '內參對照抗體（範例）',
      updatedAt: iso(160),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'ab-beta-actin',
      name: 'Anti-β-Actin (AC-15)',
      abType: '一抗',
      host: 'Mouse',
      vendor: 'Sigma',
      catalogNo: 'A5441',
      lotNo: 'Lot 089M4821V',
      applications: 'WB 1:5000, IF 1:500',
      mw: '42 kDa',
      conjugate: '無標記',
      storageZone: '-20°C',
      storageDetail: 'Box A-2',
      quantity: 45,
      unit: 'µL',
      minStock: 15,
      quickSteps: '1, 5, 10',
      note: '常用內參抗體（範例）',
      updatedAt: iso(210),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'ab-p-akt',
      name: 'Phospho-Akt (Ser473) (D9E)',
      abType: '一抗',
      host: 'Rabbit',
      vendor: 'CST',
      catalogNo: '#4060',
      lotNo: 'Lot 27',
      applications: 'WB 1:2000, IHC 1:100',
      mw: '60 kDa',
      conjugate: '無標記',
      storageZone: '-20°C',
      storageDetail: 'Box A-5',
      quantity: 15,
      unit: 'µL',
      minStock: 20,
      quickSteps: '1, 5, 10',
      note: '磷酸化抗體，避免反覆凍融（範例）',
      updatedAt: iso(55),
      version: 3,
      deletedAt: null,
    },
    {
      id: 'ab-cd3e',
      name: 'Anti-CD3ε (UCHT1)',
      abType: '一抗',
      host: 'Mouse',
      vendor: 'BioLegend',
      catalogNo: '300406',
      lotNo: 'Lot B381204',
      applications: 'FACS 1:100, IF 1:200',
      mw: '20 kDa',
      conjugate: 'AF488',
      storageZone: '4°C',
      storageDetail: '冷藏盒 C-2',
      quantity: 60,
      unit: 'µL',
      minStock: 20,
      quickSteps: '1, 5, 10',
      note: '避光保存，流式專用（範例）',
      updatedAt: iso(340),
      version: 1,
      deletedAt: null,
    },
    {
      id: 'ab-gar-hrp',
      name: 'Goat anti-Rabbit IgG (H+L)',
      abType: '二抗',
      host: 'Goat',
      vendor: 'Jackson',
      catalogNo: '111-035-003',
      lotNo: 'Lot 164920',
      applications: 'WB 1:5000',
      mw: '',
      conjugate: 'HRP',
      storageZone: '-20°C',
      storageDetail: '二抗盒 S-1',
      quantity: 180,
      unit: 'µL',
      minStock: 30,
      quickSteps: '1, 5, 10',
      note: '已加入 50% 甘油防凍（範例）',
      updatedAt: iso(110),
      version: 2,
      deletedAt: null,
    },
    {
      id: 'ab-gam-af488',
      name: 'Goat anti-Mouse IgG (H+L)',
      abType: '二抗',
      host: 'Goat',
      vendor: 'Thermo',
      catalogNo: 'A-11001',
      lotNo: 'Lot 2584193',
      applications: 'IF 1:500',
      mw: '',
      conjugate: 'AF488',
      storageZone: '4°C',
      storageDetail: '冷藏避光盒 D-1',
      quantity: 0,
      unit: 'µL',
      minStock: 20,
      quickSteps: '1, 5, 10',
      note: '請儘速補購（範例）',
      updatedAt: iso(30),
      version: 4,
      deletedAt: null,
    },
  ];

  const logs = [
    {
      id: 'log-ab-1',
      itemId: 'ab-gam-af488',
      itemName: 'Goat anti-Mouse IgG (H+L)',
      unit: 'µL',
      type: 'use',
      delta: -2,
      beforeQty: 2,
      afterQty: 0,
      actor: '值班人員',
      note: 'IF 染色（範例）',
      createdAt: iso(30),
      synced: false,
    },
    {
      id: 'log-ab-2',
      itemId: 'ab-p-akt',
      itemName: 'Phospho-Akt (Ser473) (D9E)',
      unit: 'µL',
      type: 'use',
      delta: -5,
      beforeQty: 20,
      afterQty: 15,
      actor: '值班人員',
      note: 'WB 1:2000，配 10 mL（範例）',
      createdAt: iso(55),
      synced: false,
    },
    {
      id: 'log-ab-3',
      itemId: 'ab-gar-hrp',
      itemName: 'Goat anti-Rabbit IgG (H+L)',
      unit: 'µL',
      type: 'use',
      delta: -2,
      beforeQty: 182,
      afterQty: 180,
      actor: '值班人員',
      note: 'WB 二抗 1:5000（範例）',
      createdAt: iso(110),
      synced: false,
    },
    {
      id: 'log-ab-4',
      itemId: 'ab-gapdh',
      itemName: 'Anti-GAPDH (14C10)',
      unit: 'µL',
      type: 'restock',
      delta: 85,
      beforeQty: 0,
      afterQty: 85,
      actor: '值班人員',
      note: '新開封一管分裝（範例）',
      createdAt: iso(160),
      synced: false,
    },
  ];

  return {
    schemaVersion: 1,
    updatedAt: new Date(now).toISOString(),
    isSampleData: true,
    actors: ['值班人員'],
    activeActor: '',
    items,
    deletedItems: [],
    logs,
    pendingMutations: [],
  };
}
