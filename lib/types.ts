export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export type MovementType = 'in' | 'out' | 'adjustment' | 'transfer';

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  manager: string;
  location: string;
  capacityNote: string;
}

export interface Supplier {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  city: string;
  category: string;
}

export interface InventoryItem {
  id: string;
  sku: string;
  barcode: string;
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
  notes: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  referenceNo: string;
  itemId: string;
  itemSku: string;
  itemName: string;
  unit: string;
  type: MovementType;
  quantityChange: number;
  previousQty: number;
  newQty: number;
  warehouseId: string;
  targetWarehouseId?: string;
  partyName: string;
  reason: string;
  createdBy: string;
  createdAt: string;
}

export interface InventoryDatabase {
  warehouses: Warehouse[];
  suppliers: Supplier[];
  items: InventoryItem[];
  movements: StockMovement[];
  nextVoucherSeq: {
    in: number;
    out: number;
    adjustment: number;
    transfer: number;
  };
}

export interface InventorySummary {
  totalItems: number;
  totalUnits: number;
  totalCostValue: number;
  totalRetailValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  movementsLast30Days: number;
  inMovementsCount: number;
  outMovementsCount: number;
}

export const ITEM_CATEGORIES = [
  'إلكترونيات وشبكات',
  'قطع غيار وصيانة',
  'معدات مكتبية',
  'مواد أولية وخام',
  'مواد تعبئة وتغليف',
  'أجهزة كهربائية',
  'عدد وأدوات صناعية',
] as const;

export const ITEM_UNITS = [
  'قطعة',
  'صندوق',
  'كغم',
  'لتر',
  'متر',
  'رزمة',
  'طقم',
] as const;

export function getStockStatus(item: Pick<InventoryItem, 'quantity' | 'minStock'>): StockStatus {
  if (item.quantity <= 0) return 'out_of_stock';
  if (item.quantity <= item.minStock) return 'low_stock';
  return 'in_stock';
}

export function getStockStatusLabel(status: StockStatus): string {
  switch (status) {
    case 'in_stock':
      return 'متوفر';
    case 'low_stock':
      return 'تحت حد الطلب';
    case 'out_of_stock':
      return 'نفاد المخزون';
  }
}

export function getMovementTypeLabel(type: MovementType): string {
  switch (type) {
    case 'in':
      return 'إدخال مخزني';
    case 'out':
      return 'إخراج مخزني';
    case 'adjustment':
      return 'تسوية جردية';
    case 'transfer':
      return 'تحويل مخزني';
  }
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ' $';
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  // Format deterministically in UTC+3 (Asia/Baghdad, no DST) so SSR and client hydration always match
  const baghdad = new Date(date.getTime() + 3 * 60 * 60 * 1000);
  const yyyy = baghdad.getUTCFullYear();
  const mm = String(baghdad.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(baghdad.getUTCDate()).padStart(2, '0');
  const hours24 = baghdad.getUTCHours();
  const period = hours24 >= 12 ? 'م' : 'ص';
  const hours12 = String(hours24 % 12 || 12).padStart(2, '0');
  const mins = String(baghdad.getUTCMinutes()).padStart(2, '0');
  return `${yyyy}/${mm}/${dd} ${hours12}:${mins} ${period}`;
}
