'use client';

import React from 'react';
import { Download, Printer, RotateCcw } from 'lucide-react';
import {
  InventoryItem,
  InventorySummary,
  Supplier,
  Warehouse,
  formatCurrency,
  formatNumber,
  getStockStatus,
} from '@/lib/types';

interface ReportsViewProps {
  items: InventoryItem[];
  warehouses: Warehouse[];
  suppliers: Supplier[];
  summary: InventorySummary;
  onRequestReset: () => void;
}

export function ReportsView({
  items,
  warehouses,
  suppliers,
  summary,
  onRequestReset,
}: ReportsViewProps) {
  const reorderList = items
    .filter((it) => getStockStatus(it) !== 'in_stock')
    .map((it) => {
      const suggestedOrder = Math.max(0, it.maxStock - it.quantity);
      const estimatedCost = suggestedOrder * it.costPrice;
      const supplier = suppliers.find((s) => s.id === it.supplierId);
      const warehouse = warehouses.find((w) => w.id === it.warehouseId);
      return {
        ...it,
        suggestedOrder,
        estimatedCost,
        supplierName: supplier?.name || '—',
        warehouseName: warehouse?.name || '—',
      };
    });

  const totalReorderEstimate = reorderList.reduce((acc, r) => acc + r.estimatedCost, 0);

  const exportCsv = () => {
    const headers = [
      'رمز المادة',
      'الباركود',
      'اسم المادة',
      'التصنيف',
      'المخزن',
      'الموقع',
      'الوحدة',
      'الرصيد الحالي',
      'حد الطلب',
      'الحد الأعلى',
      'سعر التكلفة',
      'سعر البيع',
      'القيمة الدفترية',
    ];
    const rows = items.map((item) => {
      const whName = warehouses.find((w) => w.id === item.warehouseId)?.name || '';
      return [
        item.sku,
        item.barcode,
        item.name,
        item.category,
        whName,
        item.location,
        item.unit,
        item.quantity,
        item.minStock,
        item.maxStock,
        item.costPrice,
        item.sellingPrice,
        (item.quantity * item.costPrice).toFixed(2),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',');
    });

    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inventory-report-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h2 className="text-base font-bold text-slate-900">التقارير الرقابية وتصدير البيانات</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            تصدير جداول الخزين بصيغة Excel CSV عربية، طباعة تقارير طلبات الشراء المقترحة، وإدارة قاعدة البيانات
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>تصدير CSV (Excel)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>طباعة التقرير</span>
          </button>
          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة ضبط البيانات الافتراضية</span>
          </button>
        </div>
      </div>

      {/* Valuation Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">إجمالي التكلفة الدفترية للمخزون</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalCostValue)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">إجمالي القيمة البيعية المتوقعة</div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary.totalRetailValue)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">هامش الربح الإجمالي المقدر</div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrency(summary.totalRetailValue - summary.totalCostValue)}
          </div>
        </div>
      </div>

      {/* Reorder Purchase Plan */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              خطة إعادة التوريد وطلبات الشراء المقترحة ({reorderList.length} مواد)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              يتم احتساب الكمية المقترحة للوصول إلى الحد الأعلى الآمن لكل صنف
            </p>
          </div>
          <div className="text-left tabular-nums">
            <div className="text-xs text-slate-500">الكلفة التقديرية للتوريد</div>
            <div className="text-base font-bold text-slate-900">
              {formatCurrency(totalReorderEstimate)}
            </div>
          </div>
        </div>

        {reorderList.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            لا توجد طلبات شراء مقترحة؛ جميع المواد فوق حد إعادة الطلب.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 text-right font-semibold">رمز المادة</th>
                  <th className="py-2.5 px-3 text-right font-semibold">الصنف</th>
                  <th className="py-2.5 px-3 text-right font-semibold">المخزن</th>
                  <th className="py-2.5 px-3 text-right font-semibold">المورد المعتمد</th>
                  <th className="py-2.5 px-3 text-left font-semibold">الرصيد الحالي</th>
                  <th className="py-2.5 px-3 text-left font-semibold">الكمية المقترحة</th>
                  <th className="py-2.5 px-4 text-left font-semibold">التكلفة المقدرة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {reorderList.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {row.sku}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-slate-900">{row.name}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{row.warehouseName}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-600">{row.supplierName}</td>
                    <td className="py-2.5 px-3 text-left font-bold text-red-700 tabular-nums whitespace-nowrap">
                      {formatNumber(row.quantity)} {row.unit}
                    </td>
                    <td className="py-2.5 px-3 text-left font-bold text-blue-700 tabular-nums whitespace-nowrap">
                      +{formatNumber(row.suggestedOrder)} {row.unit}
                    </td>
                    <td className="py-2.5 px-4 text-left font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.estimatedCost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
