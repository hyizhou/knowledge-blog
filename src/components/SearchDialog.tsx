'use client'

/**
 * 搜索弹窗 - 服务端搜索 + 防抖输入
 *
 * - 调用 /api/search 进行服务端搜索
 * - 300ms 防抖优化请求频率
 * - 使用 Portal 渲染到 body，避免 z-index 限制
 */

import { useState, useEffect, useRef, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'

// ============================================================================
// 类型定义
// ============================================================================

interface ApiSearchResult {
  title: string
  slug: string
  description: string | undefined
  tags: string[]
  matchedIn: 'title' | 'description' | 'tags' | 'content'
  snippet?: string
}

interface SearchResult {
  title: string
  slug: string
  tags: string[]
  highlightedTitle: string
  highlightedText?: string  // snippet 或 description
}

// ============================================================================
// 工具函数
// ============================================================================

/** 高亮匹配文本 */
function highlightMatch(text: string, query: string): string {
  if (!query.trim()) return text
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return text.replace(regex, '<mark class="bg-yellow-200/80 dark:bg-yellow-600/50 rounded px-0.5">$1</mark>')
}

/** 防抖 Hook */
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value)
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay)
    return () => clearTimeout(handler)
  }, [value, delay])
  return debouncedValue
}

// SVG 图标
const Icons = {
  search: <><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></>,
  close: <><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>,
  x: <><path d="M18 6 6 17" /><path d="m6 6 12 12" /></>,
  arrow: <><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></>,
}

// ============================================================================
// 组件
// ============================================================================

export function SearchDialog() {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const debouncedQuery = useDebounce(query, 300)

  // 客户端挂载
  useEffect(() => setMounted(true), [])

  // 聚焦输入框
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100)
  }, [isOpen])

  // ESC 关闭
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
        setQuery('')
        setResults([])
      }
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [])

  // 服务端搜索
  useEffect(() => {
    const fetchResults = async () => {
      if (!debouncedQuery.trim()) {
        setResults([])
        setLoading(false)
        return
      }

      setLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(debouncedQuery)}&limit=50`)
        const data = { results: await res.json() } as { results: ApiSearchResult[] }

        setResults(data.results.map((item) => ({
          title: item.title,
          slug: item.slug,
          tags: item.tags,
          highlightedTitle: highlightMatch(item.title, debouncedQuery),
          highlightedText: item.snippet
            ? highlightMatch(item.snippet, debouncedQuery)
            : item.description
              ? highlightMatch(item.description, debouncedQuery)
              : undefined,
        })))
      } catch {
        setResults([])
      } finally {
        setLoading(false)
      }
    }

    fetchResults()
  }, [debouncedQuery])

  const resetSearch = useCallback(() => {
    setIsOpen(false)
    setQuery('')
    setResults([])
  }, [])

  return (
    <>
      {/* 搜索按钮 */}
      <button
        onClick={() => setIsOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-[var(--muted-foreground)] transition-all hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
        aria-label="搜索"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {Icons.search}
        </svg>
        <span className="hidden sm:inline">搜索</span>
      </button>

      {/* 搜索弹窗 */}
      {mounted && isOpen && createPortal(
        <div className="fixed inset-0 z-[9999]">
          {/* 背景遮罩 */}
          <div
            className="absolute inset-0"
            style={{
              animation: 'fadeIn 0.2s ease-out forwards',
              background: 'rgba(0, 0, 0, 0.03)',
              backdropFilter: 'blur(8px)',
            }}
            onClick={resetSearch}
          />

          {/* 搜索框 */}
          <div className="relative flex items-start justify-center pt-[20vh] px-4 pointer-events-none">
            <div
              className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)] shadow-2xl shadow-black/20 pointer-events-auto"
              style={{ animation: 'slideUp 0.3s ease-out forwards' }}
            >
              {/* 输入区域 */}
              <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[var(--muted-foreground)]">
                  {Icons.search}
                </svg>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索文章..."
                  className="flex-1 bg-transparent text-[var(--foreground)] outline-none placeholder:text-[var(--muted-foreground)]"
                />
                {query && (
                  <button
                    onClick={() => setQuery('')}
                    className="shrink-0 p-1 rounded text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      {Icons.x}
                    </svg>
                  </button>
                )}
                <button
                  onClick={resetSearch}
                  className="shrink-0 p-1 rounded text-[var(--muted-foreground)] transition-colors hover:bg-[var(--muted)] hover:text-[var(--foreground)]"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {Icons.close}
                  </svg>
                </button>
              </div>

              {/* 结果区域 */}
              <div className="max-h-[50vh] overflow-y-auto">
                {!query.trim() ? (
                  <div className="py-12 text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" className="mx-auto mb-4 text-[var(--muted-foreground)]/30">
                      {Icons.search}
                    </svg>
                    <p className="text-[var(--muted-foreground)]">输入关键词开始搜索</p>
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]/50">支持拼音 · 按 ESC 关闭</p>
                  </div>
                ) : loading ? (
                  <div className="py-12 text-center">
                    <div className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[var(--muted)] border-t-[var(--foreground)]" />
                    <p className="mt-3 text-sm text-[var(--muted-foreground)]">搜索中...</p>
                  </div>
                ) : results.length === 0 ? (
                  <div className="py-12 text-center">
                    <p className="text-[var(--muted-foreground)]">没有找到匹配的文章</p>
                  </div>
                ) : (
                  <ul>
                    {results.map((result, index) => (
                      <li key={result.slug}>
                        <Link
                          href={`/blog/${result.slug}`}
                          onClick={resetSearch}
                          className="block px-4 py-3 transition-colors hover:bg-[var(--muted)]/50 border-b border-[var(--border)] last:border-b-0"
                        >
                          <div className="flex items-start gap-3">
                            <span className="shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-[var(--muted)] text-xs text-[var(--muted-foreground)] font-medium">
                              {index + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div
                                className="font-medium text-[var(--foreground)] line-clamp-1"
                                dangerouslySetInnerHTML={{ __html: result.highlightedTitle }}
                              />
                              {result.highlightedText && (
                                <div
                                  className="mt-1 text-sm text-[var(--muted-foreground)] line-clamp-2"
                                  dangerouslySetInnerHTML={{ __html: result.highlightedText }}
                                />
                              )}
                              {result.tags.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {result.tags.map((tag) => (
                                    <span
                                      key={tag}
                                      className="text-xs rounded-md bg-[var(--accent)]/50 px-2 py-0.5 text-[var(--muted-foreground)]"
                                    >
                                      #{tag}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[var(--muted-foreground)]">
                              {Icons.arrow}
                            </svg>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* 底部提示 */}
              {query.trim() && !loading && results.length > 0 && (
                <div className="flex items-center justify-between px-4 py-2 border-t border-[var(--border)] bg-[var(--muted)]/30">
                  <span className="text-xs text-[var(--muted-foreground)]">
                    找到 <span className="font-medium text-[var(--foreground)]">{results.length}</span> 篇文章
                  </span>
                  <span className="text-xs text-[var(--muted-foreground)]/60">按 ESC 关闭</span>
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
