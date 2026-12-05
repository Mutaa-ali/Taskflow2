'use client';

import React from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Boxes,
  DollarSign,
  PackageX,
  TrendingUp,
} from 'lucide-react';
import {
  InventoryItem,
  InventorySummary,
  MovementType,
  StockMovement,
  Warehouse,
  formatCurrency,
  formatDateTime,
  formatNumber,
  getMovementTypeLabel,
  getStockStatus,
} from '@/lib/types';

interface DashboardViewProps {
  items: InventoryItem[];
  movements: StockMovement[];
  warehouses: Warehouse[];
  summary: InventorySummary;
  onQuickMovement: (itemId: string, type: MovementType) => void;
  onOpenItemCard: (item: InventoryItem) => void;
  onNavigate: (tab: 'items' | 'movements' | 'stocktake' | 'reports') => void;
}

export function DashboardView({
  items,
  movements,
  warehouses,
  summary,
  onQuickMovement,
  onOpenItemCard,
  onNavigate,
}: DashboardViewProps) {
  const alertItems = items
    .filter((it) => getStockStatus(it) !== 'in_stock')
    .sort((a, b) => a.quantity - b.quantity);

  const categoryMap = new Map<string, { value: number; count: number }>();
  for (const item of items) {
    const prev = categoryMap.get(item.category) || { value: 0, count: 0 };
    categoryMap.set(item.category, {
      value: prev.value + item.quantity * item.costPrice,
      count: prev.count + 1,
    });
  }
  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([category, stats]) => ({ category, ...stats }))
    .sort((a, b) => b.value - a.value);

  const recentMovements = movements.slice(0, 7);

  return (
    <div className="space-y-6">
      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>إجمالي الأصناف المسجلة</span>
            <Boxes className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatNumber(summary.totalItems)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            إجمالي الوحدات: {formatNumber(summary.totalUnits)} وحدة عبر {warehouses.length} مخازن
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>القيمة الإجمالية للخزين (التكلفة)</span>
            <DollarSign className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalCostValue)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            القيمة السوقية المقدرة: {formatCurrency(summary.totalRetailValue)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>تنبيهات حد الطلب والنواقص</span>
            {summary.outOfStockCount > 0 ? (
              <PackageX className="w-4 h-4 text-red-600" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div className="mt-2.5 flex items-baseline gap-3 tabular-nums">
            <span className="text-2xl font-bold text-slate-900">
              {formatNumber(summary.lowStockCount + summary.outOfStockCount)}
            </span>
            <span className="text-xs font-semibold text-red-700">
              ({summary.outOfStockCount} نفاد كامل)
            </span>
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {summary.lowStockCount} أصناف دون الحد الأدنى للطلب
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>حركات المخزون (آخر 30 يوماً)</span>
            <TrendingUp className="w-4 h-4 text-slate-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatNumber(summary.movementsLast30Days)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {summary.inMovementsCount} إدخال · {summary.outMovementsCount} إخراج مسجل
          </div>
        </div>
      </div>

      {/* Main Split: Urgent Reorder Table + Category Valuation */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                مواد تتطلب إعادة التوريد الفوري
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                الأصناف التي وصلت إلى الحد الأدنى أو نفدت من المستودعات
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('items')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0"
            >
              عرض سجل المواد
            </button>
          </div>

          {alertItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              جميع المواد ضمن المستويات الآمنة للخزين ولا توجد نواقص حالياً.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 text-right font-semibold">الصنف</th>
                    <th className="py-2.5 px-3 text-right font-semibold">المخزن</th>
                    <th className="py-2.5 px-3 text-left font-semibold">الرصيد / الحد</th>
                    <th className="py-2.5 px-4 text-left font-semibold">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {alertItems.map((item) => {
                    const whName =
                      warehouses.find((w) => w.id === item.warehouseId)?.name || '—';
                    const isOut = item.quantity <= 0;
                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => onOpenItemCard(item)}
                            className="text-right hover:text-blue-700 transition-colors"
                          >
                            <div className="font-semibold text-slate-900">{item.name}</div>
                            <div className="text-xs text-slate-500 font-mono">
                              {item.sku} · {item.location}
                            </div>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {whName}
                        </td>
                        <td className="py-2.5 px-3 text-left tabular-nums whitespace-nowrap">
                          <span
                            className={`font-bold ${
                              isOut ? 'text-red-700' : 'text-amber-700'
                            }`}
                          >
                            {formatNumber(item.quantity)}
                          </span>
                          <span className="text-xs text-slate-400">
                            {' '}
                            / {formatNumber(item.minStock)} {item.unit}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-left whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onQuickMovement(item.id, 'in')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200 bg-blue-50/50 rounded-md hover:bg-blue-100/70 transition-colors"
                          >
                            <ArrowDownToLine className="w-3.5 h-3.5" />
                            <span>توريد</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">توزيع قيمة الخزين حسب التصنيف</h2>
              <p className="text-xs text-slate-500 mt-0.5">التكلفة الدفترية الإجمالية لكل فئة</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
            >
              التقارير المالية
            </button>
          </div>

          <div className="mt-4 space-y-3.5">
            {categoryBreakdown.map((row) => {
              const pct =
                summary.totalCostValue > 0
                  ? Math.round((row.value / summary.totalCostValue) * 100)
                  : 0;
              return (
                <div key={row.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {row.category}{' '}
                      <span className="font-normal text-slate-400">({row.count} صنف)</span>
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(row.value)} · {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full"
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Movements */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">آخر السندات والحركات المخزنية</h2>
            <p className="text-xs text-slate-500 mt-0.5">أحدث عمليات الإدخال والإخراج والتسويات الجردية</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('movements')}
            className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
          >
            سجل الحركات الكامل
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 text-right font-semibold">رقم السند</th>
                <th className="py-2.5 px-3 text-right font-semibold">نوع الحركة</th>
                <th className="py-2.5 px-3 text-right font-semibold">المادة</th>
                <th className="py-2.5 px-3 text-right font-semibold">الجهة / البيان</th>
                <th className="py-2.5 px-3 text-left font-semibold">الكمية</th>
                <th className="py-2.5 px-4 text-left font-semibold">التاريخ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {recentMovements.map((mov) => (
                <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                    {mov.referenceNo}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium text-slate-700 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      {mov.type === 'in' ? (
                        <ArrowDownToLine className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <ArrowUpFromLine className="w-3.5 h-3.5 text-slate-500" />
                      )}
                      {getMovementTypeLabel(mov.type)}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="font-medium text-slate-900">{mov.itemName}</div>
                    <div className="text-xs text-slate-400 font-mono">{mov.itemSku}</div>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-600 max-w-xs truncate">
                    {mov.partyName} — {mov.reason}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-left font-bold tabular-nums whitespace-nowrap ${
                      mov.quantityChange >= 0 ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {mov.quantityChange >= 0 ? `+${mov.quantityChange}` : mov.quantityChange} {mov.unit}
                  </td>
                  <td className="py-2.5 px-4 text-left text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {formatDateTime(mov.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
