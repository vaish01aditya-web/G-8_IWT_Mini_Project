import React from 'react';
import { Coffee, ShoppingBag, MapPin } from 'lucide-react';
import { useOrders } from '../context/OrderContext';
import { formatCurrency } from '../utils/invoicePdf';

export default function Header({ onOpenCart }) {
  const { cartTotals, tableNumber, tableFromQr, setTableNumber } = useOrders();

  return (
    <header className="sticky top-0 z-40 bg-[#1A4331] text-[#FAF5EE] shadow-lg border-b-4 border-[#D96B27]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo & Tagline */}
          <div className="flex items-center gap-2.5 text-left">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#FAF5EE] text-[#1A4331] flex items-center justify-center shadow-inner border-2 border-[#C8963E] shrink-0">
              <Coffee className="w-6 h-6 text-[#D96B27]" strokeWidth={2.4} />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-display text-lg sm:text-xl font-extrabold tracking-wide text-[#FAF5EE]">
                  CENTRAL PERK
                </span>
                <span className="hidden xs:inline-flex items-center gap-1 ml-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#E63946]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#3A86FF]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFBE0B]" />
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#F3E8D8]/85 italic -mt-0.5">
                &ldquo;The One Where You Order Online&rdquo;
              </p>
            </div>
          </div>

          {/* Table Badge + Cart Button */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <div className="flex items-center gap-1.5 bg-[#112D20] border border-[#C8963E]/50 rounded-full px-2.5 py-1.5 text-xs">
              <MapPin className="w-3.5 h-3.5 text-[#D96B27] shrink-0" />
              <span className="text-[#F3E8D8]/80 hidden sm:inline">
                {tableFromQr ? 'QR Table:' : 'Table:'}
              </span>
              <select
                aria-label="Select Table Number"
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value, false)}
                className="bg-transparent text-[#FAF5EE] font-bold focus:outline-none cursor-pointer pr-1"
              >
                <option value="" className="text-[#2B1D14]">
                  Select #
                </option>
                {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={String(num)} className="text-[#2B1D14]">
                    Table #{num}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] text-white font-bold text-xs sm:text-sm shadow-md transition cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Cart</span>
              {cartTotals.itemCount > 0 && (
                <>
                  <span className="px-1.5 py-0.5 rounded-full bg-[#2B1D14] text-[#FAF5EE] text-[11px] leading-none">
                    {cartTotals.itemCount}
                  </span>
                  <span className="hidden sm:inline border-l border-white/30 pl-2">
                    {formatCurrency(cartTotals.grandTotal)}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
