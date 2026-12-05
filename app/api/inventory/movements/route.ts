import { NextRequest, NextResponse } from 'next/server';
import { getInventorySnapshot, recordStockMovement } from '@/lib/inventory-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const movement = await recordStockMovement(body);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json(
      { movement, ...snapshot.db, summary: snapshot.summary },
      { status: 201 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر تسجيل الحركة المخزنية.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
