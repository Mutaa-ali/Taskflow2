import { NextResponse } from 'next/server';
import { getInventorySnapshot } from '@/lib/inventory-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { db, summary } = await getInventorySnapshot();
    return NextResponse.json({
      warehouses: db.warehouses,
      suppliers: db.suppliers,
      items: db.items,
      movements: db.movements,
      summary,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر تحميل بيانات المخزون.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
