'use client'

import { useEffect } from 'react'

/**
 * 页面切换时滚动到顶部
 */
export function ScrollToTop() {
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])
  return null
}
