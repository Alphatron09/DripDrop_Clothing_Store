'use client'
import Link from 'next/link'

export default function Logo({ href = '/', className = '', showIcon = true }) {
  const content = (
    <span className={`logo-wordmark${showIcon ? '' : ' logo-wordmark-compact'}`}>
      <span className="logo-wordmark-main">DRIP</span>
      <span className="logo-wordmark-dot" aria-hidden="true">·</span>
      <span className="logo-wordmark-main">DROP</span>
    </span>
  )

  if (!href) {
    return <div className={`logo ${className}`.trim()} aria-label="Drip Drop">{content}</div>
  }

  return (
    <Link href={href} className={`logo ${className}`.trim()} aria-label="Drip Drop">
      {content}
    </Link>
  )
}
