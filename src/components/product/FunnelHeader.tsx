import React, { useState, useEffect } from 'react';
import { Flame, Truck, ShieldCheck, ChevronRight, ChevronLeft } from 'lucide-react';

interface FunnelHeaderProps {
  onScrollToOrder?: () => void;
  onBackToHome?: () => void;
}

const MESSAGES = [
  {
    id: 1,
    text: 'المنتج الأكثر مبيعاً في العراق',
    icon: Flame,
    iconColor: 'text-[#E5A962]',
  },
  {
    id: 2,
    text: 'توصيل سريع لكل محافظات العراق',
    icon: Truck,
    iconColor: 'text-[#CDB08E]',
  },
  {
    id: 3,
    text: 'دفع بعد الاستلام والفحص',
    icon: ShieldCheck,
    iconColor: 'text-[#9BCB9B]',
  },
];

export const FunnelHeader: React.FC<FunnelHeaderProps> = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fadeState, setFadeState] = useState<'in' | 'out'>('in');

  useEffect(() => {
    const timer = setInterval(() => {
      // Start fade out
      setFadeState('out');

      // Change item and fade back in
      const timeout = setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % MESSAGES.length);
        setFadeState('in');
      }, 250);

      return () => clearTimeout(timeout);
    }, 3000);

    return () => clearInterval(timer);
  }, []);

  const handlePrev = () => {
    setFadeState('out');
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + MESSAGES.length) % MESSAGES.length);
      setFadeState('in');
    }, 200);
  };

  const handleNext = () => {
    setFadeState('out');
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % MESSAGES.length);
      setFadeState('in');
    }, 200);
  };

  const activeMsg = MESSAGES[currentIndex];
  const IconComponent = activeMsg.icon;

  return (
    <div
      id="funnel-top-header"
      className="w-full bg-[#38271D] border-b border-[#4E372A]/70 text-[#F5EDE4] select-none shadow-2xs"
    >
      <div className="max-w-4xl mx-auto px-3 py-2 sm:py-2.5 flex items-center justify-between min-h-[38px] sm:min-h-[40px]">
        {/* Subtle Prev Arrow */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="الرسالة السابقة"
          className="text-[#D3C0AF]/60 hover:text-[#F5EDE4] transition-colors p-1 rounded-md cursor-pointer focus:outline-none"
        >
          <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>

        {/* Dynamic Rotating Message with Soft Fade Transition */}
        <div className="flex-1 flex items-center justify-center overflow-hidden px-2">
          <div
            className={`flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold tracking-wide transition-all duration-300 transform ${
              fadeState === 'in'
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 -translate-y-1 scale-98'
            }`}
          >
            <IconComponent className={`w-4 h-4 shrink-0 ${activeMsg.iconColor}`} />
            <span className="text-[#F5EDE4] font-medium drop-shadow-2xs">
              {activeMsg.text}
            </span>
          </div>
        </div>

        {/* Subtle Next Arrow */}
        <button
          type="button"
          onClick={handleNext}
          aria-label="الرسالة التالية"
          className="text-[#D3C0AF]/60 hover:text-[#F5EDE4] transition-colors p-1 rounded-md cursor-pointer focus:outline-none"
        >
          <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
        </button>
      </div>
    </div>
  );
};




