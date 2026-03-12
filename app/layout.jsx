import { ThemeProvider } from '@/components/ThemeProvider'
import CartDrawer from '@/components/CartDrawer'
import { GA4Script, MetaPixelScript } from '@/components/Analytics'
import { Toaster } from 'react-hot-toast'
import { Inter } from 'next/font/google'
import Script from 'next/script'
import '@/styles/globals.css'
import '@/styles/snitch-refresh.css'

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
})

export const metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'DRIP DROP | Premium Clothing',
    template: '%s | DRIP DROP',
  },
  description: 'Premium D2C clothing with clean fits, fast delivery, and secure checkout.',
  keywords: ['D2C clothing', 'fashion', 'men clothing', 'women clothing', 'premium apparel'],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'DRIP DROP | Premium Clothing',
    description: 'Premium D2C clothing with clean fits and secure checkout.',
    type: 'website',
    url: appUrl,
  },
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Drip Drop',
  },
}

export const viewport = {
  themeColor: '#d42027',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="apple-touch-icon" href="/icons/icon-192x192.png" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
      </head>
      <body className={inter.className}>
        <ThemeProvider>
          {children}
          <CartDrawer />
          <GA4Script />
          <MetaPixelScript />
          <Script id="sw-register" strategy="afterInteractive">
            {`if('serviceWorker' in navigator){navigator.serviceWorker.register('/sw.js').catch(function(){})}`}
          </Script>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: '#ffffff',
                color: '#111111',
                border: '1px solid #EAEAEA',
                fontFamily: "'Inter', sans-serif",
                fontSize: '13px',
                borderRadius: '8px',
                padding: '12px 14px',
              },
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  )
}
