/**
 * API - 检查并自动初始化链接关系
 * 首次访问时自动调用，如果需要重建则执行
 */

import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { extractLinks } from '@/lib/bi-directional-links'
import { updateLinks } from '@/lib/bi-directional-links'
import { allPosts } from '.content-collections/generated'
import { normalizePath, setPublishedSlugs } from '@/lib/bi-directional-links'

// 全局标记：防止重复重建
let isRebuilding = false

export async function GET() {
  try {
    const db = getDb()

    // 检查是否需要重建
    const tableExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='post_links'")
      .get() as { name: string } | undefined

    let needsRebuild = false

    if (!tableExists) {
      needsRebuild = true
    } else {
      const count = db.prepare('SELECT COUNT(*) as count FROM post_links').get() as { count: number }
      needsRebuild = count.count === 0
    }

    if (!needsRebuild) {
      return NextResponse.json({ success: true, rebuilt: false, message: '链接已存在' })
    }

    // 防止并发重建
    if (isRebuilding) {
      return NextResponse.json({ success: true, rebuilt: false, message: '正在重建中...' })
    }

    isRebuilding = true

    // 确保表存在
    if (!tableExists) {
      db.exec(`
        CREATE TABLE IF NOT EXISTS post_links (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          source_slug TEXT NOT NULL,
          target_slug TEXT NOT NULL,
          link_type TEXT DEFAULT 'wiki',
          context TEXT,
          anchor_id TEXT,
          link_index INTEGER DEFAULT 0,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(source_slug, target_slug, link_type, link_index)
        )
      `)
    }

    // 清空旧数据
    db.prepare('DELETE FROM post_links').run()

    // 收集所有已发布文章的 slug（用于路径解析）
    const publishedSlugs = allPosts
      .filter((p) => !p.draft)
      .map((p) => normalizePath(p._meta.path))

    // 设置已发布的 slug（用于 resolveWikiLink 解析路径）
    setPublishedSlugs(publishedSlugs)

    let successCount = 0

    for (const post of allPosts) {
      if (post.draft) continue

      const slug = normalizePath(post._meta.path)

      try {
        // 构建完整内容
        const frontMatterLines = [
          '---',
          ...Object.entries({
            title: post.title,
            date: post.date?.toISOString(),
            tags: post.tags,
            draft: post.draft,
            category: post.category,
            cover: post.cover,
            description: post.description,
            math: post.math,
            icon: post.icon,
          })
            .filter(([_, v]) => v !== undefined && v !== null && v !== '')
            .map(([k, v]) => `${k}: ${Array.isArray(v) ? JSON.stringify(v) : v}`),
          '---',
          '',
        ]

        const fullContent = frontMatterLines.join('\n') + post.content

        // 提取链接
        const links = extractLinks(fullContent, slug)

        // 更新数据库
        updateLinks(slug, links.wikiLinks, 'wiki')
        updateLinks(slug, links.embedLinks, 'embed')

        successCount++
      } catch (error) {
        console.error(`处理文章 ${slug} 失败:`, error)
      }
    }

    isRebuilding = false

    console.log(`✅ 链接自动重建完成: ${successCount} 篇`)

    return NextResponse.json({
      success: true,
      rebuilt: true,
      processed: successCount,
    })
  } catch (error) {
    isRebuilding = false
    console.error('自动重建链接失败:', error)
    return NextResponse.json(
      { error: '自动重建失败', message: String(error) },
      { status: 500 }
    )
  }
}

export const runtime = 'nodejs'
