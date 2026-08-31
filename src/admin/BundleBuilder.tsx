import React from 'react';
import { Plus, X } from 'lucide-react';
import { AdminProductBundleDraft } from './adminTypes';

interface BundleBuilderProps {
  bundles: AdminProductBundleDraft[];
  onChange: (bundles: AdminProductBundleDraft[]) => void;
}

function emptyTier(sortOrder: number): AdminProductBundleDraft {
  return { quantity: sortOrder + 1, price: 0, title: '', sort_order: sortOrder };
}

export const BundleBuilder: React.FC<BundleBuilderProps> = ({ bundles, onChange }) => {
  const addTier = () => {
    onChange([...bundles, emptyTier(bundles.length)]);
  };

  const updateTier = (index: number, patch: Partial<AdminProductBundleDraft>) => {
    onChange(bundles.map((b, i) => (i === index ? { ...b, ...patch } : b)));
  };

  const removeTier = (index: number) => {
    const next = bundles.filter((_, i) => i !== index).map((b, i) => ({ ...b, sort_order: i }));
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-semibold text-gray-700">
          عروض الباندل (عدد القطع + السعر + نص العرض)
        </label>
        <button
          type="button"
          onClick={addTier}
          className="flex items-center gap-1.5 text-sm font-bold text-[#8B5E3C] hover:text-[#6B4226] transition-colors"
        >
          <Plus className="w-4 h-4" />
          إضافة عرض
        </button>
      </div>

      {bundles.length === 0 && (
        <p className="text-xs text-gray-400 border border-dashed border-gray-300 rounded-xl py-4 text-center">
          ما فيه عروض بعد — أضف على الأقل عرض واحد (مثلاً: 1 قطعة، السعر 25000، ونص العرض "الأكثر طلباً")
          حتى يظهر للزبون خيار للطلب.
        </p>
      )}

      {bundles.map((tier, index) => (
        <div key={index} className="grid grid-cols-1 sm:grid-cols-[100px_130px_1fr_auto] gap-2.5 items-end border border-gray-200 rounded-xl p-3 bg-gray-50/80">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">عدد القطع</label>
            <input
              type="number"
              min={1}
              value={tier.quantity}
              onChange={(e) => updateTier(index, { quantity: Math.max(1, Number(e.target.value) || 1) })}
              className="w-full px-2.5 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#8B5E3C] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">السعر (د.ع)</label>
            <input
              type="number"
              min={0}
              value={tier.price}
              onChange={(e) => updateTier(index, { price: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full px-2.5 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#8B5E3C] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">نص العرض / نص مساعد</label>
            <input
              type="text"
              value={tier.title || ''}
              onChange={(e) => updateTier(index, { title: e.target.value })}
              placeholder="مثال: الأكثر طلباً / وفر 5000 / توصيل مجاني"
              className="w-full px-2.5 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#8B5E3C] outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => removeTier(index)}
            className="text-red-500 hover:text-red-700 p-2 self-center sm:self-end"
            title="حذف هذا العرض"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
