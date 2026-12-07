import React, { useMemo, useState } from 'react';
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
  ExternalLink,
  RotateCcw,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { ORDER_STATUSES, useOrders } from '../context/OrderContext';
import DietaryBadge from './DietaryBadge';
import {
  downloadOrderInvoicePdf,
  formatCurrency,
} from '../utils/invoicePdf';

const STATUS_BADGE_STYLES = {
  'New Order': 'bg-[#FFF0E5] text-[#D96B27] border-[#D96B27]/50',
  Preparing: 'bg-[#FFF8E1] text-[#9A6700] border-[#C8963E]/60',
  'Ready to Serve': 'bg-[#ECF7F0] text-[#1B7A3D] border-[#1B7A3D]/50',
  Completed: 'bg-[#EAE5DF] text-[#5C4536] border-[#C8B8A6]',
};

const NEXT_STATUS_MAP = {
  'New Order': 'Preparing',
  Preparing: 'Ready to Serve',
  'Ready to Serve': 'Completed',
};

export default function StaffDashboard() {
  const {
    orders,
    updateOrderStatus,
    resetDemoOrders,
    soundEnabled,
    setSoundEnabled,
    latestIncomingToken,
    clearIncomingAlert,
  } = useOrders();

  const [roleView, setRoleView] = useState('cook'); // 'cook' | 'receptionist'
  const [statusTab, setStatusTab] = useState('active'); // 'active' | 'completed' | 'all'

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const activeOrders = orders.filter((o) => o.status !== 'Completed').length;
    const readyOrders = orders.filter(
      (o) => o.status === 'Ready to Serve'
    ).length;
    const totalRevenue = orders.reduce((sum, o) => sum + o.grandTotal, 0);
    return { totalOrders, activeOrders, readyOrders, totalRevenue };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (statusTab === 'active') {
      return orders.filter((o) => o.status !== 'Completed');
    }
    if (statusTab === 'completed') {
      return orders.filter((o) => o.status === 'Completed');
    }
    return orders;
  }, [orders, statusTab]);

  return (
    <main className="max-w-7xl mx-auto px-3 sm:px-6 py-6 space-y-6 pb-16">
      {/* Top Staff Header + Live Sync Banner */}
      <div className="bg-white rounded-3xl border border-[#E6D7C3] p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#ECF7F0] text-[#1B7A3D] text-xs font-bold mb-2">
            <span className="w-2 h-2 rounded-full bg-[#1B7A3D] animate-ping" />
            <span>Live Sync Active (BroadcastChannel + localStorage)</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#2B1D14]">
            Central Perk Staff Dashboard
          </h1>
          <p className="text-xs sm:text-sm text-[#6E5340] mt-1">
            Monitor incoming table orders, track preparation stages, and
            download guest receipts in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role View Toggle: Cook vs Receptionist */}
          <div className="inline-flex rounded-xl bg-[#F3E8D8] p-1 border border-[#DECBB3]">
            <button
              type="button"
              onClick={() => setRoleView('cook')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                roleView === 'cook'
                  ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                  : 'text-[#3B2314] hover:text-[#1A4331]'
              }`}
            >
              <ChefHat className="w-3.5 h-3.5" />
              <span>Kitchen / Cook</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleView('receptionist')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                roleView === 'receptionist'
                  ? 'bg-[#1A4331] text-[#FAF5EE] shadow-xs'
                  : 'text-[#3B2314] hover:text-[#1A4331]'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Receptionist / Billing</span>
            </button>
          </div>

          {/* Sound Toggle */}
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition ${
              soundEnabled
                ? 'bg-[#FAF5EE] border-[#DECBB3] text-[#2B1D14]'
                : 'bg-[#EAE5DF] border-[#C8B8A6] text-[#6E5340]'
            }`}
            title="Toggle chime on new order"
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#1B7A3D]" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#9E3B33]" />
            )}
            <span className="hidden sm:inline">
              {soundEnabled ? 'Chime On' : 'Muted'}
            </span>
          </button>

          {/* Open Customer Menu in New Tab for Live Sync Demo */}
          <a
            href="/?table=5"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D96B27] hover:bg-[#C55A1A] text-white text-xs font-bold shadow-xs transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Customer Tab</span>
          </a>

          <button
            type="button"
            onClick={resetDemoOrders}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-[#DECBB3] hover:border-[#9E3B33] text-xs font-semibold text-[#5C4536] cursor-pointer"
            title="Reset orders back to initial demo seed"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* New Order Notification Banner */}
      {latestIncomingToken && (
        <div className="bg-[#D96B27] text-white rounded-2xl px-4 py-3 shadow-md flex items-center justify-between gap-3 animate-pulse-soft">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 shrink-0" />
            <span className="text-xs sm:text-sm font-bold">
              New Paid Order Arrived! Token #{latestIncomingToken} is ready in
              the kitchen queue.
            </span>
          </div>
          <button
            type="button"
            onClick={clearIncomingAlert}
            className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-xs font-bold cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6E5340]">
            <span>Total Orders Today</span>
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
            <span>Ready to Serve</span>
            <Sparkles className="w-4 h-4 text-[#1B7A3D]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1B7A3D] mt-1.5">
            {stats.readyOrders}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E6D7C3] p-4 shadow-xs">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6E5340]">
            <span>Total Revenue</span>
            <IndianRupee className="w-4 h-4 text-[#C8963E]" />
          </div>
          <div className="font-display text-2xl sm:text-3xl font-extrabold text-[#1A4331] mt-1.5">
            {formatCurrency(stats.totalRevenue)}
          </div>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {[
            { id: 'active', label: `Active Orders (${stats.activeOrders})` },
            {
              id: 'completed',
              label: `Completed Orders (${stats.totalOrders - stats.activeOrders})`,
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
      </div>

      {/* Orders Display */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E6D7C3] p-10 text-center">
          <CheckCircle2 className="w-10 h-10 text-[#1B7A3D] mx-auto mb-2 opacity-80" />
          <h3 className="font-display text-lg font-bold text-[#2B1D14]">
            No orders in this filter
          </h3>
          <p className="text-xs sm:text-sm text-[#6E5340] mt-1">
            Place a new order from the Menu tab (or in another browser tab) and
            watch it appear here instantly!
          </p>
        </div>
      ) : roleView === 'cook' ? (
        /* ================= KITCHEN / COOK CARD VIEW ================= */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredOrders.map((order) => {
            const nextStatus = NEXT_STATUS_MAP[order.status];
            return (
              <article
                key={order.id}
                className={`bg-white rounded-2xl border-2 shadow-sm overflow-hidden flex flex-col ${
                  order.status === 'New Order'
                    ? 'border-[#D96B27]'
                    : order.status === 'Ready to Serve'
                    ? 'border-[#1B7A3D]'
                    : 'border-[#E6D7C3]'
                }`}
              >
                {/* Ticket Top Header */}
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
                        {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                      <span>•</span>
                      <span>{order.paymentMethod}</span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                      STATUS_BADGE_STYLES[order.status] || ''
                    }`}
                  >
                    {order.status}
                  </span>
                </div>

                {/* Itemized Kitchen Breakdown */}
                <div className="p-4 flex-1 space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#7C6250]">
                    Order Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
                  </div>

                  <ul className="space-y-2">
                    {order.items.map((item, idx) => (
                      <li
                        key={`${order.id}-${item.id}-${item.variant}-${idx}`}
                        className="flex items-start justify-between gap-2 bg-[#FAF5EE]/80 rounded-xl p-2.5 border border-[#F0E2CF]"
                      >
                        <div className="flex items-start gap-2">
                          <div className="mt-1">
                            <DietaryBadge dietary={item.dietary} size="sm" />
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold text-[#2B1D14] leading-snug">
                              {item.name}
                            </div>
                            <div className="flex items-center gap-1.5 mt-1">
                              <span className="px-2 py-0.5 rounded bg-[#1A4331]/10 text-[#1A4331] text-[11px] font-extrabold">
                                {item.variant}
                              </span>
                              <span className="text-[11px] text-[#6E5340]">
                                {item.dietary}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-1 rounded-lg bg-[#2B1D14] text-[#FAF5EE] text-xs font-extrabold">
                            ×{item.quantity}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Workflow Controls Footer */}
                <div className="bg-[#FAF5EE] px-4 py-3 border-t border-[#E6D7C3] space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#6E5340]">
                      Total Paid:{' '}
                      <strong className="text-[#1A4331] text-sm">
                        {formatCurrency(order.grandTotal)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadOrderInvoicePdf(order)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#D96B27] hover:underline cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>PDF Bill</span>
                    </button>
                  </div>

                  {/* Step-by-step Status Buttons */}
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Change status for ${order.tokenNumber}`}
                      value={order.status}
                      onChange={(e) =>
                        updateOrderStatus(order.id, e.target.value)
                      }
                      className="px-2.5 py-2 rounded-xl border border-[#DECBB3] bg-white text-xs font-bold text-[#2B1D14] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#D96B27]"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    {nextStatus ? (
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, nextStatus)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#1A4331] hover:bg-[#112D20] text-white text-xs font-bold transition cursor-pointer"
                      >
                        <span>Mark {nextStatus}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <div className="flex-1 text-center py-2 px-3 rounded-xl bg-[#EAE5DF] text-[#5C4536] text-xs font-bold">
                        Served &amp; Closed
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* ================= RECEPTIONIST / BILLING TABLE VIEW ================= */
        <div className="bg-white rounded-2xl border border-[#E6D7C3] shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1A4331] text-[#FAF5EE] text-xs uppercase tracking-wider">
                  <th className="py-3.5 px-4">Token &amp; Time</th>
                  <th className="py-3.5 px-4">Table</th>
                  <th className="py-3.5 px-4">Ordered Items (Variants)</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E2CF] text-xs sm:text-sm">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-[#FAF5EE]/70">
                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="font-display font-extrabold text-base text-[#D96B27]">
                        #{order.tokenNumber}
                      </div>
                      <div className="text-[11px] text-[#6E5340]">
                        {new Date(order.createdAt).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <span className="px-2.5 py-1 rounded-lg bg-[#1A4331] text-white text-xs font-bold">
                        Table #{order.tableNumber}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 align-top min-w-[240px]">
                      <ul className="space-y-1">
                        {order.items.map((item, idx) => (
                          <li
                            key={`${order.id}-tbl-${idx}`}
                            className="flex items-center gap-1.5 text-xs"
                          >
                            <DietaryBadge dietary={item.dietary} size="sm" />
                            <span className="font-semibold text-[#2B1D14]">
                              {item.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[#F3E8D8] text-[10px] font-bold text-[#3B2314]">
                              {item.variant}
                            </span>
                            <span className="font-bold text-[#6E5340]">
                              ×{item.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <div className="text-xs font-semibold text-[#2B1D14]">
                        {order.paymentMethod}
                      </div>
                      <div className="text-[11px] font-mono text-[#6E5340]">
                        {order.transactionId}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <div className="font-extrabold text-[#1A4331]">
                        {formatCurrency(order.grandTotal)}
                      </div>
                      <div className="text-[10px] text-[#6E5340]">
                        incl. 5% GST
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top whitespace-nowrap">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrderStatus(order.id, e.target.value)
                        }
                        className={`px-2.5 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                          STATUS_BADGE_STYLES[order.status] || ''
                        }`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="py-3.5 px-4 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => downloadOrderInvoicePdf(order)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#D96B27] hover:bg-[#C55A1A] text-white text-xs font-bold cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Invoice</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
