/**
 * 编辑器抽屉组件
 * 可复用的抽屉式编辑器，用于快速编辑文章
 * 从右侧滑出，支持新建和编辑现有文章
 */

'use client'

import { useEffect, useState, useRef } from 'react'
import { X, Save, Upload, Check } from 'lucide-react'
import { BlockNoteEditor } from './BlockNoteEditor'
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

interface EditorDrawerProps {
  isOpen: boolean
  onClose: () => void
  initialSlug?: string
}

export function EditorDrawer({ isOpen, onClose, initialSlug }: EditorDrawerProps) {
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const [isDark, setIsDark] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [currentSlug, setCurrentSlug] = useState(initialSlug)
  const [postData, setPostData] = useState<PostData>({
    directory: '',
    filename: '',
    content: '',
    isPublished: false,
  })

  const autoSaveRef = useRef<NodeJS.Timeout | undefined>(undefined)

  // 从 slug 解析目录和文件名
  useEffect(() => {
    if (initialSlug !== undefined) {
      setCurrentSlug(initialSlug)
      const parts = initialSlug.split('/')
      if (parts.length > 1) {
        setPostData((prev) => ({
          ...prev,
          directory: parts.slice(0, -1).join('/'),
          filename: parts[parts.length - 1],
        }))
      } else {
        setPostData((prev) => ({
          ...prev,
          filename: initialSlug || '',
        }))
      }
    }
  }, [initialSlug])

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
  const loadPost = async (slug: string | null) => {
    if (!slug) {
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

  // 当抽屉打开时加载文章
  useEffect(() => {
    if (isOpen) {
      loadPost(currentSlug || null)
    }
  }, [isOpen, currentSlug])

  // 构建完整内容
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

  // 解析内容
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

      if (rawValue.startsWith('[') && rawValue.endsWith(']')) {
        value = rawValue
          .slice(1, -1)
          .split(',')
          .map((v) => v.trim().replace(/^['"]|['"]$/g, ''))
          .filter(Boolean)
      } else if (rawValue === 'true') value = true
      else if (rawValue === 'false') value = false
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

    const fullSlug = postData.directory
      ? `${postData.directory}/${postData.filename}`
      : postData.filename

    if (!fullSlug) {
      alert('请输入文件名')
      return
    }

    setSaving(true)
    setSaveSuccess(false)

    try {
      const method = currentSlug ? 'PUT' : 'POST'
      const res = await fetch('/api/admin/post', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: fullSlug,
          frontMatter: {
            ...frontMatter,
            draft: !publish,
          },
          content,
        }),
      })

      if (res.ok) {
        setPostData((prev) => ({ ...prev, isPublished: publish }))
        setLastSaved(new Date())
        setSaveSuccess(true)

        if (!currentSlug) {
          setCurrentSlug(fullSlug)
        }

        // 触发列表刷新
        window.dispatchEvent(new CustomEvent('admin-post-updated'))

        setTimeout(() => setSaveSuccess(false), 2000)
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

  // 自动保存
  useEffect(() => {
    clearTimeout(autoSaveRef.current)
    autoSaveRef.current = setTimeout(() => {
      if (postData.content && (postData.filename || postData.directory)) {
        handleSave(false)
      }
    }, 2000)

    return () => clearTimeout(autoSaveRef.current)
  }, [postData.content, postData.directory, postData.filename])

  // ESC 关闭
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50">
      {/* 背景遮罩 */}
      <div
        className="absolute inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
      />

      {/* 抽屉 */}
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-5xl bg-background shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* 工具栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-card">
          <div className="flex items-center gap-4 flex-1">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">目录:</span>
                <input
                  type="text"
                  value={postData.directory}
                  onChange={(e) => setPostData({ ...postData, directory: e.target.value })}
                  placeholder="dev (可选)"
                  className="px-3 py-1.5 border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary w-32 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">文件名:</span>
                <input
                  type="text"
                  value={postData.filename}
                  onChange={(e) => setPostData({ ...postData, filename: e.target.value })}
                  placeholder="first-post"
                  className="px-3 py-1.5 border border-border rounded bg-background focus:outline-none focus:ring-2 focus:ring-primary w-40 text-sm"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm">
              {postData.isPublished ? (
                <span className="text-green-600 dark:text-green-400">已发布</span>
              ) : (
                <span className="text-yellow-600 dark:text-yellow-400">草稿</span>
              )}
              {saveSuccess && (
                <span className="flex items-center gap-1 text-green-500">
                  <Check className="w-4 h-4" />
                  已保存
                </span>
              )}
              {lastSaved && !saveSuccess && (
                <span className="text-muted-foreground">
                  · {lastSaved.toLocaleTimeString()}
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
            <button
              onClick={onClose}
              className="p-2 hover:bg-muted rounded-lg transition-colors ml-2"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 编辑器区域 */}
        <div className="flex-1 overflow-y-auto bg-background">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-muted-foreground">加载中...</div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto py-8 px-6">
              <BlockNoteEditor
                initialMarkdown={postData.content}
                onChange={(markdown) => setPostData({ ...postData, content: markdown })}
                isDark={isDark}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
