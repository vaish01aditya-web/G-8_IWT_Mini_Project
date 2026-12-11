
import React, { useState } from 'react';
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  Link,
} from 'react-router-dom';

import { ShoppingBag, ArrowRight, Coffee, Users } from 'lucide-react';

import { AuthProvider } from './context/AuthContext';
import { OrderProvider, useOrders } from './context/OrderContext';

import Header from './components/Header';
import Menu from './components/Menu';
import CartDrawer from './components/CartDrawer';
import PaymentModal from './components/PaymentModal';
import InvoiceModal from './components/InvoiceModal';
import StaffLogin from './components/StaffLogin';
import StaffDashboard from './components/StaffDashboard';
import ProtectedStaffRoute from './components/ProtectedStaffRoute';

import { formatCurrency } from './utils/invoicePdf';

// WELCOME PAGE
function WelcomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1A4331] via-[#112D20] to-[#2B1D14] flex flex-col items-center justify-center p-6 text-[#FAF5EE]">

      <div className="text-center mb-10">
        <div className="w-20 h-20 rounded-3xl bg-[#FAF5EE] text-[#D96B27] flex items-center justify-center mx-auto mb-5 shadow-xl">
          <Coffee className="w-12 h-12" />
        </div>

        <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-wide">
          CENTRAL PERK
        </h1>

        <p className="text-[#F3E8D8]/80 mt-3 text-sm sm:text-base">
          Your favourite place, just a click away.
        </p>

        <p className="text-[#FFBE0B] text-xs mt-2 tracking-widest uppercase">
          90 Bedford Street Café & Kitchen
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 w-full max-w-2xl">

        {/* CUSTOMER OPTION */}
        <Link
          to="/menu"
          className="group bg-[#FAF5EE] text-[#2B1D14] rounded-3xl p-7 text-center border-2 border-[#C8963E] hover:-translate-y-1 transition duration-200 shadow-xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-[#1A4331] text-[#FFBE0B] flex items-center justify-center mx-auto mb-4">
            <Coffee className="w-8 h-8" />
          </div>

          <h2 className="text-xl font-extrabold mb-2">
            I'm a Customer
          </h2>

          <p className="text-sm text-[#6E5340] mb-5">
            Explore our menu, order your favourites and enjoy!
          </p>

          <span className="inline-flex items-center gap-2 bg-[#1A4331] text-white px-5 py-3 rounded-xl text-sm font-bold">
            Explore Menu
            <ArrowRight className="w-4 h-4" />
          </span>
        </Link>

        {/* STAFF OPTION */}
        <Link
          to="/staff/login"
          className="group bg-[#FAF5EE] text-[#2B1D14] rounded-3xl p-7 text-center border-2 border-[#D96B27] hover:-translate-y-1 transition duration-200 shadow-xl"
        >
          <div className="w-16 h-16 rounded-2xl bg-[#D96B27] text-white flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8" />
          </div>

          <h2 className="text-xl font-extrabold mb-2">
            I'm Staff
          </h2>

          <p className="text-sm text-[#6E5340] mb-5">
            Access the staff portal and manage restaurant operations.
          </p>

          <span className="inline-flex items-center gap-2 bg-[#D96B27] text-white px-5 py-3 rounded-xl text-sm font-bold">
            Staff Login
            <ArrowRight className="w-4 h-4" />
          </span>
        </Link>

      </div>

      <p className="mt-10 text-xs text-[#F3E8D8]/60">
        Central Perk • I'll Be There For You
      </p>
    </div>
  );
}

// CUSTOMER ORDER PAGE
function CustomerOrderPage() {
  const { cartTotals } = useOrders();

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState(null);

  const handleProceedToPay = () => {
    setIsCartOpen(false);
    setIsPaymentOpen(true);
  };

  const handleOrderComplete = (order) => {
    setIsPaymentOpen(false);
    setActiveInvoiceOrder(order);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EE] text-[#2B1D14]">

      <Header onOpenCart={() => setIsCartOpen(true)} />

      <div className="flex justify-end px-4 py-2">
        <Link
          to="/"
          className="text-xs font-bold text-[#6E5340] hover:text-[#D96B27] transition"
        >
          ← Back to Welcome Page
        </Link>
      </div>

      <div className="flex-1">
        <Menu />
      </div>

      <footer className="bg-[#2B1D14] text-[#F3E8D8]/80 py-6 px-4 text-center text-xs border-t-4 border-[#1A4331]">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">

          <p className="font-display text-sm font-bold text-[#FAF5EE]">
            Central Perk • &ldquo;I'll Be There For You&rdquo;
          </p>

          <p>
            90 Bedford Street Café &amp; Kitchen • Digital QR Table Ordering
          </p>

        </div>
      </footer>

      {/* MOBILE FLOATING CART */}
      {cartTotals.itemCount > 0 && !isCartOpen && (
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
      />

    </div>
  );
}

import { useLocation } from 'react-router-dom';

function EntryRoute() {
  const location = useLocation();

  const params = new URLSearchParams(location.search);

  // Existing QR codes should bypass WelcomePage
  if (params.has('table')) {
    return (
      <Navigate
        to={`/menu${location.search}`}
        replace
      />
    );
  }

  return <WelcomePage />;
}

// MAIN APP
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <OrderProvider>

          <Routes>
            <Route path="/" element={<EntryRoute />} />
            {/* PUBLIC CUSTOMER MENU */}
            <Route
              path="/menu"
              element={<CustomerOrderPage />}
            />

            {/* STAFF LOGIN */}
            <Route
              path="/staff/login"
              element={<StaffLogin />}
            />

            {/* PROTECTED STAFF DASHBOARD */}
            <Route
              path="/staff/dashboard"
              element={
                <ProtectedStaffRoute>
                  <StaffDashboard />
                </ProtectedStaffRoute>
              }
            />

            <Route
              path="/dashboard"
              element={<Navigate to="/staff/dashboard" replace />}
            />

            {/* UNKNOWN ROUTES */}
            <Route
              path="*"
              element={<Navigate to="/" replace />}
            />

          </Routes>

        </OrderProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
