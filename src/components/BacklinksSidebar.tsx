'use client'

import Link from 'next/link'
import { generateAnchorId } from '@/lib/utils/anchor'

export interface Backlink {
  title: string
  slug: string
  linkType?: string
  context?: string
  linkIndex?: number
}

interface BacklinksSidebarProps {
  links: Backlink[]
}

function normalizePath(path: string): string {
  return path.replace(/\\/g, '/')
}

/**
 * 获取链接类型标签
 */
function getLinkTypeLabel(linkType?: string): string {
  if (linkType === 'embed') return '嵌入'
  return '引用'
}

/**
 * 获取链接类型样式
 */
function getLinkTypeClass(linkType?: string): string {
  if (linkType === 'embed') {
    return 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
  }
  return 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
}

export function BacklinksSidebar({ links }: BacklinksSidebarProps) {
  if (links.length === 0) return null

  return (
    <aside className="hidden lg:block fixed left-8 top-32 w-64 max-h-[calc(100vh-200px)] overflow-y-auto">
      <div>
        <div className="mb-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]">
          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 7h10v10"/><path d="M7 17L17 7"/>
          </svg>
          引用本文
          <span className="ml-auto rounded-full bg-[var(--muted)] px-2 py-0.5 text-[10px]">
            {links.length}
          </span>
        </div>
        <ul className="space-y-2">
          {links.map((link) => {
            // 根据 linkIndex 重构 anchorId
            const anchorId = link.linkIndex !== undefined
              ? generateAnchorId(normalizePath(link.slug), link.linkIndex)
              : undefined

            const href = anchorId
              ? `/blog/${normalizePath(link.slug)}#${anchorId}`
              : `/blog/${normalizePath(link.slug)}`

            return (
              <li key={link.slug + (link.linkIndex ?? '')}>
                <Link
                  href={href}
                  className="block group"
                >
                  <div className="rounded-lg px-2 py-1.5 text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--link)]">
                    <div className="flex items-start gap-2">
                      <span className={`mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${getLinkTypeClass(link.linkType)}`}>
                        {getLinkTypeLabel(link.linkType)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 leading-snug">{link.title}</div>
                        {link.context && (
                          <p className="mt-1 line-clamp-2 text-xs text-[var(--muted-foreground)] opacity-70">
                            {link.context}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </aside>
  )
}
