/**
 * 文章列表页 - 推荐视图 + 侧栏筛选
 * - 默认显示"推荐"（目录分组视图）
 * - 选择年份/标签后显示筛选结果（平铺网格）
 */
'use client'

import { useState, useMemo } from 'react'
import { BlogCard } from '@/components/BlogCard'
import { allPosts } from '.content-collections/generated'
import Link from 'next/link'
import { groupByDirectory } from '@/lib/utils/directory'

// ============================================================================
// 数据预处理（模块级常量，组件外计算避免重复）
// ============================================================================

// 过滤草稿并按日期排序
const posts = allPosts
  .filter((post) => !post.draft)
  .sort((a, b) => b.date.getTime() - a.date.getTime())

// 按目录分组
const { rootPosts, groups } = groupByDirectory(posts)

// 每个分组内的文章也按日期排序
for (const [dir, group] of groups.entries()) {
  groups.set(dir, {
    ...group,
    posts: group.posts.sort((a, b) => b.date.getTime() - a.date.getTime()),
  })
}

// ============================================================================
// 组件
// ============================================================================

export default function BlogPage() {
  // --- 状态管理 ---
  const [isRecommended, setIsRecommended] = useState(true)
  const [selectedYears, setSelectedYears] = useState<Set<number>>(new Set())
  const [selectedTags, setSelectedTags] = useState<Set<string>>(new Set())

  // --- 派生数据 ---

  // 1. 提取所有年份和标签（用于侧栏展示）
  const { years, tags, yearCounts } = useMemo(() => {
    const yearSet = new Set<number>()
    const yearCountMap = new Map<number, number>()
    const tagSet = new Map<string, number>()

    for (const post of posts) {
      const year = post.date.getFullYear()
      yearSet.add(year)
      yearCountMap.set(year, (yearCountMap.get(year) || 0) + 1)

      post.tags.forEach(tag => {
        tagSet.set(tag, (tagSet.get(tag) || 0) + 1)
      })
    }

    return {
      years: Array.from(yearSet).sort((a, b) => b - a),
      yearCounts: yearCountMap,
      tags: Array.from(tagSet.entries()).sort((a, b) => b[1] - a[1]),
    }
  }, [])

  // 2. 筛选文章（年份 OR，标签 OR）
  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      // 年份筛选：如果选中了年份，文章年份必须在选中集合中
      if (selectedYears.size > 0 && !selectedYears.has(post.date.getFullYear())) {
        return false
      }
      // 标签筛选：如果选中了标签，文章必须包含至少一个选中标签
      if (selectedTags.size > 0 && !post.tags.some(tag => selectedTags.has(tag))) {
        return false
      }
      return true
    })
  }, [selectedYears, selectedTags])

  // --- 视图状态 ---

  const hasFilter = !isRecommended
  const displayTitle = hasFilter ? '筛选结果' : '推荐'
  const displayCount = hasFilter ? filteredPosts.length : posts.length

  // --- 交互处理 ---

  // 切换到推荐模式
  const setRecommended = () => {
    setIsRecommended(true)
    setSelectedYears(new Set())
    setSelectedTags(new Set())
  }

  // 切换年份选择（多选）
  const toggleYear = (year: number) => {
    setIsRecommended(false)
    const newSet = new Set(selectedYears)
    if (newSet.has(year)) {
      newSet.delete(year)
    } else {
      newSet.add(year)
    }
    setSelectedYears(newSet)
  }

  // 切换标签选择（多选）
  const toggleTag = (tag: string) => {
    setIsRecommended(false)
    const newSet = new Set(selectedTags)
    if (newSet.has(tag)) {
      newSet.delete(tag)
    } else {
      newSet.add(tag)
    }
    setSelectedTags(newSet)
  }

  // 清除筛选（回到推荐模式）
  const clearFilter = () => {
    setIsRecommended(true)
    setSelectedYears(new Set())
    setSelectedTags(new Set())
  }

  return (
    <div className="min-h-screen bg-[var(--background)] py-12">
      <div className="mx-auto max-w-7xl px-4">
        {/* 页面标题 */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold text-[var(--foreground)]">
            {displayTitle}
          </h1>
          <p className="mt-2 text-[var(--muted-foreground)]">
            共 {displayCount} 篇文章
          </p>
        </div>

        <div className="flex gap-8">
          {/* ========== 侧栏 ========== */}
          <aside className="w-48 shrink-0 space-y-8">
            {/* 推荐按钮 */}
            <section>
              <button
                onClick={setRecommended}
                className={`w-full rounded-lg px-4 py-2 text-left text-sm transition-colors ${
                  isRecommended
                    ? 'bg-[var(--link)] text-white'
                    : 'bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                }`}
              >
                推荐
              </button>
            </section>

            {/* 年份筛选 */}
            <section>
              <h3 className="mb-3 text-sm font-medium text-[var(--foreground)]">年份</h3>
              <ul className="space-y-1">
                {years.map(year => (
                  <li key={year}>
                    <button
                      onClick={() => toggleYear(year)}
                      className={`text-sm transition-colors ${
                        selectedYears.has(year)
                          ? 'text-[var(--link)]'
                          : 'text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                      }`}
                    >
                      {year} ({yearCounts.get(year) ?? 0})
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* 标签筛选 */}
            <section>
              <h3 className="mb-3 text-sm font-medium text-[var(--foreground)]">标签</h3>
              <div className="flex flex-wrap gap-2">
                {tags.slice(0, 15).map(([tag]) => (
                  <button
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`text-sm rounded-full px-3 py-1 transition-colors ${
                      selectedTags.has(tag)
                        ? 'bg-[var(--link)] text-white'
                        : 'bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </section>

            {/* 清除筛选 */}
            {hasFilter && (
              <button
                onClick={clearFilter}
                className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              >
                ← 清除筛选
              </button>
            )}
          </aside>

          {/* ========== 主内容区 ========== */}
          <div className="flex-1">
            {/* 推荐模式：目录分组显示 */}
            {!hasFilter && (
              <>
                {posts.length === 0 ? (
                  <div className="py-16 text-center">
                    <p className="text-[var(--muted-foreground)]">
                      还没有发布任何文章。
                      <br />
                      在 <code className="text-sm">content/blog</code> 目录下添加 Markdown 文件即可。
                    </p>
                  </div>
                ) : (
                  <div className="space-y-12">
                    {/* 根目录文章 */}
                    {rootPosts.length > 0 && (
                      <section>
                        <div className="mb-6 flex items-center gap-3">
                          <span className="text-2xl">🏠</span>
                          <h2 className="text-xl font-semibold text-[var(--foreground)]">
                            站点文章
                          </h2>
                          <span className="text-sm text-[var(--muted-foreground)]">
                            {rootPosts.length} 篇
                          </span>
                        </div>
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                          {rootPosts.map((post, index) => (
                            <BlogCard key={post._meta.path} post={post} index={index} />
                          ))}
                        </div>
                      </section>
                    )}

                    {/* 目录分组 */}
                    {Array.from(groups.entries()).map(([dir, group]) => (
                      <section key={dir}>
                        <Link
                          href={`/blog/${dir}`}
                          className="group mb-6 flex items-center gap-3"
                        >
                          <span className="text-2xl transition-transform group-hover:scale-110">
                            {group.meta.icon || '📁'}
                          </span>
                          <div>
                            <h2 className="text-xl font-semibold text-[var(--foreground)] group-hover:text-[var(--link)] transition-colors">
                              {group.meta.name}
                            </h2>
                            <p className="text-sm text-[var(--muted-foreground)]">
                              {group.meta.description} · {group.posts.length} 篇文章
                            </p>
                          </div>
                          <span className="ml-auto text-[var(--muted-foreground)] group-hover:text-[var(--link)] group-hover:translate-x-1 transition-all">
                            →
                          </span>
                        </Link>
                        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                          {group.posts.slice(0, 3).map((post, index) => (
                            <BlogCard key={post._meta.path} post={post} index={index} />
                          ))}
                        </div>
                        {group.posts.length > 3 && (
                          <Link
                            href={`/blog/${dir}`}
                            className="mt-4 inline-flex items-center gap-2 text-sm text-[var(--link)] hover:underline"
                          >
                            查看全部 {group.posts.length} 篇文章 →
                          </Link>
                        )}
                      </section>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* 筛选模式：平铺显示 */}
            {hasFilter && (
              <>
                {filteredPosts.length === 0 ? (
                  <div className="py-16 text-center text-[var(--muted-foreground)]">
                    没有找到匹配的文章
                  </div>
                ) : (
                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {filteredPosts.map((post, index) => (
                      <BlogCard key={post._meta.path} post={post} index={index} />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
