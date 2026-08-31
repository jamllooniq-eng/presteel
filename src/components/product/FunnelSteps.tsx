import React from 'react';
import { SendHorizontal, MessageSquareText, HandCoins, ShieldCheck } from 'lucide-react';

export const FunnelSteps: React.FC = () => {
  const steps = [
    {
      num: '1',
      icon: SendHorizontal,
      title: 'ارسل طلبك',
      desc: 'اكتب اسمك ورقم هاتفك وعنوانك في الاستمارة.',
    },
    {
      num: '2',
      icon: MessageSquareText,
      title: 'تأكيد الطلب',
      desc: 'نتواصل وياك على واتساب حتى نثبت الطلب ونتأكد من التفاصيل.',
    },
    {
      num: '3',
      icon: HandCoins,
      title: 'استلم وادفع',
      desc: 'يوصلك الطلب لباب البيت، تفتحه وتفحصه، وبعدها تدفع للمندوب.',
    },
  ];

  return (
    <section className="py-8 sm:py-10 bg-white/70 border border-warm-border/80 rounded-2xl p-4 sm:p-7 shadow-xs">
      {/* Main Section Header */}
      <div className="text-center max-w-xl mx-auto mb-7 sm:mb-9">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-walnut/10 text-walnut-dark text-xs font-black mb-2.5">
          <ShieldCheck className="w-3.5 h-3.5 text-walnut" />
          <span>تجربة تسوق آمنة 100%</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-ink tracking-tight mb-2 font-display">
          شلون تطلب؟ بكل سهولة
        </h2>
        <p className="text-xs sm:text-sm text-ink-muted leading-relaxed font-medium">
          ما تحتاج بطاقة ولا دفع مسبق — اطلب، افحص، وإذا ناسبك ادفع عند الاستلام.
        </p>
      </div>

      {/* 3 Step Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 relative">
        {steps.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={idx}
              className="relative p-5 sm:p-6 rounded-2xl bg-bone-light/80 border border-warm-border flex flex-col items-center text-center transition-all hover:bg-white hover:border-walnut/40 hover:shadow-xs group"
            >
              {/* Step Number Badge */}
              <div className="absolute -top-3.5 right-6 px-2.5 py-0.5 rounded-full bg-walnut text-white text-xs font-black flex items-center justify-center border-2 border-white shadow-2xs">
                {s.num}
              </div>

              {/* Icon Container */}
              <div className="w-12 h-12 rounded-2xl bg-white border border-warm-border text-walnut flex items-center justify-center mb-3.5 shadow-2xs group-hover:scale-105 group-hover:bg-walnut group-hover:text-white transition-all">
                <Icon className="w-5 h-5" />
              </div>

              {/* Title & Description */}
              <h3 className="font-extrabold text-base text-ink mb-1.5 font-display">
                {s.title}
              </h3>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed font-medium">
                {s.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
};
