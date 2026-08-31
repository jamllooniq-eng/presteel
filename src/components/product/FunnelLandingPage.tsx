import React, { useState, useEffect } from 'react';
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
  const bundles = (product.bundles || []).slice().sort((a, b) => a.sort_order - b.sort_order);
  const quantityMode = product.quantityMode || 'simple';

  const [quantity, setQuantity] = useState(1);
  const [selectedBundleId, setSelectedBundleId] = useState<number | null>(
    quantityMode === 'bundle' && bundles.length > 0 ? bundles[0].id : null
  );

  // Sync state whenever product or its configuration changes
  useEffect(() => {
    setQuantity(1);
    const updatedBundles = (product.bundles || []).slice().sort((a, b) => a.sort_order - b.sort_order);
    const mode = product.quantityMode || 'simple';
    setSelectedBundleId(mode === 'bundle' && updatedBundles.length > 0 ? updatedBundles[0].id : null);
  }, [product.id, product.quantityMode]);

  const selectedBundle = quantityMode === 'bundle'
    ? bundles.find((b) => b.id === selectedBundleId) || bundles[0]
    : null;

  // Effective quantity calculated at parent level
  const effectiveQuantity = quantityMode === 'bundle'
    ? (selectedBundle?.quantity || 1)
    : quantityMode === 'none'
    ? 1
    : quantity;

  // Single Source of Truth for Total Price
  const totalPrice = quantityMode === 'bundle'
    ? (selectedBundle?.price ?? product.price)
    : product.price * effectiveQuantity;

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
    <div
      data-theme={product.themeColor === 'ocean-blue' ? 'ocean-blue' : 'walnut'}
      className="min-h-screen bg-surface text-ink font-['Cairo',sans-serif] flex flex-col selection:bg-walnut selection:text-white"
    >
      {/* 1. High-Converting Funnel Minimal Header */}
      <FunnelHeader onScrollToOrder={scrollToOrder} onBackToHome={onBackToHome} />

      {/* Main Funnel Landing Content */}
      <main className="flex-1 min-w-0">
        <div className="max-w-4xl lg:max-w-6xl mx-auto px-3 sm:px-6 pt-4 pb-6 sm:pt-5 sm:pb-8 space-y-6 sm:space-y-8 min-w-0">
          
          {/* Two-Column Section on Desktop (lg:), Sequential on Mobile/Tablet */}
          <div className="flex flex-col lg:grid lg:grid-cols-12 lg:gap-8 lg:items-start min-w-0">
            
            {/* Column 1 (Gallery, Title, Price Card, and Description Box) */}
            <div className="lg:col-span-7 space-y-4 min-w-0">
              {/* Product Image / Gallery */}
              <ProductGallery
                images={product.images}
                mainImage={product.image}
                title={product.title}
                price={totalPrice}
              />

              {/* 3. Product Title Directly Under Image */}
              <div className="pt-1 px-1 min-w-0">
                <h1
                  id="product-title-heading"
                  className="text-xl sm:text-2xl lg:text-2.5xl font-black text-ink leading-snug tracking-tight break-words text-right"
                >
                  {product.title}
                </h1>
              </div>

              {/* 4. Luxury Borderless Price & Shipping Banner (Single Line, Harmonious) */}
              <div
                id="product-price-card"
                className="relative overflow-hidden bg-bone-light/85 backdrop-blur-xs rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-2xs transition-all min-w-0"
              >
                {/* Subtle Ambient Shimmer Light */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
                  <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-walnut/[0.06] to-transparent animate-shimmer-sweep" />
                </div>

                <div className="relative z-10 flex items-center justify-center w-full gap-3 sm:gap-4 min-w-0 flex-nowrap text-center">
                  {/* Price Label & Value */}
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-ink-muted shrink-0">
                      السعر:
                    </span>
                    <div className="flex items-baseline gap-1">
                      <span className="text-xl sm:text-2xl font-black text-walnut-dark tracking-tight font-display animate-price-glow">
                        {totalPrice.toLocaleString('en-US')}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-walnut">
                        د.ع
                      </span>
                    </div>
                  </div>

                  {/* Soft Dot Separator */}
                  <span className="w-1.5 h-1.5 rounded-full bg-walnut/30 shrink-0" />

                  {/* Shipping Tag */}
                  <div className="inline-flex items-center gap-1.5 text-sm font-bold text-walnut-dark shrink-0">
                    <Truck className="w-4 h-4 text-walnut shrink-0" />
                    <span className="whitespace-nowrap">شامل التوصيل</span>
                  </div>
                </div>
              </div>

              {/* 5. Description Box (Hidden on mobile here, placed below order form for clean flow) */}
              <div className="hidden lg:block">
                <ProductDetailsBox
                  title=""
                  description={product.description}
                  features={product.features}
                />
              </div>
            </div>

            {/* Column 2: DIRECT 1-STEP ORDER FORM (Sticky on desktop, directly under price on mobile) */}
            <div id="order-form-container" className="lg:col-span-5 scroll-mt-4 mt-4 lg:mt-0 lg:sticky lg:top-4 min-w-0 space-y-4">
              <div className="w-full min-w-0">
                {/* Order Form Card */}
                <OrderForm
                  key={`order-form-${product.id}-${product.quantityMode || 'simple'}-${(product.customFields || []).length}-${(product.bundles || []).length}`}
                  product={product}
                  quantity={quantity}
                  onQuantityChange={setQuantity}
                  selectedBundleId={selectedBundleId}
                  onSelectedBundleIdChange={setSelectedBundleId}
                  totalPrice={totalPrice}
                  effectiveQuantity={effectiveQuantity}
                  onOrderSuccess={onOrderSuccess}
                />
              </div>

              {/* On mobile: Description Box is placed directly under the order form */}
              <div className="block lg:hidden">
                <ProductDetailsBox
                  title=""
                  description={product.description}
                  features={product.features}
                />
              </div>
            </div>

          </div>

          {/* Section 3: 3-Steps Order Guide (Full Width Below Columns) */}
          <div className="min-w-0">
            <FunnelSteps />
          </div>

          {/* Section 4: FAQ Accordion (Full Width Below Columns) */}
          <div className="max-w-3xl mx-auto min-w-0 mt-2">
            <div className="text-center mb-6 min-w-0">
              <h2 className="text-xl sm:text-2xl font-black text-ink break-words font-display tracking-tight mb-1.5">
                الأسئلة الشائعة حول الطلب والاستلام
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted font-medium">
                إجابات سريعة وواضحة عن كل ما يهمك قبل تثبيت الطلب
              </p>
            </div>
            <ProductFAQ />
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <StickyBottomBar
        productTitle={product.title}
        totalPrice={totalPrice}
        onScrollToOrder={scrollToOrder}
      />

      {/* Balanced, Clean & Concise Funnel Footer */}
      <footer id="funnel-footer" className="bg-bone-light/90 border-t border-warm-border pt-8 pb-28 md:pb-10 mt-12 text-ink-muted">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Top Row: Brand & Quick Trust Badges in a centered, balanced layout */}
          <div className="flex flex-col items-center justify-center gap-5 pb-5 border-b border-warm-border text-center">
            {/* Brand (English Only, Centered & Stylized) */}
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex flex-col items-center justify-center cursor-pointer group focus:outline-none transition-all active:scale-98 text-center"
              title="PRESTEEL - العودة للرئيسية"
            >
              <span className="font-display text-2xl sm:text-3xl font-black tracking-[0.18em] text-ink group-hover:text-walnut transition-colors uppercase">
                PRESTEEL
              </span>
              <span className="text-[11px] text-ink-muted font-medium mt-1">تسوق موثوق ومباشر في العراق 🇮🇶</span>
            </button>

            {/* Concise Trust Badges */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap justify-center text-xs text-ink">
              <div className="flex items-center gap-1.5 bg-surface border border-warm-border px-3 py-1.5 rounded-xl shadow-2xs">
                <Truck className="w-3.5 h-3.5 text-walnut" />
                <span className="font-semibold text-xs">توصيل سريع</span>
              </div>
              <div className="flex items-center gap-1.5 bg-surface border border-warm-border px-3 py-1.5 rounded-xl shadow-2xs">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="font-semibold text-xs">معاينة قبل الدفع</span>
              </div>
              <div className="flex items-center gap-1.5 bg-surface border border-warm-border px-3 py-1.5 rounded-xl shadow-2xs">
                <Banknote className="w-3.5 h-3.5 text-amber-600" />
                <span className="font-semibold text-xs">دفع عند الاستلام</span>
              </div>
            </div>
          </div>

          {/* Middle Row: Policy Navigation */}
          <div className="py-3.5 flex items-center justify-center gap-2 sm:gap-4 flex-wrap text-xs text-ink-muted font-medium">
            <button
              type="button"
              onClick={() => onOpenPolicy('about')}
              className="hover:text-walnut transition-colors cursor-pointer py-1"
            >
              من نحن
            </button>
            <span className="text-warm-border select-none">•</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('returns')}
              className="hover:text-walnut transition-colors cursor-pointer py-1"
            >
              سياسة الاسترجاع والاستبدال
            </button>
            <span className="text-warm-border select-none">•</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('terms')}
              className="hover:text-walnut transition-colors cursor-pointer py-1"
            >
              الشروط والأحكام
            </button>
            <span className="text-warm-border select-none">•</span>
            <button
              type="button"
              onClick={() => onOpenPolicy('privacy')}
              className="hover:text-walnut transition-colors cursor-pointer py-1"
            >
              سياسة الخصوصية
            </button>
          </div>

          {/* Bottom Copyright & Guarantee note */}
          <div className="pt-3 border-t border-warm-border flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-ink-muted text-center sm:text-right">
            <p>جميع الحقوق محفوظة © {new Date().getFullYear()} <span className="text-ink font-semibold">برستيل</span></p>
            <p className="flex items-center justify-center gap-1.5 text-ink-muted font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block"></span>
              <span>تسوق آمن ومباشر 100% في العراق</span>
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
