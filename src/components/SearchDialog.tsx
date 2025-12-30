'use client'

import { useState, useEffect, useMemo } from 'react'
import { allPosts } from '.content-collections/generated'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { pinyin } from 'pinyin-pro'

interface SearchResult {
  title: string
  slug: string
  description?: string
  tags: string[]
  highlightedTitle: string
  highlightedDescription?: string
}

/**
 * 高亮匹配文本
 */
function highlightMatch(text: string, query: string): string {
  if (!query.trim()) return text

  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.replace(regex, '<mark class="bg-yellow-200 dark:bg-yellow-700 rounded px-0.5">$1</mark>')
}

/**
 * 搜索组件 - 支持拼音搜索和搜索高亮
 */
export function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')

  // 构建搜索索引（带拼音缓存）
  const searchIndex = useMemo(() => {
    return allPosts
      .filter((post) => !post.draft)
      .map((post) => {
        // 生成标题拼音
        const titlePinyin = pinyin(post.title, { toneType: 'none', type: 'array' }).join('')
        const tagsPinyin = post.tags
          .map((tag) => pinyin(tag, { toneType: 'none', type: 'array' }).join(''))
          .join(' ')

        return {
          title: post.title,
          slug: post._meta.path,
          description: post.description,
          tags: post.tags,
          titlePinyin,
          tagsPinyin,
        }
      })
  }, [])

  // 搜索结果
  const results = useMemo(() => {
    if (!query.trim()) return []

    const q = query.toLowerCase()

    return searchIndex
      .filter((item) => {
        // 原始匹配
        const titleMatch = item.title.toLowerCase().includes(q)
        const descMatch = item.description?.toLowerCase().includes(q)
        const tagMatch = item.tags.some((tag) => tag.toLowerCase().includes(q))

        // 拼音匹配
        const pinyinMatch = item.titlePinyin.toLowerCase().includes(q) ||
          item.tagsPinyin.toLowerCase().includes(q)

        return titleMatch || descMatch || tagMatch || pinyinMatch
      })
      .map((item) => ({
        ...item,
        highlightedTitle: highlightMatch(item.title, query),
        highlightedDescription: item.description ? highlightMatch(item.description, query) : undefined,
      }))
  }, [query, searchIndex])

  // 键盘关闭
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  return (
    <>
      {/* 搜索按钮 */}
      <button
        onClick={() => setIsOpen(true)}
        className="p-2 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
        aria-label="搜索"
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
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
      </button>

      {/* 搜索弹窗 */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
          <div className="fixed inset-x-4 top-20 z-50 mx-auto max-w-2xl rounded-lg border border-[var(--border)] bg-[var(--card)] shadow-xl">
            <div className="flex items-center border-b border-[var(--border)] px-4">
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
                className="text-[var(--muted-foreground)]"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="搜索文章..."
                className="flex-1 border-none bg-transparent px-4 py-4 text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
                autoFocus
              />
              <button
                onClick={() => {
                  setIsOpen(false)
                  setQuery('')
                }}
                className="p-2 text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)]"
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
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {query.trim() === '' ? (
                <div className="p-8 text-center text-[var(--muted-foreground)]">
                  输入关键词开始搜索...
                </div>
              ) : results.length === 0 ? (
                <div className="p-8 text-center text-[var(--muted-foreground)]">
                  没有找到匹配的文章
                </div>
              ) : (
                <ul>
                  {results.map((result) => (
                    <li key={result.slug}>
                      <Link
                        href={`/blog/${result.slug}`}
                        onClick={() => {
                          setIsOpen(false)
                          setQuery('')
                        }}
                        className={cn(
                          'block border-b border-[var(--border)] px-4 py-3 transition-colors',
                          'hover:bg-[var(--muted)]'
                        )}
                      >
                        {/* 标题带高亮 */}
                        <div
                          className="font-medium text-[var(--foreground)]"
                          dangerouslySetInnerHTML={{ __html: result.highlightedTitle }}
                        />
                        {/* 描述带高亮 */}
                        {result.highlightedDescription && (
                          <div
                            className="mt-1 text-sm text-[var(--muted-foreground)] line-clamp-1"
                            dangerouslySetInnerHTML={{ __html: result.highlightedDescription }}
                          />
                        )}
                        {/* 标签 */}
                        {result.tags.length > 0 && (
                          <div className="mt-2 flex gap-2">
                            {result.tags.map((tag) => (
                              <span
                                key={tag}
                                className="text-xs rounded-full bg-[var(--accent)] px-2 py-0.5 text-[var(--muted-foreground)]"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </>
  )
}
