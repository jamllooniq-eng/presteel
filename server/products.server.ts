/**
 * Products Server-Side Adapter (مصدر بيانات المنتجات — برستيل)
 * =========================================================
 * بديل عن server/rolemall.server.ts (الأفليت).
 * يقرأ المنتجات من قاعدة بيانات Supabase التي يديرها صاحب المتجر يدويًا
 * عبر لوحة /admin، بدلاً من جلبها من RoleMall API.
 *
 * مهم جدًا: يحافظ هذا الملف على نفس تواقيع الدوال (function signatures)
 * الموجودة في rolemall.server.ts بالضبط، حتى يبقى بقية الكود
 * (SSR, الفورم, الكاش, صفحة المنتج) يعمل دون أي تعديل إضافي.
 */

import { RolemallProduct, RolemallCategory, ProductsResponse } from '../src/types';
import { getSupabaseClient } from './supabase.server';

export interface ProductDetailsResult {
  product: RolemallProduct | null;
  status: 'found' | 'not_found' | 'temporarily_unavailable';
}

const FALLBACK_PRODUCTS: RolemallProduct[] = [
  {
    id: 1,
    title: 'قلادة الاسم بالخط العربي المطلية بالذهب عيار 18',
    price: 25000,
    old_price: 35000,
    image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=800&q=80',
    ],
    category: 'قلائد وسلاسل',
    description: 'قلادة مخصصة بتصميم اسمك أو اسم من تحب بالخط العربي الكلاسيكي، مطلية بالذهب ومقاومة للصدأ وتغير اللون.',
    features: [
      'مقاومة للماء والصدأ',
      'صياغة دقيقة بالليزر',
      'تغليف هدايا فاخر مجاناً',
      'ضمان ثبات اللون لمدة سنة',
    ],
    available: true,
    quantityMode: 'simple',
    customFields: [
      {
        id: 1,
        field_name: 'الاسم المطلوب نقشه',
        placeholder: 'اكتب الاسم هنا (مثال: مريم أو أحمد)',
        field_type: 'text',
        required: true,
        sort_order: 1,
      },
      {
        id: 2,
        field_name: 'نوع الخط العربي',
        placeholder: null,
        field_type: 'select',
        options: 'الخط الديواني الفاخر,الخط الكوفي الأنيق,خط الرقعة العصري',
        required: true,
        sort_order: 2,
      },
      {
        id: 3,
        field_name: 'لون الطلاء',
        placeholder: null,
        field_type: 'select',
        options: 'ذهبي ملكي,فضي براق,روز جولد',
        required: true,
        sort_order: 3,
      },
    ],
  },
  {
    id: 2,
    title: 'سوار ستيل فاخر بالنقش الثنائي بالليزر',
    price: 20000,
    old_price: 28000,
    image: 'https://images.unsplash.com/photo-1611591475102-450e7ad5c555?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1611591475102-450e7ad5c555?auto=format&fit=crop&w=800&q=80',
    ],
    category: 'أساور ومحابس',
    description: 'سوار ستينلس ستيل فاخر منقوش بالاسم أو التاريخ أو عبارة خاصة من الداخل والخارج حسب رغبتك.',
    features: [
      'فولاذ طبي مقاوم للحساسية 316L',
      'حفر عميق لا يزول',
      'مقاس مريح قابل للتعديل',
    ],
    available: true,
    quantityMode: 'bundle',
    bundles: [
      { id: 1, quantity: 1, price: 20000, title: 'قطعة واحدة', sort_order: 1 },
      { id: 2, quantity: 2, price: 32000, title: 'الأكثر طلباً (وفر 8,000)', sort_order: 2 },
      { id: 3, quantity: 3, price: 42000, title: 'عرض العائلة (وفر 18,000)', sort_order: 3 },
    ],
    customFields: [
      {
        id: 4,
        field_name: 'النص المنقوش من الخارج',
        placeholder: 'اسم أو تاريخ مميز',
        field_type: 'text',
        required: true,
        sort_order: 1,
      },
      {
        id: 5,
        field_name: 'عبارة سرية من الداخل (اختياري)',
        placeholder: 'اكتب هنا إذا رغبت بنقش داخلي',
        field_type: 'text',
        required: false,
        sort_order: 2,
      },
    ],
  },
  {
    id: 3,
    title: 'ميدالية مفاتيح بالنقش المخصص وخريطة العراق',
    price: 15000,
    old_price: 22000,
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?auto=format&fit=crop&w=800&q=80',
    category: 'ميداليات وهدايا',
    description: 'ميدالية مفاتيح معدنية فاخرة بنقش بارز لخريطة العراق مع اسمك ورقم سيارتك أو لوحة أرقامك.',
    features: [
      'معدن مصقول عالي الجودة',
      'حلقة متينة غير قابلة للكسر',
      'نقش دقيق فائق الوضوح',
    ],
    available: true,
    quantityMode: 'simple',
    customFields: [
      {
        id: 6,
        field_name: 'الاسم أو رقم السيارة',
        placeholder: 'مثال: بغداد 12345 أو الاسم',
        field_type: 'text',
        required: true,
        sort_order: 1,
      },
    ],
  },
  {
    id: 4,
    title: 'قلم تنفيذي معدني فاخر محفور بالاسم بالليزر',
    price: 18000,
    old_price: 25000,
    image: 'https://images.unsplash.com/photo-1583485088034-697b5bc54ccd?auto=format&fit=crop&w=800&q=80',
    category: 'ميداليات وهدايا',
    description: 'قلم حبر جاف ألماني بتصميم تنفيذي فاخر باللون الأسود الملكي مع حواف ذهبية ونقش الاسم بالليزر.',
    features: [
      'حبر جاف ألماني فائق النعومة',
      'هيكل معدني متين',
      'علبة مخملية فاخرة',
    ],
    available: true,
    quantityMode: 'simple',
    customFields: [
      {
        id: 7,
        field_name: 'الاسم أو اللقب للنقش',
        placeholder: 'د. أحمد علي / م. سارة',
        field_type: 'text',
        required: true,
        sort_order: 1,
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// تحويل صف قاعدة البيانات (product_fields مستقبلاً + products) إلى شكل RolemallProduct
// ---------------------------------------------------------------------------

function splitList(value: unknown): string[] | undefined {
  if (!value || typeof value !== 'string') return undefined;
  const parts = value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

function rowToProduct(row: any): RolemallProduct {
  return {
    id: row.id,
    title: row.title || '',
    price: Number(row.price) || 0,
    old_price: row.old_price != null ? Number(row.old_price) : undefined,
    image: row.image || '',
    images: splitList(row.images),
    category: row.category || undefined,
    description: row.description || undefined,
    features: splitList(row.features),
    available: row.available !== false, // افتراضي متاح ما لم يُحدَّد صراحة false
    stock: row.stock != null ? Number(row.stock) : undefined,
    quantityMode: (row.quantity_mode as any) || 'simple',
    themeColor: (row.theme_color as any) === 'ocean-blue' ? 'ocean-blue' : 'walnut',
  };
}

function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s\u0600-\u06FF]+/g, (match) =>
      // نبقي الأحرف العربية كما هي بدل حذفها، ونستبدل المسافات بشرطة فقط
      /\s/.test(match) ? '-' : match
    )
    .replace(/[^a-z0-9\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-');
}

function getFallbackCategories(): RolemallCategory[] {
  const counts = new Map<string, number>();
  for (const prod of FALLBACK_PRODUCTS) {
    if (prod.category) {
      counts.set(prod.category, (counts.get(prod.category) || 0) + 1);
    }
  }
  return Array.from(counts.entries()).map(([name, count]) => ({
    id: name,
    name,
    slug: slugify(name),
    count,
  }));
}

// ---------------------------------------------------------------------------
// getCategories — يشتق التصنيفات من القيم الموجودة فعليًا بعمود category
// ---------------------------------------------------------------------------

export async function getCategories(): Promise<RolemallCategory[]> {
  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return getFallbackCategories();
    }

    const { data, error } = await supabase
      .from('products')
      .select('category')
      .eq('available', true)
      .not('category', 'is', null);

    if (error || !data || data.length === 0) {
      return getFallbackCategories();
    }

    const counts = new Map<string, number>();
    for (const row of data || []) {
      const cat = String(row.category || '').trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }

    return Array.from(counts.entries()).map(([name, count]) => ({
      id: name,
      name,
      slug: slugify(name),
      count,
    }));
  } catch (err: any) {
    return getFallbackCategories();
  }
}

// ---------------------------------------------------------------------------
// getProducts — قائمة منتجات مع صفحات، فلترة بالتصنيف، وبحث نصي
// ---------------------------------------------------------------------------

export async function getProducts(options: {
  page?: number;
  limit?: number;
  category?: string;
  query?: string;
} = {}): Promise<ProductsResponse> {
  const page = Math.max(1, Number(options.page || 1));
  const limit = Math.max(1, Math.min(100, Number(options.limit || 24)));
  const category = (options.category || '').trim();
  const query = (options.query || '').trim();

  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      let list = FALLBACK_PRODUCTS;
      if (category) {
        list = list.filter((p) => p.category === category);
      }
      if (query) {
        list = list.filter((p) => p.title.includes(query) || (p.description && p.description.includes(query)));
      }
      const from = (page - 1) * limit;
      const paginated = list.slice(from, from + limit);
      return {
        products: paginated,
        total: list.length,
        page,
        limit,
        hasMore: from + paginated.length < list.length,
      };
    }

    let builder = supabase
      .from('products')
      .select('*', { count: 'exact' })
      .eq('available', true)
      .order('created_at', { ascending: false });

    if (category) {
      builder = builder.eq('category', category);
    }
    if (query) {
      builder = builder.ilike('title', `%${query}%`);
    }

    const from = (page - 1) * limit;
    const to = from + limit - 1;
    builder = builder.range(from, to);

    const { data, error, count } = await builder;

    if (error || !data || data.length === 0) {
      let list = FALLBACK_PRODUCTS;
      if (category) {
        list = list.filter((p) => p.category === category);
      }
      if (query) {
        list = list.filter((p) => p.title.includes(query));
      }
      const pfrom = (page - 1) * limit;
      const paginated = list.slice(pfrom, pfrom + limit);
      return {
        products: paginated,
        total: list.length,
        page,
        limit,
        hasMore: pfrom + paginated.length < list.length,
      };
    }

    const productIds = (data || []).map((row) => row.id).filter(Boolean);

    const fieldsByProduct = new Map<string | number, any[]>();
    const bundlesByProduct = new Map<string | number, any[]>();

    if (productIds.length > 0) {
      const [fieldsResult, bundlesResult] = await Promise.all([
        supabase
          .from('product_fields')
          .select('*')
          .in('product_id', productIds)
          .order('sort_order', { ascending: true }),
        supabase
          .from('product_bundles')
          .select('*')
          .in('product_id', productIds)
          .order('sort_order', { ascending: true }),
      ]);

      if (fieldsResult.data) {
        for (const f of fieldsResult.data) {
          const list = fieldsByProduct.get(f.product_id) || [];
          list.push(f);
          fieldsByProduct.set(f.product_id, list);
        }
      }

      if (bundlesResult.data) {
        for (const b of bundlesResult.data) {
          const list = bundlesByProduct.get(b.product_id) || [];
          list.push(b);
          bundlesByProduct.set(b.product_id, list);
        }
      }
    }

    const products = (data || []).map((row) => {
      const prod = rowToProduct(row);
      prod.customFields = fieldsByProduct.get(row.id) || [];
      prod.bundles = bundlesByProduct.get(row.id) || [];
      return prod;
    });

    const total = count ?? products.length;
    const hasMore = from + products.length < total;

    return { products, total, page, limit, hasMore };
  } catch (err: any) {
    return { products: FALLBACK_PRODUCTS, total: FALLBACK_PRODUCTS.length, page: 1, limit, hasMore: false };
  }
}

// ---------------------------------------------------------------------------
// getProductDetails — تفاصيل منتج واحد لصفحة المنتج
// ---------------------------------------------------------------------------

export async function getProductDetails(productId: string | number): Promise<ProductDetailsResult> {
  const pId = String(productId).trim();
  if (!pId) return { product: null, status: 'not_found' };

  try {
    const supabase = getSupabaseClient();
    if (!supabase) {
      const found = FALLBACK_PRODUCTS.find((p) => String(p.id) === pId);
      if (found) {
        return { product: found, status: 'found' };
      }
      return { product: null, status: 'not_found' };
    }

    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', pId)
      .maybeSingle();

    if (error || !data) {
      const found = FALLBACK_PRODUCTS.find((p) => String(p.id) === pId);
      if (found) {
        return { product: found, status: 'found' };
      }
      return { product: null, status: 'not_found' };
    }

    const product = rowToProduct(data);

    // جلب الحقول المخصصة وعروض الباندل بالتوازي
    const [fieldsResult, bundlesResult] = await Promise.all([
      supabase
        .from('product_fields')
        .select('*')
        .eq('product_id', pId)
        .order('sort_order', { ascending: true }),
      supabase
        .from('product_bundles')
        .select('*')
        .eq('product_id', pId)
        .order('sort_order', { ascending: true }),
    ]);

    product.quantityMode = (data.quantity_mode as any) || 'simple';
    product.customFields = (fieldsResult.data as any[]) || [];
    product.bundles = (bundlesResult.data as any[]) || [];

    return { product, status: 'found' };
  } catch (err: any) {
    const found = FALLBACK_PRODUCTS.find((p) => String(p.id) === pId);
    if (found) {
      return { product: found, status: 'found' };
    }
    return { product: null, status: 'temporarily_unavailable' };
  }
}
