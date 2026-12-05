import { NextResponse } from 'next/server';
import { getInventorySnapshot, resetInventoryDatabase } from '@/lib/inventory-store';

export async function POST() {
  try {
    await resetInventoryDatabase();
    const snapshot = await getInventorySnapshot();
    return NextResponse.json({ ...snapshot.db, summary: snapshot.summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر إعادة تعيين البيانات.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
