'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ArrowDownToLine,
  ArrowUpFromLine,
  ArrowLeftRight,
  SlidersHorizontal,
  Printer,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Package,
  MapPin,
  Barcode,
  Building2,
} from 'lucide-react';
import {
  ITEM_CATEGORIES,
  ITEM_UNITS,
  InventoryItem,
  MovementType,
  StockMovement,
  Supplier,
  Warehouse,
  formatCurrency,
  formatDateTime,
  formatNumber,
  getMovementTypeLabel,
  getStockStatus,
  getStockStatusLabel,
} from '@/lib/types';

interface ItemFormModalProps {
  open: boolean;
  editingItem: InventoryItem | null;
  warehouses: Warehouse[];
  suppliers: Supplier[];
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>, editingId?: string) => Promise<void>;
}

export function ItemFormModal({
  open,
  editingItem,
  warehouses,
  suppliers,
  onClose,
  onSubmit,
}: ItemFormModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <ItemFormContent
          key={editingItem?.id || 'new-item'}
          editingItem={editingItem}
          warehouses={warehouses}
          suppliers={suppliers}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

function ItemFormContent({
  editingItem,
  warehouses,
  suppliers,
  onClose,
  onSubmit,
}: Omit<ItemFormModalProps, 'open'>) {
  const [sku, setSku] = useState(() =>
    editingItem ? editingItem.sku : `SKU-${Math.floor(1000 + Math.random() * 8999)}`
  );
  const [barcode, setBarcode] = useState(() => editingItem?.barcode || '');
  const [name, setName] = useState(() => editingItem?.name || '');
  const [category, setCategory] = useState<string>(
    () => editingItem?.category || ITEM_CATEGORIES[0]
  );
  const [warehouseId, setWarehouseId] = useState(
    () => editingItem?.warehouseId || warehouses[0]?.id || ''
  );
  const [location, setLocation] = useState(() => editingItem?.location || 'A-01-01');
  const [unit, setUnit] = useState<string>(() => editingItem?.unit || ITEM_UNITS[0]);
  const [quantity, setQuantity] = useState(() =>
    editingItem ? String(editingItem.quantity) : '0'
  );
  const [minStock, setMinStock] = useState(() =>
    editingItem ? String(editingItem.minStock) : '10'
  );
  const [maxStock, setMaxStock] = useState(() =>
    editingItem ? String(editingItem.maxStock) : '100'
  );
  const [costPrice, setCostPrice] = useState(() =>
    editingItem ? String(editingItem.costPrice) : '0'
  );
  const [sellingPrice, setSellingPrice] = useState(() =>
    editingItem ? String(editingItem.sellingPrice) : '0'
  );
  const [supplierId, setSupplierId] = useState(
    () => editingItem?.supplierId || suppliers[0]?.id || ''
  );
  const [notes, setNotes] = useState(() => editingItem?.notes || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(
        {
          sku,
          barcode,
          name,
          category,
          warehouseId,
          location,
          unit,
          quantity: Number(quantity),
          minStock: Number(minStock),
          maxStock: Number(maxStock),
          costPrice: Number(costPrice),
          sellingPrice: Number(sellingPrice),
          supplierId,
          notes,
        },
        editingItem?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء حفظ البيانات.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 8 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-base font-bold text-slate-900">
            {editingItem ? 'تعديل بطاقة المادة' : 'تعريف مادة مخزنية جديدة'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {error && (
                <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    رمز المادة (SKU)
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الباركود (اختياري)
                  </label>
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="توليد تلقائي إن ترك فارغاً"
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    وحدة القياس
                  </label>
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {ITEM_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    اسم المادة أو الصنف
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="مثال: محرك كهربائي ثلاثي الطور"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    التصنيف
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {ITEM_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    المخزن / المستودع
                  </label>
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    موقع الرف / القاطع
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    dir="ltr"
                    placeholder="A-01-03"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    المورد المعتمد
                  </label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  >
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1">
                {!editingItem && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      الرصيد الافتتاحي
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                      dir="ltr"
                      className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    حد إعادة الطلب
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    الحد الأعلى
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={maxStock}
                    onChange={(e) => setMaxStock(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    سعر التكلفة ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={costPrice}
                    onChange={(e) => setCostPrice(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    سعر البيع ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  ملاحظات فنية ومواصفات التخزين
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="شروط الحفظ، التوافق الفني، أو تعليمات المناولة..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
                >
                  {submitting
                    ? 'جاري الحفظ...'
                    : editingItem
                    ? 'حفظ التعديلات'
                    : 'إضافة المادة للسجل'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
  );
}

interface MovementFormModalProps {
  open: boolean;
  items: InventoryItem[];
  warehouses: Warehouse[];
  initialItemId?: string;
  initialType?: MovementType;
  onClose: () => void;
  onSubmit: (payload: {
    itemId: string;
    type: MovementType;
    quantity: number;
    targetWarehouseId?: string;
    partyName: string;
    reason: string;
    createdBy: string;
  }) => Promise<void>;
}

export function MovementFormModal({
  open,
  items,
  warehouses,
  initialItemId,
  initialType = 'in',
  onClose,
  onSubmit,
}: MovementFormModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <MovementFormContent
          key={`${initialItemId || 'default'}-${initialType}`}
          items={items}
          warehouses={warehouses}
          initialItemId={initialItemId}
          initialType={initialType}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </AnimatePresence>
  );
}

function MovementFormContent({
  items,
  warehouses,
  initialItemId,
  initialType = 'in',
  onClose,
  onSubmit,
}: Omit<MovementFormModalProps, 'open'>) {
  const defaultItemId = initialItemId || items[0]?.id || '';
  const defaultItem = items.find((i) => i.id === defaultItemId);
  const defaultOtherWh = warehouses.find((w) => w.id !== defaultItem?.warehouseId);

  const [type, setType] = useState<MovementType>(initialType);
  const [itemId, setItemId] = useState(defaultItemId);
  const [quantity, setQuantity] = useState(() =>
    initialType === 'adjustment' && defaultItem ? String(defaultItem.quantity) : '1'
  );
  const [targetWarehouseId, setTargetWarehouseId] = useState(defaultOtherWh?.id || '');
  const [partyName, setPartyName] = useState('');
  const [reason, setReason] = useState('');
  const [createdBy, setCreatedBy] = useState('كريم عبد الله');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedItem = items.find((i) => i.id === itemId);
  const qtyNum = Number(quantity) || 0;
  const projectedBalance = !selectedItem
    ? 0
    : type === 'in'
    ? selectedItem.quantity + qtyNum
    : type === 'out' || type === 'transfer'
    ? selectedItem.quantity - qtyNum
    : qtyNum;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemId) return;
    setError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        itemId,
        type,
        quantity: Number(quantity),
        targetWarehouseId: type === 'transfer' ? targetWarehouseId : undefined,
        partyName,
        reason,
        createdBy,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذر تسجيل الحركة المخزنية.');
    } finally {
      setSubmitting(false);
    }
  };

  const typeTabs: { key: MovementType; label: string; icon: React.ReactNode }[] = [
    { key: 'in', label: 'إدخال (وارد)', icon: <ArrowDownToLine className="w-3.5 h-3.5" /> },
    { key: 'out', label: 'إخراج (صادر)', icon: <ArrowUpFromLine className="w-3.5 h-3.5" /> },
    { key: 'transfer', label: 'تحويل مخزني', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
    { key: 'adjustment', label: 'تسوية جردية', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 8 }}
        transition={{ duration: 0.18 }}
        className="relative z-10 w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-base font-bold text-slate-900">تسجيل حركة مخزنية / إصدار سند</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-3 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 bg-slate-100 rounded-lg">
                {typeTabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setType(tab.key);
                      if (tab.key === 'adjustment' && selectedItem) {
                        setQuantity(String(selectedItem.quantity));
                      }
                    }}
                    className={`flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      type === tab.key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  المادة المخزنية
                </label>
                <select
                  value={itemId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setItemId(nextId);
                    const nextItem = items.find((i) => i.id === nextId);
                    if (type === 'adjustment' && nextItem) {
                      setQuantity(String(nextItem.quantity));
                    }
                    const otherWh = warehouses.find((w) => w.id !== nextItem?.warehouseId);
                    setTargetWarehouseId(otherWh?.id || '');
                  }}
                  required
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {items.map((item) => {
                    const whName = warehouses.find((w) => w.id === item.warehouseId)?.name || '';
                    return (
                      <option key={item.id} value={item.id}>
                        {item.sku} — {item.name} ({whName} · الرصيد: {item.quantity} {item.unit})
                      </option>
                    );
                  })}
                </select>
              </div>

              {selectedItem && (
                <div className="grid grid-cols-3 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                  <div>
                    <div className="text-slate-500">الرصيد الحالي</div>
                    <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
                      {formatNumber(selectedItem.quantity)} {selectedItem.unit}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">المخزن الحالي</div>
                    <div className="mt-0.5 font-semibold text-slate-800 truncate">
                      {warehouses.find((w) => w.id === selectedItem.warehouseId)?.name}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">الرصيد بعد العملية</div>
                    <div
                      className={`mt-0.5 text-sm font-bold tabular-nums ${
                        projectedBalance < 0
                          ? 'text-red-600'
                          : projectedBalance <= selectedItem.minStock
                          ? 'text-amber-600'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatNumber(projectedBalance)} {selectedItem.unit}
                    </div>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {type === 'adjustment' ? 'الرصيد الفعلي الجديد' : 'الكمية'}
                  </label>
                  <input
                    type="number"
                    min={type === 'adjustment' ? '0' : '0.01'}
                    step="any"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    dir="ltr"
                    className="w-full px-3 py-2 text-sm font-semibold tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                {type === 'transfer' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      المخزن المستلم
                    </label>
                    <select
                      value={targetWarehouseId}
                      onChange={(e) => setTargetWarehouseId(e.target.value)}
                      required
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    >
                      {warehouses
                        .filter((w) => w.id !== selectedItem?.warehouseId)
                        .map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.name}
                          </option>
                        ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {type === 'in' ? 'الجهة الموردة' : type === 'out' ? 'الجهة المستلمة / القسم' : 'جهة التدقيق'}
                    </label>
                    <input
                      type="text"
                      value={partyName}
                      onChange={(e) => setPartyName(e.target.value)}
                      placeholder={
                        type === 'in'
                          ? 'مثال: شركة الرافدين للتجهيزات'
                          : type === 'out'
                          ? 'مثال: قسم الصيانة والإنتاج'
                          : 'لجنة الجرد الداخلي'
                      }
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    البيان / رقم أمر التوريد أو الصرف
                  </label>
                  <input
                    type="text"
                    required
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="مثال: سند تجهيز طلب رقم 408"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    أمين المخزن المسؤول
                  </label>
                  <input
                    type="text"
                    required
                    value={createdBy}
                    onChange={(e) => setCreatedBy(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={submitting || projectedBalance < 0}
                  className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'جاري التنفيذ...' : 'اعتماد وترحيل السند'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
  );
}

interface ItemCardDrawerProps {
  item: InventoryItem | null;
  warehouses: Warehouse[];
  suppliers: Supplier[];
  movements: StockMovement[];
  onClose: () => void;
  onQuickMovement: (itemId: string, type: MovementType) => void;
  onEdit: (item: InventoryItem) => void;
}

export function ItemCardDrawer({
  item,
  warehouses,
  suppliers,
  movements,
  onClose,
  onQuickMovement,
  onEdit,
}: ItemCardDrawerProps) {
  const warehouse = item ? warehouses.find((w) => w.id === item.warehouseId) : undefined;
  const supplier = item ? suppliers.find((s) => s.id === item.supplierId) : undefined;
  const itemMovements = item ? movements.filter((m) => m.itemId === item.id) : [];
  const status = item ? getStockStatus(item) : 'in_stock';
  const fillPercent = item && item.maxStock > 0 ? Math.min(100, Math.round((item.quantity / item.maxStock) * 100)) : 0;

  return (
    <AnimatePresence>
      {item && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
          />
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg bg-white border-r border-slate-200 h-full flex flex-col shadow-2xl"
          >
            <div className="flex items-start justify-between px-6 py-5 border-b border-slate-200 bg-slate-50/70">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
                  <span>{item.sku}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.category}</span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900 leading-snug">{item.name}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-3 gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs text-slate-500">الرصيد الحالي</div>
                  <div className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                    {formatNumber(item.quantity)} <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">القيمة الدفترية</div>
                  <div className="mt-1 text-xl font-bold text-slate-900 tabular-nums">
                    {formatCurrency(item.quantity * item.costPrice)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">حالة المخزون</div>
                  <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
                    {status === 'in_stock' && (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-700">{getStockStatusLabel(status)}</span>
                      </>
                    )}
                    {status === 'low_stock' && (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600" />
                        <span className="text-amber-700">{getStockStatusLabel(status)}</span>
                      </>
                    )}
                    {status === 'out_of_stock' && (
                      <>
                        <XCircle className="w-4 h-4 text-red-600" />
                        <span className="text-red-700">{getStockStatusLabel(status)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span>مستوى الامتلاء (الحد الأدنى: {item.minStock} · الأقصى: {item.maxStock})</span>
                  <span className="font-mono tabular-nums">{fillPercent}%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      status === 'out_of_stock'
                        ? 'bg-red-600'
                        : status === 'low_stock'
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm py-4 border-y border-slate-200">
                <div className="flex items-center gap-2 text-slate-600">
                  <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{warehouse?.name || 'غير محدد'}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-mono text-xs">{item.location}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Barcode className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-mono text-xs">{item.barcode}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <Package className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="truncate">{supplier?.name || 'مورد غير محدد'}</span>
                </div>
                <div className="text-xs text-slate-500">
                  التكلفة للوحدة: <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(item.costPrice)}</span>
                </div>
                <div className="text-xs text-slate-500">
                  سعر البيع: <span className="font-semibold text-slate-900 tabular-nums">{formatCurrency(item.sellingPrice)}</span>
                </div>
              </div>

              {item.notes && (
                <div>
                  <h3 className="text-xs font-semibold text-slate-500 mb-1">ملاحظات الصنف</h3>
                  <p className="text-sm text-slate-700 leading-relaxed">{item.notes}</p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-3">
                  سجل حركات المادة ({itemMovements.length})
                </h3>
                {itemMovements.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                    لا توجد حركات مسجلة لهذا الصنف حتى الآن.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {itemMovements.map((mov) => (
                      <div key={mov.id} className="px-4 py-3 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 font-semibold text-slate-900">
                            <span className="font-mono text-slate-600">{mov.referenceNo}</span>
                            <span aria-hidden="true">·</span>
                            <span>{getMovementTypeLabel(mov.type)}</span>
                          </div>
                          <div className="mt-0.5 text-slate-500 truncate">
                            {mov.partyName} · {mov.reason}
                          </div>
                          <div className="mt-0.5 text-slate-400 tabular-nums">{formatDateTime(mov.createdAt)}</div>
                        </div>
                        <div className="text-left shrink-0 tabular-nums">
                          <div
                            className={`font-bold text-sm ${
                              mov.quantityChange >= 0 ? 'text-emerald-700' : 'text-red-700'
                            }`}
                          >
                            {mov.quantityChange >= 0 ? `+${mov.quantityChange}` : mov.quantityChange} {mov.unit}
                          </div>
                          <div className="text-slate-500">الرصيد: {mov.newQty}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onQuickMovement(item.id, 'in')}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors"
                >
                  سند إدخال
                </button>
                <button
                  type="button"
                  onClick={() => onQuickMovement(item.id, 'out')}
                  disabled={item.quantity <= 0}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 transition-colors"
                >
                  سند إخراج
                </button>
              </div>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              >
                تعديل البطاقة
              </button>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

interface VoucherPrintModalProps {
  movement: StockMovement | null;
  warehouses: Warehouse[];
  onClose: () => void;
}

export function VoucherPrintModal({ movement, warehouses, onClose }: VoucherPrintModalProps) {
  if (!movement) return null;
  const warehouse = warehouses.find((w) => w.id === movement.warehouseId);
  const targetWarehouse = movement.targetWarehouseId
    ? warehouses.find((w) => w.id === movement.targetWarehouseId)
    : undefined;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px] no-print"
      />
      <div className="relative z-10 w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 no-print">
          <h2 className="text-base font-bold text-slate-900">معاينة السند المخزني</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة السند</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <div className="flex items-start justify-between pb-4 border-b-2 border-slate-900">
            <div>
              <div className="text-lg font-bold text-slate-900">نظام السيطرة على الخزين</div>
              <div className="text-xs text-slate-600 mt-0.5">
                {getMovementTypeLabel(movement.type)} رسمي
              </div>
            </div>
            <div className="text-left">
              <div className="text-xs text-slate-500">رقم السند</div>
              <div className="font-mono text-base font-bold text-slate-900">{movement.referenceNo}</div>
              <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {formatDateTime(movement.createdAt)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-slate-500">المخزن المصدر: </span>
              <span className="font-semibold text-slate-900">{warehouse?.name || '—'}</span>
            </div>
            {targetWarehouse ? (
              <div>
                <span className="text-slate-500">المخزن المستلم: </span>
                <span className="font-semibold text-slate-900">{targetWarehouse.name}</span>
              </div>
            ) : (
              <div>
                <span className="text-slate-500">الجهة المعنية: </span>
                <span className="font-semibold text-slate-900">{movement.partyName}</span>
              </div>
            )}
            <div>
              <span className="text-slate-500">أمين المخزن: </span>
              <span className="font-semibold text-slate-900">{movement.createdBy}</span>
            </div>
            <div>
              <span className="text-slate-500">البيان: </span>
              <span className="font-semibold text-slate-900">{movement.reason}</span>
            </div>
          </div>

          <table className="w-full text-sm border border-slate-300">
            <thead className="bg-slate-100 text-slate-700 text-xs">
              <tr>
                <th className="py-2.5 px-3 text-right border-b border-slate-300">رمز المادة</th>
                <th className="py-2.5 px-3 text-right border-b border-slate-300">اسم الصنف</th>
                <th className="py-2.5 px-3 text-left border-b border-slate-300">الرصيد السابق</th>
                <th className="py-2.5 px-3 text-left border-b border-slate-300">الكمية المتحركة</th>
                <th className="py-2.5 px-3 text-left border-b border-slate-300">الرصيد الجديد</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-3 px-3 font-mono text-xs border-b border-slate-200">{movement.itemSku}</td>
                <td className="py-3 px-3 font-semibold border-b border-slate-200">{movement.itemName}</td>
                <td className="py-3 px-3 text-left tabular-nums border-b border-slate-200">
                  {movement.previousQty} {movement.unit}
                </td>
                <td className="py-3 px-3 text-left font-bold tabular-nums border-b border-slate-200">
                  {movement.quantityChange >= 0 ? `+${movement.quantityChange}` : movement.quantityChange} {movement.unit}
                </td>
                <td className="py-3 px-3 text-left font-bold tabular-nums border-b border-slate-200">
                  {movement.newQty} {movement.unit}
                </td>
              </tr>
            </tbody>
          </table>

          <div className="grid grid-cols-3 gap-6 pt-8 text-xs text-slate-600 text-center">
            <div className="pt-4 border-t border-slate-300">توقيع أمين المخزن</div>
            <div className="pt-4 border-t border-slate-300">توقيع المستلم / المورد</div>
            <div className="pt-4 border-t border-slate-300">اعتماد الرقابة المخزنية</div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  danger = true,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const [busy, setBusy] = useState(false);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div onClick={onCancel} className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]" />
      <div className="relative z-10 w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
              } finally {
                setBusy(false);
              }
            }}
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg disabled:opacity-50 transition-colors ${
              danger ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-700 hover:bg-blue-800'
            }`}
          >
            {busy ? 'جاري التنفيذ...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
