/**
 * 后台管理 API - 文件管理
 * 支持获取目录结构、创建、删除、重命名文件/文件夹
 */

import { NextResponse } from 'next/server'
import { readdir, stat, unlink, mkdir, rename, readFile, writeFile, rm } from 'fs/promises'
import { existsSync } from 'fs'
import { join } from 'path'

const CONTENT_DIR = join(process.cwd(), 'content', 'blog')

// 文件树节点类型
interface FileNode {
  name: string
  path: string
  type: 'file' | 'directory'
  title?: string
  date?: string
  draft?: boolean
  tags?: string[]
  children?: FileNode[]
}

// 解析 Front Matter
function parseFrontMatter(content: string) {
  const match = content.match(/^---\n([\s\S]+?)\n---/)
  if (!match) {
    return { title: undefined, date: undefined, draft: undefined, tags: undefined }
  }

  const frontMatter: Record<string, any> = {}
  const lines = match[1].split('\n')

  for (const line of lines) {
    const colonIndex = line.indexOf(':')
    if (colonIndex === -1) continue

    const key = line.slice(0, colonIndex).trim()
    let value: any = line.slice(colonIndex + 1).trim()

    // 解析数组
    if (value.startsWith('[') && value.endsWith(']')) {
      value = value
        .slice(1, -1)
        .split(',')
        .map((v: string) => v.trim().replace(/^['"]|['"]$/g, ''))
        .filter(Boolean)
    }
    // 解析布尔值
    else if (value === 'true') value = true
    else if (value === 'false') value = false
    // 去除引号
    else if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)

    frontMatter[key] = value
  }

  return {
    title: frontMatter.title,
    date: frontMatter.date,
    draft: frontMatter.draft,
    tags: frontMatter.tags,
  }
}

// 递归构建文件树
async function buildFileTree(dir: string, basePath: string = ''): Promise<FileNode[]> {
  const entries = await readdir(dir, { withFileTypes: true })
  const nodes: FileNode[] = []

  for (const entry of entries) {
    // 跳过隐藏文件
    if (entry.name.startsWith('.')) continue

    const fullPath = join(dir, entry.name)
    const relativePath = basePath ? `${basePath}/${entry.name}` : entry.name

    if (entry.isDirectory()) {
      nodes.push({
        name: entry.name,
        path: relativePath,
        type: 'directory',
        children: await buildFileTree(fullPath, relativePath),
      })
    } else if (entry.name.endsWith('.md')) {
      // 读取文件元数据
      let title: string | undefined
      let date: string | undefined
      let draft: boolean | undefined
      let tags: string[] | undefined

      try {
        const content = await readFile(fullPath, 'utf-8')
        const meta = parseFrontMatter(content)
        title = meta.title
        date = meta.date
        draft = meta.draft
        tags = meta.tags
      } catch {
        // 忽略读取错误
      }

      nodes.push({
        name: entry.name.replace(/\.md$/, ''),
        path: relativePath.replace(/\.md$/, ''),
        type: 'file',
        title,
        date,
        draft,
        tags,
      })
    }
  }

  return nodes.sort((a, b) => {
    // 文件优先
    if (a.type === 'file' && b.type === 'directory') return -1
    if (a.type === 'directory' && b.type === 'file') return 1
    return a.name.localeCompare(b.name)
  })
}

// GET - 获取文件树
export async function GET() {
  try {
    if (!existsSync(CONTENT_DIR)) {
      return NextResponse.json({ files: [] })
    }

    const files = await buildFileTree(CONTENT_DIR)
    return NextResponse.json({ files })
  } catch (error) {
    console.error('获取文件列表失败:', error)
    return NextResponse.json({ error: '获取文件列表失败' }, { status: 500 })
  }
}

// POST - 创建文件或文件夹
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { path, type, content } = body

    if (!path) {
      return NextResponse.json({ error: '缺少路径' }, { status: 400 })
    }

    const fullPath = join(CONTENT_DIR, type === 'file' ? `${path}.md` : path)

    if (existsSync(fullPath)) {
      return NextResponse.json({ error: '文件或目录已存在' }, { status: 400 })
    }

    if (type === 'directory') {
      await mkdir(fullPath, { recursive: true })
    } else {
      // 确保父目录存在
      const dir = join(CONTENT_DIR, path.split('/').slice(0, -1).join('/'))
      if (!existsSync(dir)) {
        await mkdir(dir, { recursive: true })
      }
      const fileContent =
        content || `---\ntitle: "${path.split('/').pop()}"\ndate: ${new Date().toISOString().split('T')[0]}\ndraft: false\n---\n`
      await writeFile(fullPath, fileContent, 'utf-8')
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('创建失败:', error)
    return NextResponse.json({ error: '创建失败' }, { status: 500 })
  }
}

// DELETE - 删除文件或文件夹
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const path = searchParams.get('path')
    const type = searchParams.get('type')

    if (!path) {
      return NextResponse.json({ error: '缺少路径' }, { status: 400 })
    }

    const fullPath = join(CONTENT_DIR, type === 'file' ? `${path}.md` : path)

    if (!existsSync(fullPath)) {
      return NextResponse.json({ error: '文件或目录不存在' }, { status: 404 })
    }

    // 目录使用 rm 递归删除，文件使用 unlink
    if (type === 'directory') {
      await rm(fullPath, { recursive: true })
    } else {
      await unlink(fullPath)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除失败:', error)
    return NextResponse.json({ error: '删除失败' }, { status: 500 })
  }
}

// PUT - 重命名文件或文件夹
export async function PUT(request: Request) {
  try {
    const body = await request.json()
    const { oldPath, newPath, type } = body

    if (!oldPath || !newPath) {
      return NextResponse.json({ error: '缺少路径参数' }, { status: 400 })
    }

    const fullOldPath = join(CONTENT_DIR, type === 'file' ? `${oldPath}.md` : oldPath)
    const fullNewPath = join(CONTENT_DIR, type === 'file' ? `${newPath}.md` : newPath)

    if (!existsSync(fullOldPath)) {
      return NextResponse.json({ error: '文件或目录不存在' }, { status: 404 })
    }

    if (existsSync(fullNewPath)) {
      return NextResponse.json({ error: '目标路径已存在' }, { status: 400 })
    }

    await rename(fullOldPath, fullNewPath)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('重命名失败:', error)
    return NextResponse.json({ error: '重命名失败' }, { status: 500 })
  }
}
