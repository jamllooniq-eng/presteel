/**
 * Supabase Server-Side Client
 * مسؤول فقط عن إنشاء اتصال واحد (Singleton) بقاعدة بيانات Supabase.
 * يُستخدم من طرف السيرفر فقط (لا يُصدَّر أو يُستخدم بالمتصفح).
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import WebSocket from 'ws';

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    return null;
  }

  cachedClient = createClient(url, key, {
    auth: {
      // السيرفر لا يحتاج جلسة مستخدم دائمة لقراءة/كتابة المنتجات
      persistSession: false,
      autoRefreshToken: false,
    },
    realtime: {
      transport: WebSocket as any,
    },
  });

  return cachedClient;
}
