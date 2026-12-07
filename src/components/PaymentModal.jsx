import React, { useState } from 'react';
import {
  X,
  Smartphone,
  CreditCard,
  Banknote,
  ShieldCheck,
  Loader2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useOrders } from '../context/OrderContext';
import { formatCurrency } from '../utils/invoicePdf';

const PAYMENT_TABS = [
  { id: 'upi', label: 'UPI / QR', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'cash', label: 'Pay at Counter', icon: Banknote },
];

export default function PaymentModal({ isOpen, onClose, onOrderComplete }) {
  const { cartTotals, tableNumber, placeOrder } = useOrders();
  const [activeTab, setActiveTab] = useState('upi');
  const [upiMode, setUpiMode] = useState('id'); // 'id' | 'qr'
  const [upiId, setUpiId] = useState('monica@okhdfcbank');
  const [selectedUpiApp, setSelectedUpiApp] = useState('GPay');

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  const [error, setError] = useState('');
  const [phase, setPhase] = useState('form'); // 'form' | 'processing' | 'success'
  const [completedOrder, setCompletedOrder] = useState(null);

  if (!isOpen) return null;

  const formatCardInput = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    return digits;
  };

  const fillDemoCard = () => {
    setCardNumber('4532 8910 2345 6789');
    setCardExpiry('08/29');
    setCardCvv('424');
    setCardName('Chandler Bing');
    setError('');
  };

  const validateAndPay = (e) => {
    e.preventDefault();
    setError('');

    let methodLabel = '';
    if (activeTab === 'upi') {
      if (upiMode === 'id') {
        if (!upiId.trim() || !upiId.includes('@')) {
          setError('Please enter a valid UPI ID (e.g., name@okicici).');
          return;
        }
        methodLabel = `UPI (${selectedUpiApp} • ${upiId.trim()})`;
      } else {
        methodLabel = 'UPI Scan & Pay';
      }
    } else if (activeTab === 'card') {
      const rawDigits = cardNumber.replace(/\s/g, '');
      if (rawDigits.length !== 16) {
        setError('Please enter a valid 16-digit card number.');
        return;
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry)) {
        setError('Please enter a valid expiry date in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv)) {
        setError('Please enter a valid 3 or 4 digit CVV.');
        return;
      }
      if (cardName.trim().length < 2) {
        setError('Please enter the cardholder name.');
        return;
      }
      methodLabel = `Card (•••• ${rawDigits.slice(-4)})`;
    } else {
      methodLabel = 'Pay at Counter / Cash';
    }

    setPhase('processing');

    setTimeout(() => {
      const txnId = `CPTXN${Math.floor(100000 + Math.random() * 900000)}`;
      const order = placeOrder({
        paymentMethod: methodLabel,
        transactionId: txnId,
      });
      setCompletedOrder(order);
      setPhase('success');

      setTimeout(() => {
        setPhase('form');
        onOrderComplete(order);
      }, 950);
    }, 1500);
  };

  const upiUri = `upi://pay?pa=centralperk@icici&pn=Central%20Perk&am=${cartTotals.grandTotal.toFixed(
    2
  )}&cu=INR&tn=Table%20${tableNumber}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={phase === 'form' ? onClose : undefined}
      />

      <div className="relative z-10 w-full max-w-lg bg-[#FAF5EE] rounded-3xl shadow-2xl border border-[#DECBB3] overflow-hidden">
        {/* Gateway Top Bar */}
        <div className="bg-[#1A4331] text-[#FAF5EE] px-5 py-4 flex items-center justify-between border-b-4 border-[#D96B27]">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#FFBE0B]" />
            <div>
              <h3 className="font-display text-lg font-bold leading-tight">
                Central Perk Pay
              </h3>
              <p className="text-xs text-[#F3E8D8]/80">
                Table #{tableNumber} • {cartTotals.itemCount} items
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-[#F3E8D8]/70">
                Payable
              </div>
              <div className="font-extrabold text-base text-[#FFBE0B]">
                {formatCurrency(cartTotals.grandTotal)}
              </div>
            </div>
            {phase === 'form' && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Payment Modal"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Body */}
        {phase === 'processing' && (
          <div className="p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#1A4331]/10 flex items-center justify-center mx-auto">
              <Loader2 className="w-9 h-9 text-[#D96B27] animate-spin" />
            </div>
            <h4 className="font-display text-xl font-bold text-[#2B1D14]">
              Processing Payment...
            </h4>
            <p className="text-sm text-[#6E5340]">
              Confirming {formatCurrency(cartTotals.grandTotal)} and generating
              your Central Perk Token Number.
            </p>
          </div>
        )}

        {phase === 'success' && completedOrder && (
          <div className="p-10 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-[#ECF7F0] text-[#1B7A3D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h4 className="font-display text-2xl font-extrabold text-[#1A4331]">
              Payment Successful!
            </h4>
            <p className="text-sm text-[#5C4536]">
              Token{' '}
              <strong className="text-[#D96B27]">
                #{completedOrder.tokenNumber}
              </strong>{' '}
              sent to Kitchen &amp; Receptionist.
            </p>
          </div>
        )}

        {phase === 'form' && (
          <form onSubmit={validateAndPay} className="p-5 space-y-4">
            {/* Payment Method Tabs */}
            <div className="grid grid-cols-3 gap-2">
              {PAYMENT_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.id);
                      setError('');
                    }}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'bg-[#1A4331] text-[#FAF5EE] border-[#1A4331] shadow-xs'
                        : 'bg-white text-[#3B2314] border-[#DECBB3] hover:border-[#D96B27]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* UPI Tab */}
            {activeTab === 'upi' && (
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setUpiMode('id')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      upiMode === 'id'
                        ? 'bg-[#FFF6EB] border-[#D96B27] text-[#D96B27]'
                        : 'bg-[#FAF5EE] border-transparent text-[#6E5340]'
                    }`}
                  >
                    Enter UPI ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpiMode('qr')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                      upiMode === 'qr'
                        ? 'bg-[#FFF6EB] border-[#D96B27] text-[#D96B27]'
                        : 'bg-[#FAF5EE] border-transparent text-[#6E5340]'
                    }`}
                  >
                    Scan UPI QR
                  </button>
                </div>

                {upiMode === 'id' ? (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      {['GPay', 'PhonePe', 'Paytm'].map((app) => (
                        <button
                          key={app}
                          type="button"
                          onClick={() => setSelectedUpiApp(app)}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                            selectedUpiApp === app
                              ? 'bg-[#1A4331] text-white border-[#1A4331]'
                              : 'bg-[#FAF5EE] text-[#3B2314] border-[#DECBB3]'
                          }`}
                        >
                          {app}
                        </button>
                      ))}
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#5C4536] mb-1">
                        UPI ID / VPA
                      </label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="e.g. joey@okicici"
                        className="w-full px-3 py-2 rounded-xl border border-[#DECBB3] text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center py-2 space-y-2">
                    <div className="p-3 bg-white rounded-2xl border-2 border-[#1A4331] shadow-xs">
                      <QRCodeSVG value={upiUri} size={136} />
                    </div>
                    <p className="text-xs text-[#6E5340] text-center">
                      Scan with GPay, PhonePe, or Paytm to pay{' '}
                      <strong>{formatCurrency(cartTotals.grandTotal)}</strong>
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Card Tab */}
            {activeTab === 'card' && (
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#3B2314]">
                    Enter Card Details
                  </span>
                  <button
                    type="button"
                    onClick={fillDemoCard}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#D96B27] hover:underline cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    Fill Demo Card
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6E5340] mb-1">
                    Card Number
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cardNumber}
                    onChange={(e) =>
                      setCardNumber(formatCardInput(e.target.value))
                    }
                    placeholder="4532 8910 2345 6789"
                    className="w-full px-3 py-2 rounded-xl border border-[#DECBB3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6E5340] mb-1">
                      Expiry (MM/YY)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={cardExpiry}
                      onChange={(e) =>
                        setCardExpiry(formatExpiryInput(e.target.value))
                      }
                      placeholder="08/29"
                      className="w-full px-3 py-2 rounded-xl border border-[#DECBB3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6E5340] mb-1">
                      CVV
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) =>
                        setCardCvv(e.target.value.replace(/\D/g, ''))
                      }
                      placeholder="•••"
                      className="w-full px-3 py-2 rounded-xl border border-[#DECBB3] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#6E5340] mb-1">
                    Cardholder Name
                  </label>
                  <input
                    type="text"
                    value={cardName}
                    onChange={(e) => setCardName(e.target.value)}
                    placeholder="Name on card"
                    className="w-full px-3 py-2 rounded-xl border border-[#DECBB3] text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                  />
                </div>
              </div>
            )}

            {/* Pay at Counter / Cash Tab */}
            {activeTab === 'cash' && (
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 space-y-2">
                <h4 className="font-bold text-sm text-[#2B1D14]">
                  Pay at Reception / Cash Settlement
                </h4>
                <p className="text-xs text-[#6E5340] leading-relaxed">
                  Your order will immediately receive a{' '}
                  <strong>Common Token Number</strong> and appear on the
                  Kitchen &amp; Receptionist Dashboard. Settle{' '}
                  <strong>{formatCurrency(cartTotals.grandTotal)}</strong> at the
                  counter or when served at Table #{tableNumber}.
                </p>
              </div>
            )}

            {error && (
              <div className="text-xs font-semibold text-[#9E3B33] bg-[#9E3B33]/10 px-3 py-2 rounded-xl">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] text-white font-bold text-sm shadow-md transition cursor-pointer"
            >
              {activeTab === 'cash'
                ? `Confirm Order (${formatCurrency(cartTotals.grandTotal)})`
                : `Pay ${formatCurrency(cartTotals.grandTotal)} Securely`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
