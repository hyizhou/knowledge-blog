import Link from 'next/link'
import { generateAnchorId } from '@/lib/utils/anchor'

export interface Backlink {
  title: string
  slug: string
  linkType?: string
  context?: string
  linkIndex?: number
}

// 规范化路径函数：将反斜杠转换为正斜杠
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

export function Backlinks({ links }: { links: Backlink[] }) {
  if (links.length === 0) return null

  return (
    <section className="mt-12 border-t border-[var(--border)] pt-8">
      <h2 className="mb-4 text-lg font-semibold text-[var(--foreground)]">
        反向链接
      </h2>
      <p className="mb-4 text-sm text-[var(--muted-foreground)]">
        有 {links.length} 篇文章引用了本文
      </p>
      <ul className="space-y-3">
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
                className="block group rounded-lg bg-[var(--muted)] px-4 py-3 transition-colors hover:bg-[var(--accent)] hover:text-[var(--link)]"
              >
                <div className="flex items-start gap-3">
                  <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${getLinkTypeClass(link.linkType)}`}>
                    {getLinkTypeLabel(link.linkType)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[var(--foreground)] group-hover:text-[var(--link)] transition-colors">
                      {link.title}
                    </div>
                    {link.context && (
                      <p className="mt-1 text-sm text-[var(--muted-foreground)] line-clamp-2">
                        {link.context}
                      </p>
                    )}
                  </div>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0 text-[var(--muted-foreground)] opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <path d="M7 17L17 7" />
                    <path d="M7 7h10v10" />
                  </svg>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
