import { NextRequest, NextResponse } from 'next/server';
import { createSupplier, getInventorySnapshot } from '@/lib/inventory-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const supplier = await createSupplier(body);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json(
      { supplier, ...snapshot.db, summary: snapshot.summary },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر إضافة المورد الجديد.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
