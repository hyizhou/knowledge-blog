'use client'

import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import type { TocItem } from '@/lib/utils/toc'

interface TableOfContentsProps {
  items: TocItem[]
}

export function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>('')

  // 滚动监听
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id)
          }
        })
      },
      {
        rootMargin: '-100px 0px -66%',
        threshold: 0,
      }
    )

    // 观察所有标题
    document
      .querySelectorAll('.prose h1, .prose h2, .prose h3, .prose h4, .prose h5, .prose h6')
      .forEach((heading) => observer.observe(heading))

    return () => {
      document
        .querySelectorAll('.prose h1, .prose h2, .prose h3, .prose h4, .prose h5, .prose h6')
        .forEach((heading) => observer.unobserve(heading))
    }
  }, [])

  if (items.length === 0) return null

  return (
    <nav className="hidden lg:block fixed right-8 top-32 w-56 max-h-[calc(100vh-200px)] overflow-y-auto">
      <div className="space-y-1">
        <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          目录
        </div>
        <ul className="space-y-2 border-l border-[var(--border)] pl-4">
          {items.map((item) => (
            <TocItem
              key={item.id}
              item={item}
              activeId={activeId}
              depth={0}
            />
          ))}
        </ul>
      </div>
    </nav>
  )
}

interface TocItemProps {
  item: TocItem
  activeId: string
  depth: number
}

function TocItem({ item, activeId, depth }: TocItemProps) {
  const isActive = activeId === item.id
  const paddingLeft = depth * 12

  return (
    <li>
      <a
        href={`#${item.id}`}
        onClick={(e) => {
          e.preventDefault()
          const element = document.getElementById(item.id)
          if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'start' })
            setActiveId(item.id)
          }
        }}
        className={cn(
          'block py-1 text-sm transition-colors border-l-2 -ml-px',
          isActive
            ? 'border-[var(--link)] text-[var(--link)] font-medium'
            : 'border-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
        )}
        style={{ paddingLeft: `${paddingLeft + 16}px` }}
      >
        {item.text}
      </a>
      {item.children && item.children.length > 0 && (
        <ul className="mt-1 space-y-1">
          {item.children.map((child) => (
            <TocItem
              key={child.id}
              item={child}
              activeId={activeId}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  )
}
