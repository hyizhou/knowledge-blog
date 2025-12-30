/**
 * 文章阅读次数显示组件
 */

'use client'

import { useState, useEffect } from 'react'

interface PostViewsProps {
  slug: string
}

export function PostViews({ slug }: PostViewsProps) {
  const [views, setViews] = useState<number | null>(null)
  const [visitors, setVisitors] = useState<number | null>(null)

  useEffect(() => {
    async function fetchViews() {
      try {
        const res = await fetch(`/api/analytics/posts?slug=${encodeURIComponent(slug)}`)
        const data = await res.json()
        if (data.success && data.data) {
          setViews(data.data.views || 0)
          setVisitors(data.data.uniqueVisitors || 0)
        }
      } catch (error) {
        console.error('获取阅读次数失败:', error)
      }
    }

    fetchViews()
  }, [slug])

  if (views === null) {
    return (
      <span className="text-sm text-muted-foreground">
        加载中...
      </span>
    )
  }

  if (views === 0) {
    return null
  }

  return (
    <span className="text-sm text-muted-foreground flex items-center gap-1">
      <span>👁️</span>
      <span>{views} 次阅读</span>
      {visitors !== null && visitors > 1 && (
        <span>· {visitors} 位读者</span>
      )}
    </span>
  )
}
