import React from 'react';
import { Truck, ShieldCheck, CheckCircle2, Sparkles } from 'lucide-react';

interface HeroProps {
  onExploreClick?: () => void;
}

export const Hero: React.FC<HeroProps> = () => {
  return (
    <section
      id="hero-section"
      className="bg-gradient-to-b from-bone via-bone to-bone-light border-b border-warm-border py-4 sm:py-5"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4 bg-surface border border-warm-border rounded-2xl p-3.5 sm:p-4 shadow-xs">
          {/* Main Title & Notice */}
          <div className="flex items-center gap-3 text-right">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-walnut/10 flex items-center justify-center text-walnut shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-sm sm:text-lg font-black text-ink leading-tight">
                برستيل — إكسسوارات حفر ونقش مخصصة
              </h1>
              <p className="text-xs text-ink-muted font-medium mt-0.5">
                تصفح واطلب مباشرة بدون سلة أو تسجيل مع الشحن المجاني لكافة المحافظات
              </p>
            </div>
          </div>

          {/* Quick Trust Highlights in one compact row */}
          <div className="flex items-center gap-2 sm:gap-3.5 text-xs font-bold text-ink w-full md:w-auto justify-between md:justify-end pt-2 md:pt-0 border-t md:border-t-0 border-warm-border">
            <div className="flex items-center gap-1.5 bg-bone-light px-2.5 py-1.5 rounded-xl border border-warm-border">
              <Truck className="w-3.5 h-3.5 text-walnut" />
              <span className="text-[11px] sm:text-xs">توصيل مجاني 100%</span>
            </div>
            <div className="flex items-center gap-1.5 bg-bone-light px-2.5 py-1.5 rounded-xl border border-warm-border">
              <ShieldCheck className="w-3.5 h-3.5 text-walnut" />
              <span className="text-[11px] sm:text-xs">فحص قبل الاستلام</span>
            </div>
            <div className="flex items-center gap-1.5 bg-bone-light px-2.5 py-1.5 rounded-xl border border-warm-border">
              <CheckCircle2 className="w-3.5 h-3.5 text-walnut" />
              <span className="text-[11px] sm:text-xs">دفع عند الباب</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
