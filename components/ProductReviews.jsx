'use client'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'

function StarDisplay({ rating, size = 14 }) {
  const stars = []
  for (let i = 1; i <= 5; i++) {
    const fill = i <= Math.round(rating) ? 'var(--gold, #B8860B)' : 'var(--border-2, #ddd)'
    stars.push(
      <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="none">
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
    )
  }
  return <span style={{ display: 'inline-flex', gap: 2 }}>{stars}</span>
}

function StarInput({ value, onChange }) {
  const [hover, setHover] = useState(0)
  return (
    <span style={{ display: 'inline-flex', gap: 4, cursor: 'pointer' }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <svg
          key={star}
          width={22}
          height={22}
          viewBox="0 0 24 24"
          fill={star <= (hover || value) ? 'var(--gold, #B8860B)' : 'var(--border-2, #ddd)'}
          stroke="none"
          style={{ cursor: 'pointer' }}
          onMouseEnter={() => setHover(star)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(star)}
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </span>
  )
}

export default function ProductReviews({ productId }) {
  const [reviews, setReviews] = useState([])
  const [rating, setRating] = useState({ average: 0, count: 0 })
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ rating: 0, title: '', body: '', reviewerName: '' })
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!productId) return
    const load = async () => {
      try {
        const res = await fetch(`/api/reviews?productId=${productId}`)
        const data = await res.json()
        if (res.ok) {
          setReviews(data.reviews || [])
          setRating(data.rating || { average: 0, count: 0 })
        }
      } catch {}
    }
    load()
  }, [productId])

  const handleSubmit = async () => {
    if (form.rating === 0) {
      toast.error('Please select a rating')
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, ...form }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Failed to submit review')
        return
      }
      toast.success('Review submitted!')
      setShowForm(false)
      setForm({ rating: 0, title: '', body: '', reviewerName: '' })
      // Reload reviews
      const refreshRes = await fetch(`/api/reviews?productId=${productId}`)
      const refreshData = await refreshRes.json()
      if (refreshRes.ok) {
        setReviews(refreshData.reviews || [])
        setRating(refreshData.rating || { average: 0, count: 0 })
      }
    } catch {
      toast.error('Failed to submit review')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="product-reviews-section">
      <div className="reviews-header">
        <div>
          <h2 className="reviews-title">Customer Reviews</h2>
          {rating.count > 0 ? (
            <div className="reviews-summary">
              <StarDisplay rating={rating.average} size={18} />
              <span className="reviews-average">{rating.average}</span>
              <span className="reviews-count">({rating.count} {rating.count === 1 ? 'review' : 'reviews'})</span>
            </div>
          ) : (
            <p className="reviews-empty-subtitle">No reviews yet. Be the first to review!</p>
          )}
        </div>
        <button
          type="button"
          className="reviews-write-btn"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Write a Review'}
        </button>
      </div>

      {showForm && (
        <div className="reviews-form">
          <div className="reviews-form-row">
            <label>Rating</label>
            <StarInput value={form.rating} onChange={(v) => setForm((f) => ({ ...f, rating: v }))} />
          </div>
          <div className="reviews-form-row">
            <label>Name</label>
            <input
              className="form-input"
              placeholder="Your name (optional)"
              value={form.reviewerName}
              onChange={(e) => setForm((f) => ({ ...f, reviewerName: e.target.value }))}
            />
          </div>
          <div className="reviews-form-row">
            <label>Title</label>
            <input
              className="form-input"
              placeholder="Review title (optional)"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
          </div>
          <div className="reviews-form-row">
            <label>Review</label>
            <textarea
              className="form-input"
              placeholder="Share your experience with this product..."
              rows={4}
              value={form.body}
              onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
            />
          </div>
          <button
            type="button"
            className="reviews-submit-btn"
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </div>
      )}

      {reviews.length > 0 && (
        <div className="reviews-list">
          {reviews.map((review) => (
            <div key={review.id} className="review-card">
              <div className="review-card-header">
                <StarDisplay rating={review.rating} size={14} />
                {review.is_verified && <span className="review-verified">Verified Purchase</span>}
              </div>
              {review.title && <p className="review-card-title">{review.title}</p>}
              {review.body && <p className="review-card-body">{review.body}</p>}
              <div className="review-card-footer">
                <span className="review-author">{review.reviewer_name || 'Anonymous'}</span>
                <span className="review-date">{new Date(review.created_at).toLocaleDateString('en-IN')}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export { StarDisplay }
