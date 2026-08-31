import React, { useState } from 'react';
import { Search, ShoppingBag, PhoneCall, X } from 'lucide-react';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onResetToHome: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchQuery,
  onSearchChange,
  onResetToHome,
}) => {
  const [localSearch, setLocalSearch] = useState(searchQuery);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchChange(localSearch.trim());
    const productsSection = document.getElementById('products');
    if (productsSection) {
      productsSection.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleClear = () => {
    setLocalSearch('');
    onSearchChange('');
  };

  return (
    <header id="main-header" className="sticky top-0 z-40 bg-surface/95 backdrop-blur-md border-b border-warm-border shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Brand Logo */}
        <button
          id="brand-logo-btn"
          onClick={onResetToHome}
          className="flex items-center gap-2 sm:gap-2.5 text-right cursor-pointer group shrink-0 focus:outline-none"
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-walnut to-walnut-dark text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform duration-200 shrink-0">
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg sm:text-2xl md:text-[1.7rem] font-black tracking-tight text-ink group-hover:text-walnut transition-colors">
                برستيل
              </span>
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-brass inline-block mb-1"></span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-walnut font-bold block -mt-1 tracking-[0.2em] uppercase">
              Presteel
            </span>
          </div>
        </button>

        {/* Search Bar */}
        <form
          id="global-search-form"
          onSubmit={handleSubmit}
          className="flex-1 min-w-0 max-w-xl relative"
        >
          <div className="relative flex items-center group">
            <input
              id="search-input"
              type="text"
              value={localSearch}
              onChange={(e) => {
                setLocalSearch(e.target.value);
                if (e.target.value === '') {
                  onSearchChange('');
                }
              }}
              placeholder="عن ماذا تبحث؟ (ساعة، إكسسوار، قلم...)"
              className="w-full bg-bone-light hover:bg-surface text-ink placeholder:text-[#998B7E] text-xs sm:text-sm rounded-full pl-8 sm:pl-10 pr-10 sm:pr-11 py-2 sm:py-2.5 border border-warm-border focus:bg-surface focus:border-walnut focus:ring-4 focus:ring-walnut/10 transition-all outline-none shadow-2xs group-hover:border-brass/50"
            />
            <button
              id="search-submit-btn"
              type="submit"
              aria-label="بحث"
              className="absolute right-3 sm:right-3.5 text-[#998B7E] hover:text-walnut transition-colors cursor-pointer p-0.5"
            >
              <Search className="w-4 h-4 text-[#998B7E] group-focus-within:text-walnut transition-colors" />
            </button>
            {localSearch && (
              <button
                id="search-clear-btn"
                type="button"
                onClick={handleClear}
                aria-label="مسح البحث"
                className="absolute left-2.5 sm:left-3 text-[#998B7E] hover:text-ink transition-colors p-1 rounded-full hover:bg-black/5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>

        {/* Quick Customer Support Badge */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-bone-light border border-warm-border text-xs font-semibold text-ink">
            <PhoneCall className="w-3.5 h-3.5 text-walnut" />
            <span>طلب فوري ومباشر</span>
          </div>
        </div>
      </div>
    </header>
  );
};
