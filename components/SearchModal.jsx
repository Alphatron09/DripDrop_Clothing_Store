'use client'
import Image from 'next/image'
import { useState, useEffect, useRef, useCallback } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getOptimizedImageUrl } from '@/lib/utils/images'

const RECENT_SEARCHES_KEY = 'dripdrop-recent-searches'
const MAX_RECENT = 5

function getRecentSearches() {
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY)
    return stored ? JSON.parse(stored).slice(0, MAX_RECENT) : []
  } catch {
    return []
  }
}

function saveRecentSearch(term) {
  try {
    const trimmed = term.trim()
    if (!trimmed || trimmed.length < 2) return
    const existing = getRecentSearches().filter((s) => s.toLowerCase() !== trimmed.toLowerCase())
    const updated = [trimmed, ...existing].slice(0, MAX_RECENT)
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated))
  } catch {}
}

function clearRecentSearches() {
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY)
  } catch {}
}

function HighlightedText({ text, highlight }) {
  if (!highlight || !text) return <>{text}</>
  const parts = text.split(new RegExp(`(${highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'))
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <mark key={i} style={{ background: 'rgba(212,32,39,0.12)', color: 'var(--gold)', padding: 0 }}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

export default function SearchModal({ isOpen, onClose }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [recentSearches, setRecentSearches] = useState([])
  const prevOverflowRef = useRef('')
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const cacheRef = useRef(new Map())
  const router = useRouter()

  useEffect(() => {
    let active = true
    const normalizedQuery = query.trim().toLowerCase()

    if (normalizedQuery.length < 2) {
      setResults([])
      setLoading(false)
      return () => {}
    }

    if (cacheRef.current.has(normalizedQuery)) {
      setResults(cacheRef.current.get(normalizedQuery) || [])
      setLoading(false)
      return () => {}
    }

    setLoading(true)
    const handle = setTimeout(async () => {
      try {
        const res = await fetch(`/api/products?q=${encodeURIComponent(query)}&limit=6`)
        const data = await res.json()
        if (active) {
          cacheRef.current.set(normalizedQuery, data.products || [])
          setResults(data.products || [])
        }
      } catch {
        if (active) setResults([])
      } finally {
        if (active) setLoading(false)
      }
    }, 250)

    return () => {
      active = false
      clearTimeout(handle)
    }
  }, [query])

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100)
      prevOverflowRef.current = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      setRecentSearches(getRecentSearches())
    } else {
      document.body.style.overflow = prevOverflowRef.current || ''
      setQuery('')
      setResults([])
      setActiveIndex(-1)
    }
    return () => { document.body.style.overflow = prevOverflowRef.current || '' }
  }, [isOpen])

  useEffect(() => {
    setActiveIndex(-1)
  }, [results])

  const viewAllCount = results.length > 0 ? 1 : 0
  const totalItems = results.length + viewAllCount

  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Escape') {
      onClose()
      return
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((prev) => (prev < totalItems - 1 ? prev + 1 : 0))
      return
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : totalItems - 1))
      return
    }

    if (e.key === 'Enter') {
      if (activeIndex >= 0 && activeIndex < results.length) {
        e.preventDefault()
        const product = results[activeIndex]
        saveRecentSearch(query.trim())
        onClose()
        router.push(`/product/${product.slug || product.id}`)
      } else if (activeIndex === results.length && results.length > 0) {
        e.preventDefault()
        saveRecentSearch(query.trim())
        onClose()
        router.push(`/shop?q=${encodeURIComponent(query.trim())}`)
      } else if (query.trim().length >= 2) {
        e.preventDefault()
        saveRecentSearch(query.trim())
        onClose()
        router.push(`/shop?q=${encodeURIComponent(query.trim())}`)
      }
    }
  }, [onClose, activeIndex, results, totalItems, query, router])

  useEffect(() => {
    if (activeIndex >= 0 && listRef.current) {
      const el = listRef.current.querySelector(`[data-index="${activeIndex}"]`)
      if (el) el.scrollIntoView({ block: 'nearest' })
    }
  }, [activeIndex])

  const handleProductClick = (product) => {
    saveRecentSearch(query.trim())
    onClose()
  }

  const handleRecentClick = (term) => {
    setQuery(term)
    inputRef.current?.focus()
  }

  const handleClearRecent = (e) => {
    e.stopPropagation()
    clearRecentSearches()
    setRecentSearches([])
  }

  if (!isOpen) return null

  const showRecent = query.trim().length < 2 && recentSearches.length > 0

  return (
    <div className="search-modal-overlay" onClick={onClose}>
      <div className="search-modal-container" onClick={(e) => e.stopPropagation()}>
        <div className="search-modal-input-row">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" strokeWidth="1.5"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search products, brands..."
            className="search-modal-input"
            autoComplete="off"
          />
          <kbd className="search-modal-kbd">ESC</kbd>
          <button onClick={onClose} aria-label="Close search" className="search-modal-close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {showRecent && (
          <div className="search-modal-recent">
            <div className="search-modal-recent-header">
              <span>Recent searches</span>
              <button type="button" onClick={handleClearRecent} className="search-modal-clear-btn">Clear</button>
            </div>
            {recentSearches.map((term) => (
              <button
                key={term}
                type="button"
                className="search-modal-recent-item"
                onClick={() => handleRecentClick(term)}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--text-3)" strokeWidth="1.5"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>
                <span>{term}</span>
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="search-modal-status">Searching...</div>
        )}

        {!loading && results.length > 0 && (
          <div className="search-modal-results" ref={listRef}>
            {results.map((product, index) => (
              <Link
                key={product.id}
                href={`/product/${product.slug || product.id}`}
                onClick={() => handleProductClick(product)}
                className={`search-modal-result-item${activeIndex === index ? ' active' : ''}`}
                data-index={index}
              >
                <div className="search-modal-result-thumb">
                  {product.image ? (
                    <Image
                      src={getOptimizedImageUrl(product.image, { width: 160, height: 200 })}
                      alt={product.name || ''}
                      width={48}
                      height={60}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      quality={60}
                    />
                  ) : null}
                </div>
                <div className="search-modal-result-info">
                  <div className="search-modal-result-brand">
                    <HighlightedText text={product.brand} highlight={query.trim()} />
                  </div>
                  <div className="search-modal-result-name">
                    <HighlightedText text={product.name} highlight={query.trim()} />
                  </div>
                  <div className="search-modal-result-price">
                    {product.price != null ? `Rs. ${product.price.toLocaleString('en-IN')}` : ''}
                  </div>
                </div>
              </Link>
            ))}
            <Link
              href={`/shop?q=${encodeURIComponent(query.trim())}`}
              onClick={() => { saveRecentSearch(query.trim()); onClose() }}
              className={`search-modal-view-all${activeIndex === results.length ? ' active' : ''}`}
              data-index={results.length}
            >
              View all results for &ldquo;{query.trim()}&rdquo;
            </Link>
          </div>
        )}

        {!loading && query.length > 1 && results.length === 0 && (
          <div className="search-modal-status">
            {`No results for "${query}"`}
          </div>
        )}
      </div>
    </div>
  )
}
