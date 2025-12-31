/**
 * 搜索 API - 服务端搜索
 *
 * 搜索范围：标题、描述、标签、正文内容
 * 支持拼音搜索，匹配正文时返回上下文片段
 *
 * GET /api/search?q=关键词&limit=20
 */

import { NextRequest, NextResponse } from 'next/server'
import { allPosts } from '.content-collections/generated'
import { pinyin } from 'pinyin-pro'
import { normalizePath } from '@/lib/utils/directory'

// ============================================================================
// 类型定义
// ============================================================================

interface SearchResult {
  title: string
  slug: string
  description: string | undefined
  tags: string[]
  date: string
  readingTime: number
  matchedIn: 'title' | 'description' | 'tags' | 'content'
  snippet?: string
}

// ============================================================================
// 工具函数
// ============================================================================

/** 移除 Markdown 语法，返回纯文本 */
function stripMarkdown(content: string): string {
  return content
    .replace(/#{1,6}\s+/g, '')              // 标题
    .replace(/\*\*([^*]+)\*\*/g, '$1')      // 粗体
    .replace(/\*([^*]+)\*/g, '$1')          // 斜体
    .replace(/`([^`]+)`/g, '$1')            // 行内代码
    .replace(/```[\s\S]*?```/g, '')         // 代码块
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // 链接
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '')  // 图片
    .replace(/^\s*[-*+]\s+/gm, '')          // 列表
    .replace(/^\s*\d+\.\s+/gm, '')          // 有序列表
    .replace(/^\s*>\s+/gm, '')              // 引用
    .replace(/==([^=]+)==/g, '$1')          // 高亮
    .replace(/\n+/g, ' ')                   // 换行转空格
    .trim()
}

/** 提取匹配内容的上下文片段 */
function extractSnippet(content: string, query: string, contextLength = 60): string {
  const plainText = stripMarkdown(content)
  const index = plainText.toLowerCase().indexOf(query.toLowerCase())
  if (index === -1) return ''

  const start = Math.max(0, index - contextLength)
  const end = Math.min(plainText.length, index + query.length + contextLength)
  let snippet = plainText.slice(start, end)

  if (start > 0) snippet = '...' + snippet
  if (end < plainText.length) snippet = snippet + '...'
  return snippet
}

// ============================================================================
// API 处理
// ============================================================================

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const query = searchParams.get('q') || ''
  const limit = Math.min(Number(searchParams.get('limit') || '20'), 50)

  if (!query.trim()) {
    return NextResponse.json({ results: [], total: 0 })
  }

  const q = query.toLowerCase()
  const results: SearchResult[] = []
  const publishedPosts = allPosts.filter((p) => !p.draft)

  for (const post of publishedPosts) {
    const { title = '', description = '', tags = [], content = '' } = post

    // 各字段匹配检查
    const titleMatch = title.toLowerCase().includes(q)
    const titlePinyin = pinyin(title, { toneType: 'none', type: 'array' }).join('')
    const descMatch = description.toLowerCase().includes(q)
    const tagMatch = tags.some((tag) => tag.toLowerCase().includes(q))
    const tagsPinyin = tags.map((tag) => pinyin(tag, { toneType: 'none', type: 'array' }).join('')).join(' ')
    const contentMatch = stripMarkdown(content).toLowerCase().includes(q)
    const pinyinMatch = titlePinyin.toLowerCase().includes(q) || tagsPinyin.toLowerCase().includes(q)

    if (titleMatch || descMatch || tagMatch || contentMatch || pinyinMatch) {
      let matchedIn: SearchResult['matchedIn'] = 'tags'
      let snippet: string | undefined

      if (titleMatch || (pinyinMatch && titlePinyin.toLowerCase().includes(q))) {
        matchedIn = 'title'
      } else if (descMatch) {
        matchedIn = 'description'
      } else if (contentMatch) {
        matchedIn = 'content'
        snippet = extractSnippet(content, q)
      }

      results.push({
        title,
        slug: normalizePath(post._meta.path),
        description,
        tags,
        date: post.date.toISOString(),
        readingTime: post.readingTime || 0,
        matchedIn,
        snippet,
      })

      if (results.length >= limit) break
    }
  }

  results.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return NextResponse.json({
    results,
    total: results.length,
    hasMore: publishedPosts.length > results.length,
  })
}
