'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Plus,
  Printer,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  MovementType,
  StockMovement,
  Warehouse,
  formatDateTime,
  formatNumber,
  getMovementTypeLabel,
} from '@/lib/types';

interface MovementsViewProps {
  movements: StockMovement[];
  warehouses: Warehouse[];
  onOpenNewMovement: () => void;
  onPrintVoucher: (movement: StockMovement) => void;
}

export function MovementsView({
  movements,
  warehouses,
  onOpenNewMovement,
  onPrintVoucher,
}: MovementsViewProps) {
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MovementType>('all');
  const [warehouseFilter, setWarehouseFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return movements.filter((m) => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (
        warehouseFilter !== 'all' &&
        m.warehouseId !== warehouseFilter &&
        m.targetWarehouseId !== warehouseFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${m.referenceNo} ${m.itemSku} ${m.itemName} ${m.partyName} ${m.reason} ${m.createdBy}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [movements, query, typeFilter, warehouseFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[260px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث برقم السند، اسم المادة، الجهة، أو أمين المخزن..."
              className="w-full pr-9 pl-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-2.5">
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

            <button
              type="button"
              onClick={onOpenNewMovement}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>إصدار سند جديد</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { key: 'all', label: 'كل السندات' },
              { key: 'in', label: 'سندات الإدخال' },
              { key: 'out', label: 'سندات الإخراج' },
              { key: 'transfer', label: 'التحويلات' },
              { key: 'adjustment', label: 'التسويات الجردية' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setTypeFilter(tab.key as typeof typeFilter)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 tabular-nums">
            إجمالي السندات المطابقة: {formatNumber(filtered.length)}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            لا توجد حركات مخزنية مطابقة لمعايير التصفية المحددة.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 text-right font-semibold">رقم السند</th>
                  <th className="py-3 px-3 text-right font-semibold">النوع</th>
                  <th className="py-3 px-3 text-right font-semibold">المادة</th>
                  <th className="py-3 px-3 text-right font-semibold">المخزن</th>
                  <th className="py-3 px-3 text-right font-semibold">الجهة والبيان</th>
                  <th className="py-3 px-3 text-left font-semibold">التغير</th>
                  <th className="py-3 px-3 text-left font-semibold">الرصيد بعد</th>
                  <th className="py-3 px-3 text-left font-semibold">التاريخ</th>
                  <th className="py-3 px-4 text-left font-semibold">طباعة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((mov) => {
                  const whName = warehouses.find((w) => w.id === mov.warehouseId)?.name || '—';
                  const targetName = mov.targetWarehouseId
                    ? warehouses.find((w) => w.id === mov.targetWarehouseId)?.name
                    : undefined;

                  return (
                    <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {mov.referenceNo}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-semibold whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          {mov.type === 'in' && <ArrowDownToLine className="w-3.5 h-3.5 text-emerald-600" />}
                          {mov.type === 'out' && <ArrowUpFromLine className="w-3.5 h-3.5 text-red-600" />}
                          {mov.type === 'transfer' && <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />}
                          {mov.type === 'adjustment' && <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />}
                          <span>{getMovementTypeLabel(mov.type)}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{mov.itemName}</div>
                        <div className="text-xs text-slate-400 font-mono">{mov.itemSku}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <div>{whName}</div>
                        {targetName && <div className="text-blue-700">← {targetName}</div>}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-600 max-w-xs">
                        <div className="font-medium text-slate-800 truncate">{mov.partyName}</div>
                        <div className="text-slate-500 truncate">{mov.reason} · {mov.createdBy}</div>
                      </td>
                      <td
                        className={`py-2.5 px-3 text-left font-bold tabular-nums whitespace-nowrap ${
                          mov.quantityChange >= 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {mov.quantityChange >= 0 ? `+${mov.quantityChange}` : mov.quantityChange} {mov.unit}
                      </td>
                      <td className="py-2.5 px-3 text-left text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatNumber(mov.previousQty)} ←{' '}
                        <span className="font-bold text-slate-900">{formatNumber(mov.newQty)}</span>
                      </td>
                      <td className="py-2.5 px-3 text-left text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(mov.createdAt)}
                      </td>
                      <td className="py-2.5 px-4 text-left whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onPrintVoucher(mov)}
                          title="معاينة وطباعة السند"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 transition-colors"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>سند</span>
                        </button>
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
