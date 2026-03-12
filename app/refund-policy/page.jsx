import StorefrontShell from '@/components/StorefrontShell'

export const metadata = {
  title: 'Refund Policy',
  description: 'Return and Refund Policy for DRIP DROP.',
}

export default function RefundPolicyPage() {
  return (
    <StorefrontShell>
      <div className="policy-page">
        <div className="policy-page-inner">
          <p className="catalog-kicker">Legal</p>
          <h1 className="policy-page-title">Return &amp; Refund Policy</h1>
          <p className="policy-page-updated">Last updated: March 2025</p>

          <div className="policy-content">
            <h2>1. Return Eligibility</h2>
            <p>We accept returns within 7 days of delivery for most items. To be eligible for a return, the item must be unused, in its original packaging, and in the same condition that you received it.</p>

            <h2>2. Non-Returnable Items</h2>
            <p>The following items are not eligible for return:</p>
            <ul>
              <li>Innerwear and undergarments (for hygiene reasons)</li>
              <li>Items marked as &quot;Final Sale&quot; or &quot;Non-Returnable&quot;</li>
              <li>Items that have been washed, altered, or worn</li>
              <li>Gift cards</li>
            </ul>

            <h2>3. How to Initiate a Return</h2>
            <p>To request a return:</p>
            <ol>
              <li>Visit our <a href="/returns">Returns page</a></li>
              <li>Enter your order number and the reason for return</li>
              <li>Submit the request and wait for our confirmation</li>
              <li>Once approved, you will receive instructions for shipping the item back</li>
            </ol>

            <h2>4. Return Shipping</h2>
            <p>Return shipping costs are borne by the customer unless the return is due to a defective or incorrect item. We recommend using a trackable shipping service for returns.</p>

            <h2>5. Refund Process</h2>
            <p>Once we receive and inspect your returned item, we will notify you about the status of your refund. If approved, your refund will be processed within 5-7 business days through the original payment method.</p>

            <h2>6. Refund Timeline</h2>
            <ul>
              <li><strong>Online payments:</strong> Refund credited to original payment method within 5-7 business days</li>
              <li><strong>COD orders:</strong> Refund issued via bank transfer or store credit within 7-10 business days</li>
            </ul>

            <h2>7. Exchanges</h2>
            <p>If you wish to exchange an item for a different size or colour, please submit a return request and place a new order for the desired item. This ensures faster processing.</p>

            <h2>8. Damaged or Defective Items</h2>
            <p>If you receive a damaged or defective item, please contact us within 48 hours of delivery with photos of the damage. We will arrange a free return pickup and send a replacement or issue a full refund.</p>

            <h2>9. Cancellations</h2>
            <p>Orders can be cancelled before they are shipped. Once an order has been dispatched, it cannot be cancelled, but you may return it after delivery as per our return policy.</p>

            <h2>10. Contact</h2>
            <p>For any questions about returns or refunds, please visit our <a href="/returns">Returns page</a> or contact our support team.</p>
          </div>
        </div>
      </div>
    </StorefrontShell>
  )
}
