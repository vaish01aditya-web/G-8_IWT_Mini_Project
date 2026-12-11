import express from 'express';
import { pool } from '../db/pool.js';
import { MENU_CATALOG } from '../data/menuCatalog.js';
import { fetchOrderById, fetchOrderByToken } from '../utils/orderSerializer.js';

const router = express.Router();

const CATEGORY_MAP = {
  dishes: 'Dishes',
  drinks: 'Drinks',
  subsidiaries: 'Subsidiaries',
};

function normalizePaymentMethod(raw) {
  const val = String(raw || '').trim().toUpperCase();
  if (val.includes('UPI')) return 'UPI';
  if (val.includes('CARD')) return 'CARD';
  if (val.includes('CASH') || val.includes('COUNTER')) return 'CASH';
  return 'UPI';
}

// Public customer endpoint: creates order, forces order_status='NEW' and payment_status='PENDING'
router.post('/', async (req, res) => {
  const { tableNumber, items, paymentMethod } = req.body || {};

  const parsedTable = parseInt(tableNumber, 10);
  if (Number.isNaN(parsedTable) || parsedTable < 1 || parsedTable > 20) {
    return res
      .status(400)
      .json({ error: 'Valid tableNumber between 1 and 20 is required.' });
  }

  if (!Array.isArray(items) || items.length === 0) {
    return res
      .status(400)
      .json({ error: 'Order must contain at least one item.' });
  }

  const normalizedItems = [];
  for (const item of items) {
    const qty = parseInt(item.quantity, 10);
    const catalogEntry = item.id ? MENU_CATALOG[item.id] : null;
    const variant = String(item.variant || '').trim();

    let itemName;
    let category;
    let dietaryType;
    let unitPrice;

    if (catalogEntry && catalogEntry.variants[variant] !== undefined) {
      itemName = catalogEntry.name;
      category = catalogEntry.category;
      dietaryType = catalogEntry.dietaryType;
      unitPrice = Number(catalogEntry.variants[variant]);
    } else {
      itemName = String(item.itemName || item.name || '').trim();
      const rawCat = String(item.category || item.section || 'Dishes').trim();
      category = CATEGORY_MAP[rawCat.toLowerCase()] || rawCat;
      const rawDiet = item.dietaryType || item.dietary;
      dietaryType = rawDiet === 'Non-Veg' ? 'Non-Veg' : 'Veg';
      unitPrice = Number(item.unitPriceInr ?? item.unitPrice);
    }

    if (
      !itemName ||
      !variant ||
      Number.isNaN(qty) ||
      qty < 1 ||
      Number.isNaN(unitPrice) ||
      unitPrice <= 0
    ) {
      return res.status(400).json({
        error: 'Each item must include valid name, variant, quantity, and unit price.',
      });
    }

    const lineTotal = Number((unitPrice * qty).toFixed(2));
    normalizedItems.push({
      itemName,
      category,
      dietaryType,
      variant,
      quantity: qty,
      unitPriceInr: Number(unitPrice.toFixed(2)),
      lineTotalInr: lineTotal,
    });
  }

  const subtotalInr = Number(
    normalizedItems.reduce((sum, i) => sum + i.lineTotalInr, 0).toFixed(2)
  );
  const gstInr = Number((subtotalInr * 0.05).toFixed(2));
  const grandTotalInr = Number((subtotalInr + gstInr).toFixed(2));
  const safePaymentMethod = normalizePaymentMethod(paymentMethod);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const tokenSeqRes = await client.query(
      "SELECT nextval('order_token_seq') AS seq"
    );
    const tokenNumber = `CP-${tokenSeqRes.rows[0].seq}`;

    // Security rule: force order_status='NEW' and payment_status='PENDING' regardless of client payload
    const orderInsertRes = await client.query(
      `INSERT INTO orders (
        token_number,
        table_number,
        subtotal_inr,
        gst_inr,
        grand_total_inr,
        payment_method,
        payment_status,
        order_status
      ) VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', 'NEW')
      RETURNING id`,
      [
        tokenNumber,
        parsedTable,
        subtotalInr,
        gstInr,
        grandTotalInr,
        safePaymentMethod,
      ]
    );

    const orderId = orderInsertRes.rows[0].id;

    for (const item of normalizedItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          item_name,
          category,
          dietary_type,
          variant,
          quantity,
          unit_price_inr,
          line_total_inr
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          orderId,
          item.itemName,
          item.category,
          item.dietaryType,
          item.variant,
          item.quantity,
          item.unitPriceInr,
          item.lineTotalInr,
        ]
      );
    }

    const receiptSeqRes = await client.query(
      "SELECT nextval('receipt_num_seq') AS seq"
    );
    const year = new Date().getFullYear();
    const receiptNumber = `RCPT-${year}-${String(receiptSeqRes.rows[0].seq).padStart(
      4,
      '0'
    )}`;
    const transactionRef = `CPTXN${Date.now().toString().slice(-6)}${Math.floor(
      10 + Math.random() * 89
    )}`;

    await client.query(
      `INSERT INTO bills_receipts (
        receipt_number,
        order_id,
        token_number,
        table_number,
        transaction_ref,
        payment_method,
        payment_status,
        subtotal_inr,
        gst_inr,
        grand_total_inr,
        items_snapshot
      ) VALUES ($1, $2, $3, $4, $5, $6, 'PENDING', $7, $8, $9, $10::jsonb)`,
      [
        receiptNumber,
        orderId,
        tokenNumber,
        parsedTable,
        transactionRef,
        safePaymentMethod,
        subtotalInr,
        gstInr,
        grandTotalInr,
        JSON.stringify(normalizedItems),
      ]
    );

    await client.query('COMMIT');

    const fullOrder = await fetchOrderById(pool, orderId);

    const io = req.app.get('io');
    if (io) {
      io.to('staff_room').emit('new_order', fullOrder);
    }

    return res.status(201).json({ order: fullOrder });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[ORDERS] Failed to create order:', err);
    return res.status(500).json({ error: 'Failed to place order.' });
  } finally {
    client.release();
  }
});

// Public read-only receipt lookup by token number
router.get('/receipt/:tokenNumber', async (req, res) => {
  try {
    const tokenNumber = String(req.params.tokenNumber || '').trim();
    if (!tokenNumber) {
      return res.status(400).json({ error: 'Token number is required.' });
    }

    const order = await fetchOrderByToken(pool, tokenNumber);
    if (!order) {
      return res.status(404).json({ error: 'Receipt not found.' });
    }

    return res.json({ order });
  } catch (err) {
    console.error('[ORDERS] Receipt lookup failed:', err);
    return res.status(500).json({ error: 'Failed to fetch receipt.' });
  }
});

export default router;
