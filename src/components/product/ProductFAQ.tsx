import React, { useState } from 'react';
import { ChevronDown, HelpCircle, Sparkles } from 'lucide-react';

export const ProductFAQ: React.FC = () => {
  // First item open or clean accordion
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [
    {
      q: 'كيف أستلم طلبي وكيف يتم الدفع؟',
      a: 'يصلك المندوب إلى عنوانك في أي محافظة بالعراق. تفتح الشحنة وتفحص المنتج بنفسك للتأكد من جودته ومطابقته، وبعدها تدفع المبلغ للمندوب نقداً (الدفع عند الاستلام).',
    },
    {
      q: 'هل السعر المعروض شامل التوصيل؟',
      a: 'نعم، السعر الظاهر أمامك هو السعر النهائي الشامل للتوصيل لكافة محافظات العراق بدون أي رسوم إضافية مخفية عند الاستلام.',
    },
    {
      q: 'كم يستغرق وصول الطلب إلى محافظتي؟',
      a: 'يتم تجهيز وشحن الطلبات مباشرة بعد تأكيدها عبر واتساب، وتصلك خلال 24 إلى 48 ساعة فقط لكافة محافظات العراق.',
    },
    {
      q: 'ماذا لو كان في المنتج أي عيب أو اختلاف؟',
      a: 'حقك مضمون دائماً. بإمكانك فحص الطلب فوراً مع المندوب قبل الدفع، كما نوفر خدمة الاستبدال المباشر في حال وجود أي مشكلة.',
    },
  ];

  const toggle = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <div id="product-faq-section" className="w-full">
      <div className="space-y-3">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className={`rounded-2xl border transition-all duration-200 overflow-hidden bg-white/90 ${
                isOpen
                  ? 'border-walnut/60 shadow-xs ring-1 ring-walnut/10'
                  : 'border-warm-border/90 hover:border-walnut/30 hover:bg-white shadow-2xs'
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(idx)}
                aria-expanded={isOpen}
                className="w-full p-4 sm:p-5 text-right flex items-center justify-between gap-3 cursor-pointer transition-colors group select-none"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                      isOpen
                        ? 'bg-walnut text-white shadow-2xs'
                        : 'bg-bone text-walnut group-hover:bg-walnut/10'
                    }`}
                  >
                    <HelpCircle className="w-4.5 h-4.5" />
                  </div>
                  <span
                    className={`text-sm sm:text-base font-extrabold transition-colors break-words min-w-0 flex-1 leading-snug font-display ${
                      isOpen ? 'text-walnut-dark' : 'text-ink group-hover:text-walnut'
                    }`}
                  >
                    {faq.q}
                  </span>
                </div>

                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 border ${
                    isOpen
                      ? 'bg-walnut/10 text-walnut border-walnut/20 rotate-180'
                      : 'bg-bone text-ink-muted border-warm-border group-hover:text-ink'
                  }`}
                >
                  <ChevronDown className="w-4 h-4" />
                </div>
              </button>

              {isOpen && (
                <div className="px-4 sm:px-5 pb-5 pt-0">
                  <div className="p-4 rounded-xl bg-bone-light/90 border border-warm-border/80 text-xs sm:text-sm text-ink leading-relaxed font-medium">
                    {faq.a}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};


