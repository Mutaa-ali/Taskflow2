import { NextRequest, NextResponse } from 'next/server';
import { createWarehouse, getInventorySnapshot } from '@/lib/inventory-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const warehouse = await createWarehouse(body);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json(
      { warehouse, ...snapshot.db, summary: snapshot.summary },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر إضافة المخزن الجديد.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
