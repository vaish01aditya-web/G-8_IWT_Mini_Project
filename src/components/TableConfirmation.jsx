import React from 'react';
import { QrCode, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useOrders } from '../context/OrderContext';

export default function TableConfirmation() {
  const {
    tableNumber,
    tableFromQr,
    isTableConfirmed,
    setIsTableConfirmed,
    setTableNumber,
  } = useOrders();

  const parsedNum = parseInt(tableNumber, 10);
  const isValidTable = !Number.isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= 20;

  return (
    <div
      className={`rounded-2xl border-2 p-4 transition-colors ${
        isTableConfirmed && isValidTable
          ? 'bg-[#ECF7F0] border-[#1B7A3D]'
          : 'bg-[#FFF6EB] border-[#D96B27]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
            isTableConfirmed && isValidTable
              ? 'bg-[#1B7A3D] text-white'
              : 'bg-[#D96B27] text-white'
          }`}
        >
          <QrCode className="w-4 h-4" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-bold text-sm text-[#2B1D14]">
              Table Number Confirmation
            </h4>
            {tableFromQr && isValidTable && (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#1A4331] text-[#FAF5EE]">
                QR Detected
              </span>
            )}
          </div>

          {/* Table Input / Selector (1-20) */}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <label
              htmlFor="checkout-table-select"
              className="text-xs font-semibold text-[#5C4536]"
            >
              Table # (1–20):
            </label>
            <select
              id="checkout-table-select"
              value={isValidTable ? String(parsedNum) : ''}
              onChange={(e) => setTableNumber(e.target.value, false)}
              className="px-2.5 py-1.5 rounded-lg border border-[#C8B297] bg-white text-xs font-bold text-[#2B1D14] focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
            >
              <option value="">Choose Table...</option>
              {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                <option key={num} value={String(num)}>
                  Table #{num}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={1}
              max={20}
              placeholder="Or type #"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value, false)}
              aria-label="Enter table number 1 to 20"
              className="w-24 px-2.5 py-1.5 rounded-lg border border-[#C8B297] bg-white text-xs font-bold text-[#2B1D14] focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
            />
          </div>

          {/* Confirmation Prompt & Checkbox */}
          {isValidTable ? (
            <label className="mt-3 flex items-start gap-2.5 cursor-pointer select-none p-2.5 rounded-xl bg-white/80 border border-[#DECBB3]">
              <input
                type="checkbox"
                checked={isTableConfirmed}
                onChange={(e) => setIsTableConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#1A4331] rounded cursor-pointer shrink-0"
              />
              <span className="text-xs text-[#2B1D14] leading-relaxed">
                Please confirm your Table Number: Are you currently seated at{' '}
                <strong className="text-[#D96B27]">Table #{parsedNum}</strong>{' '}
                where you scanned the QR code?
              </span>
            </label>
          ) : (
            <div className="mt-3 flex items-center gap-2 text-xs text-[#9E3B33] font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Please select or enter a valid Table Number (1–20) to confirm.</span>
            </div>
          )}

          {isTableConfirmed && isValidTable && (
            <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#1B7A3D]">
              <CheckCircle2 className="w-4 h-4" />
              <span>Confirmed for Table #{parsedNum}. Ready for payment!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
