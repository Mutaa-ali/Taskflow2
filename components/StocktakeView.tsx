'use client';

import React, { useMemo, useState } from 'react';
import { ClipboardCheck, RotateCcw } from 'lucide-react';
import { InventoryItem, Warehouse, formatCurrency, formatNumber } from '@/lib/types';

interface StocktakeViewProps {
  items: InventoryItem[];
  warehouses: Warehouse[];
  onSubmitStocktake: (payload: {
    entries: Array<{ itemId: string; actualQty: number }>;
    reason: string;
    auditor: string;
  }) => Promise<number>;
}

export function StocktakeView({ items, warehouses, onSubmitStocktake }: StocktakeViewProps) {
  const [selectedWarehouseId, setSelectedWarehouseId] = useState(warehouses[0]?.id || 'all');
  const [auditor, setAuditor] = useState('لجنة الجرد المركزية');
  const [reason, setReason] = useState('مطابقة الجرد الدوري الشهري');
  const [counts, setCounts] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const scopedItems = useMemo(() => {
    return selectedWarehouseId === 'all'
      ? items
      : items.filter((it) => it.warehouseId === selectedWarehouseId);
  }, [items, selectedWarehouseId]);

  const discrepancies = useMemo(() => {
    let changedCount = 0;
    let totalVarianceValue = 0;
    for (const item of scopedItems) {
      const actual = Number(counts[item.id] ?? item.quantity);
      if (Number.isFinite(actual) && actual !== item.quantity) {
        changedCount += 1;
        totalVarianceValue += (actual - item.quantity) * item.costPrice;
      }
    }
    return { changedCount, totalVarianceValue };
  }, [scopedItems, counts]);

  const handleResetInputs = () => {
    setCounts({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (discrepancies.changedCount === 0) return;
    setSubmitting(true);
    try {
      const entries = scopedItems.map((item) => ({
        itemId: item.id,
        actualQty: Math.max(0, Number(counts[item.id] ?? item.quantity)),
      }));
      await onSubmitStocktake({ entries, reason, auditor });
      setCounts({});
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">جلسة الجرد الفعلي والتسوية المخزنية</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              أدخل الكميات الفعلية المعدودة على الرفوف ليتم احتساب الفروقات وإصدار سندات التسوية تلقائياً
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetInputs}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>مطابقة الدفتري</span>
            </button>
            <button
              type="submit"
              disabled={submitting || discrepancies.changedCount === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-40 transition-colors"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? 'جاري الترحيل...'
                  : `اعتماد التسوية (${discrepancies.changedCount} فروقات)`}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">المخزن الخاضع للجرد</label>
            <select
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            >
              <option value="all">جميع المخازن</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">اسم المدقق / اللجنة</label>
            <input
              type="text"
              required
              value={auditor}
              onChange={(e) => setAuditor(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">سبب / مرجع الجرد</label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2 flex flex-col justify-center">
            <span className="text-xs text-slate-500">الأثر المالي للفروقات</span>
            <span
              className={`text-sm font-bold tabular-nums ${
                discrepancies.totalVarianceValue > 0
                  ? 'text-emerald-700'
                  : discrepancies.totalVarianceValue < 0
                  ? 'text-red-700'
                  : 'text-slate-800'
              }`}
            >
              {discrepancies.totalVarianceValue >= 0 ? '+' : ''}
              {formatCurrency(discrepancies.totalVarianceValue)}
            </span>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
              <tr>
                <th className="py-3 px-4 text-right font-semibold">رمز المادة</th>
                <th className="py-3 px-3 text-right font-semibold">اسم المادة</th>
                <th className="py-3 px-3 text-right font-semibold">الموقع</th>
                <th className="py-3 px-3 text-left font-semibold">الرصيد الدفتري</th>
                <th className="py-3 px-3 text-center font-semibold">الجرد الفعلي</th>
                <th className="py-3 px-3 text-left font-semibold">الفرق</th>
                <th className="py-3 px-4 text-left font-semibold">قيمة الفرق</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {scopedItems.map((item) => {
                const rawVal = counts[item.id] ?? String(item.quantity);
                const actual = Math.max(0, Number(rawVal) || 0);
                const diff = actual - item.quantity;
                const diffVal = diff * item.costPrice;

                return (
                  <tr
                    key={item.id}
                    className={diff !== 0 ? 'bg-amber-50/40' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {item.sku}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{item.name}</td>
                    <td className="py-2.5 px-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {item.location}
                    </td>
                    <td className="py-2.5 px-3 text-left font-semibold text-slate-700 tabular-nums whitespace-nowrap">
                      {formatNumber(item.quantity)} {item.unit}
                    </td>
                    <td className="py-2 px-3 text-center whitespace-nowrap">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={rawVal}
                        onChange={(e) =>
                          setCounts((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        dir="ltr"
                        className="w-28 px-2.5 py-1.5 text-sm font-bold text-center tabular-nums bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      />
                    </td>
                    <td
                      className={`py-2.5 px-3 text-left font-bold tabular-nums whitespace-nowrap ${
                        diff > 0
                          ? 'text-emerald-700'
                          : diff < 0
                          ? 'text-red-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {diff > 0 ? `+${diff} زيادة` : diff < 0 ? `${diff} عجز` : 'مطابق'}
                    </td>
                    <td
                      className={`py-2.5 px-4 text-left font-semibold tabular-nums whitespace-nowrap ${
                        diffVal > 0
                          ? 'text-emerald-700'
                          : diffVal < 0
                          ? 'text-red-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {diff === 0 ? '—' : formatCurrency(diffVal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </form>
  );
}
