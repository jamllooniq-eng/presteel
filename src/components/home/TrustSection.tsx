import React from 'react';
import { Truck, ShieldCheck, RefreshCw, Headphones } from 'lucide-react';

export const TrustSection: React.FC = () => {
  const pillars = [
    {
      icon: Truck,
      title: 'شحن مجاني وسريع',
      desc: 'توصيل مجاني تماماً وبدون أي رسوم خفية لجميع محافظات وأقضية العراق الـ 18.',
    },
    {
      icon: ShieldCheck,
      title: 'الدفع عند المعاينة',
      desc: 'افحص منتجك وتأكد من جودته ومطابقته التامة للمواصفات قبل تسليم أي مبلغ للمندوب.',
    },
    {
      icon: RefreshCw,
      title: 'ضمان الاستبدال',
      desc: 'استبدال سريع ومضمون في حال وجود أي ملاحظة أو عيب مصنعي في طلبك.',
    },
    {
      icon: Headphones,
      title: 'طلب مباشر وسهل',
      desc: 'بدون تسجيل حسابات معقدة وبدون بطاقات دفع مسبق — فقط أدخل اسمك وهاتفك.',
    },
  ];

  return (
    <section id="trust-section" className="py-12 bg-bone-light border-t border-b border-warm-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="engraved-divider max-w-[180px] mx-auto mb-3">
            <span className="engraved-divider-line"></span>
            <span className="text-[10px] tracking-[0.25em] text-brass font-bold uppercase shrink-0">Presteel</span>
            <span className="engraved-divider-line"></span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-black text-ink mb-2">
            لماذا يثق بنا آلاف العملاء في العراق؟
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted">
            نضمن لك تجربة تسوق سهلة، شفافة، وآمنة من لحظة الطلب حتى الاستلام
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {pillars.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-surface p-6 rounded-2xl border border-warm-border flex flex-col items-start text-right hover:border-walnut/40 transition-colors shadow-2xs hover:shadow-xs"
              >
                <div className="w-10 h-10 rounded-xl bg-walnut/10 text-walnut flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-ink mb-1.5">
                  {item.title}
                </h3>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
