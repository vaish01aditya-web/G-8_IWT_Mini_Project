import React, { useEffect, useState } from 'react';
import {
  X,
  Download,
  CheckCircle2,
  Clock,
  Receipt,
  Coffee,
} from 'lucide-react';
import DietaryBadge from './DietaryBadge';
import {
  downloadOrderInvoicePdf,
  formatCurrency,
} from '../utils/invoicePdf';
import { createCentralPerkSocket } from '../services/socket';

const ORDER_STAGE_LABELS = {
  NEW: 'Received by Kitchen',
  PREPARING: 'Preparing Now',
  READY: 'Ready to Serve',
  COMPLETED: 'Served & Completed',
};

export default function InvoiceModal({ order, onClose, listenLive = true }) {
  const [liveOrder, setLiveOrder] = useState(order);

  useEffect(() => {
    setLiveOrder(order);
  }, [order]);

  useEffect(() => {
    if (!order?.tokenNumber || !listenLive) return undefined;

    const socket = createCentralPerkSocket();
    socket.on('connect', () => {
      socket.emit('join_order_room', { tokenNumber: order.tokenNumber });
    });

    socket.on('order_updated', (updated) => {
      if (updated && updated.tokenNumber === order.tokenNumber) {
        setLiveOrder(updated);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [order?.tokenNumber, listenLive]);

  if (!liveOrder) return null;

  const isPaid = liveOrder.paymentStatus === 'PAID';
  const subtotal = Number(liveOrder.subtotalInr ?? liveOrder.subtotal ?? 0);
  const gst = Number(liveOrder.gstInr ?? liveOrder.gst ?? 0);
  const grandTotal = Number(liveOrder.grandTotalInr ?? liveOrder.grandTotal ?? 0);
  const issuedDate = liveOrder.issuedAt || liveOrder.createdAt;
  const receiptNumber = liveOrder.receiptNumber || `ORD-${liveOrder.id}`;
  const transactionRef = liveOrder.transactionRef || liveOrder.transactionId;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-xl bg-[#FAF5EE] rounded-3xl shadow-2xl border border-[#DECBB3] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Top Confirmation Banner */}
        <div className="bg-[#1A4331] text-[#FAF5EE] px-5 py-4 flex items-center justify-between border-b-4 border-[#D96B27] shrink-0">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-6 h-6 text-[#FFBE0B]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold leading-tight">
                Order Confirmed!
              </h2>
              <p className="text-xs text-[#F3E8D8]/80">
                Central Perk Tax Invoice &amp; Kitchen Token
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Invoice"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Printable Receipt Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {/* Receipt Paper Card */}
          <div className="bg-white rounded-2xl border border-[#E6D7C3] p-5 shadow-xs space-y-4">
            {/* Brand Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-dashed border-[#DECBB3] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Coffee className="w-5 h-5 text-[#D96B27]" />
                  <span className="font-display text-xl font-extrabold text-[#1A4331]">
                    CENTRAL PERK
                  </span>
                </div>
                <p className="text-[11px] text-[#6E5340] mt-0.5">
                  90 Bedford Street • Artisanal Café &amp; Kitchen
                </p>
                <p className="text-[11px] text-[#6E5340]">
                  {new Date(issuedDate).toLocaleString('en-IN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </p>
              </div>

              <div className="text-right">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#6E5340]">
                  <Receipt className="w-3.5 h-3.5" />
                  Tax Invoice
                </span>
                <div className="text-xs font-mono font-semibold text-[#2B1D14] mt-0.5">
                  {receiptNumber}
                </div>
              </div>
            </div>

            {/* Prominent Common Token + Table Highlight */}
            <div className="grid grid-cols-2 gap-3 bg-[#FFF6EB] border-2 border-[#D96B27]/50 rounded-2xl p-3.5">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7C6250]">
                  Common Token No.
                </div>
                <div className="font-display text-2xl font-extrabold text-[#D96B27]">
                  Token #{liveOrder.tokenNumber}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#7C6250]">
                  Table Number
                </div>
                <div className="font-display text-2xl font-extrabold text-[#1A4331]">
                  Table #{liveOrder.tableNumber}
                </div>
              </div>
            </div>

            {/* Live Payment & Kitchen Status Banner */}
            <div
              className={`rounded-xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 text-xs ${
                isPaid
                  ? 'bg-[#ECF7F0] border-[#1B7A3D]/35 text-[#1B7A3D]'
                  : 'bg-[#FFF8E1] border-[#C8963E]/50 text-[#9A6700]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {isPaid ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Payment Status: Paid &amp; Confirmed</span>
                  </>
                ) : (
                  <>
                    <Clock className="w-4 h-4 shrink-0" />
                    <span>Payment Status: Pending Staff Confirmation</span>
                  </>
                )}
              </div>

              {liveOrder.orderStatus && (
                <span className="px-2 py-0.5 rounded-full bg-white/80 text-[#2B1D14] font-bold text-[11px] border border-black/10">
                  {ORDER_STAGE_LABELS[liveOrder.orderStatus] ||
                    liveOrder.orderStatus}
                </span>
              )}
            </div>

            {/* Payment Info */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#FAF5EE] rounded-xl px-3.5 py-2.5 border border-[#E6D7C3]">
              <div>
                <span className="text-[#6E5340]">Method: </span>
                <strong className="text-[#2B1D14]">
                  {liveOrder.paymentMethod}
                </strong>
              </div>
              <div>
                <span className="text-[#6E5340]">Ref: </span>
                <strong className="font-mono text-[#2B1D14]">
                  {transactionRef}
                </strong>
              </div>
            </div>

            {/* Itemized List */}
            <div>
              <div className="grid grid-cols-12 text-[11px] font-bold uppercase tracking-wider text-[#7C6250] border-b border-[#E6D7C3] pb-2">
                <span className="col-span-6">Item &amp; Variant</span>
                <span className="col-span-2 text-center">Qty</span>
                <span className="col-span-2 text-right">Rate</span>
                <span className="col-span-2 text-right">Amt</span>
              </div>

              <div className="divide-y divide-[#F3E8D8]">
                {(liveOrder.items || []).map((item, idx) => {
                  const itemName = item.itemName || item.name;
                  const dietary = item.dietaryType || item.dietary || 'Veg';
                  const unitPrice = Number(
                    item.unitPriceInr ?? item.unitPrice ?? 0
                  );
                  const lineTotal = Number(
                    item.lineTotalInr ?? unitPrice * item.quantity
                  );

                  return (
                    <div
                      key={`${item.id || idx}-${item.variant}-${idx}`}
                      className="grid grid-cols-12 items-center py-2.5 text-xs gap-1"
                    >
                      <div className="col-span-6 flex items-start gap-1.5 pr-1">
                        <div className="mt-0.5">
                          <DietaryBadge dietary={dietary} size="sm" />
                        </div>
                        <div>
                          <div className="font-bold text-[#2B1D14] leading-snug">
                            {itemName}
                          </div>
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-[#F3E8D8] text-[#3B2314] text-[10px] font-bold">
                            {item.variant}
                          </span>
                        </div>
                      </div>
                      <div className="col-span-2 text-center font-semibold text-[#2B1D14]">
                        {item.quantity}
                      </div>
                      <div className="col-span-2 text-right text-[#6E5340]">
                        {formatCurrency(unitPrice)}
                      </div>
                      <div className="col-span-2 text-right font-bold text-[#2B1D14]">
                        {formatCurrency(lineTotal)}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="border-t border-dashed border-[#DECBB3] pt-3 space-y-1.5 text-xs sm:text-sm">
              <div className="flex justify-between text-[#5C4536]">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#5C4536]">
                <span>GST (5%)</span>
                <span>{formatCurrency(gst)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-[#1A4331] pt-1.5 border-t border-[#F3E8D8]">
                <span>Grand Total</span>
                <span>{formatCurrency(grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Footer (No Staff Dashboard Links!) */}
        <div className="bg-white border-t border-[#DECBB3] px-5 py-4 flex flex-col sm:flex-row gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => downloadOrderInvoicePdf(liveOrder)}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] text-white font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download Invoice (PDF)</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="sm:w-36 inline-flex items-center justify-center py-2.5 px-4 rounded-xl bg-[#1A4331] hover:bg-[#112D20] text-[#FAF5EE] font-bold text-xs sm:text-sm shadow-sm transition cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
