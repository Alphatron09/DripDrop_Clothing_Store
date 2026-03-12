'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useCartStore } from '@/stores/useCartStore'

const ONE_HOUR = 60 * 60 * 1000

export default function CartRecoveryBanner() {
  const [show, setShow] = useState(false)
  const items = useCartStore((s) => s.items)
  const lastActiveAt = useCartStore((s) => s.lastActiveAt)
  const touchLastActive = useCartStore((s) => s.touchLastActive)
  const getCount = useCartStore((s) => s.getCount)

  useEffect(() => {
    if (!items.length) {
      setShow(false)
      return
    }

    const elapsed = Date.now() - (lastActiveAt || Date.now())
    if (elapsed >= ONE_HOUR) {
      setShow(true)
    }

    touchLastActive()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (!show) return null

  const count = getCount()

  return (
    <div className="cart-recovery-banner">
      <span>You have {count} item{count !== 1 ? 's' : ''} in your cart</span>
      <Link href="/cart" onClick={() => setShow(false)}>View Cart</Link>
      <button type="button" onClick={() => setShow(false)} aria-label="Dismiss">&times;</button>
    </div>
  )
}
