import StorefrontShell from '@/components/StorefrontShell'

export const metadata = {
  title: 'Terms of Service',
  description: 'Terms of Service for DRIP DROP.',
}

export default function TermsPage() {
  return (
    <StorefrontShell>
      <div className="policy-page">
        <div className="policy-page-inner">
          <p className="catalog-kicker">Legal</p>
          <h1 className="policy-page-title">Terms of Service</h1>
          <p className="policy-page-updated">Last updated: March 2025</p>

          <div className="policy-content">
            <h2>1. Acceptance of Terms</h2>
            <p>By accessing and using the DRIP DROP website and services, you accept and agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use our services.</p>

            <h2>2. Use of Service</h2>
            <p>You agree to use our website and services only for lawful purposes and in accordance with these terms. You must not use our services in any way that could damage, disable, or impair the website.</p>

            <h2>3. Account Registration</h2>
            <p>When you create an account with us, you must provide accurate and complete information. You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account.</p>

            <h2>4. Products and Pricing</h2>
            <p>All product descriptions, images, and prices are subject to change without notice. We reserve the right to modify or discontinue any product at any time. Prices are listed in Indian Rupees (INR) and include applicable taxes unless otherwise stated.</p>

            <h2>5. Orders and Payment</h2>
            <p>By placing an order, you are making an offer to purchase the products. We reserve the right to accept or decline your order. Payment must be made through the available payment methods on our website, including online payment via Razorpay and Cash on Delivery (where available).</p>

            <h2>6. Shipping and Delivery</h2>
            <p>We aim to deliver products within the estimated delivery timeframe shown at checkout. Delivery times may vary based on location and availability. We are not responsible for delays caused by third-party shipping providers or circumstances beyond our control.</p>

            <h2>7. Returns and Refunds</h2>
            <p>Please refer to our <a href="/refund-policy">Refund Policy</a> for details on returns, exchanges, and refunds.</p>

            <h2>8. Intellectual Property</h2>
            <p>All content on the DRIP DROP website, including text, graphics, logos, images, and software, is the property of DRIP DROP and is protected by applicable intellectual property laws.</p>

            <h2>9. Limitation of Liability</h2>
            <p>DRIP DROP shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of our services or products.</p>

            <h2>10. Governing Law</h2>
            <p>These terms shall be governed by and construed in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the courts in the relevant jurisdiction.</p>

            <h2>11. Changes to Terms</h2>
            <p>We reserve the right to update these terms at any time. Changes will be effective immediately upon posting on this page. Your continued use of our services after any changes indicates your acceptance of the updated terms.</p>

            <h2>12. Contact</h2>
            <p>For questions about these Terms of Service, please contact us through our website or email us at the address provided on our Contact page.</p>
          </div>
        </div>
      </div>
    </StorefrontShell>
  )
}
