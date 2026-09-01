export interface ProductCustomField {
  id: number;
  field_name: string;
  placeholder?: string | null;
  field_type: 'text' | 'select';
  options?: string | null; // خيارات مفصولة بفاصلة، لنوع select فقط
  required: boolean;
  sort_order: number;
}

export interface ProductBundleTier {
  id: number;
  quantity: number;
  price: number;
  title?: string | null; // نص العرض المخصص أو النص المساعد (مثال: الأكثر طلباً، وفر 5000، قطعة + هدية)
  sort_order: number;
}

export type ProductQuantityMode = 'simple' | 'bundle' | 'none';
export type ProductThemeColor = 'walnut' | 'ocean-blue';

export interface RolemallProduct {
  id: string | number;
  title: string;
  price: number;
  old_price?: number | null;
  image: string;
  images?: string[];
  category?: string;
  category_id?: string | number;
  description?: string;
  vendor?: string;
  sku?: string;
  available?: boolean;
  stock?: number;
  features?: string[];
  // خاصة بالمنتجات اليدوية (Supabase) — اختيارية حتى لا تؤثر على منتجات الأفليت
  quantityMode?: ProductQuantityMode;
  customFields?: ProductCustomField[];
  bundles?: ProductBundleTier[];
  themeColor?: ProductThemeColor;
}

export interface RolemallCategory {
  id: string | number;
  name: string;
  slug?: string;
  image?: string;
  count?: number;
}

export interface ProductsResponse {
  products: RolemallProduct[];
  total?: number;
  page?: number;
  limit?: number;
  hasMore?: boolean;
}

export interface OrderPayload {
  orderId?: string;
  cus_name: string;
  cus_num1: string;
  capetel: string;
  address: string;
  note?: string;
  item_id: string | number;
  product_name: string;
  unit_price: number;
  count: number;
  all_price: number;
  fbc?: string;
  fbp?: string;
}

export interface OrderDetails {
  orderId: string;
  product: {
    id: string | number;
    title: string;
    image?: string;
    price: number;
  };
  quantity: number;
  name: string;
  phone: string;
  governorate: string;
  address: string;
  totalPrice: number;
  createdAt?: string;
}

export interface OrderResult {
  success: boolean;
  orderId?: string;
  message?: string;
  error?: string;
  duplicate?: boolean;
}

export type PolicyType = 'privacy' | 'terms' | 'returns' | 'about';

export interface SSRRoute {
  view: 'home' | 'product' | 'thank-you' | '404' | 'unavailable';
  productId?: string;
  orderId?: string;
  category?: string;
  search?: string;
  page?: number;
}

export interface SSRData {
  route: SSRRoute;
  categories?: RolemallCategory[];
  products?: RolemallProduct[];
  hasMore?: boolean;
  page?: number;
  selectedProduct?: RolemallProduct | null;
  selectedOrder?: OrderDetails | null;
  selectedCategory?: string;
  searchQuery?: string;
}
