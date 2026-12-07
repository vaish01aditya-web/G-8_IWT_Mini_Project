import React, { useState } from 'react';
import { X, QrCode, ExternalLink, Copy, Check } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function QRGeneratorModal({
  isOpen,
  onClose,
  onSimulateScan,
}) {
  const [selectedTable, setSelectedTable] = useState(4);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const qrUrl = `${window.location.origin}/?table=${selectedTable}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(qrUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-md bg-[#FAF5EE] rounded-3xl shadow-2xl border border-[#DECBB3] overflow-hidden">
        {/* Header */}
        <div className="bg-[#1A4331] text-[#FAF5EE] px-5 py-4 flex items-center justify-between border-b-4 border-[#D96B27]">
          <div className="flex items-center gap-2.5">
            <QrCode className="w-5 h-5 text-[#FFBE0B]" />
            <div>
              <h3 className="font-display text-lg font-bold leading-tight">
                Table QR Code Generator
              </h3>
              <p className="text-xs text-[#F3E8D8]/80">
                Test table-specific QR links (Tables 1–20)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close QR Generator"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          <div>
            <label
              htmlFor="qr-table-picker"
              className="block text-xs font-bold uppercase tracking-wider text-[#5C4536] mb-1.5"
            >
              Choose Table Number
            </label>
            <select
              id="qr-table-picker"
              value={selectedTable}
              onChange={(e) => setSelectedTable(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#DECBB3] bg-white text-sm font-bold text-[#2B1D14] focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
            >
              {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
                <option key={num} value={num}>
                  Table #{num} — Central Perk Seating
                </option>
              ))}
            </select>
          </div>

          {/* Printable Table Tent Card */}
          <div className="bg-white rounded-2xl border-2 border-[#1A4331] p-5 text-center shadow-sm space-y-3">
            <div className="font-display text-lg font-extrabold text-[#1A4331]">
              CENTRAL PERK
            </div>
            <div className="inline-block px-3 py-1 rounded-full bg-[#FFF6EB] border border-[#D96B27] text-xs font-bold text-[#D96B27]">
              Scan to Order • Table #{selectedTable}
            </div>

            <div className="flex justify-center py-1">
              <div className="p-3 bg-[#FAF5EE] rounded-2xl border border-[#DECBB3]">
                <QRCodeSVG
                  value={qrUrl}
                  size={170}
                  bgColor="#FAF5EE"
                  fgColor="#1A4331"
                  level="M"
                />
              </div>
            </div>

            <div className="text-[11px] font-mono text-[#6E5340] break-all bg-[#FAF5EE] px-2.5 py-1.5 rounded-lg border border-[#E6D7C3]">
              {qrUrl}
            </div>
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-white border border-[#DECBB3] hover:border-[#1A4331] text-xs font-bold text-[#2B1D14] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#1B7A3D]" />
                  <span>Copied URL!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy QR URL</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSimulateScan(selectedTable)}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Simulate Scan #{selectedTable}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
