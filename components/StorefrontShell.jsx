'use client'

import { useState } from 'react'
import Header from '@/components/Header'
import SearchModal from '@/components/SearchModal'
import CartRecoveryBanner from '@/components/CartRecoveryBanner'

export default function StorefrontShell({ children }) {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <>
      <Header onSearchOpen={() => setSearchOpen(true)} />
      <SearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      <main className="page-content">{children}</main>
      <CartRecoveryBanner />
    </>
  )
}
