import express from 'express';
import { pool } from '../db/pool.js';
import { authenticateStaff } from '../middleware/auth.js';
import { fetchOrderById, fetchOrdersList } from '../utils/orderSerializer.js';

const router = express.Router();

const ALLOWED_ORDER_STATUSES = new Set(['NEW', 'PREPARING', 'READY', 'COMPLETED']);

// All /api/staff/* endpoints require valid staff JWT
router.use(authenticateStaff);

// GET /api/staff/orders
router.get('/orders', async (req, res) => {
  try {
    const { status, paymentStatus, date } = req.query;
    const orders = await fetchOrdersList(pool, {
      status: status ? String(status).toUpperCase() : undefined,
      paymentStatus: paymentStatus
        ? String(paymentStatus).toUpperCase()
        : undefined,
      date: date ? String(date) : undefined,
    });
    return res.json({ orders });
  } catch (err) {
    console.error('[STAFF] Fetch orders error:', err);
    return res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

// PATCH /api/staff/orders/:id/payment — Only authenticated staff can mark PAID
router.patch('/orders/:id/payment', async (req, res) => {
  const orderId = parseInt(req.params.id, 10);
  if (Number.isNaN(orderId) || orderId <= 0) {
    return res.status(400).json({ error: 'Invalid order ID.' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const updateOrder = await client.query(
      `UPDATE orders
       SET payment_status = 'PAID',
           marked_paid_by = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING id`,
      [req.staff.id, orderId]
    );

    if (updateOrder.rowCount === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found.' });
    }

    await client.query(
      `UPDATE bills_receipts
       SET payment_status = 'PAID',
           paid_at = COALESCE(paid_at, NOW())
       WHERE order_id = $1`,
      [orderId]
    );

    await client.query('COMMIT');

    const updatedOrder = await fetchOrderById(pool, orderId);

    const io = req.app.get('io');
    if (io && updatedOrder) {
      io.to('staff_room').emit('order_updated', updatedOrder);
      io.to(`order:${updatedOrder.tokenNumber}`).emit(
        'order_updated',
        updatedOrder
      );
    }

    return res.json({ order: updatedOrder });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[STAFF] Mark paid error:', err);
    return res.status(500).json({ error: 'Failed to mark order as paid.' });
  } finally {
    client.release();
  }
});

// PATCH /api/staff/orders/:id/status — Only authenticated staff can advance status
router.patch('/orders/:id/status', async (req, res) => {
  const orderId = parseInt(req.params.id, 10);
  if (Number.isNaN(orderId) || orderId <= 0) {
    return res.status(400).json({ error: 'Invalid order ID.' });
  }

  const nextStatus = String(req.body?.orderStatus || '')
    .trim()
    .toUpperCase();
  if (!ALLOWED_ORDER_STATUSES.has(nextStatus)) {
    return res.status(400).json({
      error: `Invalid orderStatus. Allowed: ${Array.from(
        ALLOWED_ORDER_STATUSES
      ).join(', ')}`,
    });
  }

  try {
    const updateRes = await pool.query(
      `UPDATE orders
       SET order_status = $1::varchar,
           completed_by = CASE WHEN $1::varchar = 'COMPLETED' THEN $2::integer ELSE completed_by END,
           updated_at = NOW()
       WHERE id = $3
       RETURNING id`,
      [nextStatus, req.staff.id, orderId]
    );

    if (updateRes.rowCount === 0) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const updatedOrder = await fetchOrderById(pool, orderId);

    const io = req.app.get('io');
    if (io && updatedOrder) {
      io.to('staff_room').emit('order_updated', updatedOrder);
      io.to(`order:${updatedOrder.tokenNumber}`).emit(
        'order_updated',
        updatedOrder
      );
    }

    return res.json({ order: updatedOrder });
  } catch (err) {
    console.error('[STAFF] Update status error:', err);
    return res.status(500).json({ error: 'Failed to update order status.' });
  }
});

// GET /api/staff/receipts — Permanent Bills & Receipts Archive with search & stats
router.get('/receipts', async (req, res) => {
  try {
    const { search, paymentStatus, date } = req.query;
    const conditions = [];
    const params = [];

    if (search && String(search).trim()) {
      params.push(`%${String(search).trim()}%`);
      const idx = params.length;
      conditions.push(
        `(br.token_number ILIKE $${idx} OR br.receipt_number ILIKE $${idx} OR br.transaction_ref ILIKE $${idx} OR CAST(br.table_number AS TEXT) ILIKE $${idx})`
      );
    }

    if (paymentStatus && String(paymentStatus).toUpperCase() !== 'ALL') {
      params.push(String(paymentStatus).toUpperCase());
      conditions.push(`br.payment_status = $${params.length}`);
    }

    if (date) {
      params.push(String(date));
      conditions.push(`DATE(br.issued_at) = $${params.length}::date`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const receiptsRes = await pool.query(
      `SELECT
         br.*,
         o.order_status,
         paid_staff.full_name AS marked_paid_by_name,
         comp_staff.full_name AS completed_by_name
       FROM bills_receipts br
       LEFT JOIN orders o ON o.id = br.order_id
       LEFT JOIN staff_users paid_staff ON paid_staff.id = o.marked_paid_by
       LEFT JOIN staff_users comp_staff ON comp_staff.id = o.completed_by
       ${whereClause}
       ORDER BY br.issued_at DESC`,
      params
    );

    const summaryRes = await pool.query(
      `SELECT
         COUNT(*)::int AS total_bills,
         COALESCE(SUM(CASE WHEN payment_status = 'PAID' THEN grand_total_inr ELSE 0 END), 0) AS paid_revenue_inr,
         COALESCE(SUM(CASE WHEN payment_status = 'PENDING' THEN grand_total_inr ELSE 0 END), 0) AS pending_revenue_inr,
         COUNT(*) FILTER (WHERE payment_status = 'PAID')::int AS paid_count,
         COUNT(*) FILTER (WHERE payment_status = 'PENDING')::int AS pending_count
       FROM bills_receipts`
    );

    const statsRow = summaryRes.rows[0];

    const receipts = receiptsRes.rows.map((r) => ({
      id: r.id,
      receiptNumber: r.receipt_number,
      orderId: r.order_id,
      tokenNumber: r.token_number,
      tableNumber: r.table_number,
      transactionRef: r.transaction_ref,
      paymentMethod: r.payment_method,
      paymentStatus: r.payment_status,
      orderStatus: r.order_status || 'NEW',
      subtotalInr: Number(r.subtotal_inr),
      gstInr: Number(r.gst_inr),
      grandTotalInr: Number(r.grand_total_inr),
      items: Array.isArray(r.items_snapshot) ? r.items_snapshot : [],
      issuedAt: r.issued_at,
      paidAt: r.paid_at,
      markedPaidByName: r.marked_paid_by_name || null,
      completedByName: r.completed_by_name || null,
    }));

    return res.json({
      receipts,
      summary: {
        totalBills: statsRow.total_bills,
        paidRevenueInr: Number(statsRow.paid_revenue_inr),
        pendingRevenueInr: Number(statsRow.pending_revenue_inr),
        paidCount: statsRow.paid_count,
        pendingCount: statsRow.pending_count,
      },
    });
  } catch (err) {
    console.error('[STAFF] Receipts archive error:', err);
    return res
      .status(500)
      .json({ error: 'Failed to fetch bills and receipts.' });
  }
});

export default router;
