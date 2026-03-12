'use client'
import { useEffect } from 'react'

export function ThemeProvider({ children }) {
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'light')
  }, [])
  return <>{children}</>
}
