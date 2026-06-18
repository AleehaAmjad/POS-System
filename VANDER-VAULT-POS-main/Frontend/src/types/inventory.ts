/** Product row shape used by POS and inventory UIs (API-backed). */
export type InventoryProductItem = {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  reorderLevel: number;
  price: number;
  category: string | { id: string | number; name: string };
  barcode: string;
  image?: string;
  image_url?: string;
};
