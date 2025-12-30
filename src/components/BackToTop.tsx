'use client'

import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

export function BackToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setVisible(window.scrollY > 500)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()

    return () => {
      window.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  if (!visible) return null

  return (
    <button
      onClick={scrollToTop}
      className={cn(
        'fixed bottom-8 right-8 z-40',
        'flex h-10 w-10 items-center justify-center',
        'rounded-full bg-[var(--card)] shadow-lg',
        'border border-[var(--border)]',
        'text-[var(--muted-foreground)] transition-all duration-200',
        'hover:bg-[var(--accent)] hover:text-[var(--foreground)]',
        'hover:shadow-xl hover:-translate-y-0.5'
      )}
      aria-label="回到顶部"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <polyline points="18 15 12 9 6 6" />
        <polyline points="6 9 12 15 18 15" />
      </svg>
    </button>
  )
}
