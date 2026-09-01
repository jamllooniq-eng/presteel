/**
 * Supabase Server-Side Client
 * مسؤول عن إنشاء اتصالات آمنة بقاعدة بيانات Supabase من طرف السيرفر فقط.
 * لا يُصدَّر ولا يُستخدم بالمتصفح مطلقاً.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

let cachedClient: SupabaseClient | null = null;
let cachedServiceClient: SupabaseClient | null = null;

/**
 * عميل Supabase العام بالسيرفر (باستخدام SUPABASE_ANON_KEY)
 * للقراءة والكتابة العامة للمنتجات والحقول المسموح بها حسب سياسات RLS
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  cachedClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      transport: WebSocket as any,
    },
  });

  return cachedClient;
}

/**
 * عميل Supabase الإداري الآمن بالسيرفر (باستخدام SUPABASE_SERVICE_ROLE_KEY)
 * ⚠️ يعمل حصرياً على السيرفر لتجاوز RLS وقراءة/كتابة الطلبات الحساسة بأمان تام.
 * مفتاح service_role سري للغاية ولا يُرسل أو يُكشف للمتصفح بأي شكل.
 */
export function getSupabaseServiceClient(): SupabaseClient | null {
  if (cachedServiceClient) return cachedServiceClient;

  const url = process.env.SUPABASE_URL;
  // Use service_role key first, with fallback to anon key in local/dev if not configured
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  cachedServiceClient = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      transport: WebSocket as any,
    },
  });

  return cachedServiceClient;
}
