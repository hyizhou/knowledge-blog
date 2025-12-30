/**
 * 后台管理 - Markdown 编辑器
 * 使用 BlockNote (Notion 风格) 编辑器 - 所见即所得
 * 实时自动保存（草稿状态），点击发布正式发布
 */

'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Save, ArrowLeft, Upload } from 'lucide-react'
import Link from 'next/link'
import { BlockNoteEditor } from '@/components/admin/BlockNoteEditor'
import { setEmbedData } from '@/lib/markdown'
import { allPosts } from '.content-collections/generated'

const FRONT_MATTER_TEMPLATE = `---
title: ""
date: "${new Date().toISOString().split('T')[0]}"
tags: []
draft: true
category: ""
cover: ""
description: ""
---

`

interface PostData {
  directory: string
  filename: string
  content: string
  isPublished: boolean
}

interface FrontMatter {
  title?: string
  date?: string
  tags?: string[]
  draft?: boolean
  category?: string
  cover?: string
  description?: string
  [key: string]: string | string[] | boolean | undefined
}

export default function AdminEditor() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const slug = searchParams.get('slug')

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [isDark, setIsDark] = useState(false)
  const [postData, setPostData] = useState<PostData>({
    directory: '',
    filename: '',
    content: '',
    isPublished: false,
  })

  // 从 slug 解析目录和文件名
  useEffect(() => {
    if (slug) {
      const parts = slug.split('/')
      if (parts.length > 1) {
        setPostData((prev) => ({
          ...prev,
          directory: parts.slice(0, -1).join('/'),
          filename: parts[parts.length - 1],
        }))
      } else {
        setPostData((prev) => ({
          ...prev,
          filename: slug || '',
        }))
      }
    }
  }, [slug])
  const autoSaveRef = useRef<NodeJS.Timeout>()

  // 检测主题
  useEffect(() => {
    const checkTheme = () => {
      const darkMode =
        document.documentElement.classList.contains('dark') ||
        window.matchMedia('(prefers-color-scheme: dark)').matches
      setIsDark(darkMode)
    }

    checkTheme()
    const observer = new MutationObserver(checkTheme)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  // 设置嵌入数据
  useEffect(() => {
    const embedData = allPosts
      .filter((p) => !p.draft)
      .map((p) => ({
        slug: p._meta.path,
        content: p.content,
        title: p.title,
      }))
    setEmbedData(embedData)
  }, [])

  // 加载文章
  const loadPost = async () => {
    if (!slug) {
      // 新文章：预设 front matter 模板
      setPostData({
        directory: '',
        filename: '',
        content: FRONT_MATTER_TEMPLATE,
        isPublished: false,
      })
      return
    }

    setLoading(true)
    try {
      const res = await fetch(`/api/admin/post?slug=${encodeURIComponent(slug)}`)
      if (res.ok) {
        const data = await res.json()
        // 重组内容：front matter + content
        const fullContent = buildFullContent(data.frontMatter, data.content || '')
        setPostData({
          directory: data.slug.includes('/') ? data.slug.split('/').slice(0, -1).join('/') : '',
          filename: data.slug.split('/').pop() || '',
          content: fullContent,
          isPublished: !data.frontMatter.draft,
        })
      }
    } catch (error) {
      console.error('加载文章失败:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPost()
  }, [slug])

  // 构建完整内容（front matter + markdown）
  const buildFullContent = (frontMatter: FrontMatter, content: string): string => {
    const lines = ['---']
    if (frontMatter.title !== undefined) lines.push(`title: "${frontMatter.title || ''}"`)
    if (frontMatter.date) lines.push(`date: "${frontMatter.date}"`)
    if (frontMatter.tags && frontMatter.tags.length > 0) lines.push(`tags: [${frontMatter.tags.map((t: string) => `"${t}"`).join(', ')}]`)
    else lines.push('tags: []')
    lines.push(`draft: ${frontMatter.draft !== false}`)
    if (frontMatter.category) lines.push(`category: "${frontMatter.category}"`)
    if (frontMatter.cover) lines.push(`cover: "${frontMatter.cover}"`)
    if (frontMatter.description !== undefined) lines.push(`description: "${frontMatter.description || ''}"`)
    lines.push('---', '')
    return lines.join('\n') + (content || '')
  }

  // 解析内容获取 front matter 和正文
  const parseContent = (fullContent: string): { frontMatter: FrontMatter; content: string } => {
    const match = fullContent.match(/^---\n([\s\S]+?)\n---\n([\s\S]*)$/)
    if (!match) {
      return { frontMatter: {}, content: fullContent }
    }

    const frontMatter: FrontMatter = {}
    const lines = match[1].split('\n')

    for (const line of lines) {
      const colonIndex = line.indexOf(':')
      if (colonIndex === -1) continue

      const key = line.slice(0, colonIndex).trim()
      const rawValue = line.slice(colonIndex + 1).trim()
      let value: string | string[] | boolean = rawValue

      // 解析数组
      if (rawValue.startsWith('[') && rawValue.endsWith(']')) {
        value = rawValue
          .slice(1, -1)
          .split(',')
          .map((v) => v.trim().replace(/^['"]|['"]$/g, ''))
          .filter(Boolean)
      }
      // 解析布尔值
      else if (rawValue === 'true') value = true
      else if (rawValue === 'false') value = false
      // 去除引号
      else if (rawValue.startsWith('"') && rawValue.endsWith('"')) {
        value = rawValue.slice(1, -1)
      }

      frontMatter[key] = value
    }

    return { frontMatter, content: match[2] || '' }
  }

  // 保存文章
  const handleSave = async (publish = false) => {
    const { frontMatter, content } = parseContent(postData.content)

    // 构建完整路径
    const fullSlug = postData.directory
      ? `${postData.directory}/${postData.filename}`
      : postData.filename

    if (!fullSlug) {
      alert('请输入文件名')
      return
    }

    setSaving(true)
    try {
      const method = slug ? 'PUT' : 'POST'
      const res = await fetch('/api/admin/post', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: fullSlug,
          frontMatter: {
            ...frontMatter,
            draft: !publish, // 发布时 draft=false
          },
          content,
        }),
      })

      if (res.ok) {
        setPostData((prev) => ({ ...prev, isPublished: publish }))
        setLastSaved(new Date())

        if (!slug) {
          router.replace(`/admin/editor?slug=${encodeURIComponent(fullSlug)}`)
        }
      } else {
        alert('保存失败')
      }
    } catch (error) {
      console.error('保存失败:', error)
      alert('保存失败')
    } finally {
      setSaving(false)
    }
  }

  // 自动保存（防抖）
  useEffect(() => {
    clearTimeout(autoSaveRef.current)
    autoSaveRef.current = setTimeout(() => {
      if (postData.content && (postData.filename || postData.directory)) {
        handleSave(false) // 自动保存为草稿
      }
    }, 2000)

    return () => clearTimeout(autoSaveRef.current)
  }, [postData.content, postData.directory, postData.filename])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    )
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* 工具栏 */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-card">
        <div className="flex items-center gap-4">
          <Link href="/admin/posts" className="p-2 hover:bg-muted rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">目录:</span>
              <input
                type="text"
                value={postData.directory}
                onChange={(e) => setPostData({ ...postData, directory: e.target.value })}
                placeholder="dev (可选)"
                className="px-3 py-1.5 border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary w-40 text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">文件名:</span>
              <input
                type="text"
                value={postData.filename}
                onChange={(e) => setPostData({ ...postData, filename: e.target.value })}
                placeholder="first-post"
                className="px-3 py-1.5 border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary w-48 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm">
            {postData.isPublished ? (
              <span className="text-green-600 dark:text-green-400">已发布</span>
            ) : (
              <span className="text-yellow-600 dark:text-yellow-400">草稿</span>
            )}
            {lastSaved && (
              <span className="text-muted-foreground">
                · 保存于 {lastSaved.toLocaleTimeString()}
              </span>
            )}
            {saving && <span className="text-muted-foreground">· 保存中...</span>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => handleSave(false)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors disabled:opacity-50 text-sm"
          >
            <Save className="w-4 h-4" />
            保存草稿
          </button>
          <button
            onClick={() => handleSave(true)}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50 text-sm"
          >
            <Upload className="w-4 h-4" />
            发布
          </button>
        </div>
      </div>

      {/* 编辑器区域 */}
      <div className="flex-1 overflow-y-auto bg-background">
        <div className="max-w-4xl mx-auto py-8 px-4">
          <BlockNoteEditor
            initialMarkdown={postData.content}
            onChange={(markdown) => setPostData({ ...postData, content: markdown })}
            isDark={isDark}
          />
        </div>
      </div>
    </div>
  )
}
