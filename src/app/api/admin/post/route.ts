/**
 * 后台管理 API - 文章CRUD操作
 * 支持获取、创建、更新、删除文章
 */

import { NextResponse } from 'next/server'
import { readFile, writeFile, unlink, mkdir } from 'fs/promises'
import { revalidatePath } from 'next/cache'
import { existsSync } from 'fs'
import { join } from 'path'
import { extractLinks, setPublishedSlugs, normalizePath } from '@/lib/bi-directional-links'
import { parseFrontMatter, buildFullContent } from '@/lib/markdown/front-matter'
import { allPosts } from '.content-collections/generated'

const CONTENT_DIR = join(process.cwd(), 'content', 'blog')

// 确保 publishedSlugs 已设置（用于链接解析）
function ensurePublishedSlugs() {
  const slugs = allPosts
    .filter((p) => !p.draft)
    .map((p) => normalizePath(p._meta.path))
  setPublishedSlugs(slugs)
}

// 通用 ISR 重新验证路径
function revalidateAll() {
  revalidatePath('/')
  revalidatePath('/blog')
  revalidatePath('/admin')
}

// GET - 获取单篇文章
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')

    if (!slug) {
      return NextResponse.json({ error: '缺少 slug 参数' }, { status: 400 })
    }

    const filePath = join(CONTENT_DIR, `${slug}.md`)

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 })
    }

    const content = await readFile(filePath, 'utf-8')
    const { frontMatter, content: markdown } = parseFrontMatter(content)

    return NextResponse.json({ slug, frontMatter, content: markdown })
  } catch (error) {
    console.error('获取文章失败:', error)
    return NextResponse.json({ error: '获取文章失败' }, { status: 500 })
  }
}

// POST - 创建文章
export async function POST(request: Request) {
  try {
    const { slug, frontMatter, content } = await request.json()

    if (!slug) {
      return NextResponse.json({ error: '缺少 slug' }, { status: 400 })
    }

    const filePath = join(CONTENT_DIR, `${slug}.md`)

    // 确保目录存在
    const dir = join(CONTENT_DIR, slug.split('/').slice(0, -1).join('/'))
    if (!existsSync(dir)) {
      await mkdir(dir, { recursive: true })
    }

    const fullContent = buildFullContent(frontMatter, content)
    await writeFile(filePath, fullContent, 'utf-8')

    // 更新链接关系数据库（带上下文和锚点）
    ensurePublishedSlugs()
    const { updateLinks } = await import('@/lib/bi-directional-links')
    const links = extractLinks(fullContent, slug)
    updateLinks(slug, links.wikiLinks, 'wiki')
    updateLinks(slug, links.embedLinks, 'embed')

    revalidateAll()
    return NextResponse.json({ success: true, slug })
  } catch (error) {
    console.error('创建文章失败:', error)
    return NextResponse.json({ error: '创建文章失败' }, { status: 500 })
  }
}

// PUT - 更新文章
export async function PUT(request: Request) {
  try {
    const { slug, frontMatter, content } = await request.json()

    if (!slug) {
      return NextResponse.json({ error: '缺少 slug' }, { status: 400 })
    }

    const filePath = join(CONTENT_DIR, `${slug}.md`)

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 })
    }

    const fullContent = buildFullContent(frontMatter, content)
    await writeFile(filePath, fullContent, 'utf-8')

    // 更新链接关系数据库（带上下文和锚点）
    ensurePublishedSlugs()
    const { updateLinks } = await import('@/lib/bi-directional-links')
    const links = extractLinks(fullContent, slug)
    updateLinks(slug, links.wikiLinks, 'wiki')
    updateLinks(slug, links.embedLinks, 'embed')

    revalidateAll()
    return NextResponse.json({ success: true, slug })
  } catch (error) {
    console.error('更新文章失败:', error)
    return NextResponse.json({ error: '更新文章失败' }, { status: 500 })
  }
}

// DELETE - 删除文章
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')

    if (!slug) {
      return NextResponse.json({ error: '缺少 slug 参数' }, { status: 400 })
    }

    const filePath = join(CONTENT_DIR, `${slug}.md`)

    if (!existsSync(filePath)) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 })
    }

    await unlink(filePath)

    // 删除链接关系
    const { deletePostLinks } = await import('@/lib/db/queries')
    deletePostLinks(slug)

    revalidateAll()
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除文章失败:', error)
    return NextResponse.json({ error: '删除文章失败' }, { status: 500 })
  }
}

export const runtime = 'nodejs'
