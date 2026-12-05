'use client';

import React, { useState } from 'react';
import { Building2, MapPin, Phone, Plus, Truck, User } from 'lucide-react';
import {
  ITEM_CATEGORIES,
  InventoryItem,
  Supplier,
  Warehouse,
  formatCurrency,
  formatNumber,
} from '@/lib/types';

interface WarehousesSuppliersViewProps {
  warehouses: Warehouse[];
  suppliers: Supplier[];
  items: InventoryItem[];
  onCreateWarehouse: (payload: {
    code: string;
    name: string;
    manager: string;
    location: string;
    capacityNote: string;
  }) => Promise<void>;
  onCreateSupplier: (payload: {
    code: string;
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    city: string;
    category: string;
  }) => Promise<void>;
}

export function WarehousesSuppliersView({
  warehouses,
  suppliers,
  items,
  onCreateWarehouse,
  onCreateSupplier,
}: WarehousesSuppliersViewProps) {
  const [activeTab, setActiveTab] = useState<'warehouses' | 'suppliers'>('warehouses');

  // Warehouse form
  const [whCode, setWhCode] = useState('');
  const [whName, setWhName] = useState('');
  const [whManager, setWhManager] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [whCapacity, setWhCapacity] = useState('');
  const [whSaving, setWhSaving] = useState(false);

  // Supplier form
  const [supCode, setSupCode] = useState('');
  const [supName, setSupName] = useState('');
  const [supContact, setSupContact] = useState('');
  const [supPhone, setSupPhone] = useState('');
  const [supEmail, setSupEmail] = useState('');
  const [supCity, setSupCity] = useState('بغداد');
  const [supCategory, setSupCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [supSaving, setSupSaving] = useState(false);

  const handleAddWarehouse = async (e: React.FormEvent) => {
    e.preventDefault();
    setWhSaving(true);
    try {
      await onCreateWarehouse({
        code: whCode,
        name: whName,
        manager: whManager,
        location: whLocation,
        capacityNote: whCapacity,
      });
      setWhCode('');
      setWhName('');
      setWhManager('');
      setWhLocation('');
      setWhCapacity('');
    } finally {
      setWhSaving(false);
    }
  };

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupSaving(true);
    try {
      await onCreateSupplier({
        code: supCode,
        name: supName,
        contactPerson: supContact,
        phone: supPhone,
        email: supEmail,
        city: supCity,
        category: supCategory,
      });
      setSupCode('');
      setSupName('');
      setSupContact('');
      setSupPhone('');
      setSupEmail('');
    } finally {
      setSupSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
        <button
          type="button"
          onClick={() => setActiveTab('warehouses')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeTab === 'warehouses'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>المخازن والمستودعات ({warehouses.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('suppliers')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md transition-colors ${
            activeTab === 'suppliers'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>الموردون المعتمدون ({suppliers.length})</span>
        </button>
      </div>

      {activeTab === 'warehouses' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
            {warehouses.map((wh) => {
              const whItems = items.filter((it) => it.warehouseId === wh.id);
              const totalQty = whItems.reduce((acc, it) => acc + it.quantity, 0);
              const totalValue = whItems.reduce(
                (acc, it) => acc + it.quantity * it.costPrice,
                0
              );

              return (
                <div
                  key={wh.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="text-xs font-mono text-slate-500">{wh.code}</div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">{wh.name}</h3>
                    <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <User className="w-3.5 h-3.5 text-slate-400" />
                        <span>أمين المخزن: {wh.manager}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{wh.location}</span>
                      </div>
                    </div>
                    <p className="mt-2.5 text-xs text-slate-500">{wh.capacityNote}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs tabular-nums">
                    <div>
                      <div className="text-slate-400">الأصناف</div>
                      <div className="font-bold text-slate-900">{formatNumber(whItems.length)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">الوحدات</div>
                      <div className="font-bold text-slate-900">{formatNumber(totalQty)}</div>
                    </div>
                    <div>
                      <div className="text-slate-400">القيمة</div>
                      <div className="font-bold text-slate-900">{formatCurrency(totalValue)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleAddWarehouse}
            className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <h3 className="text-sm font-bold text-slate-900">إضافة مخزن جديد</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">رمز المخزن</label>
              <input
                type="text"
                required
                value={whCode}
                onChange={(e) => setWhCode(e.target.value)}
                placeholder="WH-04"
                dir="ltr"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">اسم المستودع</label>
              <input
                type="text"
                required
                value={whName}
                onChange={(e) => setWhName(e.target.value)}
                placeholder="مستودع الشمال - أربيل"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">أمين المخزن المسؤول</label>
              <input
                type="text"
                required
                value={whManager}
                onChange={(e) => setWhManager(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">الموقع الجغرافي</label>
              <input
                type="text"
                required
                value={whLocation}
                onChange={(e) => setWhLocation(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">وصف السعة والتجهيز</label>
              <input
                type="text"
                value={whCapacity}
                onChange={(e) => setWhCapacity(e.target.value)}
                placeholder="مساحة تخزينية مبردة / رفوف ثقيلة"
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <button
              type="submit"
              disabled={whSaving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{whSaving ? 'جاري الإضافة...' : 'حفظ وإضافة المخزن'}</span>
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4 text-right font-semibold">الرمز</th>
                    <th className="py-3 px-3 text-right font-semibold">اسم المورد</th>
                    <th className="py-3 px-3 text-right font-semibold">مسؤول التواصل</th>
                    <th className="py-3 px-3 text-right font-semibold">التخصص</th>
                    <th className="py-3 px-3 text-right font-semibold">المدينة</th>
                    <th className="py-3 px-4 text-left font-semibold">الهاتف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {suppliers.map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-xs font-semibold text-slate-700 whitespace-nowrap">
                        {sup.code}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-900">{sup.name}</div>
                        <div className="text-xs text-slate-400 font-mono">{sup.email}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs text-slate-700">{sup.contactPerson}</td>
                      <td className="py-2.5 px-3 text-xs text-slate-600">{sup.category}</td>
                      <td className="py-2.5 px-3 text-xs text-slate-600">{sup.city}</td>
                      <td className="py-2.5 px-4 text-left font-mono text-xs text-slate-800 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {sup.phone}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form
            onSubmit={handleAddSupplier}
            className="xl:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">تسجيل مورد جديد</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">رمز المورد</label>
                <input
                  type="text"
                  required
                  value={supCode}
                  onChange={(e) => setSupCode(e.target.value)}
                  placeholder="SUP-105"
                  dir="ltr"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">المدينة</label>
                <input
                  type="text"
                  required
                  value={supCity}
                  onChange={(e) => setSupCity(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">اسم الشركة / المورد</label>
              <input
                type="text"
                required
                value={supName}
                onChange={(e) => setSupName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">الشخص المسؤول</label>
                <input
                  type="text"
                  required
                  value={supContact}
                  onChange={(e) => setSupContact(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">رقم الهاتف</label>
                <input
                  type="text"
                  required
                  value={supPhone}
                  onChange={(e) => setSupPhone(e.target.value)}
                  dir="ltr"
                  className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">البريد الإلكتروني</label>
              <input
                type="email"
                value={supEmail}
                onChange={(e) => setSupEmail(e.target.value)}
                dir="ltr"
                className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">مجال التوريد</label>
              <select
                value={supCategory}
                onChange={(e) => setSupCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:border-blue-600"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={supSaving}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{supSaving ? 'جاري التسجيل...' : 'حفظ وإضافة المورد'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
