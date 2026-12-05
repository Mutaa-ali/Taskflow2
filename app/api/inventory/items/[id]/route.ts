import { NextRequest, NextResponse } from 'next/server';
import {
  deleteInventoryItem,
  getInventorySnapshot,
  updateInventoryItem,
} from '@/lib/inventory-store';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const item = await updateInventoryItem(id, body);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json({ item, ...snapshot.db, summary: snapshot.summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر تحديث بيانات المادة.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteInventoryItem(id);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json({ ...snapshot.db, summary: snapshot.summary });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر حذف المادة.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
