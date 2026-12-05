import { NextRequest, NextResponse } from 'next/server';
import { createInventoryItem, getInventorySnapshot } from '@/lib/inventory-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const item = await createInventoryItem(body);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json({ item, ...snapshot.db, summary: snapshot.summary }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر إضافة المادة الجديدة.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
