'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import Logo from '@/components/Logo'
import { STORE_LOCATION, STORE_SOCIALS, STORE_SUPPORT } from '@/lib/site-config'
import toast from 'react-hot-toast'

export default function Footer() {
  const [support, setSupport] = useState(STORE_SUPPORT)
  const [nlEmail, setNlEmail] = useState('')
  const [nlSubmitting, setNlSubmitting] = useState(false)
  const shopLinks = [
    ['Latest', '/latest'],
    ['All Products', '/shop'],
    ['Men', '/shop?category=men'],
    ['Women', '/shop?category=women'],
    ['Luxury', '/shop?category=luxury'],
    ['Sale', '/shop?category=sale'],
  ]
  const supportLinks = [
    ['Track Order', '/orders'],
    ['Returns', '/returns'],
    ['Account', '/account'],
    ['Wishlist', '/wishlist'],
  ]

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const res = await fetch('/api/settings/store')
        const data = await res.json().catch(() => ({}))
        if (res.ok && data.settings) {
          setSupport({
            email: data.settings.supportEmail || STORE_SUPPORT.email,
            phone: data.settings.supportPhone || STORE_SUPPORT.phone,
            hours: data.settings.supportHours || STORE_SUPPORT.hours,
          })
        }
      } catch {
        setSupport(STORE_SUPPORT)
      }
    }
    loadSettings()
  }, [])

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault()
    if (!nlEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nlEmail)) {
      toast.error('Please enter a valid email')
      return
    }
    setNlSubmitting(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: nlEmail }),
      })
      const data = await res.json()
      if (res.ok) {
        toast.success(data.message || 'Subscribed!')
        setNlEmail('')
      } else {
        toast.error(data.error || 'Failed to subscribe')
      }
    } catch {
      toast.error('Failed to subscribe')
    } finally {
      setNlSubmitting(false)
    }
  }

  return (
    <footer className="site-footer">
      <div className="footer-newsletter">
        <div className="footer-newsletter-inner">
          <div className="footer-newsletter-text">
            <h3>Stay in the loop</h3>
            <p>Get early access to new drops, exclusive offers, and style tips.</p>
          </div>
          <form className="footer-newsletter-form" onSubmit={handleNewsletterSubmit}>
            <input
              className="footer-newsletter-input"
              type="email"
              placeholder="Enter your email"
              value={nlEmail}
              onChange={(e) => setNlEmail(e.target.value)}
              required
            />
            <button
              type="submit"
              className="footer-newsletter-btn"
              disabled={nlSubmitting}
            >
              {nlSubmitting ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      <div className="site-footer-main">
        <div className="site-footer-brand">
          <Logo className="site-footer-logo" />
          <p className="site-footer-copy">
            Everyday premium fashion with fast drops, clean fits, and easy ordering.
          </p>
        </div>

        <div>
          <p className="site-footer-head">Shop</p>
          <ul className="site-footer-list">
            {shopLinks.map(([label, href]) => (
              <li key={label}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="site-footer-head">Support</p>
          <ul className="site-footer-list">
            {supportLinks.map(([label, href]) => (
              <li key={label}>
                <Link href={href}>{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="site-footer-contact">
          <p className="site-footer-head">Contact</p>
          <p>{support.email}</p>
          <p>{support.phone}</p>
          <p>{support.hours}</p>
        </div>

        <div className="site-footer-contact">
          <p className="site-footer-head">Follow Us</p>
          {STORE_SOCIALS.map((social) => (
            <p key={social.label}>
              <a href={social.href} target="_blank" rel="noreferrer">{social.label}</a>
            </p>
          ))}
        </div>

        <div className="site-footer-contact">
          <p className="site-footer-head">Store Location</p>
          <p>{STORE_LOCATION.address}</p>
          <p>{STORE_LOCATION.city}</p>
          <p>
            <a href={STORE_LOCATION.mapsUrl} target="_blank" rel="noreferrer">Open in Google Maps</a>
          </p>
        </div>
      </div>

      <div className="site-footer-bottom">
        <p>Copyright {new Date().getFullYear()} Drip Drop</p>
        <div className="site-footer-bottom-links">
          <Link href="/terms">Terms of Service</Link>
          <Link href="/privacy">Privacy Policy</Link>
          <Link href="/refund-policy">Refund Policy</Link>
          <Link href="/returns">Returns</Link>
        </div>
      </div>
    </footer>
  )
}
