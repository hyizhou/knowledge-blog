/**
 * 系列页面 / 文章详情页
 *
 * 功能：
 * - 支持多层级路径：/blog/dev, /blog/dev/frontend, /blog/dev/frontend/frameworks
 * - 显示直接笔记 + 子目录卡片（点击进入下一层）
 * - 如果路径匹配文章，则显示文章详情
 *
 * ⚠️ 重要：中文路径（如"日记"）需要 URL 解码，切勿删除解码代码！
 */

// ============================================================================
// 依赖导入
// ============================================================================

import { BlogCard } from '@/components/BlogCard'
import { ScrollToTop } from '@/components/ScrollToTop'
import { allPosts } from '.content-collections/generated'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import { formatDate } from '@/lib/utils'
import { compileMarkdown, setEmbedData } from '@/lib/markdown'
import { BacklinksSidebar } from '@/components/BacklinksSidebar'
import { TableOfContents } from '@/components/TableOfContents'
import { ReadingProgressBar } from '@/components/ReadingProgressBar'
import { PostViews } from '@/components/PostViews'
import { extractTocFromHtml } from '@/lib/utils/toc'
import { normalizePath, getDirectoryMeta, getDirectoryContent } from '@/lib/utils/directory'

// ============================================================================
// 站点配置
// ============================================================================

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://example.com'
const SITE_NAME = '知识博客'
const AUTHOR = '知识博客'

// ============================================================================
// 嵌入数据初始化
// ============================================================================

const embedData = allPosts
  .filter((p) => !p.draft)
  .map((p) => ({
    slug: normalizePath(p._meta.path),
    content: p.content,
    title: p.title,
  }))
setEmbedData(embedData)

// ============================================================================
// 组件
// ============================================================================

/** 子目录卡片 */
function SubdirectoryCard({
  card,
}: {
  card: { name: string; path: string; count: number; meta?: { name: string; description?: string } }
}) {
  const displayName = card.meta?.name || card.name
  return (
    <Link
      href={`/blog/${card.path}`}
      className="group block rounded-lg border border-[var(--border)] bg-[var(--card)] p-4 transition-all hover:border-[var(--link)] hover:shadow-md"
    >
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium text-[var(--foreground)] group-hover:text-[var(--link)] transition-colors">
            {displayName}
          </h3>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">{card.count} 篇笔记</p>
        </div>
        <span className="text-[var(--muted-foreground)] group-hover:text-[var(--link)] transition-colors">
          →
        </span>
      </div>
    </Link>
  )
}

/** 面包屑导航 */
function Breadcrumb({ parts }: { parts: string[] }) {
  return (
    <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)] flex-wrap">
      <Link href="/blog" className="hover:text-[var(--link)] transition-colors">
        全部文章
      </Link>
      {parts.map((part, index) => {
        const path = parts.slice(0, index + 1).join('/')
        const isLast = index === parts.length - 1
        return (
          <span key={path} className="flex items-center gap-2">
            <span>/</span>
            {isLast ? (
              <span className="text-[var(--foreground)] font-medium">{part}</span>
            ) : (
              <Link href={`/blog/${path}`} className="hover:text-[var(--link)] transition-colors">
                {part}
              </Link>
            )}
          </span>
        )
      })}
    </nav>
  )
}

// ============================================================================
// 路由处理
// ============================================================================

/** 生成静态参数 */
export async function generateStaticParams() {
  const paths: string[][] = []
  const addedPaths = new Set<string>()

  for (const post of allPosts) {
    const path = normalizePath(post._meta.path)
    const parts = path.split('/')

    // 完整文章路径
    if (!addedPaths.has(path)) {
      paths.push(parts)
      addedPaths.add(path)
    }

    // 所有父级目录路径
    for (let i = 1; i < parts.length; i++) {
      const parentPath = parts.slice(0, i).join('/')
      if (!addedPaths.has(parentPath)) {
        paths.push(parts.slice(0, i))
        addedPaths.add(parentPath)
      }
    }
  }

  return paths.map((parts) => ({ seriesPath: parts }))
}

/** 生成页面元数据 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ seriesPath: string[] }>
}) {
  const { seriesPath } = await params

  // ⚠️ 重要：必须解码 URL 编码的路径段，否则中文路径（如"日记"）会 404
  // 千万不要删除或修改这段代码！
  const decodedPath = seriesPath.map((p) => decodeURIComponent(p))
  const pathStr = normalizePath(decodedPath.join('/'))

  // 检查是否是文章
  const post = allPosts.find((p) => normalizePath(p._meta.path) === pathStr)
  if (post && !post.draft) {
    const url = `${SITE_URL}/blog/${pathStr}`
    return {
      title: `${post.title} | ${SITE_NAME}`,
      description: post.description,
      alternates: { canonical: url },
      openGraph: {
        title: post.title,
        description: post.description,
        type: 'article',
        publishedTime: post.date.toISOString(),
        authors: [AUTHOR],
        tags: post.tags.length > 0 ? post.tags : undefined,
        images: post.cover ? [{ url: post.cover, width: 1200, height: 630, alt: post.title }] : [],
        url,
      },
    }
  }

  // 目录页面元数据
  const meta = getDirectoryMeta(pathStr, allPosts)
  const url = `${SITE_URL}/blog/${pathStr}`

  return {
    title: `${meta.name} | ${SITE_NAME}`,
    description: meta.description,
    alternates: { canonical: url },
    openGraph: { title: meta.name, description: meta.description, type: 'website', url },
  }
}

// ============================================================================
// 页面组件
// ============================================================================

export default async function SeriesPage({
  params,
}: {
  params: Promise<{ seriesPath: string[] }>
}) {
  const { seriesPath } = await params

  // ⚠️ 重要：必须解码 URL 编码的路径段，否则中文路径（如"日记"）会 404
  // 千万不要删除或修改这段代码！
  const decodedPath = seriesPath.map((p) => decodeURIComponent(p))
  const pathStr = normalizePath(decodedPath.join('/'))
  const parts = decodedPath

  // 检查是否是文章
  const post = allPosts.find((p) => normalizePath(p._meta.path) === pathStr)

  // ------------------ 文章详情页 ------------------
  if (post && !post.draft) {
    const publishedSlugs = allPosts.filter((p) => !p.draft).map((p) => normalizePath(p._meta.path))
    const { html } = await compileMarkdown(post.content, {
      publishedSlugs,
      enableMath: post.math ?? false,
      currentPath: pathStr,
    })

    const toc = extractTocFromHtml(html)
    const backlinks = allPosts
      .filter((p) => !p.draft && p.outboundLinks?.includes(pathStr))
      .map((p) => ({ title: p.title, slug: normalizePath(p._meta.path) }))

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'BlogPosting',
                  headline: post.title,
                  description: post.description,
                  image: post.cover,
                  datePublished: post.date.toISOString(),
                  dateModified: post.date.toISOString(),
                  author: { '@type': 'Person', name: AUTHOR },
                  publisher: { '@type': 'Organization', name: SITE_NAME },
                  url: `${SITE_URL}/blog/${pathStr}`,
                },
                {
                  '@type': 'BreadcrumbList',
                  itemListElement: [
                    { '@type': 'ListItem', position: 1, name: '全部文章', item: `${SITE_URL}/blog` },
                    { '@type': 'ListItem', position: 2, name: post.title },
                  ],
                },
              ],
            }),
          }}
        />
        <ScrollToTop />
        <div className="min-h-screen bg-[var(--background)]">
          <ReadingProgressBar />
          {backlinks.length > 0 && <BacklinksSidebar links={backlinks} />}
          {toc.length > 0 && <TableOfContents items={toc} />}
          <article className="mx-auto max-w-3xl px-4 py-12">
            <Breadcrumb parts={parts} />
            <header className="mb-12">
              <div className="mb-6 flex items-center gap-4 text-sm text-[var(--muted-foreground)]">
                <time dateTime={post.date.toISOString()}>{formatDate(post.date)}</time>
                <span>·</span>
                <PostViews slug={`/blog/${pathStr}`} />
              </div>
              <h1 className="mb-6 text-3xl font-semibold tracking-tight text-[var(--foreground)] sm:text-4xl">
                {post.title}
              </h1>
              {post.description && <p className="text-lg text-[var(--muted-foreground)]">{post.description}</p>}
              {post.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-[var(--muted)] px-3 py-1 text-sm text-[var(--muted-foreground)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </header>
            {post.cover && (
              <div className="mb-12 overflow-hidden rounded-lg">
                <Image
                  src={post.cover}
                  alt={post.title}
                  width={1200}
                  height={630}
                  className="w-full object-cover"
                  priority
                />
              </div>
            )}
            <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
          </article>
        </div>
      </>
    )
  }

  // ------------------ 系列目录页 ------------------
  const meta = getDirectoryMeta(pathStr, allPosts)
  const { posts, subdirectories } = getDirectoryContent(pathStr, allPosts)
  const sortedPosts = posts.sort((a, b) => b.date.getTime() - a.date.getTime())

  if (sortedPosts.length === 0 && subdirectories.length === 0) {
    notFound()
  }

  return (
    <>
      <ScrollToTop />
      <div className="min-h-screen bg-[var(--background)] py-12">
        <div className="mx-auto max-w-6xl px-4">
          <Breadcrumb parts={parts} />

          {/* 系列标题 */}
          <div className="mb-12">
            <div className="flex items-center gap-4 mb-4">
              <span className="text-4xl">{meta.icon || '📁'}</span>
              <h1 className="text-3xl font-semibold text-[var(--foreground)]">{meta.name}</h1>
            </div>
            <p className="text-[var(--muted-foreground)]">
              {meta.description} · {sortedPosts.length} 篇笔记 · {subdirectories.length} 个子目录
            </p>
          </div>

          <div className="space-y-12">
            {/* 笔记列表 */}
            {sortedPosts.length > 0 && (
              <section>
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {sortedPosts.map((post, index) => (
                    <BlogCard key={post._meta.path} post={post} index={index} />
                  ))}
                </div>
              </section>
            )}

            {/* 子目录系列 */}
            {subdirectories.length > 0 && (
              <section className={sortedPosts.length > 0 ? 'border-t border-[var(--border)] pt-10' : ''}>
                <h2 className="mb-6 text-sm font-medium text-[var(--muted-foreground)]">子系列</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {subdirectories.map((dir) => (
                    <SubdirectoryCard key={dir.path} card={dir} />
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export const revalidate = 3600
