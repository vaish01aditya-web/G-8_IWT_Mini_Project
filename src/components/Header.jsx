import React from 'react';
import {
  Coffee,
  ShoppingBag,
  QrCode,
  ChefHat,
  Utensils,
  MapPin,
} from 'lucide-react';
import { useOrders } from '../context/OrderContext';
import { formatCurrency } from '../utils/invoicePdf';

export default function Header({
  activeView,
  onNavigate,
  onOpenCart,
  onOpenQrModal,
}) {
  const {
    cartTotals,
    tableNumber,
    tableFromQr,
    setTableNumber,
    orders,
  } = useOrders();

  const activeOrdersCount = orders.filter(
    (o) => o.status !== 'Completed'
  ).length;

  return (
    <header className="sticky top-0 z-40 bg-[#1A4331] text-[#FAF5EE] shadow-lg border-b-4 border-[#D96B27]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Brand Logo & Tagline */}
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#FAF5EE] text-[#1A4331] flex items-center justify-center shadow-inner border-2 border-[#C8963E] shrink-0 group-hover:scale-105 transition-transform">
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
          </button>

          {/* Table Badge + Quick Actions */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            {/* Table Selector Badge */}
            <div className="flex items-center gap-1.5 bg-[#112D20] border border-[#C8963E]/50 rounded-full px-2.5 py-1 text-xs">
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

            {/* QR Generator Button */}
            <button
              type="button"
              onClick={onOpenQrModal}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#255A43] hover:bg-[#2F6E52] text-[#FAF5EE] text-xs font-semibold border border-[#FAF5EE]/15 transition cursor-pointer"
              title="Generate Table QR Codes for Demo"
            >
              <QrCode className="w-4 h-4 text-[#FFBE0B]" />
              <span className="hidden md:inline">Table QR</span>
            </button>

            {/* Cart Button (Desktop / Tablet) */}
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

        {/* Navigation Tabs */}
        <nav className="flex items-center gap-2 mt-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => onNavigate('menu')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeView === 'menu'
                ? 'bg-[#FAF5EE] text-[#1A4331] shadow-sm'
                : 'text-[#F3E8D8]/85 hover:bg-white/10'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Menu & Order</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition cursor-pointer ${
              activeView === 'dashboard'
                ? 'bg-[#FAF5EE] text-[#1A4331] shadow-sm'
                : 'text-[#F3E8D8]/85 hover:bg-white/10'
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>Staff Dashboard (Cook / Receptionist)</span>
            {activeOrdersCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-bold leading-none ${
                  activeView === 'dashboard'
                    ? 'bg-[#D96B27] text-white'
                    : 'bg-[#D96B27] text-white animate-pulse-soft'
                }`}
              >
                {activeOrdersCount}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
