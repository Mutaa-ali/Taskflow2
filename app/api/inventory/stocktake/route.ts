import { NextRequest, NextResponse } from 'next/server';
import { getInventorySnapshot, submitStocktakeBatch } from '@/lib/inventory-store';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await submitStocktakeBatch(body);
    const snapshot = await getInventorySnapshot();
    return NextResponse.json({
      adjustedCount: result.adjustedCount,
      createdMovements: result.movements,
      ...snapshot.db,
      summary: snapshot.summary,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'تعذر اعتماد نتائج الجرد الفعلي.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
