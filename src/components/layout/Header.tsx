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
    <header id="main-header" className="sticky top-0 z-40 bg-[#FFFDF9] border-b border-[#E8E2DA] shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Brand Logo */}
        <button
          id="brand-logo-btn"
          onClick={onResetToHome}
          className="flex items-center gap-2 sm:gap-2.5 text-right cursor-pointer group shrink-0 focus:outline-none"
        >
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full border border-[#6B4226]/40 bg-[#8B5E3C]/10 flex items-center justify-center text-[#8B5E3C] group-hover:bg-[#6B4226] group-hover:text-white group-hover:border-[#6B4226] transition-colors duration-200 shrink-0">
            <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-display text-lg sm:text-2xl md:text-[1.7rem] font-bold tracking-wide text-[#2B1B12]">
                برستيل
              </span>
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-[#6B4226] inline-block mb-1"></span>
            </div>
            <span className="text-[10px] sm:text-[11px] text-[#8B5E3C]/80 font-medium block -mt-1 tracking-[0.2em] uppercase">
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
              placeholder="عن ماذا تبحث؟ (ساعة، سماعة...)"
              className="w-full bg-[#FAFAF9] text-ink placeholder:text-[#B4A48C] text-xs sm:text-sm rounded-full pl-8 sm:pl-10 pr-10 sm:pr-11 py-2 sm:py-2.5 border border-warm-border/90 focus:bg-surface focus:border-[#8B5E3C] focus:ring-3 focus:ring-[#8B5E3C]/15 transition-all outline-none shadow-2xs group-hover:border-[#DAD3C8]"
            />
            <button
              id="search-submit-btn"
              type="submit"
              aria-label="بحث"
              className="absolute right-3 sm:right-3.5 text-[#B4A48C] hover:text-[#8B5E3C] transition-colors cursor-pointer p-0.5"
            >
              <Search className="w-4 h-4 text-[#B4A48C] group-focus-within:text-[#8B5E3C] transition-colors" />
            </button>
            {localSearch && (
              <button
                id="search-clear-btn"
                type="button"
                onClick={handleClear}
                aria-label="مسح البحث"
                className="absolute left-2.5 sm:left-3 text-[#B4A48C] hover:text-[#4A3624] transition-colors p-1 rounded-full hover:bg-gray-200/60"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </form>

        {/* Quick Customer Support Badge */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FAF9F7] border border-[#E8E2DA] text-xs font-medium text-ink">
            <PhoneCall className="w-3.5 h-3.5 text-[#8B5E3C]" />
            <span>طلب فوري ومباشر</span>
          </div>
        </div>
      </div>
    </header>
  );
};
