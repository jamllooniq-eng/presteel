import React from 'react';
import { RolemallProduct, OrderResult, PolicyType } from '../../types';
import { FunnelHeader } from './FunnelHeader';
import { FunnelSteps } from './FunnelSteps';
import { ProductGallery } from './ProductGallery';
import { ProductDetailsBox } from './ProductDetailsBox';
import { ProductFAQ } from './ProductFAQ';
import { StickyBottomBar } from './StickyBottomBar';
import { OrderForm } from '../order/OrderForm';
import {
  Truck,
  ShieldCheck,
  Sparkles,
  ShoppingBag,
  RefreshCw,
  Banknote,
  CheckCircle2,
  Headphones,
  Heart
} from 'lucide-react';

interface FunnelLandingPageProps {
  product: RolemallProduct;
  allProducts?: RolemallProduct[];
  onBackToHome: () => void;
  onSelectProduct?: (product: RolemallProduct) => void;
  onOrderSuccess: (
    result: OrderResult,
    orderDetails: {
      product: RolemallProduct;
      quantity: number;
      name: string;
      phone: string;
      governorate: string;
      address: string;
      totalPrice: number;
    }
  ) => void;
  onOpenPolicy: (type: PolicyType) => void;
}

export const FunnelLandingPage: React.FC<FunnelLandingPageProps> = ({
  product,
  allProducts,
  onBackToHome,
  onSelectProduct,
  onOrderSuccess,
  onOpenPolicy,
}) => {
  const scrollToOrder = () => {
    const formElement = document.getElementById('order-form-card') || document.getElementById('order-form-container');
    if (formElement) {
      formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const discountAmount = product.old_price && product.old_price > product.price
    ? product.old_price - product.price
    : null;

  const discountPercentage = product.old_price && product.old_price > product.price
    ? Math.round(((product.old_price - product.price) / product.old_price) * 100)
    : null;

  return (
    <div className="min-h-screen bg-surface text-ink font-['Cairo',sans-serif] flex flex-col selection:bg-[#8B5E3C] selection:text-white">
      {/* 1. الشريط العلوي الثابت */}
      <FunnelHeader onScrollToOrder={scrollToOrder} />

      {/* Main Funnel Landing Content — تسلسل واحد بنفس الترتيب على كل الشاشات */}
      <main className="flex-1 min-w-0">
        <div className="max-w-2xl mx-auto px-3 sm:px-6 pt-4 pb-6 sm:pt-5 sm:pb-8 space-y-4 sm:space-y-5 min-w-0">

          {/* 2. صورة المنتج */}
          <ProductGallery
            images={product.images}
            mainImage={product.image}
            title={product.title}
          />

          {/* 3. اسم المنتج + شارات الثقة */}
          <div className="space-y-3 min-w-0">
            <h1
              id="product-title-heading"
              className="text-lg sm:text-xl md:text-2xl font-black text-ink leading-snug tracking-tight break-words"
            >
              {product.title}
            </h1>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-center gap-1.5 sm:gap-2 bg-[#8B5E3C]/[0.05] border border-[#8B5E3C]/15 rounded-xl py-2 px-2 sm:px-3 text-center min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#8B5E3C] shrink-0" />
                <span className="text-[11px] sm:text-xs md:text-sm font-bold text-ink truncate">
                  منتج أصلي 100%
                </span>
              </div>
              <div className="flex items-center justify-center gap-1.5 sm:gap-2 bg-[#8B5E3C]/[0.05] border border-[#8B5E3C]/15 rounded-xl py-2 px-2 sm:px-3 text-center min-w-0">
                <CheckCircle2 className="w-4 h-4 text-[#8B5E3C] shrink-0" />
                <span className="text-[11px] sm:text-xs md:text-sm font-bold text-ink truncate">
                  فحص قبل الاستلام
                </span>
              </div>
            </div>
          </div>

          {/* 4. سعر المنتج — بنر أنيق مرتب */}
          <div className="rounded-2xl bg-gradient-to-l from-[#8B5E3C]/[0.07] via-white to-[#8B5E3C]/[0.07] border-2 border-[#8B5E3C]/30 p-3.5 sm:p-4 shadow-xs">
            <div className="flex items-center justify-between gap-3 flex-wrap min-w-0">
              <div className="flex items-baseline gap-1.5 sm:gap-2 shrink-0">
                <span className="text-xs sm:text-sm font-extrabold text-[#4A3624]">السعر:</span>
                <span className="text-xl sm:text-2xl md:text-3xl font-black text-[#6B4226] tracking-tight drop-shadow-2xs">
                  {product.price.toLocaleString('en-US')}
                </span>
                <span className="text-xs sm:text-sm font-bold text-[#6B5744] mr-0.5">
                  د.ع
                </span>
                {product.old_price && product.old_price > product.price && (
                  <span className="text-xs sm:text-sm text-[#B4A48C] line-through mr-1.5 font-medium">
                    {product.old_price.toLocaleString('en-US')}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                {discountPercentage && (
                  <span className="inline-flex items-center bg-[#8B5E3C] text-white text-[11px] sm:text-xs font-black px-2.5 py-1 rounded-xl shadow-2xs">
                    خصم {discountPercentage}%
                  </span>
                )}
                <div className="inline-flex items-center gap-1.5 bg-[#8B5E3C]/15 border border-[#8B5E3C]/30 text-[#6B4226] text-xs sm:text-sm font-black px-3 py-1.5 rounded-xl shadow-2xs">
                  <Truck className="w-4 h-4 text-[#8B5E3C] shrink-0" />
                  <span>شامل التوصيل</span>
                </div>
              </div>
            </div>
          </div>

          {/* 5. نموذج الشراء */}
          <div id="order-form-container" className="scroll-mt-4 min-w-0">
            <OrderForm
              product={product}
              onOrderSuccess={onOrderSuccess}
            />
          </div>

          {/* 6. وصف المنتج (تحت نموذج الشراء) */}
          <ProductDetailsBox
            description={product.description}
            features={product.features}
          />

          {/* Section 3: 3-Steps Order Guide */}
          <div className="min-w-0">
            <FunnelSteps />
          </div>

          {/* Section 4: FAQ Accordion */}
          <div className="min-w-0">
            <div className="text-center mb-6 min-w-0">
              <h2 className="text-lg sm:text-2xl font-extrabold text-ink break-words">
                الأسئلة الشائعة حول الطلب والتوصيل
              </h2>
            </div>
            <ProductFAQ />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <StickyBottomBar
        productTitle={product.title}
        totalPrice={product.price}
        onScrollToOrder={scrollToOrder}
      />

      {/* Balanced, Clean & Concise Funnel Footer */}
      <footer id="funnel-footer" className="bg-bone-light/90 border-t border-warm-border/80 pt-8 pb-28 md:pb-10 mt-12 text-[#6B5744]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Top Row: Brand & Quick Trust Badges in a centered, balanced layout */}
          <div className="flex flex-col items-center justify-center gap-5 pb-5 border-b border-warm-border/70 text-center">
            {/* Brand (English Only, Centered & Stylized) */}
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex flex-col items-center justify-center cursor-pointer group focus:outline-none transition-all active:scale-98 text-center"
              title="PRESTEEL - العودة للرئيسية"
            >
              <span className="font-display text-2xl sm:text-3xl tracking-[0.18em] text-ink group-hover:text-[#8B5E3C] transition-colors uppercase">
                PRESTEEL
              </span>
              <span className="text-[11px] text-[#B4A48C] font-medium mt-1">تسوق موثوق ومباشر في العراق 🇮🇶</span>
            </button>

            {/* Concise Trust Badges */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap justify-center text-xs text-[#4A3624]">
              <div className="flex items-center gap-1.5 bg-surface border border-warm-border/80 px-3 py-1.5 rounded-xl shadow-2xs">
                <Truck className="w-3.5 h-3.5 text-[#8B5E3C]" />
                <span className="font-semibold text-xs">توصيل سريع</span>
              </div>
              <div className="flex items-center gap-1.5 bg-surface border border-warm-border/80 px-3 py-1.5 rounded-xl shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="font-semibold text-xs">معاينة قبل الدفع</span>
              </div>
              <div className="flex items-center gap-1.5 bg-surface border border-warm-border/80 px-3 py-1.5 rounded-xl shadow-2xs">
                <Banknote className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-semibold text-xs">دفع عند الاستلام</span>
              </div>
            </div>
          </div>

          {/* Middle Row: Policy Navigation */}
          <div className="py-3.5 flex items-center justify-center gap-2 sm:gap-4 flex-wrap text-xs text-[#8A7560] font-medium">
            <button
              type="button"
              onClick={() => onOpenPolicy('about')}
              className="hover:text-[#8B5E3C] transition-colors cursor-pointer py-1"
            >
              من نحن
            </button>
            <span className="text-gray-300 select-none">•</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('returns')}
              className="hover:text-[#8B5E3C] transition-colors cursor-pointer py-1"
            >
              سياسة الاسترجاع والاستبدال
            </button>
            <span className="text-gray-300 select-none">•</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('terms')}
              className="hover:text-[#8B5E3C] transition-colors cursor-pointer py-1"
            >
              الشروط والأحكام
            </button>
            <span className="text-gray-300 select-none">•</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('privacy')}
              className="hover:text-[#8B5E3C] transition-colors cursor-pointer py-1"
            >
              سياسة الخصوصية
            </button>
          </div>

          {/* Bottom Copyright & Guarantee note */}
          <div className="pt-3 border-t border-warm-border/60 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#B4A48C] text-center sm:text-right">
            <p>جميع الحقوق محفوظة © {new Date().getFullYear()} <span className="text-[#6B5744] font-semibold">برستيل</span></p>
            <p className="flex items-center justify-center gap-1.5 text-[#8A7560] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
              <span>تسوق آمن ومباشر 100% في العراق</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
