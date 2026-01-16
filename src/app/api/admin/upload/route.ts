/**
 * Markdown 上传 API Route
 * 处理文件和文件夹上传，自动补全 Front Matter，触发 ISR 重新验证
 */

import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { writeFile, mkdir } from 'fs/promises'
import { join, dirname, normalize, resolve, sep } from 'path'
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

/**
 * 安全的文件名清理
 * 移除危险字符，防止路径遍历攻击
 */
function sanitizeFileName(name: string): string {
  // 移除路径分隔符和危险字符
  return name
    .replace(/[<>:"|?*\x00-\x1F]/g, '_')  // 替换危险字符
    .replace(/^\.+/, '')                    // 移除开头的点
    .substring(0, 255)                      // 限制文件名长度
}

/**
 * 验证并构建安全的文件路径
 * 防止路径遍历攻击，确保最终路径在允许的基础目录内
 * @param userPath 用户提供的路径
 * @param baseDir 允许的基础目录（绝对路径）
 * @returns 安全的绝对路径
 * @throws {Error} 如果路径不安全则抛出异常
 */
function validateAndResolvePath(userPath: string, baseDir: string): string {
  // 1. 规范化路径（处理 ../ 和 ./）
  const normalized = normalize(userPath)

  // 2. 检查是否包含路径遍历尝试
  if (normalized.includes('..') || normalized.startsWith('/')) {
    throw new Error(`非法路径: ${userPath}`)
  }

  // 3. 分割路径段并清理每一层
  const segments = normalized.split(/[/\\]/).map(sanitizeFileName)

  // 4. 重新构建路径
  const safeRelativePath = segments.join(sep)

  // 5. 解析为绝对路径
  const resolvedPath = resolve(baseDir, safeRelativePath)

  // 6. 验证最终路径是否在基础目录内（防止符号链接攻击）
  const normalizedBase = normalize(baseDir)
  const normalizedResolved = normalize(resolvedPath)

  if (!normalizedResolved.startsWith(normalizedBase + sep) &&
      normalizedResolved !== normalizedBase) {
    throw new Error(`路径遍历检测: ${userPath}`)
  }

  return resolvedPath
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

        // 构建安全的相对路径（相对于 blog 目录）
        const relativeToBlog = relativePath === fileName
          ? fileName
          : relativePath

        // 使用安全验证函数解析完整路径
        const blogDir = join(contentDir, 'blog')
        const targetPath = validateAndResolvePath(relativeToBlog, blogDir)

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
