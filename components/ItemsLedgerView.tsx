'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  ITEM_CATEGORIES,
  InventoryItem,
  MovementType,
  StockStatus,
  Warehouse,
  formatCurrency,
  formatNumber,
  getStockStatus,
  getStockStatusLabel,
} from '@/lib/types';

interface ItemsLedgerViewProps {
  items: InventoryItem[];
  warehouses: Warehouse[];
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenItemCard: (item: InventoryItem) => void;
  onEditItem: (item: InventoryItem) => void;
  onDeleteItem: (item: InventoryItem) => void;
  onQuickMovement: (itemId: string, type: MovementType) => void;
  onAddNewItem: () => void;
}

export function ItemsLedgerView({
  items,
  warehouses,
  searchInputRef,
  onOpenItemCard,
  onEditItem,
  onDeleteItem,
  onQuickMovement,
  onAddNewItem,
}: ItemsLedgerViewProps) {
  const [query, setQuery] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StockStatus>('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name' | 'qty_asc' | 'value_desc'>('updated');

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (warehouseFilter !== 'all' && item.warehouseId !== warehouseFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      const status = getStockStatus(item);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (q) {
        const hay = `${item.sku} ${item.barcode} ${item.name} ${item.location} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name, 'ar');
      if (sortBy === 'qty_asc') return a.quantity - b.quantity;
      if (sortBy === 'value_desc') return b.quantity * b.costPrice - a.quantity * a.costPrice;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [items, query, warehouseFilter, categoryFilter, statusFilter, sortBy]);

  const counts = useMemo(() => {
    let inStock = 0;
    let low = 0;
    let out = 0;
    for (const item of items) {
      const s = getStockStatus(item);
      if (s === 'in_stock') inStock += 1;
      else if (s === 'low_stock') low += 1;
      else out += 1;
    }
    return { all: items.length, inStock, low, out };
  }, [items]);

  return (
    <div className="space-y-4">
      {/* Workspace Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث بالاسم، رمز SKU، الباركود، أو موقع الرف... (اختصار Ctrl+K)"
              className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            >
              <option value="all">جميع المخازن</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            >
              <option value="all">جميع التصنيفات</option>
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            >
              <option value="updated">الأحدث تحديثاً</option>
              <option value="name">ترتيب أبجدي</option>
              <option value="qty_asc">الأقل رصيداً أولاً</option>
              <option value="value_desc">الأعلى قيمة مالية</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { key: 'all', label: `الكل (${counts.all})` },
              { key: 'in_stock', label: `متوفر (${counts.inStock})` },
              { key: 'low_stock', label: `تحت حد الطلب (${counts.low})` },
              { key: 'out_of_stock', label: `نفاد المخزون (${counts.out})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key as typeof statusFilter)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 tabular-nums">
            عرض {formatNumber(filteredItems.length)} من أصل {formatNumber(items.length)} صنف
          </div>
        </div>
      </div>

      {/* High-Density Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-700">
              لا توجد أصناف مطابقة لمعايير البحث أو التصفية الحالية.
            </p>
            <button
              type="button"
              onClick={onAddNewItem}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مادة جديدة</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 text-right font-semibold">رمز المادة</th>
                  <th className="py-3 px-3 text-right font-semibold">اسم المادة والتصنيف</th>
                  <th className="py-3 px-3 text-right font-semibold">المخزن / الرف</th>
                  <th className="py-3 px-3 text-left font-semibold">الرصيد</th>
                  <th className="py-3 px-3 text-left font-semibold">حد الطلب</th>
                  <th className="py-3 px-3 text-left font-semibold">سعر التكلفة</th>
                  <th className="py-3 px-3 text-left font-semibold">القيمة</th>
                  <th className="py-3 px-3 text-right font-semibold">الحالة</th>
                  <th className="py-3 px-4 text-left font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredItems.map((item) => {
                  const warehouse = warehouses.find((w) => w.id === item.warehouseId);
                  const status = getStockStatus(item);
                  const rowValue = item.quantity * item.costPrice;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/90 transition-colors group"
                    >
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="py-2.5 px-3">
                        <button
                          type="button"
                          onClick={() => onOpenItemCard(item)}
                          className="text-right hover:text-blue-700 transition-colors"
                        >
                          <div className="font-semibold text-slate-900">{item.name}</div>
                          <div className="text-xs text-slate-500">
                            {item.category} · {item.barcode}
                          </div>
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <div className="font-medium text-slate-800">{warehouse?.name || '—'}</div>
                        <div className="font-mono text-slate-400">رف {item.location}</div>
                      </td>
                      <td className="py-2.5 px-3 text-left font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNumber(item.quantity)}{' '}
                        <span className="text-xs font-normal text-slate-500">{item.unit}</span>
                      </td>
                      <td className="py-2.5 px-3 text-left text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatNumber(item.minStock)}
                      </td>
                      <td className="py-2.5 px-3 text-left text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatCurrency(item.costPrice)}
                      </td>
                      <td className="py-2.5 px-3 text-left font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(rowValue)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-xs font-semibold">
                        {status === 'in_stock' && (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>{getStockStatusLabel(status)}</span>
                          </span>
                        )}
                        {status === 'low_stock' && (
                          <span className="inline-flex items-center gap-1.5 text-amber-700">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{getStockStatusLabel(status)}</span>
                          </span>
                        )}
                        {status === 'out_of_stock' && (
                          <span className="inline-flex items-center gap-1.5 text-red-700">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>{getStockStatusLabel(status)}</span>
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-left whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onQuickMovement(item.id, 'in')}
                            title="سند إدخال"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onQuickMovement(item.id, 'out')}
                            disabled={item.quantity <= 0}
                            title="سند إخراج"
                            className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-30 rounded-md transition-colors"
                          >
                            <ArrowUpFromLine className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenItemCard(item)}
                            title="بطاقة المادة"
                            className="p-1.5 text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditItem(item)}
                            title="تعديل"
                            className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteItem(item)}
                            title="حذف"
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
