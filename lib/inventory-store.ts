import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import type {
  InventoryDatabase,
  InventoryItem,
  InventorySummary,
  MovementType,
  StockMovement,
  Supplier,
  Warehouse,
} from './types';
import { getStockStatus } from './types';

const PRIMARY_DB_PATH = path.join(process.cwd(), 'data', 'inventory-db.json');
const FALLBACK_DB_PATH = path.join('/tmp', 'inventory-control-db.json');

let activeDbPath: string | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

function createSeedDatabase(): InventoryDatabase {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  const warehouses: Warehouse[] = [
    {
      id: 'wh-main',
      code: 'WH-01',
      name: 'المخزن المركزي - بغداد',
      manager: 'كريم عبد الله الربيعي',
      location: 'المنطقة الصناعية - الرصافة',
      capacityNote: 'السعة الاستيعابية 1,200 م² · رفوف معدنية ثقيلة',
    },
    {
      id: 'wh-raw',
      code: 'WH-02',
      name: 'مخزن المواد الأولية',
      manager: 'سارة محمود الجبوري',
      location: 'مجمع التاجي اللوجستي',
      capacityNote: 'مخصص للخامات الصناعية ومواد التغليف',
    },
    {
      id: 'wh-south',
      code: 'WH-03',
      name: 'مستودع الجنوب - البصرة',
      manager: 'حسين علي الشمري',
      location: 'ميناء أم قصر - القطاع ب',
      capacityNote: 'توزيع إقليمي واستلام الشحنات البحرية',
    },
  ];

  const suppliers: Supplier[] = [
    {
      id: 'sup-1',
      code: 'SUP-101',
      name: 'شركة الرافدين للتجهيزات التقنية',
      contactPerson: 'أحمد فاضل',
      phone: '07701234567',
      email: 'sales@rafidain-tech.iq',
      city: 'بغداد',
      category: 'إلكترونيات وشبكات',
    },
    {
      id: 'sup-2',
      code: 'SUP-102',
      name: 'مؤسسة النخيل للمعدات الصناعية',
      contactPerson: 'عمر طارق',
      phone: '07809876543',
      email: 'orders@nakhil-industrial.iq',
      city: 'البصرة',
      category: 'قطع غيار وصيانة',
    },
    {
      id: 'sup-3',
      code: 'SUP-103',
      name: 'مصنع دجلة للتغليف والكرتون',
      contactPerson: 'زينب حسن',
      phone: '07714567890',
      email: 'supply@tigrispack.iq',
      city: 'بغداد',
      category: 'مواد تعبئة وتغليف',
    },
    {
      id: 'sup-4',
      code: 'SUP-104',
      name: 'شركة البنيان للتجهيز المكتبي',
      contactPerson: 'مصطفى قاسم',
      phone: '07503322110',
      email: 'info@bunyan-office.iq',
      city: 'أربيل',
      category: 'معدات مكتبية',
    },
  ];

  const items: InventoryItem[] = [
    {
      id: 'item-1',
      sku: 'SKU-1001',
      barcode: '6281001001014',
      name: 'جهاز قارئ باركود لاسلكي ثنائي الأبعاد',
      category: 'إلكترونيات وشبكات',
      warehouseId: 'wh-main',
      location: 'A-01-02',
      unit: 'قطعة',
      quantity: 42,
      minStock: 15,
      maxStock: 80,
      costPrice: 68,
      sellingPrice: 95,
      supplierId: 'sup-1',
      notes: 'يدعم قراءة QR والباركود الخطي مع قاعدة شحن USB',
      updatedAt: hoursAgo(3),
    },
    {
      id: 'item-2',
      sku: 'SKU-1002',
      barcode: '6281001001021',
      name: 'مبدل شبكة صناعي 24 منفذ جيجابت',
      category: 'إلكترونيات وشبكات',
      warehouseId: 'wh-main',
      location: 'A-02-05',
      unit: 'قطعة',
      quantity: 7,
      minStock: 10,
      maxStock: 40,
      costPrice: 185,
      sellingPrice: 245,
      supplierId: 'sup-1',
      notes: 'هيكل معدني مقاوم للحرارة مناسب للخزانات الشبكية',
      updatedAt: hoursAgo(6),
    },
    {
      id: 'item-3',
      sku: 'SKU-1003',
      barcode: '6281001001038',
      name: 'رول ورق حراري لطباعة الفواتير 80 مم',
      category: 'معدات مكتبية',
      warehouseId: 'wh-main',
      location: 'B-04-01',
      unit: 'صندوق',
      quantity: 120,
      minStock: 30,
      maxStock: 250,
      costPrice: 22,
      sellingPrice: 32,
      supplierId: 'sup-4',
      notes: 'الصندوق يحتوي على 50 رول عالية الجودة',
      updatedAt: hoursAgo(12),
    },
    {
      id: 'item-4',
      sku: 'SKU-2001',
      barcode: '6281002002011',
      name: 'محرك كهربائي ثلاثي الطور 5 حصان',
      category: 'قطع غيار وصيانة',
      warehouseId: 'wh-south',
      location: 'S-01-01',
      unit: 'قطعة',
      quantity: 4,
      minStock: 6,
      maxStock: 20,
      costPrice: 410,
      sellingPrice: 540,
      supplierId: 'sup-2',
      notes: 'معيار حماية IP55 للعمل المستمر في خطوط الإنتاج',
      updatedAt: hoursAgo(18),
    },
    {
      id: 'item-5',
      sku: 'SKU-2002',
      barcode: '6281002002028',
      name: 'مجموعة رولمان بلي فولاذي مقاس 6205',
      category: 'قطع غيار وصيانة',
      warehouseId: 'wh-main',
      location: 'C-02-08',
      unit: 'طقم',
      quantity: 0,
      minStock: 20,
      maxStock: 100,
      costPrice: 14,
      sellingPrice: 24,
      supplierId: 'sup-2',
      notes: 'مطلوب التوريد العاجل لتغطية طلبات الصيانة الدورية',
      updatedAt: hoursAgo(24),
    },
    {
      id: 'item-6',
      sku: 'SKU-3001',
      barcode: '6281003003018',
      name: 'كرتون شحن مضلع 5 طبقات (60×40×40 سم)',
      category: 'مواد تعبئة وتغليف',
      warehouseId: 'wh-raw',
      location: 'R-01-01',
      unit: 'رزمة',
      quantity: 85,
      minStock: 25,
      maxStock: 200,
      costPrice: 19,
      sellingPrice: 28,
      supplierId: 'sup-3',
      notes: 'الرزمة تحتوي على 25 صندوق كرتوني مقوى',
      updatedAt: hoursAgo(30),
    },
    {
      id: 'item-7',
      sku: 'SKU-3002',
      barcode: '6281003003025',
      name: 'شريط تغليف لاصق شفاف صناعي 48 مم',
      category: 'مواد تعبئة وتغليف',
      warehouseId: 'wh-raw',
      location: 'R-01-04',
      unit: 'صندوق',
      quantity: 11,
      minStock: 15,
      maxStock: 90,
      costPrice: 28,
      sellingPrice: 40,
      supplierId: 'sup-3',
      notes: '36 بكرة في الصندوق الواحد',
      updatedAt: hoursAgo(36),
    },
    {
      id: 'item-8',
      sku: 'SKU-4001',
      barcode: '6281004004015',
      name: 'حبيبات بولي إيثيلين عالي الكثافة HDPE',
      category: 'مواد أولية وخام',
      warehouseId: 'wh-raw',
      location: 'R-03-02',
      unit: 'كغم',
      quantity: 1450,
      minStock: 500,
      maxStock: 3000,
      costPrice: 1.65,
      sellingPrice: 2.3,
      supplierId: 'sup-3',
      notes: 'تُخزن في أكياس 25 كغم بعيداً عن الرطوبة المباشرة',
      updatedAt: hoursAgo(42),
    },
    {
      id: 'item-9',
      sku: 'SKU-5001',
      barcode: '6281005005012',
      name: 'منظم جهد كهربائي أوتوماتيكي 5 كيلو فولت',
      category: 'أجهزة كهربائية',
      warehouseId: 'wh-south',
      location: 'S-02-03',
      unit: 'قطعة',
      quantity: 16,
      minStock: 8,
      maxStock: 35,
      costPrice: 215,
      sellingPrice: 290,
      supplierId: 'sup-2',
      notes: 'مجهز بشاشة رقمية وحماية ضد ارتفاع الفولتية',
      updatedAt: hoursAgo(48),
    },
    {
      id: 'item-10',
      sku: 'SKU-6001',
      barcode: '6281006006019',
      name: 'حقيبة عدة صيانة كهربائية معزولة 32 قطعة',
      category: 'عدد وأدوات صناعية',
      warehouseId: 'wh-main',
      location: 'C-05-01',
      unit: 'طقم',
      quantity: 23,
      minStock: 10,
      maxStock: 50,
      costPrice: 74,
      sellingPrice: 110,
      supplierId: 'sup-2',
      notes: 'عزل حتى 1000 فولت معتمد لفرق الصيانة الميدانية',
      updatedAt: hoursAgo(55),
    },
    {
      id: 'item-11',
      sku: 'SKU-1004',
      barcode: '6281001001045',
      name: 'طابعة ملصقات باركود حرارية مكتبية',
      category: 'إلكترونيات وشبكات',
      warehouseId: 'wh-main',
      location: 'A-01-06',
      unit: 'قطعة',
      quantity: 19,
      minStock: 8,
      maxStock: 35,
      costPrice: 145,
      sellingPrice: 205,
      supplierId: 'sup-1',
      notes: 'دقة طباعة 300 DPI مع منفذ شبكة LAN',
      updatedAt: hoursAgo(70),
    },
    {
      id: 'item-12',
      sku: 'SKU-4002',
      barcode: '6281004004022',
      name: 'زيت تشحيم هيدروليكي صناعي ISO VG 46',
      category: 'مواد أولية وخام',
      warehouseId: 'wh-south',
      location: 'S-04-02',
      unit: 'لتر',
      quantity: 0,
      minStock: 120,
      maxStock: 600,
      costPrice: 4.5,
      sellingPrice: 6.8,
      supplierId: 'sup-2',
      notes: 'نفد الرصيد بعد تجهيز عقد الصيانة الشهري',
      updatedAt: hoursAgo(80),
    },
  ];

  const movements: StockMovement[] = [
    {
      id: 'mov-1',
      referenceNo: 'IN-2026-0104',
      itemId: 'item-1',
      itemSku: 'SKU-1001',
      itemName: 'جهاز قارئ باركود لاسلكي ثنائي الأبعاد',
      unit: 'قطعة',
      type: 'in',
      quantityChange: 20,
      previousQty: 22,
      newQty: 42,
      warehouseId: 'wh-main',
      partyName: 'شركة الرافدين للتجهيزات التقنية',
      reason: 'توريد دفعة شراء رقم PO-441',
      createdBy: 'كريم عبد الله',
      createdAt: hoursAgo(3),
    },
    {
      id: 'mov-2',
      referenceNo: 'OUT-2026-0218',
      itemId: 'item-2',
      itemSku: 'SKU-1002',
      itemName: 'مبدل شبكة صناعي 24 منفذ جيجابت',
      unit: 'قطعة',
      type: 'out',
      quantityChange: -5,
      previousQty: 12,
      newQty: 7,
      warehouseId: 'wh-main',
      partyName: 'قسم البنية التحتية وتقنية المعلومات',
      reason: 'تجهيز توسعة شبكة المقر الإداري',
      createdBy: 'كريم عبد الله',
      createdAt: hoursAgo(6),
    },
    {
      id: 'mov-3',
      referenceNo: 'OUT-2026-0217',
      itemId: 'item-5',
      itemSku: 'SKU-2002',
      itemName: 'مجموعة رولمان بلي فولاذي مقاس 6205',
      unit: 'طقم',
      type: 'out',
      quantityChange: -14,
      previousQty: 14,
      newQty: 0,
      warehouseId: 'wh-main',
      partyName: 'ورشة الصيانة الميكانيكية',
      reason: 'صرف لأعمال العمرة الدورية لخطوط التعبئة',
      createdBy: 'كريم عبد الله',
      createdAt: hoursAgo(24),
    },
    {
      id: 'mov-4',
      referenceNo: 'ADJ-2026-0042',
      itemId: 'item-7',
      itemSku: 'SKU-3002',
      itemName: 'شريط تغليف لاصق شفاف صناعي 48 مم',
      unit: 'صندوق',
      type: 'adjustment',
      quantityChange: -2,
      previousQty: 13,
      newQty: 11,
      warehouseId: 'wh-raw',
      partyName: 'لجنة الجرد الفصلي',
      reason: 'تسوية جردية نتيجة تلف عبوتين أثناء المناولة',
      createdBy: 'سارة محمود',
      createdAt: hoursAgo(36),
    },
    {
      id: 'mov-5',
      referenceNo: 'TRF-2026-0019',
      itemId: 'item-9',
      itemSku: 'SKU-5001',
      itemName: 'منظم جهد كهربائي أوتوماتيكي 5 كيلو فولت',
      unit: 'قطعة',
      type: 'transfer',
      quantityChange: -4,
      previousQty: 20,
      newQty: 16,
      warehouseId: 'wh-main',
      targetWarehouseId: 'wh-south',
      partyName: 'مستودع الجنوب - البصرة',
      reason: 'تعزيز رصيد فرع البصرة حسب جدول التوزيع',
      createdBy: 'كريم عبد الله',
      createdAt: hoursAgo(48),
    },
    {
      id: 'mov-6',
      referenceNo: 'IN-2026-0103',
      itemId: 'item-8',
      itemSku: 'SKU-4001',
      itemName: 'حبيبات بولي إيثيلين عالي الكثافة HDPE',
      unit: 'كغم',
      type: 'in',
      quantityChange: 500,
      previousQty: 950,
      newQty: 1450,
      warehouseId: 'wh-raw',
      partyName: 'مصنع دجلة للتغليف والكرتون',
      reason: 'استلام شحنة مواد أولية مطابقة للمواصفات',
      createdBy: 'سارة محمود',
      createdAt: hoursAgo(62),
    },
    {
      id: 'mov-7',
      referenceNo: 'OUT-2026-0216',
      itemId: 'item-12',
      itemSku: 'SKU-4002',
      itemName: 'زيت تشحيم هيدروليكي صناعي ISO VG 46',
      unit: 'لتر',
      type: 'out',
      quantityChange: -200,
      previousQty: 200,
      newQty: 0,
      warehouseId: 'wh-south',
      partyName: 'مشروع المحطة الجنوبية',
      reason: 'سند صرف كامل الرصيد لمعدات الرفع الهيدروليكية',
      createdBy: 'حسين علي',
      createdAt: hoursAgo(80),
    },
  ];

  return {
    warehouses,
    suppliers,
    items,
    movements,
    nextVoucherSeq: {
      in: 105,
      out: 219,
      adjustment: 43,
      transfer: 20,
    },
  };
}

async function resolveDbPath(): Promise<string> {
  if (activeDbPath) return activeDbPath;
  try {
    await fs.mkdir(path.dirname(PRIMARY_DB_PATH), { recursive: true });
    const testHandle = await fs.open(PRIMARY_DB_PATH, 'a');
    await testHandle.close();
    activeDbPath = PRIMARY_DB_PATH;
    return activeDbPath;
  } catch {
    await fs.mkdir(path.dirname(FALLBACK_DB_PATH), { recursive: true });
    activeDbPath = FALLBACK_DB_PATH;
    return activeDbPath;
  }
}

async function readDb(): Promise<InventoryDatabase> {
  const dbPath = await resolveDbPath();
  try {
    const raw = await fs.readFile(dbPath, 'utf-8');
    if (!raw.trim()) {
      const seed = createSeedDatabase();
      await fs.writeFile(dbPath, JSON.stringify(seed, null, 2), 'utf-8');
      return seed;
    }
    return JSON.parse(raw) as InventoryDatabase;
  } catch {
    const seed = createSeedDatabase();
    await fs.writeFile(dbPath, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

async function writeDb(db: InventoryDatabase): Promise<void> {
  const dbPath = await resolveDbPath();
  const tempPath = `${dbPath}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), 'utf-8');
  await fs.rename(tempPath, dbPath);
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function generateVoucherRef(
  db: InventoryDatabase,
  type: MovementType
): string {
  const year = new Date().getFullYear();
  const seq = db.nextVoucherSeq[type];
  db.nextVoucherSeq[type] += 1;
  const prefix =
    type === 'in'
      ? 'IN'
      : type === 'out'
      ? 'OUT'
      : type === 'adjustment'
      ? 'ADJ'
      : 'TRF';
  return `${prefix}-${year}-${String(seq).padStart(4, '0')}`;
}

export function computeSummary(db: InventoryDatabase): InventorySummary {
  let totalUnits = 0;
  let totalCostValue = 0;
  let totalRetailValue = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  for (const item of db.items) {
    totalUnits += item.quantity;
    totalCostValue += item.quantity * item.costPrice;
    totalRetailValue += item.quantity * item.sellingPrice;
    const status = getStockStatus(item);
    if (status === 'low_stock') lowStockCount += 1;
    if (status === 'out_of_stock') outOfStockCount += 1;
  }

  const thirtyDaysAgo = Date.now() - 30 * 24 * 3600 * 1000;
  let movementsLast30Days = 0;
  let inMovementsCount = 0;
  let outMovementsCount = 0;

  for (const m of db.movements) {
    if (new Date(m.createdAt).getTime() >= thirtyDaysAgo) {
      movementsLast30Days += 1;
    }
    if (m.type === 'in') inMovementsCount += 1;
    if (m.type === 'out') outMovementsCount += 1;
  }

  return {
    totalItems: db.items.length,
    totalUnits,
    totalCostValue,
    totalRetailValue,
    lowStockCount,
    outOfStockCount,
    movementsLast30Days,
    inMovementsCount,
    outMovementsCount,
  };
}

export async function getInventorySnapshot(): Promise<{
  db: InventoryDatabase;
  summary: InventorySummary;
}> {
  return enqueue(async () => {
    const db = await readDb();
    return {
      db,
      summary: computeSummary(db),
    };
  });
}

export interface CreateItemInput {
  sku: string;
  barcode?: string;
  name: string;
  category: string;
  warehouseId: string;
  location: string;
  unit: string;
  quantity: number;
  minStock: number;
  maxStock: number;
  costPrice: number;
  sellingPrice: number;
  supplierId: string;
  notes?: string;
  createdBy?: string;
}

export async function createInventoryItem(
  input: CreateItemInput
): Promise<InventoryItem> {
  return enqueue(async () => {
    const db = await readDb();
    const skuClean = input.sku.trim().toUpperCase();
    if (!skuClean || !input.name.trim()) {
      throw new Error('رمز المادة واسم المادة حقول إلزامية.');
    }

    const duplicate = db.items.find(
      (it) => it.sku.toUpperCase() === skuClean && it.warehouseId === input.warehouseId
    );
    if (duplicate) {
      throw new Error(`رمز المادة ${skuClean} مسجل مسبقاً في هذا المخزن.`);
    }

    const now = new Date().toISOString();
    const qty = Math.max(0, Number(input.quantity) || 0);
    const newItem: InventoryItem = {
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      sku: skuClean,
      barcode: (input.barcode || '').trim() || `628${Date.now().toString().slice(-10)}`,
      name: input.name.trim(),
      category: input.category.trim(),
      warehouseId: input.warehouseId,
      location: input.location.trim() || 'غير محدد',
      unit: input.unit.trim() || 'قطعة',
      quantity: qty,
      minStock: Math.max(0, Number(input.minStock) || 0),
      maxStock: Math.max(0, Number(input.maxStock) || 100),
      costPrice: Math.max(0, Number(input.costPrice) || 0),
      sellingPrice: Math.max(0, Number(input.sellingPrice) || 0),
      supplierId: input.supplierId,
      notes: (input.notes || '').trim(),
      updatedAt: now,
    };

    db.items.unshift(newItem);

    if (qty > 0) {
      const supplier = db.suppliers.find((s) => s.id === input.supplierId);
      db.movements.unshift({
        id: `mov-${crypto.randomUUID().slice(0, 8)}`,
        referenceNo: generateVoucherRef(db, 'in'),
        itemId: newItem.id,
        itemSku: newItem.sku,
        itemName: newItem.name,
        unit: newItem.unit,
        type: 'in',
        quantityChange: qty,
        previousQty: 0,
        newQty: qty,
        warehouseId: newItem.warehouseId,
        partyName: supplier?.name || 'رصيد افتتاحي',
        reason: 'إدخال رصيد افتتاحي عند تعريف المادة',
        createdBy: (input.createdBy || 'مدير المخزن').trim(),
        createdAt: now,
      });
    }

    await writeDb(db);
    return newItem;
  });
}

export async function updateInventoryItem(
  id: string,
  patch: Partial<Omit<InventoryItem, 'id' | 'quantity' | 'updatedAt'>>
): Promise<InventoryItem> {
  return enqueue(async () => {
    const db = await readDb();
    const idx = db.items.findIndex((it) => it.id === id);
    if (idx === -1) {
      throw new Error('المادة المطلوبة غير موجودة.');
    }

    const current = db.items[idx];
    const nextSku = (patch.sku ?? current.sku).trim().toUpperCase();
    const nextWarehouse = patch.warehouseId ?? current.warehouseId;

    const duplicate = db.items.find(
      (it) => it.id !== id && it.sku.toUpperCase() === nextSku && it.warehouseId === nextWarehouse
    );
    if (duplicate) {
      throw new Error(`رمز المادة ${nextSku} مستخدم مسبقاً في المخزن المحدد.`);
    }

    const updated: InventoryItem = {
      ...current,
      sku: nextSku,
      barcode: patch.barcode !== undefined ? patch.barcode.trim() : current.barcode,
      name: patch.name !== undefined ? patch.name.trim() : current.name,
      category: patch.category !== undefined ? patch.category : current.category,
      warehouseId: nextWarehouse,
      location: patch.location !== undefined ? patch.location.trim() : current.location,
      unit: patch.unit !== undefined ? patch.unit : current.unit,
      minStock: patch.minStock !== undefined ? Math.max(0, Number(patch.minStock)) : current.minStock,
      maxStock: patch.maxStock !== undefined ? Math.max(0, Number(patch.maxStock)) : current.maxStock,
      costPrice: patch.costPrice !== undefined ? Math.max(0, Number(patch.costPrice)) : current.costPrice,
      sellingPrice:
        patch.sellingPrice !== undefined ? Math.max(0, Number(patch.sellingPrice)) : current.sellingPrice,
      supplierId: patch.supplierId !== undefined ? patch.supplierId : current.supplierId,
      notes: patch.notes !== undefined ? patch.notes.trim() : current.notes,
      updatedAt: new Date().toISOString(),
    };

    db.items[idx] = updated;
    await writeDb(db);
    return updated;
  });
}

export async function deleteInventoryItem(id: string): Promise<void> {
  return enqueue(async () => {
    const db = await readDb();
    const exists = db.items.some((it) => it.id === id);
    if (!exists) {
      throw new Error('المادة المطلوبة غير موجودة.');
    }
    db.items = db.items.filter((it) => it.id !== id);
    await writeDb(db);
  });
}

export interface RecordMovementInput {
  itemId: string;
  type: MovementType;
  quantity: number;
  targetWarehouseId?: string;
  partyName: string;
  reason: string;
  createdBy: string;
}

export async function recordStockMovement(
  input: RecordMovementInput
): Promise<StockMovement> {
  return enqueue(async () => {
    const db = await readDb();
    const itemIdx = db.items.findIndex((it) => it.id === input.itemId);
    if (itemIdx === -1) {
      throw new Error('المادة المحددة غير موجودة في السجل.');
    }

    const item = db.items[itemIdx];
    const qty = Number(input.quantity);
    if (!Number.isFinite(qty) || (input.type !== 'adjustment' && qty <= 0) || (input.type === 'adjustment' && qty < 0)) {
      throw new Error('يرجى إدخال كمية صحيحة صالحة للعملية.');
    }

    const now = new Date().toISOString();
    const previousQty = item.quantity;
    let newQty = previousQty;
    let quantityChange = 0;

    if (input.type === 'in') {
      newQty = previousQty + qty;
      quantityChange = qty;
    } else if (input.type === 'out') {
      if (qty > previousQty) {
        throw new Error(`الرصيد المتاح (${previousQty} ${item.unit}) لا يكفي لصرف (${qty} ${item.unit}).`);
      }
      newQty = previousQty - qty;
      quantityChange = -qty;
    } else if (input.type === 'adjustment') {
      // For direct adjustment, `quantity` is the new physical count
      newQty = qty;
      quantityChange = newQty - previousQty;
    } else if (input.type === 'transfer') {
      if (!input.targetWarehouseId || input.targetWarehouseId === item.warehouseId) {
        throw new Error('يجب اختيار مخزن مستلم مختلف عن المخزن المصدر.');
      }
      if (qty > previousQty) {
        throw new Error(`الرصيد المتاح (${previousQty} ${item.unit}) لا يكفي للتحويل.`);
      }
      const targetWh = db.warehouses.find((w) => w.id === input.targetWarehouseId);
      if (!targetWh) {
        throw new Error('المخزن المستلم غير موجود.');
      }

      newQty = previousQty - qty;
      quantityChange = -qty;

      // Credit destination warehouse SKU or clone item record there
      const targetItemIdx = db.items.findIndex(
        (it) => it.sku === item.sku && it.warehouseId === input.targetWarehouseId
      );
      if (targetItemIdx !== -1) {
        db.items[targetItemIdx] = {
          ...db.items[targetItemIdx],
          quantity: db.items[targetItemIdx].quantity + qty,
          updatedAt: now,
        };
      } else {
        db.items.unshift({
          ...item,
          id: `item-${crypto.randomUUID().slice(0, 8)}`,
          warehouseId: input.targetWarehouseId,
          location: 'منطقة الاستلام',
          quantity: qty,
          updatedAt: now,
        });
      }
    }

    db.items[itemIdx] = {
      ...item,
      quantity: newQty,
      updatedAt: now,
    };

    const targetWarehouse = input.targetWarehouseId
      ? db.warehouses.find((w) => w.id === input.targetWarehouseId)
      : undefined;

    const movement: StockMovement = {
      id: `mov-${crypto.randomUUID().slice(0, 8)}`,
      referenceNo: generateVoucherRef(db, input.type),
      itemId: item.id,
      itemSku: item.sku,
      itemName: item.name,
      unit: item.unit,
      type: input.type,
      quantityChange,
      previousQty,
      newQty,
      warehouseId: item.warehouseId,
      targetWarehouseId: input.targetWarehouseId,
      partyName:
        input.type === 'transfer'
          ? targetWarehouse?.name || input.partyName
          : input.partyName.trim() || 'حركة داخلية',
      reason: input.reason.trim() || 'حركة مخزنية مسجلة',
      createdBy: input.createdBy.trim() || 'أمين المخزن',
      createdAt: now,
    };

    db.movements.unshift(movement);
    await writeDb(db);
    return movement;
  });
}

export async function submitStocktakeBatch(input: {
  entries: Array<{ itemId: string; actualQty: number }>;
  reason: string;
  auditor: string;
}): Promise<{ adjustedCount: number; movements: StockMovement[] }> {
  return enqueue(async () => {
    const db = await readDb();
    const now = new Date().toISOString();
    const createdMovements: StockMovement[] = [];

    for (const entry of input.entries) {
      const idx = db.items.findIndex((it) => it.id === entry.itemId);
      if (idx === -1) continue;
      const item = db.items[idx];
      const actualQty = Math.max(0, Number(entry.actualQty));
      if (!Number.isFinite(actualQty) || actualQty === item.quantity) continue;

      const previousQty = item.quantity;
      const diff = actualQty - previousQty;

      db.items[idx] = {
        ...item,
        quantity: actualQty,
        updatedAt: now,
      };

      const mov: StockMovement = {
        id: `mov-${crypto.randomUUID().slice(0, 8)}`,
        referenceNo: generateVoucherRef(db, 'adjustment'),
        itemId: item.id,
        itemSku: item.sku,
        itemName: item.name,
        unit: item.unit,
        type: 'adjustment',
        quantityChange: diff,
        previousQty,
        newQty: actualQty,
        warehouseId: item.warehouseId,
        partyName: 'لجنة الجرد الفعلي',
        reason: input.reason.trim() || 'اعتماد مطابقة الجرد الفعلي للمخزن',
        createdBy: input.auditor.trim() || 'رئيس لجنة الجرد',
        createdAt: now,
      };

      db.movements.unshift(mov);
      createdMovements.push(mov);
    }

    if (createdMovements.length > 0) {
      await writeDb(db);
    }

    return {
      adjustedCount: createdMovements.length,
      movements: createdMovements,
    };
  });
}

export async function createWarehouse(input: {
  code: string;
  name: string;
  manager: string;
  location: string;
  capacityNote?: string;
}): Promise<Warehouse> {
  return enqueue(async () => {
    const db = await readDb();
    const codeClean = input.code.trim().toUpperCase();
    if (!codeClean || !input.name.trim()) {
      throw new Error('رمز المخزن واسم المخزن مطلوبان.');
    }
    if (db.warehouses.some((w) => w.code.toUpperCase() === codeClean)) {
      throw new Error(`رمز المخزن ${codeClean} مسجل مسبقاً.`);
    }
    const warehouse: Warehouse = {
      id: `wh-${crypto.randomUUID().slice(0, 8)}`,
      code: codeClean,
      name: input.name.trim(),
      manager: input.manager.trim() || 'غير محدد',
      location: input.location.trim() || 'غير محدد',
      capacityNote: (input.capacityNote || '').trim() || 'مخزن نشط',
    };
    db.warehouses.push(warehouse);
    await writeDb(db);
    return warehouse;
  });
}

export async function createSupplier(input: {
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email?: string;
  city: string;
  category: string;
}): Promise<Supplier> {
  return enqueue(async () => {
    const db = await readDb();
    const codeClean = input.code.trim().toUpperCase();
    if (!codeClean || !input.name.trim()) {
      throw new Error('رمز المورد واسم المورد مطلوبان.');
    }
    const supplier: Supplier = {
      id: `sup-${crypto.randomUUID().slice(0, 8)}`,
      code: codeClean,
      name: input.name.trim(),
      contactPerson: input.contactPerson.trim() || 'غير محدد',
      phone: input.phone.trim() || '—',
      email: (input.email || '').trim() || '—',
      city: input.city.trim() || 'بغداد',
      category: input.category.trim() || 'توريد عام',
    };
    db.suppliers.push(supplier);
    await writeDb(db);
    return supplier;
  });
}

export async function resetInventoryDatabase(): Promise<InventoryDatabase> {
  return enqueue(async () => {
    const seed = createSeedDatabase();
    await writeDb(seed);
    return seed;
  });
}
