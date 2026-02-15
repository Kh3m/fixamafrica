export interface ProductSpecification {
  key: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  original_price: number | null;
  cost_price: number;
  category: string;
  collection: string;
  stock: number;
  status: 'active' | 'draft' | 'archived';
  images: string[];
  rating: number;
  reviews_count: number;
  variations: string[] | null;
  specifications: ProductSpecification[] | null;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string | null;
  };
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  sort_order: number;
  created_at: string;
}

export interface OrderWithItems {
  id: string;
  order_number: string;
  user_id: string;
  status: string;
  payment_method: string | null;
  payment_status: string | null;
  subtotal: number;
  delivery_fee: number;
  total: number;
  shipping_address: any;
  notes: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  customer?: {
    full_name: string | null;
    email: string;
  };
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  product_image: string | null;
  quantity: number;
  price: number;
  variation: string | null;
}

// FIFO Inventory Management Types
export interface InventoryBatch {
  id: string;
  product_id: string;
  quantity_available: number;
  cost_price: number;
  created_at: string;
  updated_at: string;
}

export interface BatchAllocation {
  id: string;
  order_item_id: string;
  batch_id: string;
  quantity: number;
  cost_price_at_time: number;
  created_at: string;
}

export interface InventoryBatchWithProduct extends InventoryBatch {
  product?: {
    name: string;
    price: number;
  };
}
