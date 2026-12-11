import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChefHat,
  Receipt,
  Bell,
  Volume2,
  VolumeX,
  Clock,
  CheckCircle2,
  Flame,
  Utensils,
  IndianRupee,
  Download,
  QrCode,
  LogOut,
  ArrowRight,
  Search,
  Coffee,
  CreditCard,
  Archive,
  Eye,
  Loader2,
  BadgeCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchStaffOrders,
  fetchStaffReceipts,
  markOrderPaid,
  updateStaffOrderStatus,
} from '../services/api';
import { createCentralPerkSocket } from '../services/socket';
import { playNewOrderChime } from '../utils/sound';
import DietaryBadge from './DietaryBadge';
import QRGeneratorModal from './QRGeneratorModal';
import InvoiceModal from './InvoiceModal';
import {
  downloadOrderInvoicePdf,
  formatCurrency,
} from '../utils/invoicePdf';

const ORDER_STATUSES = ['NEW', 'PREPARING', 'READY', 'COMPLETED'];

const STATUS_LABELS = {
  NEW: 'New Order',
  PREPARING: 'Preparing',
  READY: 'Ready to Serve',
  COMPLETED: 'Completed',
};

const STATUS_BADGE_STYLES = {
  NEW: 'bg-[#FFF0E5] text-[#D96B27] border-[#D96B27]/50',
  PREPARING: 'bg-[#FFF8E1] text-[#9A6700] border-[#C8963E]/60',
  READY: 'bg-[#ECF7F0] text-[#1B7A3D] border-[#1B7A3D]/50',
  COMPLETED: 'bg-[#EAE5DF] text-[#5C4536] border-[#C8B8A6]',
};

const NEXT_STATUS_ACTION = {
  NEW: { next: 'PREPARING', label: 'Start Preparing' },
  PREPARING: { next: 'READY', label: 'Mark Ready' },
  READY: { next: 'COMPLETED', label: 'Mark Completed' },
};

const ROLE_BADGE_LABELS = {
  cook: { label: 'Cook', style: 'bg-[#D96B27] text-white' },
  receptionist: { label: 'Receptionist', style: 'bg-[#C8963E] text-[#2B1D14]' },
  admin: { label: 'Admin', style: 'bg-[#FFBE0B] text-[#2B1D14]' },
};

export default function StaffDashboard() {
  const { staffUser, token, logout } = useAuth();
  const navigate = useNavigate();

  const [mainTab, setMainTab] = useState('queue'); // 'queue' | 'archive'
  const [roleView, setRoleView] = useState(
    staffUser?.role === 'receptionist' ? 'receptionist' : 'cook'
  );
  const [statusTab, setStatusTab] = useState('active'); // 'active' | 'completed' | 'all'

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [latestIncomingToken, setLatestIncomingToken] = useState(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);

  // Bills & Receipts Archive State
  const [receipts, setReceipts] = useState([]);
  const [receiptsSummary, setReceiptsSummary] = useState({
    totalBills: 0,
    paidRevenueInr: 0,
    pendingRevenueInr: 0,
    paidCount: 0,
    pendingCount: 0,
  });
  const [loadingReceipts, setLoadingReceipts] = useState(false);
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptPayFilter, setReceiptPayFilter] = useState('ALL');
  const [receiptDate, setReceiptDate] = useState('');
  const [previewReceipt, setPreviewReceipt] = useState(null);

  const loadOrders = useCallback(async () => {
    try {
      const res = await fetchStaffOrders();
      setOrders(res.orders || []);
      setErrorMsg('');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/staff/login', { replace: true });
        return;
      }
      setErrorMsg(err.message || 'Failed to load orders.');
    } finally {
      setLoadingOrders(false);
    }
  }, [logout, navigate]);

  const loadReceipts = useCallback(async () => {
    setLoadingReceipts(true);
    try {
      const res = await fetchStaffReceipts({
        search: receiptSearch,
        paymentStatus: receiptPayFilter,
        date: receiptDate,
      });
      setReceipts(res.receipts || []);
      if (res.summary) setReceiptsSummary(res.summary);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/staff/login', { replace: true });
      }
    } finally {
      setLoadingReceipts(false);
    }
  }, [receiptSearch, receiptPayFilter, receiptDate, logout, navigate]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    loadReceipts();
  }, [loadReceipts]);

  // Real-time Socket.io sync for authenticated staff
  useEffect(() => {
    if (!token) return undefined;
    const socket = createCentralPerkSocket(token);

    socket.on('new_order', (newOrder) => {
      setOrders((prev) => {
        if (prev.some((o) => o.id === newOrder.id)) return prev;
        return [newOrder, ...prev];
      });
      setLatestIncomingToken(newOrder.tokenNumber);
      if (soundEnabled) {
        playNewOrderChime();
      }
      loadReceipts();
    });

    socket.on('order_updated', (updatedOrder) => {
      setOrders((prev) =>
        prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
      );
      loadReceipts();
    });

    return () => {
      socket.disconnect();
    };
  }, [token, soundEnabled, loadReceipts]);

  const handleMarkPaid = async (orderId) => {
    setBusyOrderId(orderId);
    try {
      const res = await markOrderPaid(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o))
      );
      loadReceipts();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to mark order as paid.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleUpdateStatus = async (orderId, nextStatus) => {
    setBusyOrderId(orderId);
    try {
      const res = await updateStaffOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o))
      );
      loadReceipts();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update order status.');
    } finally {
      setBusyOrderId(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/staff/login', { replace: true });
  };

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const activeOrders = orders.filter((o) => o.orderStatus !== 'COMPLETED').length;
    const pendingPayments = orders.filter(
      (o) => o.paymentStatus === 'PENDING'
    ).length;
    const paidRevenue = orders
      .filter((o) => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + Number(o.grandTotalInr), 0);
    return { totalOrders, activeOrders, pendingPayments, paidRevenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusTab === 'active') {
      return orders.filter((o) => o.orderStatus !== 'COMPLETED');
    }
    if (statusTab === 'completed') {
      return orders.filter((o) => o.orderStatus === 'COMPLETED');
    }
    return orders;
  }, [orders, statusTab]);

  const roleMeta = ROLE_BADGE_LABELS[staffUser?.role] || {
    label: staffUser?.role || 'Staff',
    style: 'bg-[#D96B27] text-white',
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF5EE] text-[#2B1D14]">
      {/* Protected Staff Top Header */}
      <header className="sticky top-0 z-40 bg-[#1A4331] text-[#FAF5EE] shadow-lg border-b-4 border-[#D96B27]">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FAF5EE] text-[#1A4331] flex items-center justify-center border-2 border-[#C8963E] shrink-0">
              <Coffee className="w-6 h-6 text-[#D96B27]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-lg sm:text-xl font-extrabold">
                  CENTRAL PERK STAFF
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${roleMeta.style}`}
                >
                  {roleMeta.label}
                </span>
              </div>
              <p className="text-xs text-[#F3E8D8]/85">
                Signed in as <strong>{staffUser?.fullName}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Staff-only Table QR Code Generator */}
            <button
              type="button"
              onClick={() => setIsQrModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#255A43] hover:bg-[#2F6E52] text-[#FAF5EE] text-xs font-bold border border-white/15 cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-[#FFBE0B]" />
              <span>Table QR Generator</span>
            </button>

            {/* Sound Toggle */}
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#112D20] border border-white/15 text-xs font-bold cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#4ADE80]" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#F87171]" />
              )}
              <span className="hidden sm:inline">
                {soundEnabled ? 'Chime On' : 'Muted'}
              </span>
            </button>

            {/* Logout */}
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#9E3B33] hover:bg-[#822E27] text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Staff Sub-navigation Tabs */}
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pb-2.5 flex items-center gap-2 border-t border-white/10 pt-2">
          <button
            type="button"
            onClick={() => setMainTab('queue')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
              mainTab === 'queue'
                ? 'bg-[#FAF5EE] text-[#1A4331] shadow-sm'
                : 'text-[#F3E8D8]/85 hover:bg-white/10'
            }`}
          >
            <ChefHat className="w-4 h-4" />
            <span>Live Orders Queue</span>
            {stats.activeOrders > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#D96B27] text-white text-[11px] leading-none">
                {stats.activeOrders}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMainTab('archive')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition cursor-pointer ${
              mainTab === 'archive'
                ? 'bg-[#FAF5EE] text-[#1A4331] shadow-sm'
                : 'text-[#F3E8D8]/85 hover:bg-white/10'
            }`}
          >
            <Archive className="w-4 h-4" />
            <span>Bills &amp; Receipts Archive</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#112D20] text-[#FFBE0B] text-[11px] leading-none">
              {receiptsSummary.totalBills}
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-6 space-y-6 pb-16">
        {/* New Order Alert Banner */}
        {latestIncomingToken && (
          <div className="bg-[#D96B27] text-white rounded-2xl px-4 py-3 shadow-md flex items-center justify-between gap-3 animate-pulse-soft">
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 shrink-0" />
              <span className="text-xs sm:text-sm font-bold">
                New Customer Order Arrived! Token #{latestIncomingToken} is now
                in the queue.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLatestIncomingToken(null)}
              className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="bg-[#9E3B33]/10 border border-[#9E3B33]/30 text-[#9E3B33] rounded-2xl px-4 py-3 text-xs sm:text-sm font-semibold">
            {errorMsg}
          </div>
        )}

        {mainTab === 'queue' ? (
          /* ================= LIVE ORDERS QUEUE TAB ================= */
          <>
            {/* Summary KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#6E5340]">
                  <span>Total Orders</span>
                  <Utensils className="w-4 h-4 text-[#1A4331]" />
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1D14] mt-1.5">
                  {stats.totalOrders}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#6E5340]">
                  <span>Active Orders</span>
                  <Flame className="w-4 h-4 text-[#D96B27]" />
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#D96B27] mt-1.5">
                  {stats.activeOrders}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#6E5340]">
                  <span>Pending Payments</span>
                  <CreditCard className="w-4 h-4 text-[#9A6700]" />
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#9A6700] mt-1.5">
                  {stats.pendingPayments}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="flex items-center justify-between text-xs font-semibold text-[#6E5340]">
                  <span>Confirmed Paid Revenue</span>
                  <IndianRupee className="w-4 h-4 text-[#1B7A3D]" />
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1A4331] mt-1.5">
                  {formatCurrency(stats.paidRevenue)}
                </div>
              </div>
            </div>

            {/* Filter & Role View Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'active', label: `Active Orders (${stats.activeOrders})` },
                  {
                    id: 'completed',
                    label: `Completed (${stats.totalOrders - stats.activeOrders})`,
                  },
                  { id: 'all', label: `All Orders (${stats.totalOrders})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusTab(tab.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                      statusTab === tab.id
                        ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                        : 'bg-white text-[#3B2314] border border-[#DECBB3] hover:border-[#D96B27]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="inline-flex rounded-xl bg-[#F3E8D8] p-1 border border-[#DECBB3]">
                <button
                  type="button"
                  onClick={() => setRoleView('cook')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    roleView === 'cook'
                      ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                      : 'text-[#3B2314]'
                  }`}
                >
                  <ChefHat className="w-3.5 h-3.5" />
                  <span>Kitchen Cards</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoleView('receptionist')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                    roleView === 'receptionist'
                      ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                      : 'text-[#3B2314]'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Billing Table</span>
                </button>
              </div>
            </div>

            {loadingOrders ? (
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-12 text-center">
                <Loader2 className="w-8 h-8 animate-spin text-[#D96B27] mx-auto mb-2" />
                <p className="text-sm font-semibold text-[#6E5340]">
                  Loading live orders from PostgreSQL...
                </p>
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-10 text-center">
                <CheckCircle2 className="w-10 h-10 text-[#1B7A3D] mx-auto mb-2 opacity-80" />
                <h3 className="font-display text-lg font-bold text-[#2B1D14]">
                  No orders in this filter
                </h3>
                <p className="text-xs sm:text-sm text-[#6E5340] mt-1">
                  New customer orders placed via QR code will appear here in
                  real time via Socket.io.
                </p>
              </div>
            ) : roleView === 'cook' ? (
              /* Kitchen Cards */
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredOrders.map((order) => {
                  const nextAction = NEXT_STATUS_ACTION[order.orderStatus];
                  const isBusy = busyOrderId === order.id;
                  const isPaid = order.paymentStatus === 'PAID';

                  return (
                    <article
                      key={order.id}
                      className={`bg-white rounded-2xl border-2 shadow-sm overflow-hidden flex flex-col ${
                        order.orderStatus === 'NEW'
                          ? 'border-[#D96B27]'
                          : order.orderStatus === 'READY'
                          ? 'border-[#1B7A3D]'
                          : 'border-[#E6D7C3]'
                      }`}
                    >
                      <div className="bg-[#FAF5EE] px-4 py-3 border-b border-[#E6D7C3] flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-xl font-extrabold text-[#D96B27]">
                              Token #{order.tokenNumber}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-[#1A4331] text-[#FAF5EE] text-xs font-bold">
                              Table #{order.tableNumber}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] text-[#6E5340] mt-1">
                            <Clock className="w-3 h-3" />
                            <span>
                              {new Date(order.createdAt).toLocaleTimeString(
                                'en-IN',
                                { hour: '2-digit', minute: '2-digit' }
                              )}
                            </span>
                            <span>•</span>
                            <span>{order.paymentMethod}</span>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            STATUS_BADGE_STYLES[order.orderStatus] || ''
                          }`}
                        >
                          {STATUS_LABELS[order.orderStatus] || order.orderStatus}
                        </span>
                      </div>

                      <div className="p-4 flex-1 space-y-2.5">
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#7C6250]">
                          <span>
                            Items (
                            {order.items.reduce((s, i) => s + i.quantity, 0)})
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full ${
                              isPaid
                                ? 'bg-[#ECF7F0] text-[#1B7A3D]'
                                : 'bg-[#FFF8E1] text-[#9A6700]'
                            }`}
                          >
                            {isPaid ? 'PAID' : 'PAYMENT PENDING'}
                          </span>
                        </div>

                        <ul className="space-y-2">
                          {order.items.map((item, idx) => (
                            <li
                              key={`${order.id}-${item.id || idx}`}
                              className="flex items-start justify-between gap-2 bg-[#FAF5EE]/80 rounded-xl p-2.5 border border-[#F0E2CF]"
                            >
                              <div className="flex items-start gap-2">
                                <div className="mt-1">
                                  <DietaryBadge
                                    dietary={item.dietaryType}
                                    size="sm"
                                  />
                                </div>
                                <div>
                                  <div className="text-xs sm:text-sm font-bold text-[#2B1D14] leading-snug">
                                    {item.itemName}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-1">
                                    <span className="px-2 py-0.5 rounded bg-[#1A4331]/10 text-[#1A4331] text-[11px] font-extrabold">
                                      {item.variant}
                                    </span>
                                    <span className="text-[11px] text-[#6E5340]">
                                      {item.dietaryType}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-1 rounded-lg bg-[#2B1D14] text-[#FAF5EE] text-xs font-extrabold shrink-0">
                                ×{item.quantity}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Staff Action Controls */}
                      <div className="bg-[#FAF5EE] px-4 py-3 border-t border-[#E6D7C3] space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-[#6E5340]">
                            Total:{' '}
                            <strong className="text-[#1A4331] text-sm">
                              {formatCurrency(order.grandTotalInr)}
                            </strong>
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => downloadOrderInvoicePdf(order)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#D96B27] hover:underline cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF Bill</span>
                            </button>
                          </div>
                        </div>

                        {/* Payment Confirmation Button (Staff Only) */}
                        {!isPaid ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMarkPaid(order.id)}
                            className="w-full py-2 px-3 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer"
                          >
                            <BadgeCheck className="w-4 h-4" />
                            <span>Mark as Paid ({order.paymentMethod})</span>
                          </button>
                        ) : (
                          <div className="text-[11px] text-[#1B7A3D] bg-[#ECF7F0] border border-[#1B7A3D]/25 rounded-xl px-3 py-1.5 font-semibold flex items-center justify-between">
                            <span className="inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Paid
                            </span>
                            {order.markedPaidByName && (
                              <span className="truncate max-w-[170px]">
                                by {order.markedPaidByName}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Order Status Step Controls */}
                        <div className="flex items-center gap-2">
                          <select
                            aria-label={`Change status for ${order.tokenNumber}`}
                            value={order.orderStatus}
                            disabled={isBusy}
                            onChange={(e) =>
                              handleUpdateStatus(order.id, e.target.value)
                            }
                            className="px-2.5 py-2 rounded-xl border border-[#DECBB3] bg-white text-xs font-bold text-[#2B1D14] cursor-pointer"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>

                          {nextAction ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleUpdateStatus(order.id, nextAction.next)
                              }
                              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#1A4331] hover:bg-[#112D20] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
                            >
                              <span>{nextAction.label}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <div className="flex-1 text-center py-2 px-3 rounded-xl bg-[#EAE5DF] text-[#5C4536] text-xs font-bold">
                              Completed
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              /* Billing Table View */
              <div className="bg-white rounded-2xl border border-[#E6D7C3] shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#1A4331] text-[#FAF5EE] text-xs uppercase tracking-wider">
                        <th className="py-3.5 px-4">Token &amp; Receipt</th>
                        <th className="py-3.5 px-4">Table</th>
                        <th className="py-3.5 px-4">Ordered Items</th>
                        <th className="py-3.5 px-4">Payment</th>
                        <th className="py-3.5 px-4 text-right">Amount</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E2CF] text-xs sm:text-sm">
                      {filteredOrders.map((order) => {
                        const isPaid = order.paymentStatus === 'PAID';
                        const nextAction =
                          NEXT_STATUS_ACTION[order.orderStatus];
                        const isBusy = busyOrderId === order.id;

                        return (
                          <tr key={order.id} className="hover:bg-[#FAF5EE]/70">
                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <div className="font-display font-extrabold text-base text-[#D96B27]">
                                #{order.tokenNumber}
                              </div>
                              <div className="text-[11px] font-mono text-[#6E5340]">
                                {order.receiptNumber}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <span className="px-2.5 py-1 rounded-lg bg-[#1A4331] text-white text-xs font-bold">
                                Table #{order.tableNumber}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 align-top min-w-[230px]">
                              <ul className="space-y-1">
                                {order.items.map((item, idx) => (
                                  <li
                                    key={`${order.id}-tbl-${idx}`}
                                    className="flex items-center gap-1.5 text-xs"
                                  >
                                    <DietaryBadge
                                      dietary={item.dietaryType}
                                      size="sm"
                                    />
                                    <span className="font-semibold text-[#2B1D14]">
                                      {item.itemName}
                                    </span>
                                    <span className="px-1.5 py-0.5 rounded bg-[#F3E8D8] text-[10px] font-bold">
                                      {item.variant}
                                    </span>
                                    <span className="font-bold text-[#6E5340]">
                                      ×{item.quantity}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </td>

                            <td className="py-3.5 px-4 align-top whitespace-nowrap space-y-1">
                              <div className="text-xs font-bold text-[#2B1D14]">
                                {order.paymentMethod}
                              </div>
                              {isPaid ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECF7F0] text-[#1B7A3D] text-[11px] font-bold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  PAID
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleMarkPaid(order.id)}
                                  className="px-2.5 py-1 rounded-lg bg-[#D96B27] hover:bg-[#C55A1A] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Mark as Paid
                                </button>
                              )}
                            </td>

                            <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                              <div className="font-extrabold text-[#1A4331]">
                                {formatCurrency(order.grandTotalInr)}
                              </div>
                              <div className="text-[10px] text-[#6E5340]">
                                incl. 5% GST
                              </div>
                            </td>

                            <td className="py-3.5 px-4 align-top whitespace-nowrap">
                              <select
                                value={order.orderStatus}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleUpdateStatus(order.id, e.target.value)
                                }
                                className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                                  STATUS_BADGE_STYLES[order.orderStatus] || ''
                                }`}
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </td>

                            <td className="py-3.5 px-4 align-top text-right whitespace-nowrap space-x-1.5">
                              {nextAction && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleUpdateStatus(
                                      order.id,
                                      nextAction.next
                                    )
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1A4331] hover:bg-[#112D20] text-white text-xs font-bold cursor-pointer"
                                >
                                  <span>{nextAction.label}</span>
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => downloadOrderInvoicePdf(order)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F3E8D8] hover:bg-[#E7D6BE] text-[#2B1D14] text-xs font-bold cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          /* ================= BILLS & RECEIPTS ARCHIVE TAB ================= */
          <div className="space-y-5">
            {/* Archive Summary Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#6E5340]">
                  Total Stored Bills
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1D14] mt-1">
                  {receiptsSummary.totalBills}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#6E5340]">
                  Paid Revenue ({receiptsSummary.paidCount} bills)
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B7A3D] mt-1">
                  {formatCurrency(receiptsSummary.paidRevenueInr)}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
                <div className="text-xs font-semibold text-[#6E5340]">
                  Pending Revenue ({receiptsSummary.pendingCount} bills)
                </div>
                <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#D96B27] mt-1">
                  {formatCurrency(receiptsSummary.pendingRevenueInr)}
                </div>
              </div>
            </div>

            {/* Archive Filters */}
            <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 flex flex-wrap items-center gap-3 shadow-xs">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-[#8B6F5C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={receiptSearch}
                  onChange={(e) => setReceiptSearch(e.target.value)}
                  placeholder="Search by Token (CP-101), Receipt No., Table #, or Ref..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF5EE] border border-[#DECBB3] text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                />
              </div>

              <select
                value={receiptPayFilter}
                onChange={(e) => setReceiptPayFilter(e.target.value)}
                aria-label="Filter receipts by payment status"
                className="px-3 py-2 rounded-xl bg-[#FAF5EE] border border-[#DECBB3] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                <option value="ALL">All Payments</option>
                <option value="PAID">Paid Only</option>
                <option value="PENDING">Pending Only</option>
              </select>

              <input
                type="date"
                value={receiptDate}
                onChange={(e) => setReceiptDate(e.target.value)}
                aria-label="Filter receipts by date"
                className="px-3 py-2 rounded-xl bg-[#FAF5EE] border border-[#DECBB3] text-xs sm:text-sm font-semibold"
              />

              {(receiptSearch || receiptPayFilter !== 'ALL' || receiptDate) && (
                <button
                  type="button"
                  onClick={() => {
                    setReceiptSearch('');
                    setReceiptPayFilter('ALL');
                    setReceiptDate('');
                  }}
                  className="text-xs font-bold text-[#9E3B33] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Archive Table */}
            <div className="bg-white rounded-2xl border border-[#E6D7C3] shadow-xs overflow-hidden">
              {loadingReceipts ? (
                <div className="p-10 text-center text-sm text-[#6E5340]">
                  Loading stored bills &amp; receipts...
                </div>
              ) : receipts.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#6E5340]">
                  No bills matched your filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#1A4331] text-[#FAF5EE] text-xs uppercase tracking-wider">
                        <th className="py-3.5 px-4">Receipt No.</th>
                        <th className="py-3.5 px-4">Token &amp; Table</th>
                        <th className="py-3.5 px-4">Issued At</th>
                        <th className="py-3.5 px-4">Method &amp; Ref</th>
                        <th className="py-3.5 px-4">Payment</th>
                        <th className="py-3.5 px-4 text-right">Total</th>
                        <th className="py-3.5 px-4 text-right">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0E2CF] text-xs sm:text-sm">
                      {receipts.map((rec) => (
                        <tr key={rec.id} className="hover:bg-[#FAF5EE]/70">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#2B1D14] whitespace-nowrap">
                            {rec.receiptNumber}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="font-display font-extrabold text-[#D96B27]">
                              #{rec.tokenNumber}
                            </span>{' '}
                            <span className="ml-1 px-2 py-0.5 rounded bg-[#1A4331] text-white text-[11px] font-bold">
                              Table #{rec.tableNumber}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#6E5340] whitespace-nowrap">
                            {new Date(rec.issuedAt).toLocaleString('en-IN', {
                              dateStyle: 'medium',
                              timeStyle: 'short',
                            })}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="text-xs font-bold">
                              {rec.paymentMethod}
                            </div>
                            <div className="text-[11px] font-mono text-[#6E5340]">
                              {rec.transactionRef}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                rec.paymentStatus === 'PAID'
                                  ? 'bg-[#ECF7F0] text-[#1B7A3D]'
                                  : 'bg-[#FFF8E1] text-[#9A6700]'
                              }`}
                            >
                              {rec.paymentStatus}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right font-extrabold text-[#1A4331] whitespace-nowrap">
                            {formatCurrency(rec.grandTotalInr)}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewReceipt(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F3E8D8] hover:bg-[#E7D6BE] text-[#2B1D14] text-xs font-bold cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => downloadOrderInvoicePdf(rec)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D96B27] hover:bg-[#C55A1A] text-white text-xs font-bold cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Staff-Only Table QR Code Generator Modal */}
      <QRGeneratorModal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        onSimulateScan={(tableNum) => {
          setIsQrModalOpen(false);
          window.open(`/?table=${tableNum}`, '_blank', 'noopener,noreferrer');
        }}
      />

      {/* Preview Archived Receipt Modal */}
      <InvoiceModal
        order={previewReceipt}
        listenLive={false}
        onClose={() => setPreviewReceipt(null)}
      />
    </div>
  );
}
