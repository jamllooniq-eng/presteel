import React, { useState } from 'react';
import { RolemallProduct, OrderResult } from '../../types';
import { IRAQ_GOVERNORATES } from '../../lib/governorates';
import { normalizeDigits, normalizeIraqiPhone } from '../../lib/phone';
import { QuantitySelector } from './QuantitySelector';
import { trackInitiateCheckout, trackPurchase, getMetaCookies } from '../../lib/meta-pixel.client';
import { User, Phone, MapPin, AlertCircle, Loader2, Send, Truck, ChevronDown, ShieldCheck } from 'lucide-react';

interface OrderFormProps {
  product: RolemallProduct;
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
  onOrderSuccess,
}) => {
  const customFields = product.customFields || [];
  const bundles = (product.bundles || []).slice().sort((a, b) => a.sort_order - b.sort_order);
  const quantityMode = product.quantityMode || 'simple';

  const [quantity, setQuantity] = useState(1);
  const [selectedBundleId, setSelectedBundleId] = useState<number | null>(
    quantityMode === 'bundle' && bundles.length > 0 ? bundles[0].id : null
  );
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
  const effectiveQuantity = quantityMode === 'bundle'
    ? (selectedBundle?.quantity || 1)
    : quantityMode === 'none'
    ? 1
    : quantity;

  // السعر الإجمالي: سعر الباندل الثابت (يشمل الخصم أصلاً)، أو السعر × الكمية بالوضعين الآخرين
  const totalPrice = quantityMode === 'bundle'
    ? (selectedBundle?.price ?? product.price)
    : product.price * effectiveQuantity;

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
      className="scroll-mt-4 bg-surface border border-[#8B5E3C]/40 sm:border-2 sm:border-[#8B5E3C]/60 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl shadow-[#8B5E3C]/5 relative overflow-hidden ring-2 sm:ring-4 ring-[#8B5E3C]/10"
    >
      {/* Accent Top Gradient Header Bar */}
      <div className="absolute top-0 right-0 left-0 h-2 bg-gradient-to-r from-[#8B5E3C] via-[#A67C3D] to-[#6B4226]"></div>

      {/* Header section inside card — side accent bar + two-tone heading (agreed final design) */}
      <div className="mb-4 sm:mb-5 text-right min-w-0">
        <div className="flex items-center justify-start gap-3">
          <span className="h-7 w-1 shrink-0 rounded-full bg-[#8B5E3C]" />
          <h3 className="text-base sm:text-lg font-extrabold leading-tight tracking-tight text-[#172033]">
            يرجى إدخال <span className="text-[#8B5E3C]">معلوماتك</span> لإكمال الطلب
          </h3>
        </div>
        <div className="mt-3 h-px w-full bg-gradient-to-l from-gray-100 via-gray-100 to-transparent" />
      </div>

      {/* Quantity Selector & Order Total Price Rows (Quantity first, Total underneath) */}
      <div className="space-y-2.5 mb-4 sm:mb-5 min-w-0">
        {/* الوضع العادي: عداد +/- تقليدي */}
        {quantityMode === 'simple' && (
          <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-bone-light/90 hover:bg-bone-light border-2 border-warm-border/90 flex items-center justify-between shadow-2xs transition-colors gap-2 min-w-0">
            <span className="text-sm sm:text-base font-extrabold text-ink select-none pr-1">
              عدد القطع
            </span>
            <QuantitySelector
              quantity={quantity}
              onChange={(newQty) => setQuantity(newQty)}
            />
          </div>
        )}

        {/* وضع عروض الباندل: بطاقات اختيار بدل العداد */}
        {quantityMode === 'bundle' && bundles.length > 0 && (
          <div className="space-y-2">
            <span className="text-sm sm:text-base font-extrabold text-ink select-none block mb-1">
              اختر العرض المناسب
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {bundles.map((tier) => {
                const isSelected = selectedBundle?.id === tier.id;
                const perUnit = Math.round(tier.price / tier.quantity);
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedBundleId(tier.id)}
                    className={`text-right p-3 rounded-xl border-2 transition-all ${
                      isSelected
                        ? 'bg-[#8B5E3C]/10 border-[#8B5E3C] shadow-sm'
                        : 'bg-surface border-warm-border hover:border-[#8B5E3C]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-black text-ink">
                        {tier.quantity} {tier.quantity === 1 ? 'قطعة' : 'قطع'}
                      </span>
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-[#8B5E3C]" />
                      )}
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-base font-black text-[#6B4226]">
                        {tier.price.toLocaleString('en-US')}
                      </span>
                      <span className="text-[11px] text-[#8A7560] font-bold">د.ع</span>
                    </div>
                    <span className="text-[10px] text-[#B4A48C]">
                      ({perUnit.toLocaleString('en-US')} د.ع للقطعة)
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Order Total Price Card (Underneath Quantity) */}
        <div className="p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-[#8B5E3C]/8 border-2 border-[#8B5E3C]/30 flex items-center justify-between shadow-2xs gap-2 min-w-0">
          <span className="text-sm sm:text-base font-extrabold text-ink select-none pr-1">
            إجمالي الطلب
          </span>
          <div className="flex items-baseline gap-1.5 text-[#6B4226] font-black shrink-0">
            <span className="text-base sm:text-xl md:text-2xl tracking-tight font-black">
              {totalPrice.toLocaleString('en-US')}
            </span>
            <span className="text-xs sm:text-sm font-bold">د.ع</span>
          </div>
        </div>
      </div>

      {/* Submit Error Notification */}
      {submitError && (
        <div
          id="checkout-error-banner"
          className="mb-3.5 p-3.5 rounded-xl bg-red-50 border-2 border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2 shadow-2xs animate-shake"
        >
          <AlertCircle className="w-4.5 h-4.5 text-red-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed font-bold">{submitError}</div>
        </div>
      )}

      {/* Form Fields */}
      <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
        {customFields.length > 0 && (
          <>
            <div className="flex items-center gap-2 pb-1">
              <span className="h-5 w-1 shrink-0 rounded-full bg-[#A67C3D]" />
              <h4 className="text-sm font-black text-ink">اختر تفاصيل الطلب</h4>
            </div>

            {customFields.map((field) => (
              <div key={field.id} className="group">
                <label
                  htmlFor={`custom-field-${field.id}`}
                  className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-[#8B5E3C]"
                >
                  {field.field_name}
                  {field.required && <span className="text-[#8B5E3C] font-black"> *</span>}
                </label>

                {field.field_type === 'select' ? (
                  <div className="relative">
                    <select
                      id={`custom-field-${field.id}`}
                      required={field.required}
                      value={customFieldValues[field.id] || ''}
                      onFocus={handleInputFocus}
                      onChange={(e) => handleCustomFieldChange(field.id, e.target.value)}
                      className={`w-full h-12 sm:h-13 bg-[#FBF6EC] hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-4 pl-10 border-2 border-[#D8C6A6]/90 focus:bg-surface focus:border-[#8B5E3C] focus:ring-4 focus:ring-[#8B5E3C]/15 transition-all outline-none shadow-xs appearance-none cursor-pointer`}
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
                    <ChevronDown className="w-5 h-5 text-[#8A7560] group-focus-within:text-[#8B5E3C] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                    className={`w-full h-12 sm:h-13 bg-[#FBF6EC] hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl px-4 border-2 border-[#D8C6A6]/90 focus:bg-surface focus:border-[#8B5E3C] focus:ring-4 focus:ring-[#8B5E3C]/15 transition-all outline-none shadow-xs placeholder:text-[#B4A48C] placeholder:font-normal`}
                  />
                )}
              </div>
            ))}

            <div className="h-px w-full bg-gradient-to-l from-[#D8C6A6] via-[#D8C6A6] to-transparent" />
          </>
        )}

        {customFields.length > 0 && (
          <div className="flex items-center gap-2 pb-1">
            <span className="h-5 w-1 shrink-0 rounded-full bg-[#8B5E3C]" />
            <h4 className="text-sm font-black text-ink">معلومات التوصيل</h4>
          </div>
        )}

        {/* Full Name */}
        <div className="group">
          <label htmlFor="cus_name" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-[#8B5E3C]">
            الاسم الكامل <span className="text-[#8B5E3C] font-black">*</span>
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
              className={`w-full h-12 sm:h-13 bg-[#FBF6EC] hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-11 pl-4 border-2 border-[#D8C6A6]/90 focus:bg-surface focus:border-[#8B5E3C] focus:ring-4 focus:ring-[#8B5E3C]/15 transition-all outline-none shadow-xs placeholder:text-[#B4A48C] placeholder:font-normal`}
            />
            <User className="w-5 h-5 text-[#8B5E3C] group-focus-within:text-[#6B4226] transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Phone Number */}
        <div className="group">
          <label htmlFor="cus_num1" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-[#8B5E3C]">
            رقم الهاتف <span className="text-[#8B5E3C] font-black">*</span>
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
              className={`w-full h-12 sm:h-13 text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pl-11 pr-4 border-2 transition-all outline-none font-mono shadow-xs placeholder:text-[#B4A48C] placeholder:font-sans ${
                phoneError
                  ? 'bg-red-50/50 border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-100'
                  : 'bg-[#FBF6EC] hover:bg-surface border-[#D8C6A6]/90 focus:bg-surface focus:border-[#8B5E3C] focus:ring-4 focus:ring-[#8B5E3C]/15'
              }`}
            />
            <Phone className={`w-5 h-5 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none ${phoneError ? 'text-red-500' : 'text-[#8B5E3C] group-focus-within:text-[#6B4226]'}`} />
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
          <label htmlFor="capetel" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-[#8B5E3C]">
            المحافظة <span className="text-[#8B5E3C] font-black">*</span>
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
              className={`w-full h-12 sm:h-13 ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-11 pl-11 border-2 border-[#D8C6A6]/90 hover:bg-surface focus:bg-surface focus:border-[#8B5E3C] focus:ring-4 focus:ring-[#8B5E3C]/15 transition-all outline-none appearance-none cursor-pointer shadow-xs ${
                governorate ? 'bg-surface text-ink' : 'bg-[#FBF6EC] text-[#8A7560]'
              }`}
            >
              <option value="" disabled className="text-[#B4A48C]">
                حدد المحافظة
              </option>
              {IRAQ_GOVERNORATES.map((gov) => (
                <option key={gov} value={gov} className="text-ink font-bold py-1">
                  {gov}
                </option>
              ))}
            </select>
            <MapPin className="w-5 h-5 text-[#8B5E3C] group-focus-within:text-[#6B4226] transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-5 h-5 text-[#8A7560] group-focus-within:text-[#8B5E3C] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Address */}
        <div className="group">
          <label htmlFor="address" className="block text-xs sm:text-sm font-black text-ink mb-1.5 transition-colors group-focus-within:text-[#8B5E3C]">
            العنوان بالتفصيل <span className="text-[#8B5E3C] font-black">*</span>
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
              className={`w-full h-12 sm:h-13 bg-[#FBF6EC] hover:bg-surface text-ink ${INPUT_TEXT_SIZE} font-bold rounded-xl pr-11 pl-4 border-2 border-[#D8C6A6]/90 focus:bg-surface focus:border-[#8B5E3C] focus:ring-4 focus:ring-[#8B5E3C]/15 transition-all outline-none shadow-xs placeholder:text-[#B4A48C] placeholder:font-normal`}
            />
            <MapPin className="w-5 h-5 text-[#8B5E3C] group-focus-within:text-[#6B4226] transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Big CTA Submit Button */}
        <div className="pt-2.5 sm:pt-3 space-y-2.5">
          <button
            type="submit"
            id="submit-order-btn"
            disabled={isSubmitting}
            className="w-full py-3.5 sm:py-4 px-6 rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#6B4226] via-[#8B5E3C] to-[#6B4226] hover:from-[#52321C] hover:via-[#6B4226] hover:to-[#52321C] active:scale-[0.99] text-white font-black text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-md shadow-[#6B4226]/25 hover:shadow-lg hover:shadow-[#6B4226]/35 transition-all disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer animate-gentle-pulse"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>جارِ تأكيد وتسجيل طلبك...</span>
              </>
            ) : (
              <>
                <span>تثبيت الطلب</span>
                <Send className="w-5 h-5 -scale-x-100" />
              </>
            )}
          </button>

          {/* Under-Button Quick Info: Price on Right, Free Delivery on Left */}
          <div
            id="order-bottom-summary"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-bone-light border border-warm-border/90 text-xs sm:text-sm font-bold text-[#4A3624] shadow-2xs gap-2 min-w-0"
          >
            {/* Total Price on the Right side */}
            <div className="flex items-baseline gap-1 text-ink shrink-0">
              <span className="text-[#8A7560] text-xs font-semibold">المبلغ:</span>
              <span className="text-[#6B4226] font-black text-xs sm:text-sm md:text-base">
                {totalPrice.toLocaleString('en-US')}
              </span>
              <span className="text-[10px] sm:text-xs font-bold text-[#6B5744]">د.ع</span>
            </div>

            {/* Free Delivery on the Left side */}
            <div className="flex items-center gap-1.5 text-[#6B4226] font-black shrink-0">
              <Truck className="w-4 h-4 text-[#8B5E3C] shrink-0" />
              <span className="text-xs sm:text-sm">التوصيل مجاني</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default OrderForm;
