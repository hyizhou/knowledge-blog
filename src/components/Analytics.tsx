/**
 * 访问追踪组件
 * 放置在根 layout 中，自动追踪页面访问
 */

'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import { getTracker, flushAnalytics } from '@/lib/analytics/tracker'

export function Analytics() {
  const pathname = usePathname()
  const trackerRef = useRef(getTracker())

  useEffect(() => {
    // 组件挂载时上报初始页面
    trackerRef.current.trackPageView(
      window.location.pathname,
      document.title
    )

    // 页面卸载时刷新队列
    return () => {
      flushAnalytics()
    }
  }, [])

  // 路由变化时上报
  useEffect(() => {
    // 延迟上报，等待标题更新
    const timer = setTimeout(() => {
      trackerRef.current.trackPageView(
        pathname,
        document.title
      )
    }, 100)

    return () => clearTimeout(timer)
  }, [pathname])

  return null
}
