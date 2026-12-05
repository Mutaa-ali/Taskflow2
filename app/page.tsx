import { getInventorySnapshot } from '@/lib/inventory-store';
import { InventoryApp } from '@/components/InventoryApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { db, summary } = await getInventorySnapshot();

  return (
    <InventoryApp
      initialData={{
        warehouses: db.warehouses,
        suppliers: db.suppliers,
        items: db.items,
        movements: db.movements,
        summary,
      }}
    />
  );
}
