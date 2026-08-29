import React from 'react';
import { Plus, X } from 'lucide-react';
import { AdminProductBundleDraft } from './adminTypes';

interface BundleBuilderProps {
  bundles: AdminProductBundleDraft[];
  onChange: (bundles: AdminProductBundleDraft[]) => void;
}

function emptyTier(sortOrder: number): AdminProductBundleDraft {
  return { quantity: sortOrder + 1, price: 0, sort_order: sortOrder };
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
          عروض الباندل (تسعير حسب الكمية)
        </label>
        <button
          type="button"
          onClick={addTier}
          className="flex items-center gap-1.5 text-sm font-bold text-[#22A39E] hover:text-[#1c8a86] transition-colors"
        >
          <Plus className="w-4 h-4" />
          إضافة عرض
        </button>
      </div>

      {bundles.length === 0 && (
        <p className="text-xs text-gray-400 border border-dashed border-gray-300 rounded-xl py-4 text-center">
          ما فيه عروض بعد — أضف على الأقل عرض واحد (مثلاً: قطعة واحدة بسعر معين)
          حتى يظهر للزبون خيار للطلب.
        </p>
      )}

      {bundles.map((tier, index) => (
        <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2.5 items-end border border-gray-200 rounded-xl p-3 bg-gray-50/60">
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">عدد القطع</label>
            <input
              type="number"
              min={1}
              value={tier.quantity}
              onChange={(e) => updateTier(index, { quantity: Math.max(1, Number(e.target.value) || 1) })}
              className="w-full px-2.5 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#22A39E] outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">السعر الإجمالي (د.ع)</label>
            <input
              type="number"
              min={0}
              value={tier.price}
              onChange={(e) => updateTier(index, { price: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full px-2.5 py-2 rounded-lg border border-gray-300 text-sm focus:border-[#22A39E] outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => removeTier(index)}
            className="text-red-500 hover:text-red-700 mb-2"
            title="حذف هذا العرض"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
