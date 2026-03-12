import Logo from '@/components/Logo'

export default function Splash() {
  return (
    <section className="splash">
      <Logo href={null} className="splash-logo" />
      <div className="splash-scroll" aria-hidden="true">
        <span className="splash-scroll-label">Scroll</span>
        <span className="splash-scroll-arrow" />
      </div>
    </section>
  )
}
