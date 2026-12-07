import React from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { useOrders } from '../context/OrderContext';
import DietaryBadge from './DietaryBadge';
import TableConfirmation from './TableConfirmation';
import { formatCurrency } from '../utils/invoicePdf';

export default function CartDrawer({ isOpen, onClose, onProceedToPay }) {
  const {
    cart,
    cartTotals,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    tableNumber,
    isTableConfirmed,
  } = useOrders();

  if (!isOpen) return null;

  const parsedTable = parseInt(tableNumber, 10);
  const canCheckout =
    cart.length > 0 &&
    !Number.isNaN(parsedTable) &&
    parsedTable >= 1 &&
    parsedTable <= 20 &&
    isTableConfirmed;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 w-full max-w-md bg-[#FAF5EE] h-full flex flex-col shadow-2xl border-l border-[#DECBB3]">
        {/* Header */}
        <div className="bg-[#1A4331] text-[#FAF5EE] px-5 py-4 flex items-center justify-between border-b-4 border-[#D96B27]">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#FFBE0B]" />
            <div>
              <h2 className="font-display text-lg font-bold leading-tight">
                Your Table Order
              </h2>
              <p className="text-xs text-[#F3E8D8]/80">
                {cartTotals.itemCount} item{cartTotals.itemCount !== 1 ? 's' : ''}{' '}
                selected
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-[#F3E8D8]/80 hover:text-white underline cursor-pointer mr-1"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Cart"
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Cart Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="text-center py-14 px-4">
              <div className="w-16 h-16 rounded-2xl bg-[#F3E8D8] flex items-center justify-center mx-auto mb-3 text-[#D96B27]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-display text-lg font-bold text-[#2B1D14]">
                Your tray is empty
              </h3>
              <p className="text-xs sm:text-sm text-[#6E5340] mt-1">
                Add some fresh brews, platters, or Rachel&rsquo;s Berry Trifle
                from the menu to get started!
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.cartKey}
                    className="bg-white rounded-xl border border-[#E6D7C3] p-3.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <div className="mt-1">
                          <DietaryBadge dietary={item.dietary} size="sm" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold text-sm text-[#2B1D14] leading-snug">
                            {item.name}
                          </h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="px-2 py-0.5 rounded-md bg-[#F3E8D8] text-[#3B2314] text-[11px] font-bold">
                              {item.variant}
                            </span>
                            <span className="text-xs text-[#6E5340]">
                              {formatCurrency(item.unitPrice)} each
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeFromCart(item.cartKey)}
                        aria-label={`Remove ${item.name}`}
                        className="text-[#9A806E] hover:text-[#9E3B33] p-1 transition cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center gap-2 bg-[#FAF5EE] border border-[#DECBB3] rounded-lg px-1.5 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.cartKey, -1)}
                          aria-label="Decrease quantity"
                          className="w-6 h-6 rounded-md bg-white hover:bg-[#F3E8D8] flex items-center justify-center text-[#2B1D14] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[1.25rem] text-center text-xs font-bold text-[#2B1D14]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.cartKey, 1)}
                          aria-label="Increase quantity"
                          className="w-6 h-6 rounded-md bg-[#D96B27] text-white hover:bg-[#C55A1A] flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="font-extrabold text-sm text-[#2B1D14]">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Mandatory Table Number Confirmation Box */}
              <TableConfirmation />
            </>
          )}
        </div>

        {/* Bill Summary & Checkout Footer */}
        {cart.length > 0 && (
          <div className="bg-white border-t border-[#DECBB3] p-4 sm:p-5 space-y-3 shadow-[0_-4px_15px_rgba(0,0,0,0.04)]">
            <div className="space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between text-[#5C4536]">
                <span>Subtotal</span>
                <span className="font-semibold">
                  {formatCurrency(cartTotals.subtotal)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C4536]">
                <span>GST (5% — CGST 2.5% + SGST 2.5%)</span>
                <span className="font-semibold">
                  {formatCurrency(cartTotals.gst)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#1A4331] pt-2 border-t border-[#F3E8D8]">
                <span>Grand Total</span>
                <span>{formatCurrency(cartTotals.grandTotal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={!canCheckout}
              onClick={onProceedToPay}
              className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
                canCheckout
                  ? 'bg-[#D96B27] hover:bg-[#C55A1A] text-white shadow-md cursor-pointer'
                  : 'bg-[#E5DACB] text-[#8B7362] cursor-not-allowed'
              }`}
            >
              {canCheckout ? (
                <>
                  <span>
                    Proceed to Pay {formatCurrency(cartTotals.grandTotal)}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Confirm Table Number Above to Pay</span>
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
