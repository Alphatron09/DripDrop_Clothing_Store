import { query } from '@/lib/db'
import { ensureCommerceSchema } from '@/lib/db/commerceSchema'

const money = (value) => Number(value || 0)

const safeRows = async (sql, params = []) => {
  const result = await query(sql, params)
  return result.rows || []
}

/**
 * Aggregates admin dashboard metrics from orders and inventory tables.
 * Returns a JSON-safe object ready for API output.
 */
export async function getAdminDashboardMetrics() {
  await ensureCommerceSchema()

  const [
    revenueRows,
    todayRevenueRows,
    totalOrdersRows,
    completedOrdersRows,
    byStatusRows,
    lowStockRows,
    topSellingRows,
    newsletterRows,
    stockNotifyRows,
  ] = await Promise.all([
    safeRows(
      `SELECT COALESCE(SUM(total_amount), 0)::numeric AS total_revenue
       FROM orders
       WHERE payment_status = 'paid'
         AND COALESCE(order_status, status, 'pending') != 'cancelled'`
    ),
    safeRows(
      `SELECT COALESCE(SUM(total_amount), 0)::numeric AS today_revenue
       FROM orders
       WHERE payment_status = 'paid'
         AND COALESCE(order_status, status, 'pending') != 'cancelled'
         AND created_at::date = CURRENT_DATE`
    ),
    safeRows(`SELECT COUNT(*)::int AS total_orders FROM orders`),
    safeRows(
      `SELECT COUNT(*)::int AS completed_orders
       FROM orders
       WHERE COALESCE(order_status, status, 'pending') = 'delivered'`
    ),
    safeRows(
      `SELECT COALESCE(order_status, status, 'pending') AS order_status, COUNT(*)::int AS count
       FROM orders
       GROUP BY COALESCE(order_status, status, 'pending')
       ORDER BY count DESC`
    ),
    safeRows(
      `SELECT
          p.name AS product_name,
          COALESCE(
            NULLIF((
              SELECT STRING_AGG(v.size, ', ' ORDER BY v.sort_order ASC, v.size ASC)
              FROM product_variants v
              WHERE v.product_id = p.id AND v.stock > 0
            ), ''),
            'All sizes'
          ) AS size,
          p.stock_quantity AS stock
       FROM products p
       WHERE p.stock_quantity < 5
       ORDER BY p.stock_quantity ASC, p.name ASC
       LIMIT 50`
    ),
    safeRows(
      `SELECT
          p.id AS product_id,
          p.name AS product_name,
          SUM(oi.quantity)::int AS total_units
       FROM order_items oi
       JOIN products p
         ON p.id = COALESCE(oi.product_id, (
           SELECT pv.product_id
           FROM product_variants pv
           WHERE pv.id = COALESCE(oi.product_variant_id, oi.variant_id)
           LIMIT 1
         ))
       JOIN orders o
         ON o.id = oi.order_id
       WHERE o.payment_status = 'paid'
         AND COALESCE(o.order_status, o.status, 'pending') != 'cancelled'
       GROUP BY p.id, p.name
       ORDER BY total_units DESC
       LIMIT 5`
    ),
    safeRows(
      `SELECT COUNT(*)::int AS count FROM newsletter_subscribers WHERE is_active = true`
    ).catch(() => [{ count: 0 }]),
    safeRows(
      `SELECT COUNT(*)::int AS count FROM stock_notifications WHERE notified = false`
    ).catch(() => [{ count: 0 }]),
  ])

  return {
    totals: {
      revenue: money(revenueRows[0]?.total_revenue),
      todayRevenue: money(todayRevenueRows[0]?.today_revenue),
      orders: Number(totalOrdersRows[0]?.total_orders || 0),
      completedOrders: Number(completedOrdersRows[0]?.completed_orders || 0),
    },
    ordersByStatus: byStatusRows.map((row) => ({
      status: row.order_status,
      count: Number(row.count || 0),
    })),
    lowStockProducts: lowStockRows.map((row) => ({
      name: row.product_name,
      size: row.size,
      stock: Number(row.stock || 0),
    })),
    topSellingProducts: topSellingRows.map((row) => ({
      product_id: row.product_id,
      name: row.product_name,
      total_units: Number(row.total_units || 0),
    })),
    newsletterSubscribers: Number(newsletterRows[0]?.count || 0),
    pendingStockNotifications: Number(stockNotifyRows[0]?.count || 0),
  }
}
