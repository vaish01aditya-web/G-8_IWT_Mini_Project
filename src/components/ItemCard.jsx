import React, { useState } from 'react';
import {
  Plus,
  Minus,
  Clock,
  Sparkles,
  UtensilsCrossed,
  Coffee,
  CakeSlice,
} from 'lucide-react';
import DietaryBadge from './DietaryBadge';
import { useOrders } from '../context/OrderContext';
import { formatCurrency } from '../utils/invoicePdf';

export default function ItemCard({ item }) {
  const { cart, addToCart, updateCartQuantity } = useOrders();
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(
    item.variants.length >= 2 && item.section !== 'drinks' ? 1 : 0
  );
  const [imgError, setImgError] = useState(false);

  const selectedVariant = item.variants[selectedVariantIdx] || item.variants[0];
  const cartKey = `${item.id}__${selectedVariant.label}`;
  const cartEntry = cart.find((c) => c.cartKey === cartKey);

  const FallbackIcon =
    item.section === 'drinks'
      ? Coffee
      : item.section === 'subsidiaries'
      ? CakeSlice
      : UtensilsCrossed;

  return (
    <article className="bg-white rounded-2xl border border-[#E6D7C3] shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden group">
      {/* Image / Visual Header */}
      <div className="relative h-44 sm:h-48 overflow-hidden bg-[#F3E8D8]">
        {!imgError && item.image ? (
          <img
            src={item.image}
            alt={item.name}
            loading="lazy"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${
              item.accentBg || 'from-[#1A4331] to-[#6B4423]'
            } flex flex-col items-center justify-center text-[#FAF5EE] p-4`}
          >
            <FallbackIcon className="w-11 h-11 opacity-90 mb-1.5" />
            <span className="text-xs font-semibold uppercase tracking-widest opacity-80">
              {item.cuisine}
            </span>
          </div>
        )}

        {/* Top Badges Overlay */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#FAF5EE]/95 backdrop-blur-xs shadow-xs border border-[#E6D7C3]">
            <DietaryBadge dietary={item.dietary} size="sm" showLabel />
          </span>

          {item.badge && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D96B27] text-white text-[11px] font-bold shadow-xs">
              <Sparkles className="w-3 h-3" />
              {item.badge}
            </span>
          )}
        </div>

        {/* Bottom Cuisine & Prep Time Overlay */}
        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-md bg-[#2B1D14]/80 text-[#FAF5EE] text-[11px] font-medium backdrop-blur-xs">
            {item.cuisine}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2B1D14]/80 text-[#FAF5EE] text-[11px] font-medium backdrop-blur-xs">
            <Clock className="w-3 h-3 text-[#FFBE0B]" />
            {item.prepTime}
          </span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-display text-base sm:text-lg font-bold text-[#2B1D14] leading-snug">
          {item.name}
        </h3>
        <p className="text-xs sm:text-sm text-[#5C4536] mt-1.5 line-clamp-2 leading-relaxed">
          {item.description}
        </p>

        {/* Portion / Volume Selector */}
        <div className="mt-4 pt-3 border-t border-[#F3E8D8]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7C6250]">
              {item.section === 'drinks' ? 'Select Volume' : 'Select Portion'}
            </span>
            <span className="text-xs font-bold text-[#1A4331]">
              {selectedVariant.label} • {formatCurrency(selectedVariant.price)}
            </span>
          </div>

          <div
            className={`grid gap-1.5 ${
              item.variants.length === 2 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {item.variants.map((variant, idx) => {
              const isSelected = idx === selectedVariantIdx;
              const inCartQty =
                cart.find((c) => c.cartKey === `${item.id}__${variant.label}`)
                  ?.quantity || 0;

              return (
                <button
                  key={variant.label}
                  type="button"
                  onClick={() => setSelectedVariantIdx(idx)}
                  className={`relative px-2 py-1.5 rounded-xl text-center border transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#1A4331] text-[#FAF5EE] border-[#1A4331] shadow-xs'
                      : 'bg-[#FAF5EE] text-[#3B2314] border-[#E0CEB5] hover:border-[#D96B27]'
                  }`}
                >
                  <div className="text-xs font-bold leading-tight">
                    {variant.label}
                  </div>
                  <div
                    className={`text-[11px] mt-0.5 ${
                      isSelected ? 'text-[#F3E8D8]' : 'text-[#6E5340]'
                    }`}
                  >
                    {formatCurrency(variant.price)}
                  </div>
                  {inCartQty > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#D96B27] text-white text-[10px] font-bold flex items-center justify-center shadow">
                      {inCartQty}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Price & Add to Cart Action */}
        <div className="mt-auto pt-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] text-[#7C6250] font-medium">
              Price ({selectedVariant.label})
            </div>
            <div className="text-lg font-extrabold text-[#2B1D14]">
              {formatCurrency(selectedVariant.price)}
            </div>
          </div>

          {cartEntry ? (
            <div className="inline-flex items-center gap-2 bg-[#1A4331] text-[#FAF5EE] rounded-xl px-2 py-1.5 shadow-sm">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => updateCartQuantity(cartKey, -1)}
                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center transition cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="min-w-[1.25rem] text-center font-bold text-sm">
                {cartEntry.quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => updateCartQuantity(cartKey, 1)}
                className="w-7 h-7 rounded-lg bg-[#D96B27] hover:bg-[#C55A1A] flex items-center justify-center transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addToCart(item, selectedVariant)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] text-white font-bold text-xs sm:text-sm shadow-sm active:scale-95 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
