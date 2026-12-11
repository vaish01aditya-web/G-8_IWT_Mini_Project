function mapOrderRow(row, items) {
  return {
    id: row.id,
    tokenNumber: row.token_number,
    tableNumber: row.table_number,
    subtotalInr: Number(row.subtotal_inr),
    gstInr: Number(row.gst_inr),
    grandTotalInr: Number(row.grand_total_inr),
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    markedPaidBy: row.marked_paid_by,
    markedPaidByName: row.marked_paid_by_name || null,
    completedBy: row.completed_by,
    completedByName: row.completed_by_name || null,
    receiptNumber: row.receipt_number || null,
    transactionRef: row.transaction_ref || null,
    issuedAt: row.issued_at || row.created_at,
    paidAt: row.paid_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((it) => ({
      id: it.id,
      itemName: it.item_name,
      category: it.category,
      dietaryType: it.dietary_type,
      variant: it.variant,
      quantity: it.quantity,
      unitPriceInr: Number(it.unit_price_inr),
      lineTotalInr: Number(it.line_total_inr),
    })),
  };
}

const BASE_ORDER_SELECT = `
  SELECT
    o.*,
    br.receipt_number,
    br.transaction_ref,
    br.issued_at,
    br.paid_at,
    paid_staff.full_name AS marked_paid_by_name,
    comp_staff.full_name AS completed_by_name
  FROM orders o
  LEFT JOIN bills_receipts br ON br.order_id = o.id
  LEFT JOIN staff_users paid_staff ON paid_staff.id = o.marked_paid_by
  LEFT JOIN staff_users comp_staff ON comp_staff.id = o.completed_by
`;

export async function fetchOrderById(db, orderId) {
  const orderRes = await db.query(`${BASE_ORDER_SELECT} WHERE o.id = $1`, [
    orderId,
  ]);
  if (orderRes.rowCount === 0) return null;

  const itemsRes = await db.query(
    'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
    [orderId]
  );

  return mapOrderRow(orderRes.rows[0], itemsRes.rows);
}

export async function fetchOrderByToken(db, tokenNumber) {
  const orderRes = await db.query(
    `${BASE_ORDER_SELECT} WHERE UPPER(o.token_number) = UPPER($1)`,
    [tokenNumber]
  );
  if (orderRes.rowCount === 0) return null;

  const orderRow = orderRes.rows[0];
  const itemsRes = await db.query(
    'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
    [orderRow.id]
  );

  return mapOrderRow(orderRow, itemsRes.rows);
}

export async function fetchOrdersList(db, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.status) {
    if (filters.status === 'ACTIVE') {
      conditions.push(`o.order_status IN ('NEW', 'PREPARING', 'READY')`);
    } else {
      params.push(filters.status);
      conditions.push(`o.order_status = $${params.length}`);
    }
  }

  if (filters.paymentStatus) {
    params.push(filters.paymentStatus);
    conditions.push(`o.payment_status = $${params.length}`);
  }

  if (filters.date) {
    params.push(filters.date);
    conditions.push(`DATE(o.created_at) = $${params.length}::date`);
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const ordersRes = await db.query(
    `${BASE_ORDER_SELECT} ${whereClause} ORDER BY o.created_at DESC`,
    params
  );

  if (ordersRes.rowCount === 0) return [];

  const orderIds = ordersRes.rows.map((r) => r.id);
  const itemsRes = await db.query(
    'SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC',
    [orderIds]
  );

  const itemsByOrder = new Map();
  for (const item of itemsRes.rows) {
    if (!itemsByOrder.has(item.order_id)) {
      itemsByOrder.set(item.order_id, []);
    }
    itemsByOrder.get(item.order_id).push(item);
  }

  return ordersRes.rows.map((row) =>
    mapOrderRow(row, itemsByOrder.get(row.id) || [])
  );
}
