/**
 * Markdown 上传 API Route
 * 处理文件和文件夹上传，自动补全 Front Matter，触发 ISR 重新验证
 */

import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { writeFile, mkdir } from 'fs/promises'
import { join, dirname } from 'path'
import { existsSync } from 'fs'
import { randomUUID } from 'crypto'
import { parseFrontMatter, buildFullContent } from '@/lib/markdown/front-matter'

// 隐藏文件/目录过滤列表
const HIDDEN_PATTERNS = [
  '.obsidian',
  '.DS_Store',
  '.git',
  '.idea',
  'node_modules',
  '.trash',
  '__pycache__',
  '.vscode',
]

// 检查路径是否应该被过滤
function shouldFilter(path: string): boolean {
  const segments = path.split(/[/\\]/)
  return segments.some((seg) => HIDDEN_PATTERNS.includes(seg))
}

export async function POST(request: NextRequest) {
  const results: { type: 'success' | 'error'; path: string; message: string }[] = []

  try {
    const formData = await request.formData()
    const files = formData.getAll('files') as File[]
    const pathsStr = formData.get('paths') as string | null
    const filePaths: Record<string, string> = pathsStr ? JSON.parse(pathsStr) : {}

    if (!files || files.length === 0) {
      return NextResponse.json({ results: [{ type: 'error', path: '', message: '没有文件被上传' }] })
    }

    const batchId = randomUUID()
    const { addUploadRecord } = await import('@/lib/db/queries')
    const contentDir = join(process.cwd(), 'content')
    const revalidatePaths: string[] = []

    for (const file of files) {
      const fileName = file.name
      const relativePath = filePaths[fileName] || (file as any).webkitRelativePath || fileName

      // 过滤非 markdown 文件
      if (!fileName.endsWith('.md')) continue

      // 过滤隐藏文件
      if (shouldFilter(relativePath)) {
        results.push({ type: 'error', path: relativePath, message: '已过滤（隐藏文件）' })
        continue
      }

      try {
        const content = await file.text()
        const { frontMatter, content: bodyContent } = parseFrontMatter(content)

        // 如果没有 title，使用文件名
        if (!frontMatter.title) {
          frontMatter.title = fileName.replace(/\.md$/, '')
        }

        const fullContent = buildFullContent(frontMatter, bodyContent)

        // 构建目标路径
        const targetPath = relativePath === fileName
          ? join(contentDir, 'blog', fileName)
          : join(contentDir, 'blog', ...relativePath.split('/'))

        // 确保目录存在
        const targetDir = dirname(targetPath)
        if (!existsSync(targetDir)) {
          await mkdir(targetDir, { recursive: true })
        }

        await writeFile(targetPath, fullContent, 'utf-8')

        const relativeToContent = targetPath.replace(contentDir + '/', '').replace(/\\/g, '/')
        const slug = relativeToContent.replace('blog/', '').replace(/\.md$/, '')

        addUploadRecord({
          batch_id: batchId,
          filename: fileName,
          path: relativeToContent,
          title: frontMatter.title || fileName.replace(/\.md$/, ''),
          size: file.size,
          status: 'success',
        })

        results.push({ type: 'success', path: relativeToContent, message: frontMatter.title || '已导入' })

        // 收集需要重新验证的路径
        revalidatePaths.push('/blog', `/blog/${slug}`)
      } catch (error) {
        addUploadRecord({
          batch_id: batchId,
          filename: fileName,
          path: relativePath,
          status: 'failed',
          error_message: error instanceof Error ? error.message : '写入失败',
        })

        results.push({
          type: 'error',
          path: relativePath,
          message: error instanceof Error ? error.message : '写入失败',
        })
      }
    }

    // 批量触发 ISR 重新验证
    for (const path of revalidatePaths) {
      revalidatePath(path)
    }

    return NextResponse.json({ results })
  } catch (error) {
    return NextResponse.json(
      { results: [{ type: 'error', path: '', message: error instanceof Error ? error.message : '服务器错误' }] },
      { status: 500 }
    )
  }
}

export const runtime = 'nodejs'
