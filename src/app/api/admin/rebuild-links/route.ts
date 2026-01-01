/**
 * API - 重建所有文章的双向链接关系
 * 用于初始化或同步数据库中的链接数据
 */

import { NextResponse } from 'next/server'
import { readFile, readdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { extractLinks, setPublishedSlugs, normalizePath, updateLinks } from '@/lib/bi-directional-links'
import { getDb } from '@/lib/db'
import { allPosts } from '.content-collections/generated'

const CONTENT_DIR = join(process.cwd(), 'content', 'blog')

/**
 * 递归获取所有 markdown 文件
 */
async function getAllMarkdownFiles(dir: string, baseDir = dir): Promise<string[]> {
  const files: string[] = []

  if (!existsSync(dir)) {
    return files
  }

  const entries = await readdir(dir, { withFileTypes: true })

  for (const entry of entries) {
    const fullPath = join(dir, entry.name)

    if (entry.isDirectory()) {
      // 跳过隐藏目录
      if (entry.name.startsWith('.')) {
        continue
      }
      const subFiles = await getAllMarkdownFiles(fullPath, baseDir)
      files.push(...subFiles)
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      // 计算相对路径
      const relativePath = fullPath.slice(baseDir.length + 1).replace(/\.md$/, '')
      files.push(relativePath.replace(/\\/g, '/'))
    }
  }

  return files
}

/**
 * 递归读取文件内容（处理可能的嵌套目录）
 */
async function readFileRecursively(slug: string): Promise<string> {
  // 尝试直接读取
  let filePath = join(CONTENT_DIR, `${slug}.md`)
  if (existsSync(filePath)) {
    return await readFile(filePath, 'utf-8')
  }

  // 如果是嵌套路径，逐级查找
  const parts = slug.split('/')
  for (let i = parts.length - 1; i > 0; i--) {
    const parentSlug = parts.slice(0, i).join('/')
    const fileName = parts.slice(i).join('/')
    filePath = join(CONTENT_DIR, `${parentSlug}/${fileName}.md`)
    if (existsSync(filePath)) {
      return await readFile(filePath, 'utf-8')
    }
  }

  throw new Error(`文件不存在: ${slug}`)
}

// GET - 重建所有链接关系（方便调试）
export async function GET() {
  return POST()
}

// POST - 重建所有链接关系
export async function POST() {
  try {
    // 确保 post_links 表存在
    const db = getDb()
    const tableExists = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='post_links'")
      .get() as { name: string } | undefined

    if (!tableExists) {
      // 创建表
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
      console.log('✅ 创建 post_links 表')
    }

    // 清空旧的链接关系
    db.prepare('DELETE FROM post_links').run()
    console.log('✅ 清空旧链接数据')

    // 使用 content-collections 的数据（已包含 front matter 和 content）
    const publishedSlugs = allPosts
      .filter((p) => !p.draft)
      .map((p) => normalizePath(p._meta.path))

    // 设置已发布的 slug（用于 resolveWikiLink 解析路径）
    setPublishedSlugs(publishedSlugs)

    let successCount = 0
    let skipCount = 0

    for (const post of allPosts) {
      if (post.draft) {
        skipCount++
        continue
      }

      const slug = normalizePath(post._meta.path)

      try {
        // 构建完整内容（包括 front matter）以便提取链接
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

    console.log(`✅ 链接重建完成: ${successCount} 篇成功, ${skipCount} 篇草稿跳过`)

    return NextResponse.json({
      success: true,
      processed: successCount,
      skipped: skipCount,
    })
  } catch (error) {
    console.error('重建链接失败:', error)
    return NextResponse.json(
      { error: '重建链接失败', message: String(error) },
      { status: 500 }
    )
  }
}

export const runtime = 'nodejs'
