import StorefrontShell from '@/components/StorefrontShell'

export const metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for DRIP DROP.',
}

export default function PrivacyPage() {
  return (
    <StorefrontShell>
      <div className="policy-page">
        <div className="policy-page-inner">
          <p className="catalog-kicker">Legal</p>
          <h1 className="policy-page-title">Privacy Policy</h1>
          <p className="policy-page-updated">Last updated: March 2025</p>

          <div className="policy-content">
            <h2>1. Information We Collect</h2>
            <p>We collect information you provide directly to us when you create an account, place an order, or contact us. This includes your name, email address, phone number, shipping address, and payment information.</p>

            <h2>2. How We Use Your Information</h2>
            <p>We use the information we collect to:</p>
            <ul>
              <li>Process and fulfill your orders</li>
              <li>Communicate with you about your orders and account</li>
              <li>Send you promotional emails and offers (with your consent)</li>
              <li>Improve our website and services</li>
              <li>Detect and prevent fraud</li>
            </ul>

            <h2>3. Information Sharing</h2>
            <p>We do not sell your personal information to third parties. We may share your information with:</p>
            <ul>
              <li>Payment processors (Razorpay) for transaction processing</li>
              <li>Shipping and logistics partners for order delivery</li>
              <li>Communication services (email, WhatsApp) for order notifications</li>
              <li>Analytics services to improve our website</li>
            </ul>

            <h2>4. Cookies and Tracking</h2>
            <p>We use cookies and similar tracking technologies to enhance your browsing experience, analyze site traffic, and understand user behaviour. You can control cookies through your browser settings.</p>

            <h2>5. Data Security</h2>
            <p>We implement appropriate security measures to protect your personal information. However, no method of transmission over the internet is 100% secure, and we cannot guarantee absolute security.</p>

            <h2>6. Your Rights</h2>
            <p>You have the right to:</p>
            <ul>
              <li>Access your personal information</li>
              <li>Correct inaccurate information</li>
              <li>Request deletion of your data</li>
              <li>Opt out of marketing communications</li>
            </ul>

            <h2>7. Data Retention</h2>
            <p>We retain your personal information for as long as necessary to fulfill the purposes outlined in this policy, unless a longer retention period is required by law.</p>

            <h2>8. Third-Party Services</h2>
            <p>Our website may use third-party services including Google Analytics, Meta Pixel, and Razorpay. These services have their own privacy policies governing the use of your information.</p>

            <h2>9. Children&apos;s Privacy</h2>
            <p>Our services are not intended for individuals under the age of 18. We do not knowingly collect personal information from children.</p>

            <h2>10. Changes to This Policy</h2>
            <p>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new policy on this page with an updated revision date.</p>

            <h2>11. Contact Us</h2>
            <p>If you have any questions about this Privacy Policy, please contact us through our website or email us at the address provided on our Contact page.</p>
          </div>
        </div>
      </div>
    </StorefrontShell>
  )
}
