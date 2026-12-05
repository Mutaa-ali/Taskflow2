'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeftRight,
  BarChart3,
  Boxes,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  LayoutDashboard,
  Menu,
  Package,
  Plus,
  X,
} from 'lucide-react';
import type {
  InventoryItem,
  InventorySummary,
  MovementType,
  StockMovement,
  Supplier,
  Warehouse,
} from '@/lib/types';
import { DashboardView } from './DashboardView';
import { ItemsLedgerView } from './ItemsLedgerView';
import { MovementsView } from './MovementsView';
import { StocktakeView } from './StocktakeView';
import { WarehousesSuppliersView } from './WarehousesSuppliersView';
import { ReportsView } from './ReportsView';
import {
  ConfirmModal,
  ItemCardDrawer,
  ItemFormModal,
  MovementFormModal,
  VoucherPrintModal,
} from './ModalsAndDrawers';

export type WorkspaceSection =
  | 'dashboard'
  | 'items'
  | 'movements'
  | 'stocktake'
  | 'warehouses'
  | 'reports';

export interface InventoryInitialPayload {
  warehouses: Warehouse[];
  suppliers: Supplier[];
  items: InventoryItem[];
  movements: StockMovement[];
  summary: InventorySummary;
}

const NAV_ITEMS: { key: WorkspaceSection; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'لوحة السيطرة', icon: <LayoutDashboard className="w-4 h-4" /> },
  { key: 'items', label: 'سجل المواد والأرصدة', icon: <Boxes className="w-4 h-4" /> },
  { key: 'movements', label: 'الحركات والسندات', icon: <ArrowLeftRight className="w-4 h-4" /> },
  { key: 'stocktake', label: 'الجرد الفعلي والتسوية', icon: <ClipboardCheck className="w-4 h-4" /> },
  { key: 'warehouses', label: 'المخازن والموردون', icon: <Building2 className="w-4 h-4" /> },
  { key: 'reports', label: 'التقارير والتصدير', icon: <BarChart3 className="w-4 h-4" /> },
];

export function InventoryApp({ initialData }: { initialData: InventoryInitialPayload }) {
  const [warehouses, setWarehouses] = useState<Warehouse[]>(initialData.warehouses);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initialData.suppliers);
  const [items, setItems] = useState<InventoryItem[]>(initialData.items);
  const [movements, setMovements] = useState<StockMovement[]>(initialData.movements);
  const [summary, setSummary] = useState<InventorySummary>(initialData.summary);

  const [section, setSection] = useState<WorkspaceSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals & Drawers
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [movementPrefill, setMovementPrefill] = useState<{
    itemId?: string;
    type?: MovementType;
  }>({});

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [printingMovement, setPrintingMovement] = useState<StockMovement | null>(null);
  const [deletingItem, setDeletingItem] = useState<InventoryItem | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [toast, setToast] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const applySnapshot = useCallback((data: InventoryInitialPayload) => {
    setWarehouses(data.warehouses);
    setSuppliers(data.suppliers);
    setItems(data.items);
    setMovements(data.movements);
    setSummary(data.summary);
  }, []);

  // Desktop keyboard shortcuts: Ctrl+K to search, Escape to close overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSection('items');
        setTimeout(() => searchInputRef.current?.focus(), 60);
      } else if (e.key === 'Escape') {
        setItemModalOpen(false);
        setMovementModalOpen(false);
        setSelectedItemId(null);
        setPrintingMovement(null);
        setDeletingItem(null);
        setResetConfirmOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSaveItem = async (payload: Record<string, unknown>, editingId?: string) => {
    const url = editingId ? `/api/inventory/items/${editingId}` : '/api/inventory/items';
    const method = editingId ? 'PATCH' : 'POST';
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر حفظ بيانات المادة.');
    applySnapshot(json);
    showToast(editingId ? 'تم تحديث بيانات المادة بنجاح.' : 'تمت إضافة المادة الجديدة إلى السجل.');
  };

  const handleDeleteItem = async () => {
    if (!deletingItem) return;
    const res = await fetch(`/api/inventory/items/${deletingItem.id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر حذف المادة.');
    applySnapshot(json);
    if (selectedItemId === deletingItem.id) setSelectedItemId(null);
    setDeletingItem(null);
    showToast('تم حذف المادة من سجل المخزون.');
  };

  const handleRecordMovement = async (payload: {
    itemId: string;
    type: MovementType;
    quantity: number;
    targetWarehouseId?: string;
    partyName: string;
    reason: string;
    createdBy: string;
  }) => {
    const res = await fetch('/api/inventory/movements', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر تسجيل الحركة المخزنية.');
    applySnapshot(json);
    showToast(`تم ترحيل السند المخزني ${json.movement?.referenceNo || ''} وتحديث الأرصدة.`);
  };

  const handleSubmitStocktake = async (payload: {
    entries: Array<{ itemId: string; actualQty: number }>;
    reason: string;
    auditor: string;
  }) => {
    const res = await fetch('/api/inventory/stocktake', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر اعتماد الجرد الفعلي.');
    applySnapshot(json);
    showToast(`تم اعتماد التسوية الجردية لعدد ${json.adjustedCount} أصناف.`);
    return json.adjustedCount as number;
  };

  const handleCreateWarehouse = async (payload: {
    code: string;
    name: string;
    manager: string;
    location: string;
    capacityNote: string;
  }) => {
    const res = await fetch('/api/inventory/warehouses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر إضافة المخزن.');
    applySnapshot(json);
    showToast('تمت إضافة المستودع الجديد بنجاح.');
  };

  const handleCreateSupplier = async (payload: {
    code: string;
    name: string;
    contactPerson: string;
    phone: string;
    email: string;
    city: string;
    category: string;
  }) => {
    const res = await fetch('/api/inventory/suppliers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر إضافة المورد.');
    applySnapshot(json);
    showToast('تم تسجيل المورد الجديد بنجاح.');
  };

  const handleResetDatabase = async () => {
    const res = await fetch('/api/inventory/reset', { method: 'POST' });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'تعذر إعادة الضبط.');
    applySnapshot(json);
    setResetConfirmOpen(false);
    showToast('تمت استعادة البيانات الافتراضية للمنظومة.');
  };

  const openQuickMovement = (itemId: string, type: MovementType) => {
    setMovementPrefill({ itemId, type });
    setMovementModalOpen(true);
  };

  const selectedItem = selectedItemId
    ? items.find((it) => it.id === selectedItemId) || null
    : null;

  const activeNavLabel = NAV_ITEMS.find((n) => n.key === section)?.label || '';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[260px] lg:flex-col lg:fixed lg:inset-y-0 lg:right-0 bg-slate-900 text-slate-100 border-l border-slate-800 no-print">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
            <Package className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            السيطرة على الخزين
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
          <div className="font-medium text-slate-200">بيئة سطح المكتب المكتبية</div>
          <div className="tabular-nums">
            {warehouses.length} مستودعات · {items.length} صنف نشط
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-slate-900/50"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-64 bg-slate-900 text-slate-100 h-full flex flex-col"
            >
              <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
                <span className="font-display text-base font-bold text-white">
                  السيطرة على الخزين
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-slate-400 hover:text-white"
                  aria-label="إغلاق القائمة"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <nav className="p-3 space-y-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setSection(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      section === item.key
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 lg:pr-[260px] min-w-0 flex flex-col">
        {/* Top Bar Contract */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="فتح القائمة"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">إدارة المستودعات</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-display font-bold text-slate-900 truncate">{activeNavLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMovementPrefill({ type: 'in' });
                setMovementModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>تسجيل حركة</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setItemModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة مادة</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            {section === 'dashboard' && (
              <DashboardView
                items={items}
                movements={movements}
                warehouses={warehouses}
                summary={summary}
                onQuickMovement={openQuickMovement}
                onOpenItemCard={(it) => setSelectedItemId(it.id)}
                onNavigate={(tab) => setSection(tab)}
              />
            )}

            {section === 'items' && (
              <ItemsLedgerView
                items={items}
                warehouses={warehouses}
                searchInputRef={searchInputRef}
                onOpenItemCard={(it) => setSelectedItemId(it.id)}
                onEditItem={(it) => {
                  setEditingItem(it);
                  setItemModalOpen(true);
                }}
                onDeleteItem={(it) => setDeletingItem(it)}
                onQuickMovement={openQuickMovement}
                onAddNewItem={() => {
                  setEditingItem(null);
                  setItemModalOpen(true);
                }}
              />
            )}

            {section === 'movements' && (
              <MovementsView
                movements={movements}
                warehouses={warehouses}
                onOpenNewMovement={() => {
                  setMovementPrefill({ type: 'in' });
                  setMovementModalOpen(true);
                }}
                onPrintVoucher={(mov) => setPrintingMovement(mov)}
              />
            )}

            {section === 'stocktake' && (
              <StocktakeView
                items={items}
                warehouses={warehouses}
                onSubmitStocktake={handleSubmitStocktake}
              />
            )}

            {section === 'warehouses' && (
              <WarehousesSuppliersView
                warehouses={warehouses}
                suppliers={suppliers}
                items={items}
                onCreateWarehouse={handleCreateWarehouse}
                onCreateSupplier={handleCreateSupplier}
              />
            )}

            {section === 'reports' && (
              <ReportsView
                items={items}
                warehouses={warehouses}
                suppliers={suppliers}
                summary={summary}
                onRequestReset={() => setResetConfirmOpen(true)}
              />
            )}
          </motion.div>
        </main>
      </div>

      {/* Toast Banner */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.16 }}
            className="fixed bottom-5 left-5 z-50 flex items-center gap-2.5 px-4 py-3 bg-slate-900 text-white text-xs font-medium rounded-lg shadow-lg border border-slate-700 no-print"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals & Drawers */}
      <ItemFormModal
        open={itemModalOpen}
        editingItem={editingItem}
        warehouses={warehouses}
        suppliers={suppliers}
        onClose={() => setItemModalOpen(false)}
        onSubmit={handleSaveItem}
      />

      <MovementFormModal
        open={movementModalOpen}
        items={items}
        warehouses={warehouses}
        initialItemId={movementPrefill.itemId}
        initialType={movementPrefill.type}
        onClose={() => setMovementModalOpen(false)}
        onSubmit={handleRecordMovement}
      />

      <ItemCardDrawer
        item={selectedItem}
        warehouses={warehouses}
        suppliers={suppliers}
        movements={movements}
        onClose={() => setSelectedItemId(null)}
        onQuickMovement={(id, t) => openQuickMovement(id, t)}
        onEdit={(it) => {
          setEditingItem(it);
          setItemModalOpen(true);
        }}
      />

      <VoucherPrintModal
        movement={printingMovement}
        warehouses={warehouses}
        onClose={() => setPrintingMovement(null)}
      />

      <ConfirmModal
        open={Boolean(deletingItem)}
        title="تأكيد حذف المادة"
        message={`هل أنت متأكد من حذف "${deletingItem?.name}" (${deletingItem?.sku}) من سجل المخزون؟ لا يمكن التراجع عن هذا الإجراء.`}
        confirmLabel="حذف المادة"
        danger
        onCancel={() => setDeletingItem(null)}
        onConfirm={handleDeleteItem}
      />

      <ConfirmModal
        open={resetConfirmOpen}
        title="إعادة ضبط قاعدة البيانات"
        message="سيتم مسح جميع التعديلات الحالية واستعادة الأصناف والسندات الافتراضية الأولية. هل ترغب بالمتابعة؟"
        confirmLabel="إعادة الضبط"
        danger
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={handleResetDatabase}
      />
    </div>
  );
}
