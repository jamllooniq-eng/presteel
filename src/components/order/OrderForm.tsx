import React, { useState } from 'react';
import { RolemallProduct, OrderResult } from '../../types';
import { IRAQ_GOVERNORATES } from '../../lib/governorates';
import { normalizeDigits, normalizeIraqiPhone } from '../../lib/phone';
import { QuantitySelector } from './QuantitySelector';
import { trackInitiateCheckout, trackPurchase, getMetaCookies } from '../../lib/meta-pixel.client';
import { User, Phone, MapPin, AlertCircle, Loader2, Truck, ChevronDown, Sparkles, Layers, CheckCircle2 } from 'lucide-react';

interface OrderFormProps {
  product: RolemallProduct;
  quantity?: number;
  onQuantityChange?: (qty: number) => void;
  selectedBundleId?: number | null;
  onSelectedBundleIdChange?: (id: number) => void;
  totalPrice?: number;
  effectiveQuantity?: number;
  onOrderSuccess: (result: OrderResult, orderDetails: {
    product: RolemallProduct;
    quantity: number;
    name: string;
    phone: string;
    governorate: string;
    address: string;
    totalPrice: number;
  }) => void;
}

// ⚠️ لا تُغيّر هذا لـ text-sm أو أي حجم متغيّر حسب الشاشة — حجم أقل من 16px يُفعّل تكبير الشاشة التلقائي بـ Safari على آيفون عند لمس الحقل
const INPUT_TEXT_SIZE = 'text-base';

export const OrderForm: React.FC<OrderFormProps> = ({
  product,
  quantity: controlledQuantity,
  onQuantityChange,
  selectedBundleId: controlledSelectedBundleId,
  onSelectedBundleIdChange,
  totalPrice: controlledTotalPrice,
  effectiveQuantity: controlledEffectiveQuantity,
  onOrderSuccess,
}) => {
  const customFields = product.customFields || [];
  const bundles = (product.bundles || []).slice().sort((a, b) => a.sort_order - b.sort_order);
  const quantityMode = product.quantityMode || 'simple';

  const [internalQuantity, setInternalQuantity] = useState(1);
  const [internalSelectedBundleId, setInternalSelectedBundleId] = useState<number | null>(
    quantityMode === 'bundle' && bundles.length > 0 ? bundles[0].id : null
  );

  const quantity = controlledQuantity !== undefined ? controlledQuantity : internalQuantity;
  const setQuantity = (newQty: number) => {
    if (onQuantityChange) {
      onQuantityChange(newQty);
    } else {
      setInternalQuantity(newQty);
    }
  };

  const selectedBundleId = controlledSelectedBundleId !== undefined ? controlledSelectedBundleId : internalSelectedBundleId;
  const setSelectedBundleId = (id: number) => {
    if (onSelectedBundleIdChange) {
      onSelectedBundleIdChange(id);
    } else {
      setInternalSelectedBundleId(id);
    }
  };

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState<string>('');
  const [address, setAddress] = useState('');
  const [customFieldValues, setCustomFieldValues] = useState<Record<number, string>>({});

  const [hasInteracted, setHasInteracted] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedBundle = quantityMode === 'bundle'
    ? bundles.find((b) => b.id === selectedBundleId) || bundles[0]
    : null;

  // الكمية الفعلية المستخدمة بالحساب: من الباندل المختار، أو 1 لو "بدون"، أو العداد العادي
  const effectiveQuantity = controlledEffectiveQuantity !== undefined
    ? controlledEffectiveQuantity
    : (quantityMode === 'bundle'
      ? (selectedBundle?.quantity || 1)
      : quantityMode === 'none'
      ? 1
      : quantity);

  // السعر الإجمالي: سعر الباندل الثابت (يشمل الخصم أصلاً)، أو السعر × الكمية بالوضعين الآخرين
  const totalPrice = controlledTotalPrice !== undefined
    ? controlledTotalPrice
    : (quantityMode === 'bundle'
      ? (selectedBundle?.price ?? product.price)
      : product.price * effectiveQuantity);

  const handleCustomFieldChange = (fieldId: number, value: string) => {
    setCustomFieldValues((prev) => ({ ...prev, [fieldId]: value }));
  };

  const validateCustomFields = (): string | null => {
    for (const field of customFields) {
      if (field.required && !(customFieldValues[field.id] || '').trim()) {
        return `يرجى تعبئة حقل "${field.field_name}"`;
      }
    }
    return null;
  };

  // تنسيق إجابات الحقول المخصصة كنص واحد يُرسل ضمن الملاحظات لتيليغرام/الشيت
  const buildCustomFieldsNote = (): string => {
    const lines = customFields
      .map((field) => {
        const value = (customFieldValues[field.id] || '').trim();
        return value ? `${field.field_name}: ${value}` : null;
      })
      .filter(Boolean);
    return lines.join(' | ');
  };

  const handleInputFocus = () => {
    if (!hasInteracted) {
      setHasInteracted(true);
      trackInitiateCheckout({
        id: product.id,
        title: product.title,
        price: product.price,
        count: effectiveQuantity,
      });
    }
  };

  const handlePhoneBlur = () => {
    if (phone.trim()) {
      const check = normalizeIraqiPhone(phone);
      if (!check.isValid) {
        setPhoneError(check.error || 'رقم الهاتف غير صحيح');
      } else {
        setPhoneError(null);
        setPhone(check.normalized);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // Client-side quick checks
    if (name.trim().length < 2) {
      setSubmitError('يرجى إدخال الاسم الكامل (حرفين على الأقل)');
      return;
    }

    const phoneCheck = normalizeIraqiPhone(phone);
    if (!phoneCheck.isValid) {
      setPhoneError(phoneCheck.error || 'رقم الهاتف غير صحيح');
      setSubmitError(phoneCheck.error || 'يرجى إدخال رقم هاتف عراقي صالح يبدأ بـ 07');
      return;
    }

    if (!governorate || governorate.trim() === '') {
      setSubmitError('يرجى اختيار المحافظة لتحديد مسار التوصيل');
      return;
    }

    if (address.trim().length < 3) {
      setSubmitError('يرجى كتابة العنوان التفصيلي (المنطقة / المحلة / أقرب نقطة دالة)');
      return;
    }

    const customFieldsError = validateCustomFields();
    if (customFieldsError) {
      setSubmitError(customFieldsError);
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Generate client-side Order ID for instant UI rendering and tracking
      const clientOrderId = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const { fbp, fbc } = getMetaCookies();

      const payload = {
        orderId: clientOrderId,
        cus_name: name.trim(),
        cus_num1: phoneCheck.normalized,
        capetel: governorate,
        address: address.trim(),
        note: buildCustomFieldsNote() || undefined,
        item_id: product.id,
        product_name: product.title,
        unit_price: product.price,
        count: effectiveQuantity,
        all_price: totalPrice,
        fbp: fbp || undefined,
        fbc: fbc || undefined,
      };

      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data: OrderResult = await res.json();

      if (!res.ok || !data.success) {
        setSubmitError(data.error || 'حدث خطأ أثناء إرسال الطلب، يرجى المحاولة لاحقاً');
        setIsSubmitting(false);
        return;
      }

      const finalOrderId = data.orderId || clientOrderId;

      // Track Purchase in Meta Pixel with Advanced Matching and exact event_id
      trackPurchase({
        orderId: finalOrderId,
        productId: product.id,
        productName: product.title,
        totalPrice,
        count: effectiveQuantity,
        customerName: name.trim(),
        phone: phoneCheck.normalized,
      });

      onOrderSuccess({ ...data, orderId: finalOrderId }, {
        product,
        quantity: effectiveQuantity,
        name: name.trim(),
        phone: phoneCheck.normalized,
        governorate,
        address: address.trim(),
        totalPrice,
      });
    } catch {
      setSubmitError('فشل الاتصال بالخادم، يرجى التأكد من اتصال الإنترنت والمحاولة ثانية.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="order-form-card"
      className="scroll-mt-4 bg-surface border border-warm-border/80 sm:border-2 sm:border-walnut/40 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl shadow-walnut/5 relative overflow-hidden ring-1 sm:ring-2 ring-walnut/10"
    >
      {/* Accent Top Gradient Header Bar */}
      <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-walnut via-brass to-walnut-dark"></div>

      <div className="pt-1.5">
        {/* وضع عروض الباندل: بطاقات اختيار بدل العداد */}
        {quantityMode === 'bundle' && bundles.length > 0 && (
          <div className="space-y-3 mb-5 min-w-0">
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-bone-light/80 border border-warm-border/60">
              <span className="w-2 h-2 rounded-full bg-walnut shrink-0" />
              <h4 className="text-sm font-black text-ink">اختر العرض المناسب</h4>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {bundles.map((tier) => {
                const isSelected = selectedBundle?.id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedBundleId(tier.id)}
                    className={`text-right p-3.5 rounded-xl border-2 transition-all cursor-pointer relative overflow-hidden ${
                      isSelected
                        ? 'bg-walnut/10 border-walnut shadow-xs ring-1 ring-walnut/30'
                        : 'bg-white border-warm-border/80 hover:border-walnut/40 hover:bg-bone-light/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-ink">
                        {tier.quantity} {tier.quantity === 1 ? 'قطعة' : 'قطع'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {tier.title && (
                          <span className="text-[10px] font-black bg-brass/20 text-walnut px-2 py-0.5 rounded-md border border-brass/30">
                            {tier.title}
                          </span>
                        )}
                        <span
                          className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-all ${
                            isSelected
                              ? 'border-walnut bg-walnut'
                              : 'border-warm-border bg-transparent'
                          }`}
                        >
                          {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-1 mt-1.5">
                      <span className="text-lg font-black text-walnut-dark">
                        {tier.price.toLocaleString('en-US')}
                      </span>
                      <span className="text-xs text-ink-muted font-bold">د.ع</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="h-px w-full bg-warm-border/60 my-2" />
          </div>
        )}
      </div>

      {/* Submit Error Notification */}
      {submitError && (
        <div
          id="checkout-error-banner"
          className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2 shadow-2xs animate-shake"
        >
          <AlertCircle className="w-4.5 h-4.5 text-red-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed font-bold">{submitError}</div>
        </div>
      )}

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {/* SECTION 1: Order Details (Quantity if simple, and Custom Fields if available) */}
        {(quantityMode === 'simple' || customFields.length > 0) && (
          <div className="space-y-3 p-3.5 sm:p-4 rounded-2xl bg-bone-light/60 border border-warm-border/70">
            {/* Header: Clear & Prominent */}
            <div className="flex items-center gap-2 pb-1 border-b border-warm-border/50">
              <div className="w-6 h-6 rounded-lg bg-brass/20 text-walnut flex items-center justify-center shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-walnut" />
              </div>
              <h4 className="text-sm sm:text-base font-black text-ink">أكمل تفاصيل الطلب</h4>
            </div>

            {/* Simple Quantity Row & Soft Total Price Bar */}
            {quantityMode === 'simple' && (
              <div className="space-y-2.5 pt-1">
                {/* صف الكمية بتصميم بسيط ومدمج متناسق مع الحقول */}
                <div className="h-12 sm:h-13 pr-3.5 pl-1 sm:pr-4 sm:pl-1.5 bg-white rounded-xl border-2 border-warm-border/80 flex items-center justify-between shadow-2xs gap-2 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-6 h-6 rounded-lg bg-brass/20 text-walnut flex items-center justify-center shrink-0">
                      <Layers className="w-3.5 h-3.5 text-walnut" />
                    </div>
                    <span className="text-xs sm:text-sm font-black text-ink select-none truncate">
                      عدد القطع
                    </span>
                  </div>
                  <QuantitySelector
                    quantity={quantity}
                    onChange={(newQty) => setQuantity(newQty)}
                  />
                </div>

                {/* شريط المبلغ الإجمالي الناعم */}
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-bone-light/80 border border-warm-border/60 text-xs sm:text-sm">
                  <span className="text-ink-muted font-bold">المبلغ الإجمالي:</span>
                  <div className="flex items-baseline gap-1">
                    <span className="text-walnut-dark font-black text-sm sm:text-base">
                      {totalPrice.toLocaleString('en-US')}
                    </span>
                    <span className="text-xs font-bold text-ink-muted">د.ع</span>
                  </div>
                </div>
              </div>
            )}

            {/* الحقول المخصصة إن وجدت */}
            {customFields.length > 0 && (
              <div className="space-y-3 pt-1">
                {customFields.map((field) => (
                  <div key={field.id} className="group">
                    <label
                      htmlFor={`custom-field-${field.id}`}
                      className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-walnut"
                    >
                      {field.field_name}
                      {field.required && <span className="text-walnut font-black"> *</span>}
                    </label>

                    {field.field_type === 'select' ? (
                      <div className="relative">
                        <select
                          id={`custom-field-${field.id}`}
                          required={field.required}
                          value={customFieldValues[field.id] || ''}
                          onFocus={handleInputFocus}
                          onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
                          className={`w-full h-12 sm:h-13 bg-white hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-4 pl-10 border-2 border-warm-border/80 focus:bg-white focus:border-walnut focus:ring-4 focus:ring-walnut/15 transition-all outline-none shadow-2xs appearance-none cursor-pointer`}
                        >
                          <option value="" disabled>
                            {field.placeholder || `اختر ${field.field_name}`}
                          </option>
                          {(field.options || '')
                            .split(/[,،]/)
                            .map((opt) => opt.trim())
                            .filter(Boolean)
                            .map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                        </select>
                        <ChevronDown className="w-5 h-5 text-ink-muted group-focus-within:text-walnut transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    ) : (
                      <input
                        id={`custom-field-${field.id}`}
                        type="text"
                        required={field.required}
                        value={customFieldValues[field.id] || ''}
                        onFocus={handleInputFocus}
                        onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
                        placeholder={field.placeholder || ''}
                        className={`w-full h-12 sm:h-13 bg-white hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl px-4 border-2 border-warm-border/80 focus:bg-white focus:border-walnut focus:ring-4 focus:ring-walnut/15 transition-all outline-none shadow-2xs placeholder:text-ink-muted/70 placeholder:font-normal`}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SECTION 2: Delivery Information */}
        <div className="space-y-3.5 p-3.5 sm:p-4 rounded-2xl bg-bone-light/60 border border-warm-border/70">
          {/* Header: Clear & Prominent */}
          <div className="flex items-center gap-2 pb-1 border-b border-warm-border/50">
            <div className="w-6 h-6 rounded-lg bg-walnut/15 text-walnut flex items-center justify-center shrink-0">
              <Truck className="w-3.5 h-3.5 text-walnut" />
            </div>
            {customFields.length > 0 || quantityMode === 'simple' ? (
              <h4 className="text-sm sm:text-base font-black text-ink">معلومات التوصيل</h4>
            ) : (
              <h4 className="text-sm sm:text-base font-black text-ink">يرجى إدخال معلوماتك لإكمال الطلب</h4>
            )}
          </div>

          <div className="space-y-3.5 pt-1">
            {/* Full Name */}
            <div className="group">
              <label htmlFor="cus_name" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-walnut">
                الاسم الكامل <span className="text-walnut font-black">*</span>
              </label>
              <div className="relative">
                {/* ⚠️ لا تُغيّر text-base هنا إلى text-sm أو حجم متغيّر بالموبايل — يُفعّل تكبير الشاشة التلقائي بـ Safari/iOS */}
                <input
                  id="cus_name"
                  name="cus_name"
                  type="text"
                  required
                  value={name}
                  onFocus={handleInputFocus}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="اكتب اسمك هنا"
                  className={`w-full h-12 sm:h-13 bg-white hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-11 pl-4 border-2 border-warm-border/80 focus:bg-white focus:border-walnut focus:ring-4 focus:ring-walnut/15 transition-all outline-none shadow-2xs placeholder:text-ink-muted/70 placeholder:font-normal`}
                />
                <User className="w-5 h-5 text-walnut group-focus-within:text-walnut-dark transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Phone Number */}
            <div className="group">
              <label htmlFor="cus_num1" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-walnut">
                رقم الهاتف <span className="text-walnut font-black">*</span>
              </label>
              <div className="relative">
                {/* ⚠️ لا تُغيّر text-base هنا إلى text-sm أو حجم متغيّر بالموبايل — يُفعّل تكبير الشاشة التلقائي بـ Safari/iOS */}
                <input
                  id="cus_num1"
                  name="cus_num1"
                  type="tel"
                  required
                  dir="ltr"
                  maxLength={11}
                  value={phone}
                  onFocus={handleInputFocus}
                  onChange={(e) => {
                    const converted = normalizeDigits(e.target.value).slice(0, 11);
                    setPhone(converted);
                    if (phoneError) setPhoneError(null);
                  }}
                  onBlur={handlePhoneBlur}
                  placeholder="07XXXXXXXXX"
                  className={`w-full h-12 sm:h-13 text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pl-11 pr-4 border-2 transition-all outline-none font-mono shadow-2xs placeholder:text-ink-muted/70 placeholder:font-sans ${
                    phoneError
                      ? 'bg-red-50/50 border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                      : 'bg-white hover:bg-surface border-warm-border/80 focus:bg-white focus:border-walnut focus:ring-4 focus:ring-walnut/15'
                  }`}
                />
                <Phone className={`w-5 h-5 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${phoneError ? 'text-red-500' : 'text-walnut group-focus-within:text-walnut-dark'}`} />
              </div>
              {phoneError && (
                <p className="text-xs sm:text-sm text-red-600 mt-1.5 font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{phoneError}</span>
                </p>
              )}
            </div>

            {/* Governorate Select */}
            <div className="group">
              <label htmlFor="capetel" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-walnut">
                المحافظة <span className="text-walnut font-black">*</span>
              </label>
              <div className="relative">
                {/* ⚠️ لا تُغيّر text-base هنا إلى text-sm أو حجم متغيّر بالموبايل — يُفعّل تكبير الشاشة التلقائي بـ Safari/iOS */}
                <select
                  id="capetel"
                  name="capetel"
                  required
                  value={governorate}
                  onFocus={handleInputFocus}
                  onChange={(e) => setGovernorate(e.target.value)}
                  className={`w-full h-12 sm:h-13 ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-11 pl-11 border-2 border-warm-border/80 hover:bg-surface focus:bg-white focus:border-walnut focus:ring-4 focus:ring-walnut/15 transition-all outline-none appearance-none cursor-pointer shadow-2xs ${
                    governorate ? 'bg-white text-ink' : 'bg-white text-ink-muted'
                  }`}
                >
                  <option value="" disabled className="text-ink-muted">
                    حدد المحافظة
                  </option>
                  {IRAQ_GOVERNORATES.map((gov) => (
                    <option key={gov} value={gov} className="text-ink font-bold py-1">
                      {gov}
                    </option>
                  ))}
                </select>
                <MapPin className="w-5 h-5 text-walnut group-focus-within:text-walnut-dark transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <ChevronDown className="w-5 h-5 text-ink-muted group-focus-within:text-walnut transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Address */}
            <div className="group">
              <label htmlFor="address" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-walnut">
                العنوان بالتفصيل <span className="text-walnut font-black">*</span>
              </label>
              <div className="relative">
                {/* ⚠️ لا تُغيّر text-base هنا إلى text-sm أو حجم متغيّر بالموبايل — يُفعّل تكبير الشاشة التلقائي بـ Safari/iOS */}
                <input
                  id="address"
                  name="address"
                  type="text"
                  required
                  value={address}
                  onFocus={handleInputFocus}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="المدينة / المنطقة / أقرب نقطة دالة"
                  className={`w-full h-12 sm:h-13 bg-white hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-11 pl-4 border-2 border-warm-border/80 focus:bg-white focus:border-walnut focus:ring-4 focus:ring-walnut/15 transition-all outline-none shadow-2xs placeholder:text-ink-muted/70 placeholder:font-normal`}
                />
                <MapPin className="w-5 h-5 text-walnut group-focus-within:text-walnut-dark transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Big CTA Submit Button */}
        <div className="pt-2 space-y-2.5">
          <button
            type="submit"
            id="submit-order-btn"
            disabled={isSubmitting}
            className="w-full py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-walnut-dark via-walnut to-walnut-dark hover:from-ink hover:via-walnut-dark hover:to-ink active:scale-[0.99] text-white font-black text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-md shadow-walnut/25 hover:shadow-lg hover:shadow-walnut/35 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer animate-gentle-pulse"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جارِ تأكيد وتسجيل طلبك...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
                <span>تثبيت الطلب</span>
              </>
            )}
          </button>

          {/* Under-Button Quick Info: Price on Right, Free Delivery on Left */}
          <div
            id="order-bottom-summary"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-bone-light border border-warm-border text-xs sm:text-sm font-bold text-ink shadow-2xs gap-2 min-w-0"
          >
            {/* Total Price on the Right side */}
            <div className="flex items-baseline gap-1 text-ink shrink-0">
              <span className="text-ink-muted text-xs font-semibold">المبلغ:</span>
              <span className="text-walnut-dark font-black text-xs sm:text-sm md:text-base">
                {totalPrice.toLocaleString('en-US')}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-ink-muted">د.ع</span>
            </div>

            {/* Free Delivery on the Left side */}
            <div className="flex items-center gap-1.5 text-walnut-dark font-black shrink-0">
              <Truck className="w-4 h-4 text-walnut shrink-0" />
              <span className="text-xs sm:text-sm">شامل التوصيل</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default OrderForm;

