/**
 * Server-Side Order Processing & Integrations Engine
 * Handles Duplicate Protection, Order ID Generation,
 * Google Sheets Webhook, Telegram Bot Notification, and Meta CAPI
 */

import crypto from 'crypto';
import { normalizeIraqiPhone } from '../src/lib/phone';
import { IRAQ_GOVERNORATES } from '../src/lib/governorates';
import { OrderPayload, OrderResult, OrderDetails } from '../src/types';
import { sendMetaCapiPurchase } from './meta.server';
import { getProductDetails } from './products.server';
import { getSupabaseServiceClient } from './supabase.server';

// ---------------------------------------------------------------------------
// ⚠️ ملاحظة معمارية هامة بخصوص حماية الطلبات المكررة (In-Memory Duplicate Protection)
// - هذا السجل محلي بالكامل ومخزّن داخل ذاكرة الرام (In-Memory Map) لنسخة Node.js الحالية.
// - يُصفَّر بالكامل عند أي إعادة تشغيل للسيرفر (Redeploy، Crash، أو Server Restart).
// - غير موثوق بالكامل في حال تشغيل أكثر من نسخة سيرفر بالتوازي (Horizontal Scaling / Multi-instance):
//   إذا قام العميل بالنقر مرتين وقام الـ Load Balancer بتوزيع الطلبين على نسختين مختلفتين من السيرفر،
//   قد يمر الطلبان معاً كطلبين منفصلين لأن كل نسخة تملك ذاكرتها المستقلة.
// - لحماية متقدمة ومطلقة عبر خوادم متعددة مستقبلاً، يجب استخدام قفل موزع (Distributed Lock) عبر Redis مع فترات TTL.
// ---------------------------------------------------------------------------
// In-memory duplicate protection: Map<"phone_itemId", timestamp>
export const recentOrders = new Map<string, number>();
export const DUPLICATE_WINDOW_MS = 5 * 60 * 1000; // 5 minutes

// In-memory fast cache for recent orders (supports instant SSR & client lookup without waiting for DB writes)
export const recentOrderDetails = new Map<string, { order: OrderDetails; timestamp: number }>();
const ORDER_CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function generateOrderId(): string {
  // Use cryptographically secure random UUID v4
  if (typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const randomHex = crypto.randomBytes(16).toString('hex');
  return `${randomHex.slice(0, 8)}-${randomHex.slice(8, 12)}-${randomHex.slice(12, 16)}-${randomHex.slice(16, 20)}-${randomHex.slice(20, 32)}`;
}

export async function getOrderDetails(orderId: string): Promise<{
  status: 'found' | 'not_found' | 'error';
  order?: OrderDetails;
}> {
  if (!orderId || typeof orderId !== 'string') {
    return { status: 'not_found' };
  }

  const cleanOrderId = orderId.trim();

  // 1. Check in-memory fast cache first
  const cached = recentOrderDetails.get(cleanOrderId);
  if (cached && Date.now() - cached.timestamp < ORDER_CACHE_TTL_MS) {
    return { status: 'found', order: cached.order };
  }

  // 2. Query Supabase orders table
  try {
    const supabase = getSupabaseServiceClient();
    if (!supabase) {
      return { status: 'not_found' };
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .or(`id.eq.${cleanOrderId},order_id.eq.${cleanOrderId}`)
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error(`[Supabase] Error fetching order ${cleanOrderId}:`, error.message);
      return { status: 'not_found' };
    }

    if (!data) {
      return { status: 'not_found' };
    }

    const order: OrderDetails = {
      orderId: data.id || data.order_id || cleanOrderId,
      product: {
        id: data.product_id,
        title: data.product_title,
        image: data.product_image || '',
        price: Number(data.quantity) > 0 ? Math.round(Number(data.total_price) / Number(data.quantity)) : Number(data.total_price),
      },
      quantity: Number(data.quantity) || 1,
      name: data.customer_name || '',
      phone: data.customer_phone || '',
      governorate: data.governorate || '',
      address: data.address || '',
      totalPrice: Number(data.total_price) || 0,
      createdAt: data.created_at,
    };

    // Cache in memory for subsequent SSR/client visits
    recentOrderDetails.set(cleanOrderId, {
      order,
      timestamp: Date.now(),
    });

    return { status: 'found', order };
  } catch (err: any) {
    console.error(`[Supabase] Unexpected error in getOrderDetails:`, err?.message || err);
    return { status: 'not_found' };
  }
}

async function wait(ms: number): Promise<void> {
  if (ms <= 0) return;
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Send order data to Google Sheets with 4 retries (0ms, 150ms, 300ms, 600ms)
 */
export async function sendToGoogleSheetsWithRetry(orderData: Record<string, any>): Promise<boolean> {
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL;
  if (!webhookUrl) return true;

  const retryDelays = [0, 150, 300, 600];

  for (let attempt = 0; attempt < retryDelays.length; attempt++) {
    try {
      await wait(retryDelays[attempt]);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(webhookUrl, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orderData),
      });
      clearTimeout(timeout);

      if (res.ok) return true;
    } catch {
      // Continue to next retry attempt
    }
  }

  console.error('Google Sheets notification failed after retries.');
  return false;
}

/**
 * Send Telegram notification with 4 retries (0ms, 150ms, 300ms, 600ms)
 */
export async function sendToTelegramWithRetry(message: string): Promise<boolean> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return true;

  const retryDelays = [0, 150, 300, 600];

  for (let attempt = 0; attempt < retryDelays.length; attempt++) {
    try {
      await wait(retryDelays[attempt]);
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);

      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: 'Markdown',
        }),
      });
      clearTimeout(timeout);

      if (res.ok) return true;
    } catch {
      // Continue to next retry attempt
    }
  }

  console.error('Telegram notification failed after retries.');
  return false;
}

/**
 * Send Emergency Failure Alert to Telegram if primary order recording fails
 */
export async function sendFailureAlert(params: {
  orderId: string;
  name: string;
  phone: string;
  governorate: string;
  address: string;
  itemId: string | number;
  reason: string;
}): Promise<void> {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return;

  const alertMessage = `🚨 تنبيه: فشل تسجيل طلب تلقائياً

رقم الطلب: ${params.orderId}
الاسم: ${params.name}
الهاتف: ${params.phone}
المحافظة: ${params.governorate}
العنوان: ${params.address}
المنتج: #${params.itemId}
السبب: ${params.reason}

⚠️ يرجى المتابعة اليدوية مع الزبون فوراً.`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: alertMessage,
      }),
    });
    clearTimeout(timeout);
  } catch (err) {
    console.error('Failed to send emergency failure alert to Telegram:', err);
  }
}

export async function processOrder(
  payload: OrderPayload,
  clientMeta: { clientIp?: string; userAgent?: string } = {}
): Promise<OrderResult> {
  // 1. Server-side validation
  const name = String(payload.cus_name || '').trim();
  if (name.length < 2) {
    return { success: false, error: 'يرجى إدخال الاسم الكامل (حرفين على الأقل)' };
  }

  const phoneCheck = normalizeIraqiPhone(payload.cus_num1 || '');
  if (!phoneCheck.isValid) {
    return { success: false, error: phoneCheck.error || 'رقم الهاتف غير صحيح' };
  }

  const normalizedPhone = phoneCheck.normalized;
  const governorate = String(payload.capetel || '').trim();
  if (!IRAQ_GOVERNORATES.includes(governorate as any)) {
    return { success: false, error: 'يرجى اختيار المحافظة من القائمة المعتمدة' };
  }

  const address = String(payload.address || '').trim();
  if (address.length < 3) {
    return { success: false, error: 'يرجى كتابة العنوان التفصيلي (المنطقة / أقرب نقطة دالة)' };
  }

  const itemId = String(payload.item_id || '').trim();
  if (!itemId) {
    return { success: false, error: 'معرّف المنتج غير موجود' };
  }

  // 1.1 Fetch real product details from Supabase & verify availability
  const productLookup = await getProductDetails(itemId);
  if (productLookup.status !== 'found' || !productLookup.product) {
    return { success: false, error: 'المنتج غير موجود أو غير متاح حالياً' };
  }

  const realProduct = productLookup.product;
  if (realProduct.available === false) {
    return { success: false, error: 'عذراً، هذا المنتج غير متوفر حالياً' };
  }

  const count = Math.max(1, Math.min(50, Math.floor(Number(payload.count || 1))));
  const quantityMode = realProduct.quantityMode || 'simple';

  let expectedTotal = 0;
  if (quantityMode === 'bundle') {
    const bundles = realProduct.bundles || [];
    const matchedBundle = bundles.find((b) => Number(b.quantity) === count);
    if (!matchedBundle) {
      return {
        success: false,
        error: 'عرض الباندل المحدد غير صالح أو غير متوفر لهذا المنتج',
      };
    }
    expectedTotal = Number(matchedBundle.price) || 0;
  } else {
    // quantityMode = 'simple' or 'none'
    const realUnitPrice = Number(realProduct.price) || 0;
    expectedTotal = realUnitPrice * count;
  }

  const productName = realProduct.title ? String(realProduct.title).trim() : String(payload.product_name || 'منتج برستيل').trim();
  const notes = String(payload.note || '').trim();

  // 2. Duplicate Check within 5 minutes
  const duplicateKey = `${normalizedPhone}_${itemId}`;
  const now = Date.now();
  const lastOrderedTime = recentOrders.get(duplicateKey);

  if (lastOrderedTime && (now - lastOrderedTime < DUPLICATE_WINDOW_MS)) {
    return {
      success: false,
      duplicate: true,
      error: 'تم استلام طلبك لهذا المنتج مسبقاً بنجاح! فريقنا يجهّز طلبك حالياً وسنتصل بك للتأكيد.',
    };
  }

  // Record order key for duplicate protection
  recentOrders.set(duplicateKey, now);

  // Clean old entries
  for (const [key, timestamp] of recentOrders.entries()) {
    if (now - timestamp > DUPLICATE_WINDOW_MS) {
      recentOrders.delete(key);
    }
  }

  // 3. Use client-provided orderId or generate official Order ID
  const orderId = (payload.orderId && typeof payload.orderId === 'string' && payload.orderId.trim())
    ? payload.orderId.trim()
    : generateOrderId();

  // 3.1 Store in-memory immediately for instant Thank You page SSR and client rendering
  const orderDetailsObj: OrderDetails = {
    orderId,
    product: {
      id: realProduct.id,
      title: productName,
      image: realProduct.image || '',
      price: realProduct.price,
    },
    quantity: count,
    name,
    phone: normalizedPhone,
    governorate,
    address,
    totalPrice: expectedTotal,
    createdAt: new Date().toISOString(),
  };

  recentOrderDetails.set(orderId, {
    order: orderDetailsObj,
    timestamp: Date.now(),
  });

  // 4. Baghdad Time Formatted
  const baghdadTime = new Intl.DateTimeFormat('ar-IQ', {
    timeZone: 'Asia/Baghdad',
    dateStyle: 'full',
    timeStyle: 'medium',
  }).format(new Date());

  // 5. Non-blocking Background Integrations for Render/Express
  (async () => {
    // 5.1 Persist Order into Supabase orders table
    const supabase = getSupabaseServiceClient();
    if (supabase) {
      try {
        await supabase.from('orders').insert({
          id: orderId,
          order_id: orderId,
          product_id: String(itemId),
          product_title: productName,
          product_image: realProduct.image || '',
          customer_name: name,
          customer_phone: normalizedPhone,
          governorate,
          address,
          quantity: count,
          total_price: expectedTotal,
          notes: notes || null,
        });
      } catch (dbErr) {
        console.warn('[Supabase] Failed to write order to database:', dbErr);
      }
    }

    // Google Sheets payload
    const sheetData = {
      orderId,
      productName,
      name,
      phone: normalizedPhone,
      governorate,
      address,
      productId: itemId,
      quantity: count,
      totalPrice: expectedTotal,
      notes: notes || 'بدون ملاحظات',
      createdAt: baghdadTime,
    };

    // Telegram formatted message (simplified, order-facing layout)
    const telegramMsg = `📦 المنتج: ${productName}

الاسم: ${name}

الهاتف: ${normalizedPhone}

المحافظة: ${governorate}

العنوان: ${address}

العدد: ${count}

المبلغ الإجمالي: ${expectedTotal.toLocaleString('en-US')} د.ع`;

    const productPageUrl = `${(process.env.APP_URL || 'https://presteel-iq.com').replace(/\/+$/, '')}/product/${itemId}`;

    const [sheetsSuccess, telegramSuccess] = await Promise.all([
      sendToGoogleSheetsWithRetry(sheetData),
      sendToTelegramWithRetry(telegramMsg),
      sendMetaCapiPurchase({
        eventName: 'Purchase',
        eventId: orderId,
        orderId,
        productName,
        productId: itemId,
        totalPriceIqd: expectedTotal,
        count,
        customerName: name,
        phone: normalizedPhone,
        governorate,
        clientIp: clientMeta.clientIp,
        userAgent: clientMeta.userAgent,
        fbc: payload.fbc,
        fbp: payload.fbp,
        sourceUrl: productPageUrl,
      }).catch(() => false),
    ]);

    if (!sheetsSuccess || !telegramSuccess) {
      await sendFailureAlert({
        orderId,
        name,
        phone: normalizedPhone,
        governorate,
        address,
        itemId,
        reason: `فشل الإرسال إلى (${!sheetsSuccess ? 'Google Sheets ' : ''}${!telegramSuccess ? 'Telegram' : ''}) بعد 4 محاولات`,
      });
    }
  })();

  return {
    success: true,
    orderId,
    message: 'تم استلام طلبك بنجاح وسنتواصل معك لتأكيد التوصيل',
  };
}
