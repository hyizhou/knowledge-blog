/**
 * 后台管理首页 - 仪表盘
 * 展示文章统计、最近编辑等信息
 * 包含导入笔记快捷入口
 */

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  FileText,
  Folder,
  Tag,
  Clock,
  ArrowRight,
  Plus,
  Upload,
} from 'lucide-react'
import { MarkdownUpload } from '@/components/admin/MarkdownUpload'

interface DashboardStats {
  totalPosts: number
  publishedPosts: number
  draftPosts: number
  totalDirectories: number
  totalTags: number
}

interface RecentPost {
  slug: string
  title: string
  date: string
  draft: boolean
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [recentPosts, setRecentPosts] = useState<RecentPost[]>([])
  const [loading, setLoading] = useState(true)
  const [showImport, setShowImport] = useState(false)

  useEffect(() => {
    async function fetchData() {
      try {
        const [statsRes, postsRes] = await Promise.all([
          fetch('/api/admin/stats'),
          fetch('/api/admin/posts?limit=5'),
        ])
        const statsData = await statsRes.json()
        const postsData = await postsRes.json()
        setStats(statsData)
        setRecentPosts(postsData.posts || [])
      } catch (error) {
        console.error('获取数据失败:', error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    )
  }

  const statCards = [
    {
      label: '总文章数',
      value: stats?.totalPosts || 0,
      icon: FileText,
      color: 'text-blue-500',
    },
    {
      label: '已发布',
      value: stats?.publishedPosts || 0,
      icon: FileText,
      color: 'text-green-500',
    },
    {
      label: '草稿',
      value: stats?.draftPosts || 0,
      icon: FileText,
      color: 'text-yellow-500',
    },
    {
      label: '目录数',
      value: stats?.totalDirectories || 0,
      icon: Folder,
      color: 'text-purple-500',
    },
    {
      label: '标签数',
      value: stats?.totalTags || 0,
      icon: Tag,
      color: 'text-pink-500',
    },
  ]

  return (
    <div className="space-y-8">
      {/* 导入区域 */}
      {showImport ? (
        <div>
          {/* 左上角返回按钮 + 标题 */}
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={() => setShowImport(false)}
              className="p-2 hover:bg-muted rounded-lg transition-colors"
            >
              ← 返回
            </button>
            <div>
              <h1 className="text-2xl font-semibold">导入笔记</h1>
              <p className="text-muted-foreground mt-1">从本地导入 Markdown 笔记到博客</p>
            </div>
          </div>
          {/* 上传组件 */}
          <MarkdownUpload />
        </div>
      ) : (
        <>
          {/* 页头 */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">仪表盘</h1>
              <p className="text-muted-foreground mt-1">欢迎回来，查看你的博客概况</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowImport(true)}
                className="flex items-center gap-2 px-4 py-2 border border-border rounded-lg hover:bg-muted transition-colors"
              >
                <Upload className="w-4 h-4" />
                导入笔记
              </button>
              <Link
                href="/admin/editor"
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                新建笔记
              </Link>
            </div>
          </div>
        </>
      )}

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="bg-card border border-border rounded-xl p-6"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{card.label}</p>
                  <p className="text-2xl font-bold mt-1">{card.value}</p>
                </div>
                <Icon className={`w-8 h-8 ${card.color}`} />
              </div>
            </div>
          )
        })}
      </div>

      {/* 最近编辑 */}
      <div className="bg-card border border-border rounded-xl">
        <div className="p-6 border-b border-border">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Clock className="w-5 h-5" />
            最近文章
          </h2>
        </div>
        <div className="divide-y divide-border">
          {recentPosts.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              暂无文章，去创建第一篇吧
            </div>
          ) : (
            recentPosts.map((post) => (
              <Link
                key={post.slug}
                href={`/admin/editor?slug=${encodeURIComponent(post.slug)}`}
                className="flex items-center justify-between p-4 hover:bg-muted transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium group-hover:text-link transition-colors">
                      {post.title}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {post.slug}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {post.draft && (
                    <span className="text-xs px-2 py-1 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 rounded">
                      草稿
                    </span>
                  )}
                  <ArrowRight className="w-4 h-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  )
}