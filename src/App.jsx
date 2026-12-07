import React, { useEffect, useState } from 'react';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { OrderProvider, useOrders } from './context/OrderContext';
import Header from './components/Header';
import Menu from './components/Menu';
import CartDrawer from './components/CartDrawer';
import PaymentModal from './components/PaymentModal';
import InvoiceModal from './components/InvoiceModal';
import StaffDashboard from './components/StaffDashboard';
import QRGeneratorModal from './components/QRGeneratorModal';
import { formatCurrency } from './utils/invoicePdf';

function getInitialRoute() {
  return window.location.pathname.toLowerCase().startsWith('/dashboard')
    ? 'dashboard'
    : 'menu';
}

function CentralPerkAppContent() {
  const { cartTotals, setTableNumber } = useOrders();
  const [activeView, setActiveView] = useState(getInitialRoute);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);

  useEffect(() => {
    const onPopState = () => {
      setActiveView(getInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const handleNavigate = (view) => {
    setActiveView(view);
    const targetPath = view === 'dashboard' ? '/dashboard' : '/';
    if (window.location.pathname !== targetPath) {
      const search = view === 'menu' ? window.location.search : '';
      window.history.pushState({}, '', `${targetPath}${search}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProceedToPay = () => {
    setIsCartOpen(false);
    setIsPaymentOpen(true);
  };

  const handleOrderComplete = (order) => {
    setIsPaymentOpen(false);
    setActiveInvoiceOrder(order);
  };

  const handleSimulateQrScan = (tableNum) => {
    setTableNumber(String(tableNum), true);
    setIsQrModalOpen(false);
    setActiveView('menu');
    window.history.pushState({}, '', `/?table=${tableNum}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EE] text-[#2B1D14]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenQrModal={() => setIsQrModalOpen(true)}
      />

      <div className="flex-1">
        {activeView === 'dashboard' ? <StaffDashboard /> : <Menu />}
      </div>

      {/* Footer */}
      <footer className="bg-[#2B1D14] text-[#F3E8D8]/80 py-6 px-4 text-center text-xs border-t-4 border-[#1A4331]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="font-display text-sm font-bold text-[#FAF5EE]">
            Central Perk • &ldquo;I&rsquo;ll Be There For You&rdquo;
          </p>
          <p>
            90 Bedford Street Café &amp; Kitchen • Digital QR Menu &amp; Live
            POS Demo
          </p>
        </div>
      </footer>

      {/* Mobile Floating Cart Bar */}
      {activeView === 'menu' && cartTotals.itemCount > 0 && !isCartOpen && (
        <div className="fixed bottom-4 inset-x-3 z-40 sm:hidden">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-[#1A4331] text-[#FAF5EE] rounded-2xl px-4 py-3.5 shadow-2xl border-2 border-[#D96B27] flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#D96B27] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-white" />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold">
                  {cartTotals.itemCount} item
                  {cartTotals.itemCount !== 1 ? 's' : ''} in tray
                </div>
                <div className="text-[11px] text-[#F3E8D8]/80">
                  Incl. 5% GST • Tap to checkout
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 font-extrabold text-sm text-[#FFBE0B]">
              <span>{formatCurrency(cartTotals.grandTotal)}</span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onProceedToPay={handleProceedToPay}
      />

      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        onOrderComplete={handleOrderComplete}
      />

      <InvoiceModal
        order={activeInvoiceOrder}
        onClose={() => setActiveInvoiceOrder(null)}
        onViewDashboard={() => {
          setActiveInvoiceOrder(null);
          handleNavigate('dashboard');
        }}
      />

      <QRGeneratorModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSimulateScan={handleSimulateQrScan}
      />
    </div>
  );
}

export default function App() {
  return (
    <OrderProvider>
      <CentralPerkAppContent />
    </OrderProvider>
  );
}
