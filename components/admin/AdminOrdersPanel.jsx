'use client'

import { ORDER_STATUSES } from '@/lib/constants/orders'
import { AdminCard, AdminEmpty, DetailItem } from '@/components/admin/AdminCard'

const moneyFromPaise = (value) => `Rs. ${Math.round(Number(value || 0) / 100).toLocaleString('en-IN')}`
const shortId = (value) => String(value || '').slice(0, 8).toUpperCase()
const formatDate = (value) => new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
const formatDateTime = (value) => new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default function AdminOrdersPanel({
  orderGroups,
  selectedOrderId,
  selectedOrder,
  loadingOrder,
  savingOrderStatus,
  onSelectOrder,
  onUpdateOrderStatus,
}) {
  const handleRowKeyDown = (event, orderId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelectOrder(orderId)
    }
  }

  return (
    <section className="admin-orders-shell">
      <div className="admin-section-stack">
        {orderGroups.map((group) => (
          <AdminCard key={group.key} title={group.label}>
            {group.orders?.length ? (
              <div className="admin-table-wrap">
                <table className="admin-table-v2 admin-orders-table">
                  <thead>
                    <tr>
                      <th>Order ID</th>
                      <th>Customer Name</th>
                      <th>Products</th>
                      <th>Order Amount</th>
                      <th>Order Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {group.orders.map((order) => (
                      <tr
                        key={order.id}
                        className={selectedOrderId === order.id ? 'active' : ''}
                        onClick={() => onSelectOrder(order.id)}
                        onKeyDown={(event) => handleRowKeyDown(event, order.id)}
                        tabIndex={0}
                      >
                        <td>{order.orderNumber || shortId(order.id)}</td>
                        <td>{order.customerName}</td>
                        <td>
                          <div className="admin-orders-product-cell">
                            <strong>{order.productsSummary}</strong>
                            <span>{order.itemCount} items</span>
                          </div>
                        </td>
                        <td>{moneyFromPaise(order.totalPaise)}</td>
                        <td><span className={`admin-status-pill status-${order.orderStatus}`}>{order.orderStatus}</span></td>
                        <td>{formatDateTime(order.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <AdminEmpty>No orders in this group.</AdminEmpty>
            )}
          </AdminCard>
        ))}
      </div>

      <AdminCard title={selectedOrder ? `Order ${selectedOrder.orderNumber}` : 'Order details'}>
        {loadingOrder ? (
          <AdminEmpty>Loading order details...</AdminEmpty>
        ) : selectedOrder ? (
          <div className="admin-order-detail">
            <div className="admin-detail-grid">
              <DetailItem label="Customer name" value={selectedOrder.customerName} />
              <DetailItem label="Phone number" value={selectedOrder.phone || '-'} />
              <DetailItem label="Payment mode" value={selectedOrder.paymentMode} />
              <DetailItem label="Order status" value={selectedOrder.orderStatus} />
              <DetailItem label="Order date" value={formatDate(selectedOrder.createdAt)} />
              <DetailItem label="Order time" value={formatDateTime(selectedOrder.createdAt).split(', ').slice(-1)[0]} />
              <DetailItem label="Order ID" value={selectedOrder.orderNumber || shortId(selectedOrder.id)} />
              <DetailItem label="Total amount" value={moneyFromPaise(selectedOrder.totalPaise)} />
            </div>

            <div className="admin-address-card">
              <p className="admin-field-label">Shipping address</p>
              <p>{selectedOrder.shippingAddress?.name}</p>
              <p>{[selectedOrder.shippingAddress?.line1, selectedOrder.shippingAddress?.line2].filter(Boolean).join(', ')}</p>
              <p>{[selectedOrder.shippingAddress?.city, selectedOrder.shippingAddress?.state, selectedOrder.shippingAddress?.postalCode].filter(Boolean).join(', ')}</p>
              <p>{selectedOrder.shippingAddress?.country}</p>
            </div>

            <div className="admin-field-stack">
              <label className="admin-field-label">Update order status</label>
              <select
                className="form-input"
                value={selectedOrder.orderStatus}
                onChange={(event) => onUpdateOrderStatus(event.target.value)}
                disabled={savingOrderStatus}
              >
                {ORDER_STATUSES.map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table-v2">
                <thead>
                  <tr>
                    <th>Product ID</th>
                    <th>Product name</th>
                    <th>Quantity</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item) => (
                    <tr key={item.id}>
                      <td>{shortId(item.productId)}</td>
                      <td>{item.productName}</td>
                      <td>{item.quantity}</td>
                      <td>{moneyFromPaise(item.pricePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <AdminEmpty>Select an order to inspect its details.</AdminEmpty>
        )}
      </AdminCard>
    </section>
  )
}
