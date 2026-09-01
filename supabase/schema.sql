-- ============================================================
-- إعداد قاعدة بيانات برستيل — نفّذ هذا الملف كاملاً مرة واحدة
-- بـ Supabase: SQL Editor → New query → الصق هذا الكود → Run
-- ============================================================

-- 1) جدول الحقول المخصصة لكل منتج (اللون، المقاس، ملاحظة...)
create table if not exists public.product_fields (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  field_name text not null,
  placeholder text,
  field_type text not null default 'text' check (field_type in ('text', 'select')),
  options text,
  required boolean not null default false,
  sort_order integer not null default 0
);

create index if not exists product_fields_product_id_idx
  on public.product_fields (product_id);

-- ============================================================
-- 2) تفعيل Row Level Security على الجدولين
-- ============================================================
alter table public.products enable row level security;
alter table public.product_fields enable row level security;

-- ============================================================
-- 3) سياسات جدول products
-- ============================================================

-- القراءة العامة: أي زائر للموقع يقدر يشوف المنتجات المتاحة فقط
drop policy if exists "public_read_available_products" on public.products;
create policy "public_read_available_products"
  on public.products for select
  using (available = true);

-- المستخدم المسجّل دخول (إنت، عبر لوحة /admin) يقدر يشوف كل شي حتى غير المتاح
drop policy if exists "admin_read_all_products" on public.products;
create policy "admin_read_all_products"
  on public.products for select
  to authenticated
  using (true);

-- الإضافة، التعديل، الحذف: فقط للمستخدم المسجّل دخول
drop policy if exists "admin_insert_products" on public.products;
create policy "admin_insert_products"
  on public.products for insert
  to authenticated
  with check (true);

drop policy if exists "admin_update_products" on public.products;
create policy "admin_update_products"
  on public.products for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "admin_delete_products" on public.products;
create policy "admin_delete_products"
  on public.products for delete
  to authenticated
  using (true);

-- ============================================================
-- 4) سياسات جدول product_fields
-- ============================================================

-- القراءة العامة: فورم الطلب بالموقع يحتاج يقرأ الحقول المخصصة لأي منتج متاح
drop policy if exists "public_read_product_fields" on public.product_fields;
create policy "public_read_product_fields"
  on public.product_fields for select
  using (true);

-- الإضافة، التعديل، الحذف: فقط للمستخدم المسجّل دخول
drop policy if exists "admin_insert_product_fields" on public.product_fields;
create policy "admin_insert_product_fields"
  on public.product_fields for insert
  to authenticated
  with check (true);

drop policy if exists "admin_update_product_fields" on public.product_fields;
create policy "admin_update_product_fields"
  on public.product_fields for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "admin_delete_product_fields" on public.product_fields;
create policy "admin_delete_product_fields"
  on public.product_fields for delete
  to authenticated
  using (true);

-- ============================================================
-- 5) وضع الكمية لكل منتج + جدول عروض الباندل
-- ============================================================

-- عمود جديد بجدول products: يحدد طريقة عرض الكمية للزبون
-- simple = عداد +/- عادي (الافتراضي)
-- bundle = عروض تسعير حسب الكمية (مثال: قطعة 10,000 / قطعتين 15,000)
-- none   = بدون عداد كمية إطلاقًا (قطعة واحدة دائمًا، مناسب لمنتجات النقش المخصص)
alter table public.products
  add column if not exists quantity_mode text not null default 'simple'
  check (quantity_mode in ('simple', 'bundle', 'none'));

-- جدول عروض الباندل (تسعير حسب الكمية)
create table if not exists public.product_bundles (
  id bigint generated always as identity primary key,
  product_id bigint not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  price numeric not null check (price >= 0),
  sort_order integer not null default 0
);

create index if not exists product_bundles_product_id_idx
  on public.product_bundles (product_id);

alter table public.product_bundles enable row level security;

drop policy if exists "public_read_product_bundles" on public.product_bundles;
create policy "public_read_product_bundles"
  on public.product_bundles for select
  using (true);

drop policy if exists "admin_insert_product_bundles" on public.product_bundles;
create policy "admin_insert_product_bundles"
  on public.product_bundles for insert
  to authenticated
  with check (true);

drop policy if exists "admin_update_product_bundles" on public.product_bundles;
create policy "admin_update_product_bundles"
  on public.product_bundles for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "admin_delete_product_bundles" on public.product_bundles;
create policy "admin_delete_product_bundles"
  on public.product_bundles for delete
  to authenticated
  using (true);

-- ============================================================
-- 6) ميزة ثيم لون صفحة المنتج (جوزي فاخر / تدرج أزرق)
-- نفّذ هذا الاستعلام لإضافة العمود للمشاريع القائمة:
-- ============================================================
alter table public.products
  add column if not exists theme_color text not null default 'walnut'
  check (theme_color in ('walnut', 'ocean-blue'));

-- ============================================================
-- 7) جدول الطلبات (orders) لحفظ واسترجاع تفاصيل الطلبات
-- ============================================================
create table if not exists public.orders (
  id text primary key,
  order_id text,
  product_id text not null,
  product_title text not null,
  product_image text,
  customer_name text not null,
  customer_phone text not null,
  governorate text not null,
  address text not null,
  quantity integer not null default 1,
  total_price numeric not null default 0,
  notes text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

create index if not exists orders_id_idx on public.orders (id);
create index if not exists orders_order_id_idx on public.orders (order_id);

-- تفعيل حماية مستوى الصف (Row Level Security)
alter table public.orders enable row level security;

-- حذف أي سياسة قراءة عامة سابقة لضمان عدم إمكانية قراءة الطلبات من المتصفح عبر anon key
drop policy if exists "public_read_orders" on public.orders;

-- 1) تسجيل الطلبات من واجهة المتجر (Insert فقط)
drop policy if exists "public_insert_orders" on public.orders;
create policy "public_insert_orders"
  on public.orders for insert
  with check (true);

-- 2) لوحة التحكم: صلاحيات كاملة للمستخدمين المسجلين دخول (authenticated)
drop policy if exists "admin_all_orders" on public.orders;
create policy "admin_all_orders"
  on public.orders for all
  to authenticated
  using (true)
  with check (true);

-- ============================================================
-- تم! بعد تنفيذ هذا الملف، لازم تسوي أيضًا:
-- 1) Authentication → Users → Add user (إيميلك وكلمة سر) لتسجيل الدخول للوحة /admin
-- 2) Storage → تأكد Bucket اسمه product-images وخياره Public مفعّل
-- ============================================================
