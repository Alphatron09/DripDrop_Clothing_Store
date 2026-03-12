export default function AnnouncementBar({ hidden = false }) {
  const messages = [
    'Flat 10% off on first order | Use code: FIRST10',
    'Free shipping on orders above Rs. 2,999',
    'New drops every Friday at 8 PM',
    'Easy exchange within 7 days',
    'COD available across India',
  ]

  return (
    <div className={`announcement${hidden ? ' hidden' : ''}`}>
      <div className="announcement-track">
        {[...messages, ...messages, ...messages, ...messages].map((msg, i) => (
          <span key={i}>{msg}</span>
        ))}
      </div>
    </div>
  )
}
